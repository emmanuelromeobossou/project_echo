import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

import '../models/clipboard_item.dart';

class StorageService {
  final Box _historyBox = Hive.box('clipboard_history');
  final Box _settingsBox = Hive.box('settings');

  static const int maxHistory = 200;

  ValueListenable<Box> historyListenable() => _historyBox.listenable();

  Future<void> addToHistory(ClipboardItem item) async {
    await _historyBox.put(item.id, item.toJson());
    if (_historyBox.length > maxHistory) {
      final keys = _historyBox.keys.toList();
      await _historyBox.delete(keys.first);
    }
  }

  List<ClipboardItem> getHistory() {
    return _historyBox.values
        .map((e) => ClipboardItem.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList()
      ..sort((a, b) => b.timestamp.compareTo(a.timestamp));
  }

  Future<void> removeFromHistory(String id) => _historyBox.delete(id);

  Future<void> clearHistory() => _historyBox.clear();

  T? getSetting<T>(String key) => _settingsBox.get(key) as T?;
  Future<void> setSetting(String key, dynamic value) => _settingsBox.put(key, value);
}

final storageServiceProvider = Provider<StorageService>((ref) => StorageService());
