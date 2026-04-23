import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/device_service.dart';
import '../../l10n/app_localizations.dart';

class DevicesScreen extends ConsumerWidget {
  const DevicesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = context.l10n;
    final devices = ref.watch(devicesProvider);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.t('devices.title'))),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(devicesProvider.future),
        child: devices.when(
          loading: () => const _LoadingList(),
          error: (_, __) => _ErrorView(
            message: l10n.t('devices.loadError'),
            onRetry: () => ref.invalidate(devicesProvider),
          ),
          data: (list) {
            if (list.isEmpty) {
              return _EmptyView(message: l10n.t('devices.empty'));
            }
            // Pin the current device to the top for consistent layout.
            final sorted = [...list]..sort(
              (a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0),
            );
            return ListView.builder(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: sorted.length,
              itemBuilder: (ctx, i) => _DeviceTile(device: sorted[i]),
            );
          },
        ),
      ),
    );
  }
}

class _DeviceTile extends StatelessWidget {
  const _DeviceTile({required this.device});

  final Device device;

  IconData get _icon {
    final type = device.type;
    final osLower = (device.os ?? '').toLowerCase();
    if (type == 'ios') return Icons.phone_iphone;
    if (type == 'android') return Icons.phone_android;
    if (osLower.contains('darwin') || osLower.contains('mac')) {
      return Icons.laptop_mac;
    }
    if (osLower.contains('windows')) return Icons.desktop_windows;
    if (osLower.contains('linux')) return Icons.computer;
    return Icons.devices_other;
  }

  String _lastSeenLabel(AppLocalizations l10n) {
    final seen = device.lastSeen;
    if (seen == null) return l10n.t('devices.lastSeenNever');
    final delta = DateTime.now().difference(seen);
    if (delta.inSeconds < 60) return l10n.t('devices.lastSeenJustNow');
    if (delta.inMinutes < 60) {
      return l10n.t('devices.lastSeenMinutes', {'n': delta.inMinutes});
    }
    if (delta.inHours < 24) {
      return l10n.t('devices.lastSeenHours', {'n': delta.inHours});
    }
    return l10n.t('devices.lastSeenDays', {'n': delta.inDays});
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final online = device.online;
    final subtitleParts = <String>[
      online ? l10n.t('devices.online') : _lastSeenLabel(l10n),
      if (device.os != null && device.os!.isNotEmpty) device.os!,
    ];
    return ListTile(
      leading: Icon(_icon),
      title: Row(
        children: [
          Flexible(child: Text(device.name, overflow: TextOverflow.ellipsis)),
          if (device.current) ...[
            const SizedBox(width: 8),
            _Chip(label: l10n.t('devices.thisDevice')),
          ],
        ],
      ),
      subtitle: Text(subtitleParts.join(' · ')),
      trailing: Icon(
        Icons.circle,
        size: 12,
        color: online ? Colors.green : Colors.grey,
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({required this.label});
  final String label;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: scheme.primaryContainer,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          color: scheme.onPrimaryContainer,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }
}

class _LoadingList extends StatelessWidget {
  const _LoadingList();
  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: const [
        SizedBox(height: 120),
        Center(child: CircularProgressIndicator()),
      ],
    );
  }
}

class _EmptyView extends StatelessWidget {
  const _EmptyView({required this.message});
  final String message;
  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        const SizedBox(height: 120),
        Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Text(message, textAlign: TextAlign.center),
          ),
        ),
      ],
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;
  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        const SizedBox(height: 120),
        Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(
              children: [
                Text(message, textAlign: TextAlign.center),
                const SizedBox(height: 12),
                TextButton(onPressed: onRetry, child: const Text('Retry')),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
