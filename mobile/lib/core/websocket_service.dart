import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;

import '../models/clipboard_item.dart';
import 'encryption_service.dart';

class WebSocketService {
  final EncryptionService _encryption;
  IO.Socket? _socket;
  Timer? _stateTimer;

  final _incoming = StreamController<ClipboardItem>.broadcast();
  Stream<ClipboardItem> get incoming => _incoming.stream;

  // Exposed to the UI so a status banner can show "Connected" / "Offline" and
  // auto-update when the socket flaps, without every listener polling
  // isConnected on a timer.
  final ValueNotifier<bool> connected = ValueNotifier<bool>(false);

  WebSocketService(this._encryption);

  bool get isConnected => _socket?.connected ?? false;

  void connect({required String url, required String token}) {
    // Tear down any prior connection so a new token doesn't end up racing
    // against the previous socket (e.g. after magic-code login).
    _socket?.dispose();
    _socket = IO.io(
      url,
      IO.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .enableAutoConnect()
          .enableReconnection()
          .setReconnectionDelay(1000)
          .build(),
    );

    _socket!.onConnect((_) {
      debugPrint('[ws] connected');
      connected.value = true;
    });
    _socket!.onDisconnect((_) {
      debugPrint('[ws] disconnected');
      connected.value = false;
    });
    _socket!.onConnectError((err) {
      debugPrint('[ws] error: $err');
      connected.value = false;
    });
    _socket!.onReconnect((_) {
      debugPrint('[ws] reconnected');
      connected.value = true;
    });

    _socket!.on('clipboard:receive', (data) {
      try {
        final item = ClipboardItem.fromJson(Map<String, dynamic>.from(data as Map));
        _incoming.add(item);
      } catch (e) {
        debugPrint('[ws] parse error: $e');
      }
    });

    // Belt-and-suspenders state reconciler. The socket.io client's connect /
    // reconnect callbacks have race conditions we've observed in practice
    // (banner stuck on "Offline — reconnecting…" even after the socket is
    // live). Polling the authoritative `_socket.connected` once a second
    // guarantees the UI notifier eventually reflects truth.
    _stateTimer?.cancel();
    _stateTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      final actual = _socket?.connected ?? false;
      if (connected.value != actual) connected.value = actual;
    });
  }

  void pushText({
    required ClipboardItemType type,
    required String plaintext,
    Map<String, dynamic> metadata = const {},
  }) {
    final socket = _socket;
    if (socket == null) {
      debugPrint('[ws] pushText dropped: no socket');
      return;
    }
    // Don't gate on socket.connected — socket.io's client buffers outgoing
    // events while reconnecting and flushes them on the next connect. Dropping
    // here was losing copies made right after a background/foreground cycle.
    if (!socket.connected) {
      debugPrint('[ws] pushText buffering (socket disconnected, will flush on reconnect)');
    }
    socket.emit('clipboard:push', {
      'type': type.name,
      'content': _encryption.encrypt(plaintext),
      'metadata': metadata,
    });
  }

  void pushFile({
    required ClipboardItemType type,
    required String fileUrl,
    required int fileSize,
    required String mimeType,
    String? fileKey,
    Map<String, dynamic> metadata = const {},
  }) {
    final socket = _socket;
    if (socket == null) {
      debugPrint('[ws] pushFile dropped: no socket');
      return;
    }
    socket.emit('clipboard:push', {
      'type': type.name,
      'fileUrl': fileUrl,
      if (fileKey != null) 'fileKey': fileKey,
      'fileSize': fileSize,
      'mimeType': mimeType,
      'metadata': metadata,
    });
  }

  void sendHeartbeat() => _socket?.emit('device:heartbeat');

  void disconnect() {
    _stateTimer?.cancel();
    _stateTimer = null;
    _socket?.dispose();
    _socket = null;
    connected.value = false;
  }

  void dispose() {
    disconnect();
    _incoming.close();
    connected.dispose();
  }
}

final websocketServiceProvider = Provider<WebSocketService>((ref) {
  final enc = ref.watch(encryptionServiceProvider);
  final service = WebSocketService(enc);
  ref.onDispose(service.dispose);
  return service;
});
