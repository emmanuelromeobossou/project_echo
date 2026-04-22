import 'dart:typed_data';

import 'package:encrypt/encrypt.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class EncryptionService {
  static const _keyName = 'echo_encryption_key';
  final _storage = const FlutterSecureStorage();
  late Key _key;

  Future<void> init() async {
    var storedKey = await _storage.read(key: _keyName);
    if (storedKey == null) {
      final newKey = Key.fromSecureRandom(32);
      storedKey = newKey.base64;
      await _storage.write(key: _keyName, value: storedKey);
    }
    _key = Key.fromBase64(storedKey);
  }

  String encrypt(String plaintext) {
    final iv = IV.fromSecureRandom(16);
    final encrypter = Encrypter(AES(_key, mode: AESMode.gcm));
    final encrypted = encrypter.encrypt(plaintext, iv: iv);
    return '${iv.base64}:${encrypted.base64}';
  }

  String decrypt(String ciphertext) {
    final parts = ciphertext.split(':');
    if (parts.length != 2) {
      throw const FormatException('Invalid ciphertext format');
    }
    final iv = IV.fromBase64(parts[0]);
    final encrypter = Encrypter(AES(_key, mode: AESMode.gcm));
    return encrypter.decrypt64(parts[1], iv: iv);
  }

  // Encrypt raw bytes (images, files) into a single binary blob shaped as
  // [12-byte IV][ciphertext+tag]. Matches the desktop encryptBuffer layout
  // (desktop uses a 12-byte IV; we pick the same size here for interop).
  Uint8List encryptBytes(Uint8List plaintext) {
    final iv = IV.fromSecureRandom(12);
    final encrypter = Encrypter(AES(_key, mode: AESMode.gcm));
    final encrypted = encrypter.encryptBytes(plaintext, iv: iv);
    final out = BytesBuilder()
      ..add(iv.bytes)
      ..add(encrypted.bytes);
    return out.toBytes();
  }

  Uint8List decryptBytes(Uint8List blob) {
    final iv = IV(blob.sublist(0, 12));
    final payload = Encrypted(blob.sublist(12));
    final encrypter = Encrypter(AES(_key, mode: AESMode.gcm));
    return Uint8List.fromList(encrypter.decryptBytes(payload, iv: iv));
  }
}

final encryptionServiceProvider = Provider<EncryptionService>((ref) {
  throw UnimplementedError('Must be overridden in main()');
});
