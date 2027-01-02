import ActivityKit
import Foundation
import UIKit

@_silgen_name("paseo_activity_status")
private func report(_ context: UnsafeMutableRawPointer, _ text: UnsafePointer<CChar>)
@MainActor private var changing = false
@MainActor private var started = false
@MainActor private var lastError: String?
private let disabledKey = "PaseoLiveActivityOff"

@MainActor private func handle(_ count: Int32, _ action: Int32) async -> String {
    if changing { return "A Live Activity change is in progress. Check status in a moment." }
    changing = action == 1 || action == 2
    defer { if action == 1 || action == 2 { changing = false } }
    let defaults = UserDefaults.standard
    let activities = Activity<PaseoRun>.activities
    if action == 2 {
        defaults.set(true, forKey: disabledKey)
        started = false
        lastError = nil
        for activity in activities { await activity.end(nil, dismissalPolicy: .immediate) }
        return "Stopped. Tap Start to enable Live Activities again."
    }
    if action == 1 {
        defaults.set(false, forKey: disabledKey)
        started = false
        lastError = nil
    }
    if defaults.bool(forKey: disabledKey) { return "Stopped. Tap Start to enable Live Activities again." }
    guard let path = Bundle.main.builtInPlugInsURL?.appendingPathComponent("PaseoRuns.appex"),
          let plugin = Bundle(url: path), let exe = plugin.executableURL,
          FileManager.default.fileExists(atPath: exe.path) else {
        return "PaseoRuns.appex is missing. Re-sign with app extensions enabled."
    }
    guard let id = Bundle.main.bundleIdentifier, plugin.bundleIdentifier?.hasPrefix(id + ".") == true else {
        return "The signed widget identifier does not match the app. Check extension signing."
    }
    guard ActivityAuthorizationInfo().areActivitiesEnabled else {
        return "Live Activities are disabled by iOS. Check Settings → Apps → Paseo Positron → Live Activities."
    }
    if action == 3 {
        if let activity = activities.first { return "ActivityKit · \(activity.activityState) · ID \(activity.id.prefix(8)). If missing, search for Paseo Positron Launcher in the Home Screen widget gallery." }
        return lastError ?? "No active session. Tap Start to try ActivityKit now."
    }
    let now = Date()
    let content = ActivityContent(state: PaseoRun.ContentState(count: Int(count), checked: now),
                                  staleDate: now.addingTimeInterval(75))
    if action == 1 {
        guard UIApplication.shared.applicationState == .active else {
            return "Return to Paseo Positron and tap Start again."
        }
        // Do not recycle an ActivityKit record whose UI failed to appear.
        for old in activities { await old.end(nil, dismissalPolicy: .immediate) }
    } else if let activity = activities.first {
        started = true
        await activity.update(content)
        return "ActivityKit · \(activity.activityState) · ID \(activity.id.prefix(8)). If missing, search for Paseo Positron Launcher in the Home Screen widget gallery."
    }
    if started { return "Activity dismissed. Tap Start to show it again." }
    if UIApplication.shared.applicationState != .active { return "Waiting for Paseo Positron to return to the foreground." }
    do {
        let activity = try Activity.request(attributes: PaseoRun(), content: content, pushType: nil)
        started = true
        lastError = nil
        return "ActivityKit · \(activity.activityState) · ID \(activity.id.prefix(8)). If missing, search for Paseo Positron Launcher in the Home Screen widget gallery."
    } catch {
        let failure = error as NSError
        let message = "ActivityKit failed (\(failure.domain) \(failure.code)) — \(error.localizedDescription) · \(error)"
        lastError = message
        return message
    }
}

@_cdecl("paseo_runs")
public func paseoRuns(_ count: Int32, _ action: Int32, _ context: UnsafeMutableRawPointer) {
    Task { @MainActor in
        let message = await handle(count, action)
        message.withCString { report(context, $0) }
    }
}
