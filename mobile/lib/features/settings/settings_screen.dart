import 'package:flutter/material.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _syncEnabled = true;
  bool _autoCopy = true;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Paramètres')),
      body: ListView(
        children: [
          SwitchListTile(
            title: const Text('Synchronisation'),
            subtitle: const Text('Activer la sync temps réel'),
            value: _syncEnabled,
            onChanged: (v) => setState(() => _syncEnabled = v),
          ),
          SwitchListTile(
            title: const Text('Copie automatique'),
            subtitle: const Text('Appliquer au presse-papiers système'),
            value: _autoCopy,
            onChanged: (v) => setState(() => _autoCopy = v),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.lock_outline),
            title: const Text('Chiffrement'),
            subtitle: const Text('AES-256-GCM'),
          ),
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: const Text('Version'),
            subtitle: const Text('1.0.0+1'),
          ),
        ],
      ),
    );
  }
}
