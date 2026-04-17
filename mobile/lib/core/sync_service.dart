import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'clipboard_service.dart';
import 'encryption_service.dart';
import 'storage_service.dart';
import 'websocket_service.dart';

class SyncService {
  final WebSocketService ws;
  final ClipboardService clipboard;
  final StorageService storage;
  final EncryptionService encryption;

  SyncService({
    required this.ws,
    required this.clipboard,
    required this.storage,
    required this.encryption,
  });

  void start({required String wsUrl, required String token}) {
    ws.connect(url: wsUrl, token: token);
    clipboard.startWatching();

    ws.incoming.listen((item) async {
      try {
        final plaintext = encryption.decrypt(item.content);
        await clipboard.applyToClipboard(plaintext);
        await storage.addToHistory(item);
      } catch (_) {
        // élément impossible à déchiffrer — probablement clé différente
      }
    });
  }

  void stop() {
    clipboard.stop();
    ws.disconnect();
  }
}

final syncServiceProvider = Provider<SyncService>((ref) {
  return SyncService(
    ws: ref.watch(websocketServiceProvider),
    clipboard: ref.watch(clipboardServiceProvider),
    storage: ref.watch(storageServiceProvider),
    encryption: ref.watch(encryptionServiceProvider),
  );
});
