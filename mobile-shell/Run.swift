import ActivityKit
import Foundation

struct PaseoRun: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        let count: Int
        let checked: Date
    }
}
