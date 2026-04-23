import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';

import '../models/clipboard_item.dart';
import 'auth_service.dart';
import 'background_service.dart';
import 'clipboard_service.dart';
import 'encryption_service.dart';
import 'storage_service.dart';
import 'upload_service.dart';
import 'websocket_service.dart';

class SyncService {
  final WebSocketService ws;
  final ClipboardService clipboard;
  final StorageService storage;
  final EncryptionService encryption;
  final UploadService upload;
  final BackgroundService background;

  bool _running = false;
  String? _currentToken;
  StreamSubscription<ClipboardItem>? _incomingSub;
  final _uuid = const Uuid();

  static const String _envWsUrl =
      String.fromEnvironment('ECHO_WS_URL', defaultValue: '');

  static String get defaultWsUrl =>
      _envWsUrl.isNotEmpty ? _envWsUrl : AuthService.baseUrl;

  SyncService({
    required this.ws,
    required this.clipboard,
    required this.storage,
    required this.encryption,
    required this.upload,
    required this.background,
  });

  void start({required String token, String? wsUrl, bool force = false}) {
    // Idempotent: if we're already running on the same token, no-op. When the
    // token changes (e.g. fresh magic-code login) we must tear the old socket
    // down so we don't sit authenticated as the previous user. `force` is for
    // app-resume: the socket can look "connected" but be dead after a
    // background, so we always reconnect on resume regardless of _running.
    if (_running && _currentToken == token && !force) return;
    if (_running) stop();

    _currentToken = token;
    // Refresh the encryption key derivation every time we start — cheap (no-op
    // when userId hasn't changed) and guarantees cross-device decryption works
    // after a fresh magic-code login on this device.
    encryption.setActiveToken(token);
    ws.connect(url: wsUrl ?? defaultWsUrl, token: token);
    clipboard.startWatching(_handleLocalCopy);
    // The Android foreground service keeps the process alive when backgrounded
    // and fires OnPrimaryClipChangedListener the instant focus returns to Echo
    // — faster than the 500 ms Dart poll. Suppress the re-push when the native
    // listener is merely echoing a value we just wrote to the clipboard
    // ourselves after receiving it from a peer (otherwise we bounce the peer's
    // own text back to them).
    background.start(
      onClipboardText: (text) {
        if (clipboard.lastAppliedText == text) {
          debugPrint('[bg] native listener echo of applied text — skipping re-push');
          return;
        }
        clipboard.applyToClipboard(text);
        _handleLocalCopy(ClipboardChange(
          text: text,
          isUrl: text.startsWith('http://') || text.startsWith('https://'),
        ));
      },
    );

    _incomingSub = ws.incoming.listen(_handleIncoming);
    _running = true;
  }

  Future<void> _handleLocalCopy(ClipboardChange change) async {
    await shareText(change.text);
  }

  // Manual push entrypoint — used by the ACTION_SEND share handler and the
  // home-screen widget "send clipboard" button. Skips the ClipboardService
  // dedup because the caller is providing content explicitly.
  Future<void> shareText(String text) async {
    if (text.isEmpty) return;
    final isUrl = text.startsWith('http://') || text.startsWith('https://');
    final type = isUrl ? ClipboardItemType.url : ClipboardItemType.text;
    debugPrint('[sync] pushing text to peers (${type.name}, connected=${ws.isConnected})');
    ws.pushText(type: type, plaintext: text);
    final item = ClipboardItem(
      id: _uuid.v4(),
      userId: '',
      deviceId: '',
      type: type,
      content: encryption.encrypt(text),
      timestamp: DateTime.now().millisecondsSinceEpoch,
    );
    await storage.addToHistory(item);
  }

  // Upload an image via the encrypted blob endpoint, then notify peers with a
  // fileUrl reference. Used for ACTION_SEND image/* payloads.
  Future<void> shareImage({
    required Uint8List bytes,
    required String filename,
    required String mimeType,
  }) async {
    debugPrint('[sync] uploading shared image ${bytes.length} bytes ($mimeType)');
    final result = await upload.uploadEncryptedBytes(
      bytes: bytes,
      filename: filename,
      mimeType: mimeType,
    );
    ws.pushFile(
      type: ClipboardItemType.image,
      fileUrl: result.fileUrl,
      fileSize: result.fileSize,
      mimeType: result.mimeType,
      fileKey: result.fileKey,
    );
    final item = ClipboardItem(
      id: _uuid.v4(),
      userId: '',
      deviceId: '',
      type: ClipboardItemType.image,
      fileUrl: result.fileUrl,
      fileKey: result.fileKey,
      fileSize: result.fileSize,
      mimeType: result.mimeType,
      timestamp: DateTime.now().millisecondsSinceEpoch,
    );
    await storage.addToHistory(item);
  }

  Future<void> _handleIncoming(ClipboardItem item) async {
    debugPrint('[sync] received peer item type=${item.type.name} contentLen=${item.content?.length ?? 0} fp=${encryption.keyFingerprint()}');
    try {
      await storage.addToHistory(item);
    } catch (e) {
      debugPrint('[sync] history save failed: $e');
    }
    try {
      if (item.type == ClipboardItemType.text ||
          item.type == ClipboardItemType.url) {
        if (item.content != null) {
          final plaintext = encryption.decrypt(item.content!);
          debugPrint('[sync] decrypt OK (${plaintext.length} chars)');
          await clipboard.applyToClipboard(plaintext);
        }
      } else if (item.fileUrl != null) {
        await upload.downloadAndDecrypt(item.fileUrl!);
      }
    } catch (e, st) {
      debugPrint('[sync] receive apply failed: $e');
      debugPrint('[sync] content preview: ${item.content?.substring(0, item.content!.length.clamp(0, 80))}');
      debugPrint('[sync] stack: $st');
    }
  }

  void stop() {
    _incomingSub?.cancel();
    _incomingSub = null;
    clipboard.stop();
    ws.disconnect();
    background.stop();
    _running = false;
    _currentToken = null;
  }
}

final syncServiceProvider = Provider<SyncService>((ref) {
  return SyncService(
    ws: ref.watch(websocketServiceProvider),
    clipboard: ref.watch(clipboardServiceProvider),
    storage: ref.watch(storageServiceProvider),
    encryption: ref.watch(encryptionServiceProvider),
    upload: ref.watch(uploadServiceProvider),
    background: ref.watch(backgroundServiceProvider),
  );
});
