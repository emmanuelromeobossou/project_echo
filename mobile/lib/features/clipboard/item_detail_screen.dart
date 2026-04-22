import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/storage_service.dart';
import '../../l10n/app_localizations.dart';

class ItemDetailScreen extends ConsumerWidget {
  const ItemDetailScreen({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storage = ref.watch(storageServiceProvider);
    final l10n = context.l10n;
    final item = storage.getHistory().firstWhere(
          (e) => e.id == id,
          orElse: () => throw StateError('Item not found'),
        );

    return Scaffold(
      appBar: AppBar(
        title: Text(item.type.name),
        actions: [
          if (item.content != null)
            IconButton(
              icon: const Icon(Icons.copy),
              onPressed: () {
                Clipboard.setData(ClipboardData(text: item.content!));
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(l10n.t('history.copied'))),
                );
              },
            ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: SelectableText(item.content ?? item.fileUrl ?? ''),
      ),
    );
  }
}
