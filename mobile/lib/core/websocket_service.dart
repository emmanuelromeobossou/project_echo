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

  void connect({required String url, required String token}) {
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

  void pushClipboard({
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

  void sendHeartbeat() => _socket?.emit('device:heartbeat');

  void disconnect() {
    _socket?.disconnect();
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
