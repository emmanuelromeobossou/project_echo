import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/clipboard_item.dart';
import 'websocket_service.dart';

class ClipboardService {
  final WebSocketService _ws;
  String? _lastText;
  Timer? _pollTimer;

  ClipboardService(this._ws);

  void startWatching() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(milliseconds: 500), (_) => _check());
  }

  Future<void> _check() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    final text = data?.text;
    if (text == null || text.isEmpty || text == _lastText) return;
    _lastText = text;
    _ws.pushClipboard(
      type: _isUrl(text) ? ClipboardItemType.url : ClipboardItemType.text,
      plaintext: text,
    );
  }

  Future<void> applyToClipboard(String text) async {
    _lastText = text;
    await Clipboard.setData(ClipboardData(text: text));
  }

  bool _isUrl(String text) =>
      text.startsWith('http://') || text.startsWith('https://');

  void stop() {
    _pollTimer?.cancel();
    _pollTimer = null;
  }
}

final clipboardServiceProvider = Provider<ClipboardService>((ref) {
  final ws = ref.watch(websocketServiceProvider);
  final service = ClipboardService(ws);
  ref.onDispose(service.stop);
  return service;
});
