import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;

import '../models/clipboard_item.dart';
import 'encryption_service.dart';

class WebSocketService {
  final EncryptionService _encryption;
  IO.Socket? _socket;

  final _incoming = StreamController<ClipboardItem>.broadcast();
  Stream<ClipboardItem> get incoming => _incoming.stream;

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

    _socket!.onConnect((_) => debugPrint('[ws] connected'));
    _socket!.onDisconnect((_) => debugPrint('[ws] disconnected'));
    _socket!.onConnectError((err) => debugPrint('[ws] error: $err'));

    _socket!.on('clipboard:receive', (data) {
      try {
        final item = ClipboardItem.fromJson(Map<String, dynamic>.from(data as Map));
        _incoming.add(item);
      } catch (e) {
        debugPrint('[ws] parse error: $e');
      }
    });
  }

  void pushText({
    required ClipboardItemType type,
    required String plaintext,
    Map<String, dynamic> metadata = const {},
  }) {
    final socket = _socket;
    if (socket == null || !socket.connected) return;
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
    if (socket == null || !socket.connected) return;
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
    _socket?.dispose();
    _socket = null;
  }

  void dispose() {
    disconnect();
    _incoming.close();
  }
}

final websocketServiceProvider = Provider<WebSocketService>((ref) {
  final enc = ref.watch(encryptionServiceProvider);
  final service = WebSocketService(enc);
  ref.onDispose(service.dispose);
  return service;
});
