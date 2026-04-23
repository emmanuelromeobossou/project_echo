import 'dart:io' show Platform;

import 'package:device_info_plus/device_info_plus.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'auth_service.dart';

// Mirrors the row shape returned by GET /api/devices, plus a derived `current`
// flag so the UI can badge the local device.
class Device {
  Device({
    required this.id,
    required this.name,
    required this.type,
    required this.os,
    required this.lastSeen,
    required this.isTrusted,
    required this.current,
  });

  final String id;
  final String name;
  final String type;
  final String? os;
  final DateTime? lastSeen;
  final bool isTrusted;
  final bool current;

  // 90s heartbeat window — matches the cadence the sync service uses to ping
  // the backend. Anything staler is shown offline.
  bool get online {
    final seen = lastSeen;
    if (seen == null) return false;
    return DateTime.now().difference(seen).inSeconds < 90;
  }
}

class DeviceService {
  DeviceService({required AuthService auth, Dio? dio})
      : _auth = auth,
        _dio = dio ?? Dio();

  final AuthService _auth;
  final Dio _dio;

  // Used to match the current device in the response by (name, type). The
  // backend doesn't expose device_fingerprint on GET /api/devices, so we
  // re-derive what we sent at auth/verify-code time.
  Future<({String name, String type})> _currentIdentity() async {
    final plugin = DeviceInfoPlugin();
    String name = 'Echo device';
    String type = 'android';
    try {
      if (Platform.isAndroid) {
        final info = await plugin.androidInfo;
        name = info.model.isNotEmpty ? info.model : 'Android';
        type = 'android';
      } else if (Platform.isIOS) {
        final info = await plugin.iosInfo;
        name = info.name;
        type = 'ios';
      }
    } catch (_) {}
    return (name: name, type: type);
  }

  Future<List<Device>> fetchDevices() async {
    final token = await _auth.readToken();
    if (token == null || token.isEmpty) {
      throw StateError('no_token');
    }
    final identity = await _currentIdentity();
    final res = await _dio.get(
      '${AuthService.baseUrl}/api/devices',
      options: Options(
        headers: {'Authorization': 'Bearer $token'},
        validateStatus: (_) => true,
      ),
    );
    if (res.statusCode == null ||
        res.statusCode! < 200 ||
        res.statusCode! >= 300 ||
        res.data is! List) {
      debugPrint('[devices] fetch failed: ${res.statusCode}');
      throw StateError('devices_fetch_failed_${res.statusCode}');
    }
    final rows = (res.data as List).cast<Map>();
    return rows.map((raw) {
      final row = Map<String, dynamic>.from(raw);
      final name = row['name'] as String? ?? '';
      final type = row['type'] as String? ?? '';
      final lastSeenRaw = row['last_seen'] as String?;
      return Device(
        id: row['id'] as String,
        name: name,
        type: type,
        os: row['os'] as String?,
        lastSeen: lastSeenRaw != null ? DateTime.tryParse(lastSeenRaw) : null,
        isTrusted: row['is_trusted'] == true,
        current: name == identity.name && type == identity.type,
      );
    }).toList();
  }
}

final deviceServiceProvider = Provider<DeviceService>((ref) {
  return DeviceService(auth: ref.watch(authServiceProvider));
});

final devicesProvider = FutureProvider.autoDispose<List<Device>>((ref) async {
  return ref.watch(deviceServiceProvider).fetchDevices();
});
