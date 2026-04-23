import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'auth_service.dart';
import 'encryption_service.dart';

class UploadResult {
  UploadResult({
    required this.fileUrl,
    required this.fileKey,
    required this.fileSize,
    required this.mimeType,
  });

  final String fileUrl;
  final String fileKey;
  final int fileSize;
  final String mimeType;
}

class UploadService {
  UploadService({
    required EncryptionService encryption,
    required AuthService auth,
    Dio? dio,
  })  : _encryption = encryption,
        _auth = auth,
        _dio = dio ?? Dio();

  final EncryptionService _encryption;
  final AuthService _auth;
  final Dio _dio;

  Future<UploadResult> uploadEncryptedBytes({
    required Uint8List bytes,
    required String filename,
    required String mimeType,
  }) async {
    final token = await _auth.readToken();
    if (token == null || token.isEmpty) {
      throw StateError('no_token');
    }

    final encrypted = _encryption.encryptBytes(bytes);
    final form = FormData.fromMap({
      'file': MultipartFile.fromBytes(encrypted, filename: filename),
    });

    final res = await _dio.post(
      '${AuthService.baseUrl}/api/upload',
      data: form,
      options: Options(
        headers: {'Authorization': 'Bearer $token'},
        validateStatus: (_) => true,
      ),
    );

    if (res.statusCode == null ||
        res.statusCode! < 200 ||
        res.statusCode! >= 300) {
      throw StateError('upload_failed_${res.statusCode}');
    }

    final data = Map<String, dynamic>.from(res.data as Map);
    return UploadResult(
      fileUrl: data['url'] as String,
      fileKey: data['key'] as String,
      fileSize: encrypted.length,
      mimeType: mimeType,
    );
  }

  Future<Uint8List> downloadAndDecrypt(String fileUrl) async {
    final res = await _dio.get<List<int>>(
      fileUrl,
      options: Options(
        responseType: ResponseType.bytes,
        validateStatus: (_) => true,
      ),
    );
    if (res.statusCode == null ||
        res.statusCode! < 200 ||
        res.statusCode! >= 300 ||
        res.data == null) {
      throw StateError('download_failed_${res.statusCode}');
    }
    return _encryption.decryptBytes(Uint8List.fromList(res.data!));
  }
}

final uploadServiceProvider = Provider<UploadService>((ref) {
  return UploadService(
    encryption: ref.watch(encryptionServiceProvider),
    auth: ref.watch(authServiceProvider),
  );
});

// Cached decrypted image bytes keyed by fileUrl. Riverpod keeps one download
// per URL for the life of the app (no autoDispose) so scrolling the history
// doesn't re-hit the network every rebuild.
final decryptedBytesProvider =
    FutureProvider.family<Uint8List, String>((ref, fileUrl) async {
  return ref.watch(uploadServiceProvider).downloadAndDecrypt(fileUrl);
});
