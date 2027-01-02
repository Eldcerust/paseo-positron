import SwiftUI
import WidgetKit
import ActivityKit

private func label(_ context: ActivityViewContext<PaseoRun>) -> String {
    if context.isStale { return "Open Paseo Positron to refresh" }
    let count = context.state.count
    if count < 0 { return "Waiting for session data" }
    if count == 0 { return "Connected · Idle" }
    return count == 1 ? "1 active run" : "\(count) active runs"
}

struct RunWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PaseoRun.self) { context in
            HStack(spacing: 14) {
                Image(systemName: "terminal.fill").font(.title).foregroundStyle(.mint)
                VStack(alignment: .leading, spacing: 4) {
                    Text("Paseo Positron").font(.headline)
                    Text(label(context)).font(.subheadline)
                }
                Spacer()
                VStack(alignment: .trailing) {
                    Text("Updated").font(.caption)
                    Text(context.state.checked, style: .time).font(.callout.monospacedDigit())
                }.foregroundStyle(.secondary)
            }.padding()
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Label("Paseo Positron", systemImage: "terminal.fill") }
                DynamicIslandExpandedRegion(.trailing) { Text(context.state.checked, style: .time) }
                DynamicIslandExpandedRegion(.bottom) { Text(label(context)) }
            } compactLeading: {
                Image(systemName: "terminal.fill").foregroundStyle(.mint)
            } compactTrailing: {
                Text(context.isStale ? "?" : context.state.count < 0 ? "…" : context.state.count == 0 ? "Idle" : String(context.state.count))
            } minimal: {
                Image(systemName: context.isStale ? "arrow.clockwise" : "terminal.fill")
            }
        }
    }
}

// A conventional widget in the same binary makes extension discovery testable
// independently of whether ActivityKit accepted the app's request.
private struct LauncherEntry: TimelineEntry {
    let date = Date()
}
private struct LauncherProvider: TimelineProvider {
    func placeholder(in context: Context) -> LauncherEntry { LauncherEntry() }
    func getSnapshot(in context: Context, completion: @escaping (LauncherEntry) -> Void) {
        completion(LauncherEntry())
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<LauncherEntry>) -> Void) {
        completion(Timeline(entries: [LauncherEntry()], policy: .never))
    }
}
struct LauncherWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PaseoLauncher", provider: LauncherProvider()) { _ in
            VStack(alignment: .leading, spacing: 8) {
                Image(systemName: "terminal.fill").font(.largeTitle).foregroundStyle(.mint)
                Spacer()
                Text("Paseo Positron").font(.title2.bold())
                Text("Open chats").font(.caption).foregroundStyle(.secondary)
            }.frame(maxWidth: .infinity, alignment: .leading)
             .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Paseo Positron Launcher")
        .description("Open Paseo Positron from your Home Screen.")
        .supportedFamilies([.systemSmall])
    }
}

@main
struct PaseoWidgetBundle: WidgetBundle {
    var body: some Widget {
        LauncherWidget()
        RunWidget()
    }
}
