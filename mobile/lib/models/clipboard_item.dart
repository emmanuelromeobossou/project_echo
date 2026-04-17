class ClipboardItem {
  final String id;
  final String userId;
  final String deviceId;
  final ClipboardItemType type;
  final String content; // chiffré avant envoi
  final Map<String, dynamic> metadata;
  final int timestamp;

  ClipboardItem({
    required this.id,
    required this.userId,
    required this.deviceId,
    required this.type,
    required this.content,
    this.metadata = const {},
    required this.timestamp,
  });

  factory ClipboardItem.fromJson(Map<String, dynamic> json) => ClipboardItem(
        id: json['id'] as String,
        userId: json['userId'] as String,
        deviceId: json['deviceId'] as String,
        type: ClipboardItemType.fromString(json['type'] as String),
        content: json['content'] as String,
        metadata: Map<String, dynamic>.from(json['metadata'] as Map? ?? {}),
        timestamp: json['timestamp'] as int,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'userId': userId,
        'deviceId': deviceId,
        'type': type.name,
        'content': content,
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
