import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/encryption_service.dart';
import '../../core/storage_service.dart';
import '../../core/upload_service.dart';
import '../../l10n/app_localizations.dart';
import '../../models/clipboard_item.dart';

class ItemDetailScreen extends ConsumerWidget {
  const ItemDetailScreen({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storage = ref.watch(storageServiceProvider);
    final encryption = ref.watch(encryptionServiceProvider);
    final l10n = context.l10n;
    final item = storage.getHistory().firstWhere(
          (e) => e.id == id,
          orElse: () => throw StateError('Item not found'),
        );

    final isImage =
        item.type == ClipboardItemType.image && item.fileUrl != null;

    String? plaintext;
    if (!isImage && item.content != null && item.content!.isNotEmpty) {
      try {
        plaintext = encryption.decrypt(item.content!);
      } catch (_) {
        plaintext = null;
      }
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(item.type.name),
        actions: [
          if (plaintext != null)
            IconButton(
              icon: const Icon(Icons.copy),
              onPressed: () {
                Clipboard.setData(ClipboardData(text: plaintext!));
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(l10n.t('history.copied'))),
                );
              },
            ),
        ],
      ),
      body: isImage
          ? _ImageBody(fileUrl: item.fileUrl!)
          : Padding(
              padding: const EdgeInsets.all(16),
              child: SelectableText(plaintext ?? '(chiffré)'),
            ),
    );
  }
}

class _ImageBody extends ConsumerWidget {
  const _ImageBody({required this.fileUrl});
  final String fileUrl;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bytes = ref.watch(decryptedBytesProvider(fileUrl));
    return bytes.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (err, _) => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text('(chiffré) $err', textAlign: TextAlign.center),
        ),
      ),
      data: (data) => InteractiveViewer(
        child: Center(
          child: Image.memory(data, fit: BoxFit.contain),
        ),
      ),
    );
  }
}
