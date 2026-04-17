import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'app_localizations.dart';

const _boxName = 'settings';
const _key = 'locale';

class LocaleController extends StateNotifier<Locale?> {
  LocaleController() : super(_load());

  static Locale? _load() {
    final box = Hive.box(_boxName);
    final code = box.get(_key) as String?;
    if (code == null) return null;
    if (!AppLocalizations.supportedLocales
        .any((l) => l.languageCode == code)) {
      return null;
    }
    return Locale(code);
  }

  Future<void> setLocale(Locale? locale) async {
    final box = Hive.box(_boxName);
    if (locale == null) {
      await box.delete(_key);
    } else {
      await box.put(_key, locale.languageCode);
    }
    state = locale;
  }
}

final localeControllerProvider =
    StateNotifierProvider<LocaleController, Locale?>(
  (ref) => LocaleController(),
);
