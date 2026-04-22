import 'dart:io' show Platform;

import 'package:device_info_plus/device_info_plus.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';

class AuthResult {
  AuthResult({
    required this.ok,
    this.error,
    this.message,
    this.status,
    this.isNewAccount,
    this.ttlMinutes,
    this.token,
    this.userId,
    this.deviceId,
  });

  final bool ok;
  final String? error;
  final String? message;
  final int? status;
  final bool? isNewAccount;
  final int? ttlMinutes;
  final String? token;
  final String? userId;
  final String? deviceId;
}

class AuthService {
  AuthService({Dio? dio, FlutterSecureStorage? storage})
      : _dio = dio ?? Dio(),
        _storage = storage ?? const FlutterSecureStorage();

  static const _tokenKey = 'echo_auth_token';
  static const _fingerprintKey = 'echo_device_fingerprint';

  static String baseUrl = const String.fromEnvironment(
    'ECHO_API_URL',
    defaultValue: 'http://localhost:3000',
  );

  final Dio _dio;
  final FlutterSecureStorage _storage;

  Future<String?> readToken() => _storage.read(key: _tokenKey);

  Future<void> saveToken(String token) =>
      _storage.write(key: _tokenKey, value: token);

  Future<void> clearToken() => _storage.delete(key: _tokenKey);

  Future<String> _fingerprint() async {
    final existing = await _storage.read(key: _fingerprintKey);
    if (existing != null && existing.isNotEmpty) return existing;
    final generated = const Uuid().v4();
    await _storage.write(key: _fingerprintKey, value: generated);
    return generated;
  }

  Future<Map<String, dynamic>> _deviceInfo() async {
    final plugin = DeviceInfoPlugin();
    String name = 'Echo device';
    String type = 'android';
    String os = '';
    try {
      if (Platform.isAndroid) {
        final info = await plugin.androidInfo;
        name = info.model.isNotEmpty ? info.model : 'Android';
        type = 'android';
        os = 'Android ${info.version.release}';
      } else if (Platform.isIOS) {
        final info = await plugin.iosInfo;
        name = info.name;
        type = 'ios';
        os = '${info.systemName} ${info.systemVersion}';
      }
    } catch (_) {}
    return {
      'name': name,
      'type': type,
      'os': os,
      'fingerprint': await _fingerprint(),
    };
  }

  Future<AuthResult> requestCode({
    required String email,
    required String locale,
  }) async {
    try {
      final res = await _dio.post(
        '$baseUrl/api/auth/request-code',
        data: {'email': email},
        options: Options(
          headers: {'Accept-Language': locale},
          validateStatus: (_) => true,
        ),
      );
      final data = (res.data is Map)
          ? Map<String, dynamic>.from(res.data as Map)
          : <String, dynamic>{};
      if (res.statusCode != null &&
          res.statusCode! >= 200 &&
          res.statusCode! < 300) {
        return AuthResult(
          ok: true,
          status: res.statusCode,
          isNewAccount: data['isNewAccount'] == true,
          ttlMinutes: (data['ttlMinutes'] as num?)?.toInt() ?? 10,
          message: data['message'] as String?,
        );
      }
      return AuthResult(
        ok: false,
        status: res.statusCode,
        error: data['error'] as String?,
        message: data['message'] as String?,
      );
    } on DioException catch (err) {
      return AuthResult(
        ok: false,
        error: 'network_error',
        message: err.message,
        status: 0,
      );
    }
  }

  Future<AuthResult> verifyCode({
    required String email,
    required String code,
    required String locale,
  }) async {
    try {
      final device = await _deviceInfo();
      final res = await _dio.post(
        '$baseUrl/api/auth/verify-code',
        data: {'email': email, 'code': code, 'device': device},
        options: Options(
          headers: {'Accept-Language': locale},
          validateStatus: (_) => true,
        ),
      );
      final data = (res.data is Map)
          ? Map<String, dynamic>.from(res.data as Map)
          : <String, dynamic>{};
      final token = data['token'] as String?;
      if (res.statusCode != null &&
          res.statusCode! >= 200 &&
          res.statusCode! < 300 &&
          token != null) {
        await saveToken(token);
        return AuthResult(
          ok: true,
          status: res.statusCode,
          token: token,
          userId: data['userId']?.toString(),
          deviceId: data['deviceId']?.toString(),
        );
      }
      return AuthResult(
        ok: false,
        status: res.statusCode,
        error: data['error'] as String?,
        message: data['message'] as String?,
      );
    } on DioException catch (err) {
      return AuthResult(
        ok: false,
        error: 'network_error',
        message: err.message,
        status: 0,
      );
    }
  }
}

final authServiceProvider = Provider<AuthService>((ref) => AuthService());
