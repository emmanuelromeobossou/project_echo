import 'dart:io' show Platform;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Thin wrapper around the Android foreground service in
// ClipboardBackgroundService.kt. Its role:
//   1. start()/stop() — show or hide the "Echo synchronisation active"
//      notification and keep the process alive when backgrounded, so the
//      WebSocket can continue to receive peer pushes.
//   2. Bridge the native OnPrimaryClipChangedListener back into Dart. When
//      focus returns to Echo, Android fires the listener immediately and we
//      route the new text through the same handler used by the Dart polling
//      timer — duplicates are dedup'd inside ClipboardService.
//
// Platform limits you need to know:
//   * Android 10+ blocks background clipboard reads for third-party apps.
//     The OS enforces this regardless of foreground service status, so this
//     service cannot capture copies made in other apps while Echo is hidden.
//   * iOS provides no equivalent. startService is a no-op there.
class BackgroundService {
  static const _channel = MethodChannel('io.echo.echo/background');

  void Function(String text)? _onClipboardText;
  void Function(String text)? _onSharedText;
  bool _running = false;
  // Buffer for `share:text` dispatches that arrive before Dart has registered
  // its handler (cold-start via widget tap). Flushed once setSharedTextHandler
  // is called.
  final List<String> _pendingShares = [];

  BackgroundService() {
    _channel.setMethodCallHandler(_handleNativeCall);
  }

  // Called by sync_service to wire up the explicit share path (home-screen
  // widget). Bypasses the ClipboardService dedup because the widget tap is an
  // explicit user action — we always want to push.
  void setSharedTextHandler(void Function(String text) handler) {
    _onSharedText = handler;
    if (_pendingShares.isNotEmpty) {
      final drained = List<String>.from(_pendingShares);
      _pendingShares.clear();
      for (final text in drained) {
        debugPrint('[bg] flushing buffered widget share (${text.length} chars)');
        handler(text);
      }
    }
  }

  Future<void> _handleNativeCall(MethodCall call) async {
    if (call.method == 'clipboard:change') {
      final args = call.arguments;
      final text = args is Map ? args['text'] as String? : null;
      if (text != null && text.isNotEmpty) {
        debugPrint('[bg] native clip listener fired (${text.length} chars)');
        _onClipboardText?.call(text);
      }
    } else if (call.method == 'share:text') {
      final args = call.arguments;
      final text = args is Map ? args['text'] as String? : null;
      if (text != null && text.isNotEmpty) {
        debugPrint('[bg] widget share text (${text.length} chars)');
        final handler = _onSharedText;
        if (handler != null) {
          handler(text);
        } else {
          debugPrint('[bg] no share handler yet — buffering');
          _pendingShares.add(text);
        }
      }
    }
  }

  Future<void> start({required void Function(String text) onClipboardText}) async {
    _onClipboardText = onClipboardText;
    if (!Platform.isAndroid) {
      debugPrint('[bg] start skipped: foreground service is Android-only');
      return;
    }
    if (_running) return;
    // Flip the intent flag synchronously so a fire-and-forget stop() + start()
    // pair from sync_service doesn't race: if start() arrives while stop() is
    // still awaiting its invokeMethod, we still want start() to proceed rather
    // than early-return on a stale `_running == true`.
    _running = true;
    try {
      await _channel.invokeMethod('start');
      debugPrint('[bg] foreground service started');
    } catch (e) {
      _running = false;
      debugPrint('[bg] start failed: $e');
    }
  }

  Future<void> stop() async {
    _onClipboardText = null;
    if (!Platform.isAndroid) return;
    if (!_running) return;
    _running = false;
    try {
      await _channel.invokeMethod('stop');
      debugPrint('[bg] foreground service stopped');
    } catch (e) {
      debugPrint('[bg] stop failed: $e');
    }
  }
}

final backgroundServiceProvider = Provider<BackgroundService>((ref) {
  return BackgroundService();
});
