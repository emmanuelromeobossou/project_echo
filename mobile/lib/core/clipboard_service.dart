import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class ClipboardChange {
  ClipboardChange({required this.text, required this.isUrl});
  final String text;
  final bool isUrl;
}

class ClipboardService {
  String? _lastText;
  Timer? _pollTimer;
  void Function(ClipboardChange change)? _onChange;

  String? get lastAppliedText => _lastText;

  void startWatching(void Function(ClipboardChange change) onChange) {
    _onChange = onChange;
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(
      const Duration(milliseconds: 500),
      (_) => _check(),
    );
  }

  Future<void> _check() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    final text = data?.text;
    if (text == null || text.isEmpty || text == _lastText) return;
    _lastText = text;
    debugPrint('[clipboard] local change detected (${text.length} chars)');
    _onChange?.call(ClipboardChange(text: text, isUrl: _isUrl(text)));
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
    _onChange = null;
  }
}

final clipboardServiceProvider = Provider<ClipboardService>((ref) {
  final service = ClipboardService();
  ref.onDispose(service.stop);
  return service;
});
