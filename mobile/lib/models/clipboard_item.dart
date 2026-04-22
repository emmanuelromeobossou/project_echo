class ClipboardItem {
  final String id;
  final String userId;
  final String deviceId;
  final ClipboardItemType type;
  final String? content; // encrypted string (text/url); null for binary items
  final String? fileUrl; // MinIO URL for encrypted binary payloads
  final String? fileKey;
  final int? fileSize;
  final String? mimeType;
  final Map<String, dynamic> metadata;
  final int timestamp;

  ClipboardItem({
    required this.id,
    required this.userId,
    required this.deviceId,
    required this.type,
    this.content,
    this.fileUrl,
    this.fileKey,
    this.fileSize,
    this.mimeType,
    this.metadata = const {},
    required this.timestamp,
  });

  factory ClipboardItem.fromJson(Map<String, dynamic> json) => ClipboardItem(
        id: json['id'] as String,
        userId: json['userId'] as String,
        deviceId: json['deviceId'] as String,
        type: ClipboardItemType.fromString(json['type'] as String),
        content: json['content'] as String?,
        fileUrl: json['fileUrl'] as String?,
        fileKey: json['fileKey'] as String?,
        fileSize: (json['fileSize'] as num?)?.toInt(),
        mimeType: json['mimeType'] as String?,
        metadata: Map<String, dynamic>.from(json['metadata'] as Map? ?? {}),
        timestamp: json['timestamp'] as int,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'userId': userId,
        'deviceId': deviceId,
        'type': type.name,
        if (content != null) 'content': content,
        if (fileUrl != null) 'fileUrl': fileUrl,
        if (fileKey != null) 'fileKey': fileKey,
        if (fileSize != null) 'fileSize': fileSize,
        if (mimeType != null) 'mimeType': mimeType,
        'metadata': metadata,
        'timestamp': timestamp,
      };
}

enum ClipboardItemType {
  text,
  url,
  image,
  audio,
  video,
  file;

  static ClipboardItemType fromString(String value) {
    return ClipboardItemType.values.firstWhere(
      (t) => t.name == value,
      orElse: () => ClipboardItemType.text,
    );
  }
}
