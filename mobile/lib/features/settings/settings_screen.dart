import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/app_localizations.dart';
import '../../l10n/locale_provider.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _syncEnabled = true;
  bool _autoCopy = true;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final currentLocale = ref.watch(localeControllerProvider);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.t('settings.title'))),
      body: ListView(
        children: [
          SwitchListTile(
            title: Text(l10n.t('settings.syncTitle')),
            subtitle: Text(l10n.t('settings.syncSubtitle')),
            value: _syncEnabled,
            onChanged: (v) => setState(() => _syncEnabled = v),
          ),
          SwitchListTile(
            title: Text(l10n.t('settings.autoCopyTitle')),
            subtitle: Text(l10n.t('settings.autoCopySubtitle')),
            value: _autoCopy,
            onChanged: (v) => setState(() => _autoCopy = v),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.language),
            title: Text(l10n.t('settings.languageTitle')),
            subtitle: Text(l10n.t('settings.languageSubtitle')),
            trailing: DropdownButton<String?>(
              value: currentLocale?.languageCode,
              onChanged: (value) {
                ref.read(localeControllerProvider.notifier).setLocale(
                      value == null ? null : Locale(value),
                    );
              },
              items: [
                DropdownMenuItem<String?>(
                  value: null,
                  child: Text(l10n.t('settings.languageSystem')),
                ),
                DropdownMenuItem<String?>(
                  value: 'fr',
                  child: Text(l10n.t('lang.fr')),
                ),
                DropdownMenuItem<String?>(
                  value: 'en',
                  child: Text(l10n.t('lang.en')),
                ),
              ],
            ),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.lock_outline),
            title: Text(l10n.t('settings.encryptionTitle')),
            subtitle: const Text('AES-256-GCM'),
          ),
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: Text(l10n.t('settings.versionTitle')),
            subtitle: const Text('1.0.0+1'),
          ),
        ],
      ),
    );
  }
}
