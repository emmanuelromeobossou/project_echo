import 'dart:convert';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:encrypt/encrypt.dart';
import 'package:flutter/foundation.dart' hide Key;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

// Must match desktop/src/main/encryption.js APP_PEPPER + PBKDF2_ITERATIONS.
// Changing either value invalidates every previously-encrypted item across
// all devices.
const _appPepper = 'echo:clipboard:v1:pbkdf2-sha256';
const _pbkdf2Iterations = 100000;

class EncryptionService {
  static const _fallbackKeyName = 'echo_encryption_key';
  final _storage = const FlutterSecureStorage();
  Key? _key;
  String? _activeUserId;

  // When no token is available (anonymous mode) we fall back to a device-local
  // random key so the local history still works — but items encrypted under
  // that key can never be shared with peers.
  Future<void> init() async {
    var storedKey = await _storage.read(key: _fallbackKeyName);
    if (storedKey == null) {
      final newKey = Key.fromSecureRandom(32);
      storedKey = newKey.base64;
      await _storage.write(key: _fallbackKeyName, value: storedKey);
    }
    _key = Key.fromBase64(storedKey);
  }

  // Derive the per-account key from the JWT's userId. Identical input ⇒
  // identical key on every device, so anything a peer encrypts can be read
  // here. Safe to call repeatedly; no-ops when the userId hasn't changed.
  void setActiveToken(String? token) {
    final userId = _userIdFromJwt(token);
    if (userId == null) return;
    if (_activeUserId == userId && _key != null) return;
    _key = _deriveKeyForUser(userId);
    _activeUserId = userId;
    debugPrint('[encryption] active key derived for userId=$userId fp=${keyFingerprint()}');
  }

  // Hex fingerprint of the first 8 bytes of the key, formatted the same way as
  // desktop's keyFingerprint() so you can eyeball-compare between platforms.
  String keyFingerprint() {
    final key = _key;
    if (key == null) return '<none>';
    final digest = sha256.convert(key.bytes).bytes;
    final hex = digest.take(8)
        .map((b) => b.toRadixString(16).padLeft(2, '0'))
        .join()
        .toUpperCase();
    return hex.replaceAllMapped(
      RegExp(r'.{4}'),
      (m) => '${m[0]} ',
    ).trim();
  }

  void clearActiveToken() {
    _activeUserId = null;
    _key = null;
  }

  // PBKDF2-HMAC-SHA256, password = userId, salt = APP_PEPPER, dkLen = 32.
  // Identical inputs produce the identical key on desktop (Node pbkdf2Sync
  // with the same arguments) and here.
  Key _deriveKeyForUser(String userId) {
    final passwordHmac = Hmac(sha256, utf8.encode(userId));
    final firstBlockInput = Uint8List.fromList([
      ...utf8.encode(_appPepper),
      0, 0, 0, 1,
    ]);
    var u = Uint8List.fromList(passwordHmac.convert(firstBlockInput).bytes);
    final result = Uint8List.fromList(u);
    for (var i = 1; i < _pbkdf2Iterations; i++) {
      u = Uint8List.fromList(passwordHmac.convert(u).bytes);
      for (var j = 0; j < result.length; j++) {
        result[j] ^= u[j];
      }
    }
    return Key(result);
  }

  String? _userIdFromJwt(String? token) {
    if (token == null || token.isEmpty) return null;
    final parts = token.split('.');
    if (parts.length < 2) return null;
    try {
      final normalized = base64Url.normalize(parts[1]);
      final payload = jsonDecode(utf8.decode(base64Url.decode(normalized)))
          as Map<String, dynamic>;
      final id = payload['userId'] ?? payload['sub'];
      if (id == null) return null;
      return id.toString();
    } catch (e) {
      debugPrint('[encryption] JWT decode failed: $e');
      return null;
    }
  }

  Key get _activeKey {
    final key = _key;
    if (key == null) {
      throw StateError('EncryptionService.init() must be called before use');
    }
    return key;
  }

  String encrypt(String plaintext) {
    final iv = IV.fromSecureRandom(16);
    final encrypter = Encrypter(AES(_activeKey, mode: AESMode.gcm));
    final encrypted = encrypter.encrypt(plaintext, iv: iv);
    return '${iv.base64}:${encrypted.base64}';
  }

  String decrypt(String ciphertext) {
    final parts = ciphertext.split(':');
    if (parts.length != 2) {
      throw const FormatException('Invalid ciphertext format');
    }
    final iv = IV.fromBase64(parts[0]);
    final encrypter = Encrypter(AES(_activeKey, mode: AESMode.gcm));
    return encrypter.decrypt64(parts[1], iv: iv);
  }

  // Encrypt raw bytes (images, files) into a single binary blob shaped as
  // [12-byte IV][ciphertext+tag]. Matches the desktop encryptBuffer layout
  // (desktop uses a 12-byte IV; we pick the same size here for interop).
  Uint8List encryptBytes(Uint8List plaintext) {
    final iv = IV.fromSecureRandom(12);
    final encrypter = Encrypter(AES(_activeKey, mode: AESMode.gcm));
    final encrypted = encrypter.encryptBytes(plaintext, iv: iv);
    final out = BytesBuilder()
      ..add(iv.bytes)
      ..add(encrypted.bytes);
    return out.toBytes();
  }

  Uint8List decryptBytes(Uint8List blob) {
    final iv = IV(blob.sublist(0, 12));
    final payload = Encrypted(blob.sublist(12));
    final encrypter = Encrypter(AES(_activeKey, mode: AESMode.gcm));
    return Uint8List.fromList(encrypter.decryptBytes(payload, iv: iv));
  }
}

final encryptionServiceProvider = Provider<EncryptionService>((ref) {
  throw UnimplementedError('Must be overridden in main()');
});
