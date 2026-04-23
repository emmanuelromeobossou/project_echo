import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/encryption_service.dart';
import '../../core/storage_service.dart';
import '../../core/upload_service.dart';
import '../../core/websocket_service.dart';
import '../../l10n/app_localizations.dart';
import '../../models/clipboard_item.dart';

// UI-only filter categories — they're translated into sets of
// ClipboardItemType below.
enum HistoryFilter { all, text, image, file }

final _historyFilterProvider =
    StateProvider<HistoryFilter>((ref) => HistoryFilter.all);
final _historyQueryProvider = StateProvider<String>((ref) => '');

class HistoryScreen extends ConsumerWidget {
  const HistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final storage = ref.watch(storageServiceProvider);
    final encryption = ref.watch(encryptionServiceProvider);
    final ws = ref.watch(websocketServiceProvider);
    final filter = ref.watch(_historyFilterProvider);
    final query = ref.watch(_historyQueryProvider);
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
      body: Column(
        children: [
          _ConnectionBanner(connected: ws.connected),
          _FilterBar(filter: filter),
          _SearchField(query: query),
          Expanded(
            child: ValueListenableBuilder(
              valueListenable: storage.historyListenable(),
              builder: (context, _, __) {
                final all = storage.getHistory();
                final visible = _applyFilters(all, filter, query, encryption);
                if (all.isEmpty) return const _EmptyState();
                if (visible.isEmpty) {
                  return _NoMatchState(onClear: () {
                    ref.read(_historyFilterProvider.notifier).state =
                        HistoryFilter.all;
                    ref.read(_historyQueryProvider.notifier).state = '';
                  });
                }
                return ListView.separated(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  itemCount: visible.length,
                  separatorBuilder: (_, __) => const Divider(height: 1),
                  itemBuilder: (_, i) => _ClipboardTile(item: visible[i]),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  List<ClipboardItem> _applyFilters(
    List<ClipboardItem> items,
    HistoryFilter filter,
    String query,
    EncryptionService encryption,
  ) {
    bool typeMatch(ClipboardItemType t) {
      switch (filter) {
        case HistoryFilter.all:
          return true;
        case HistoryFilter.text:
          return t == ClipboardItemType.text || t == ClipboardItemType.url;
        case HistoryFilter.image:
          return t == ClipboardItemType.image;
        case HistoryFilter.file:
          return t == ClipboardItemType.file ||
              t == ClipboardItemType.audio ||
              t == ClipboardItemType.video;
      }
    }

    final q = query.trim().toLowerCase();
    return items.where((it) {
      if (!typeMatch(it.type)) return false;
      if (q.isEmpty) return true;
      // Only text-ish items participate in text search; for binary items the
      // filename or mimeType is the best we have.
      if (it.content != null && it.content!.isNotEmpty) {
        try {
          return encryption.decrypt(it.content!).toLowerCase().contains(q);
        } catch (_) {
          return false;
        }
      }
      final haystack = [it.mimeType, it.fileUrl, it.type.name]
          .whereType<String>()
          .join(' ')
          .toLowerCase();
      return haystack.contains(q);
    }).toList();
  }
}

class _FilterBar extends ConsumerWidget {
  const _FilterBar({required this.filter});
  final HistoryFilter filter;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = context.l10n;
    final entries = <(HistoryFilter, String)>[
      (HistoryFilter.all, l10n.t('history.filter.all')),
      (HistoryFilter.text, l10n.t('history.filter.text')),
      (HistoryFilter.image, l10n.t('history.filter.image')),
      (HistoryFilter.file, l10n.t('history.filter.file')),
    ];
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        children: [
          for (final e in entries) ...[
            ChoiceChip(
              label: Text(e.$2),
              selected: filter == e.$1,
              onSelected: (_) => ref
                  .read(_historyFilterProvider.notifier)
                  .state = e.$1,
            ),
            const SizedBox(width: 8),
          ],
        ],
      ),
    );
  }
}

class _SearchField extends ConsumerStatefulWidget {
  const _SearchField({required this.query});
  final String query;

  @override
  ConsumerState<_SearchField> createState() => _SearchFieldState();
}

class _SearchFieldState extends ConsumerState<_SearchField> {
  late final TextEditingController _ctrl =
      TextEditingController(text: widget.query);

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
      child: TextField(
        controller: _ctrl,
        onChanged: (v) =>
            ref.read(_historyQueryProvider.notifier).state = v,
        decoration: InputDecoration(
          prefixIcon: const Icon(Icons.search),
          hintText: l10n.t('history.searchHint'),
          isDense: true,
          suffixIcon: _ctrl.text.isEmpty
              ? null
              : IconButton(
                  icon: const Icon(Icons.close),
                  onPressed: () {
                    _ctrl.clear();
                    ref.read(_historyQueryProvider.notifier).state = '';
                  },
                ),
          border: const OutlineInputBorder(),
        ),
      ),
    );
  }
}

class _ConnectionBanner extends StatelessWidget {
  const _ConnectionBanner({required this.connected});
  final ValueListenable<bool> connected;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return ValueListenableBuilder<bool>(
      valueListenable: connected,
      builder: (context, isConnected, _) {
        final color = isConnected
            ? Colors.green.shade600
            : Theme.of(context).colorScheme.error;
        final label = isConnected
            ? l10n.t('history.connected')
            : l10n.t('history.disconnected');
        return Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          color: color.withValues(alpha: 0.12),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(color: color, shape: BoxShape.circle),
              ),
              const SizedBox(width: 8),
              Text(label, style: TextStyle(color: color, fontSize: 12)),
            ],
          ),
        );
      },
    );
  }
}

class _ClipboardTile extends ConsumerWidget {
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

  String _previewLabel(ClipboardItem item, EncryptionService encryption, AppLocalizations l10n) {
    if (item.type == ClipboardItemType.image) {
      final size = item.fileSize;
      return size != null
          ? '${l10n.t('history.filter.image')} · ${(size / 1024).toStringAsFixed(1)} KB'
          : l10n.t('history.filter.image');
    }
    if (item.content != null && item.content!.isNotEmpty) {
      try {
        return encryption.decrypt(item.content!);
      } catch (_) {
        // Legacy item encrypted under a different key — sentinel instead of
        // the base64 wall.
        return '(chiffré)';
      }
    }
    if (item.fileUrl != null) {
      final size = item.fileSize;
      final label = item.type.name;
      return size != null
          ? '$label · ${(size / 1024).toStringAsFixed(1)} KB'
          : label;
    }
    return item.type.name;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final encryption = ref.watch(encryptionServiceProvider);
    final l10n = context.l10n;
    final leading = item.type == ClipboardItemType.image && item.fileUrl != null
        ? _ImageThumb(fileUrl: item.fileUrl!)
        : Icon(_icon);
    return ListTile(
      leading: SizedBox(width: 44, height: 44, child: Center(child: leading)),
      title: Text(
        _previewLabel(item, encryption, l10n),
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

class _ImageThumb extends ConsumerWidget {
  const _ImageThumb({required this.fileUrl});
  final String fileUrl;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bytes = ref.watch(decryptedBytesProvider(fileUrl));
    return bytes.when(
      loading: () => const SizedBox(
        width: 24,
        height: 24,
        child: CircularProgressIndicator(strokeWidth: 2),
      ),
      error: (_, __) => const Icon(Icons.broken_image_outlined),
      data: (data) => ClipRRect(
        borderRadius: BorderRadius.circular(6),
        child: Image.memory(
          data,
          width: 44,
          height: 44,
          fit: BoxFit.cover,
          gaplessPlayback: true,
        ),
      ),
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

class _NoMatchState extends StatelessWidget {
  const _NoMatchState({required this.onClear});
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.filter_alt_off_outlined, size: 48),
            const SizedBox(height: 12),
            Text(l10n.t('history.noMatch'), textAlign: TextAlign.center),
            const SizedBox(height: 12),
            TextButton(
              onPressed: onClear,
              child: Text(l10n.t('history.clearFilters')),
            ),
          ],
        ),
      ),
    );
  }
}
