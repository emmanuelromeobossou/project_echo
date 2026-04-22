import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/storage_service.dart';
import '../../l10n/app_localizations.dart';
import '../../models/clipboard_item.dart';

class HistoryScreen extends ConsumerWidget {
  const HistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storage = ref.watch(storageServiceProvider);
    final items = storage.getHistory();
    final l10n = context.l10n;

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.t('history.title')),
        actions: [
          IconButton(
            icon: const Icon(Icons.devices_other),
            onPressed: () => context.push('/devices'),
          ),
          IconButton(
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => context.push('/settings'),
          ),
        ],
      ),
      body: items.isEmpty
          ? const _EmptyState()
          : ListView.separated(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: items.length,
              separatorBuilder: (_, __) => const Divider(height: 1),
              itemBuilder: (_, i) => _ClipboardTile(item: items[i]),
            ),
    );
  }
}

class _ClipboardTile extends StatelessWidget {
  const _ClipboardTile({required this.item});
  final ClipboardItem item;

  IconData get _icon {
    switch (item.type) {
      case ClipboardItemType.image:
        return Icons.image_outlined;
      case ClipboardItemType.url:
        return Icons.link;
      case ClipboardItemType.audio:
        return Icons.graphic_eq;
      case ClipboardItemType.video:
        return Icons.videocam_outlined;
      case ClipboardItemType.file:
        return Icons.insert_drive_file_outlined;
      case ClipboardItemType.text:
        return Icons.text_fields;
    }
  }

  String _previewLabel(ClipboardItem item) {
    if (item.content != null && item.content!.isNotEmpty) return item.content!;
    if (item.fileUrl != null) {
      final size = item.fileSize;
      final label = item.type.name;
      return size != null ? '$label · ${(size / 1024).toStringAsFixed(1)} KB' : label;
    }
    return item.type.name;
  }

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(_icon),
      title: Text(
        _previewLabel(item),
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
      ),
      subtitle: Text(
        DateTime.fromMillisecondsSinceEpoch(item.timestamp).toLocal().toString(),
        style: Theme.of(context).textTheme.bodySmall,
      ),
      onTap: () => context.push('/item/${item.id}'),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.content_copy, size: 64, color: Theme.of(context).colorScheme.primary),
            const SizedBox(height: 16),
            Text(
              l10n.t('history.emptyTitle'),
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              l10n.t('history.emptyBody'),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
