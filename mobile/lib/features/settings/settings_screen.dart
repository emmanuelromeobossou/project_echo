import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/auth_service.dart';
import '../../core/storage_service.dart';
import '../../core/sync_service.dart';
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
          const Divider(),
          ListTile(
            leading: Icon(Icons.logout, color: Theme.of(context).colorScheme.error),
            title: Text(
              l10n.t('settings.signOutTitle'),
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
            subtitle: Text(l10n.t('settings.signOutSubtitle')),
            onTap: _confirmSignOut,
          ),
        ],
      ),
    );
  }

  Future<void> _confirmSignOut() async {
    final l10n = context.l10n;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(l10n.t('settings.signOutConfirmTitle')),
        content: Text(l10n.t('settings.signOutConfirmBody')),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: Text(l10n.t('settings.cancel')),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: Theme.of(dialogContext).colorScheme.error,
            ),
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(l10n.t('settings.signOutConfirmAction')),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;

    ref.read(syncServiceProvider).stop();
    await ref.read(authServiceProvider).clearToken();
    await ref.read(storageServiceProvider).clearHistory();

    if (!mounted) return;
    context.go('/onboarding');
  }
}
