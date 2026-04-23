import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:receive_sharing_intent/receive_sharing_intent.dart';

import 'sync_service.dart';

// Handles content shared INTO Echo from other apps via Android's ACTION_SEND
// intent filter (declared in AndroidManifest.xml for text/* and image/*).
// Covers both cold-start shares (app launched by the share sheet) and warm
// shares (app already running in another screen).
//
// Rationale: Android 10+ blocks background clipboard reads for third-party
// apps, so "auto-capture everywhere" is impossible. ACTION_SEND is the
// officially sanctioned way for users to push content from any app into Echo
// with a single tap — no sensitive permission, no Play Store risk.
class ShareIntentService {
  ShareIntentService(this._ref);
  final Ref _ref;
  StreamSubscription<List<SharedMediaFile>>? _sub;
  bool _initialConsumed = false;

  Future<void> init() async {
    try {
      if (!_initialConsumed) {
        _initialConsumed = true;
        final initial =
            await ReceiveSharingIntent.instance.getInitialMedia();
        if (initial.isNotEmpty) {
          await _handle(initial);
        }
        ReceiveSharingIntent.instance.reset();
      }
      _sub ??=
          ReceiveSharingIntent.instance.getMediaStream().listen(_handle);
    } catch (e) {
      debugPrint('[share] init failed: $e');
    }
  }

  Future<void> _handle(List<SharedMediaFile> items) async {
    final sync = _ref.read(syncServiceProvider);
    for (final item in items) {
      try {
        switch (item.type) {
          case SharedMediaType.text:
          case SharedMediaType.url:
            final text = item.path;
            if (text.isNotEmpty) {
              debugPrint('[share] received text (${text.length} chars)');
              await sync.shareText(text);
            }
            break;
          case SharedMediaType.image:
          case SharedMediaType.video:
          case SharedMediaType.file:
            final file = File(item.path);
            if (!await file.exists()) {
              debugPrint('[share] file missing: ${item.path}');
              break;
            }
            final bytes = await file.readAsBytes();
            final mime = item.mimeType ?? _guessMime(item.path);
            final name = item.path.split(Platform.pathSeparator).last;
            debugPrint('[share] received ${item.type.name} '
                '(${bytes.length} bytes, $mime)');
            await sync.shareImage(
              bytes: bytes,
              filename: name,
              mimeType: mime,
            );
            break;
        }
      } catch (e) {
        debugPrint('[share] handle failed: $e');
      }
    }
  }

  String _guessMime(String path) {
    final ext = path.split('.').last.toLowerCase();
    switch (ext) {
      case 'png':
        return 'image/png';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'gif':
        return 'image/gif';
      case 'webp':
        return 'image/webp';
      case 'heic':
        return 'image/heic';
      default:
        return 'application/octet-stream';
    }
  }

  void dispose() {
    _sub?.cancel();
    _sub = null;
  }
}

final shareIntentServiceProvider = Provider<ShareIntentService>((ref) {
  final service = ShareIntentService(ref);
  ref.onDispose(service.dispose);
  return service;
});
