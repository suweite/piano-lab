import Foundation
import CoreMIDI

public struct PianoNote {
    public let note: Int
    public let velocity: Int
    public let type: String
    public let timestamp: Double

    public init(note: Int, velocity: Int, type: String, timestamp: Double) {
        self.note = note
        self.velocity = velocity
        self.type = type
        self.timestamp = timestamp
    }
}

public enum PianoMidiParser {
    public static func parse(bytes: [UInt8], timestamp: Double) -> PianoNote? {
        guard bytes.count >= 3 else { return nil }
        let command = bytes[0] & 0xF0
        guard command == 0x90 || command == 0x80 else { return nil }
        let velocity = Int(bytes[2])
        return PianoNote(
            note: Int(bytes[1]),
            velocity: velocity,
            type: command == 0x90 && velocity > 0 ? "noteon" : "noteoff",
            timestamp: timestamp
        )
    }
}
