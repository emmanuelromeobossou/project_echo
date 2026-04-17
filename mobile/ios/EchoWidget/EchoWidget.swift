import WidgetKit
import SwiftUI

struct EchoEntry: TimelineEntry {
    let date: Date
    let lastItem: String
    let lastType: String
    let lastTime: String
}

struct Provider: TimelineProvider {
    private let appGroupId = "group.io.echo.app"

    func placeholder(in context: Context) -> EchoEntry {
        EchoEntry(
            date: Date(),
            lastItem: "Exemple copié récemment",
            lastType: "text",
            lastTime: "à l'instant"
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (EchoEntry) -> Void) {
        completion(currentEntry())
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EchoEntry>) -> Void) {
        let entry = currentEntry()
        let next = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(next)))
    }

    private func currentEntry() -> EchoEntry {
        let defaults = UserDefaults(suiteName: appGroupId)
        return EchoEntry(
            date: Date(),
            lastItem: defaults?.string(forKey: "last_clip_content") ?? "Rien copié",
            lastType: defaults?.string(forKey: "last_clip_type") ?? "text",
            lastTime: defaults?.string(forKey: "last_clip_time") ?? ""
        )
    }
}

struct EchoWidgetView: View {
    var entry: Provider.Entry

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Image(systemName: iconForType(entry.lastType))
                    .foregroundColor(.blue)
                Text("Echo")
                    .font(.caption)
                    .foregroundColor(.secondary)
                Spacer()
                Text(entry.lastTime)
                    .font(.caption2)
                    .foregroundColor(.secondary)
            }

            Text(entry.lastItem)
                .font(.body)
                .lineLimit(3)
                .truncationMode(.tail)

            Spacer(minLength: 0)

            Link(destination: URL(string: "echo://sync")!) {
                Text("Synchroniser →")
                    .font(.caption)
                    .foregroundColor(.blue)
            }
        }
        .padding()
    }

    private func iconForType(_ type: String) -> String {
        switch type {
        case "image": return "photo"
        case "url": return "link"
        case "audio": return "waveform"
        case "video": return "video"
        default: return "doc.on.clipboard"
        }
    }
}

@main
struct EchoWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "EchoWidget", provider: Provider()) { entry in
            EchoWidgetView(entry: entry)
        }
        .configurationDisplayName("Echo")
        .description("Dernier élément copié")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
