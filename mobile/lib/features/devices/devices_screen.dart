import 'package:flutter/material.dart';

import '../../l10n/app_localizations.dart';

class DevicesScreen extends StatelessWidget {
  const DevicesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.t('devices.title'))),
      body: ListView(
        children: [
          ListTile(
            leading: const Icon(Icons.laptop_mac),
            title: const Text('MacBook Pro'),
            subtitle: Text(l10n.t('devices.active', {'n': 2})),
            trailing: const Icon(Icons.circle, color: Colors.green, size: 12),
          ),
          ListTile(
            leading: const Icon(Icons.phone_iphone),
            title: const Text('iPhone 14 Pro'),
            subtitle: Text(l10n.t('devices.connected')),
            trailing: const Icon(Icons.circle, color: Colors.green, size: 12),
          ),
          ListTile(
            leading: const Icon(Icons.desktop_windows),
            title: const Text('Windows Desktop'),
            subtitle: Text(l10n.t('devices.offline')),
            trailing: const Icon(Icons.circle, color: Colors.grey, size: 12),
          ),
        ],
      ),
    );
  }
}
