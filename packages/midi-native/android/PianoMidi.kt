package com.pianolab.midinative

data class PianoNote(
    val note: Int,
    val velocity: Int,
    val type: String,
    val timestamp: Double,
)

object PianoMidiParser {
    fun parse(bytes: ByteArray, offset: Int, count: Int, timestampNanos: Long): PianoNote? {
        if (count < 3) return null
        val command = bytes[offset].toInt() and 0xF0
        if (command != 0x90 && command != 0x80) return null
        val velocity = bytes[offset + 2].toInt() and 0xFF
        return PianoNote(
            note = bytes[offset + 1].toInt() and 0xFF,
            velocity = velocity,
            type = if (command == 0x90 && velocity > 0) "noteon" else "noteoff",
            timestamp = timestampNanos / 1_000_000.0,
        )
    }
}
