import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/clipboard_item.dart';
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

  bool _running = false;
  String? _currentToken;
  StreamSubscription<ClipboardItem>? _incomingSub;

  SyncService({
    required this.ws,
    required this.clipboard,
    required this.storage,
    required this.encryption,
    required this.upload,
  });

  void start({required String wsUrl, required String token}) {
    // Idempotent: if we're already running on the same token, no-op. When the
    // token changes (e.g. fresh magic-code login) we must tear the old socket
    // down so we don't sit authenticated as the previous user.
    if (_running && _currentToken == token) return;
    if (_running) stop();

    _currentToken = token;
    ws.connect(url: wsUrl, token: token);
    clipboard.startWatching();

    _incomingSub = ws.incoming.listen(_handleIncoming);
    _running = true;
  }

  Future<void> _handleIncoming(ClipboardItem item) async {
    try {
      if (item.type == ClipboardItemType.text ||
          item.type == ClipboardItemType.url) {
        if (item.content != null) {
          final plaintext = encryption.decrypt(item.content!);
          await clipboard.applyToClipboard(plaintext);
        }
      } else if (item.fileUrl != null) {
        // Binary payload — fetch, decrypt and leave it in local history so
        // the user can preview it in-app. The OS clipboard doesn't take
        // images through the vanilla Flutter API, so we skip writing.
        await upload.downloadAndDecrypt(item.fileUrl!);
      }
      await storage.addToHistory(item);
    } catch (e) {
      debugPrint('[sync] receive failed: $e');
    }
  }

  void stop() {
    _incomingSub?.cancel();
    _incomingSub = null;
    clipboard.stop();
    ws.disconnect();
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
  );
});
