// 放到 Capacitor Android 工程的 app/src/main/java/<包名>/PianoMidiPlugin.kt
// AndroidManifest.xml 需声明：<uses-feature android:name="android.software.midi" android:required="false" />
package com.pianolab.midi

import android.content.Context
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiInputPort
import android.media.midi.MidiManager
import android.media.midi.MidiReceiver
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray

@CapacitorPlugin(name = "PianoMidi")
class PianoMidiPlugin : Plugin() {
    private var midiManager: MidiManager? = null
    private val openedDevices = mutableListOf<MidiDevice>()
    private val inputPorts = mutableListOf<MidiInputPort>()
    private val receivers = mutableListOf<MidiReceiver>()

    override fun load() {
        midiManager = context.getSystemService(Context.MIDI_SERVICE) as? MidiManager
    }

    @PluginMethod
    fun listDevices(call: PluginCall) {
        val names = JSONArray()
        midiManager?.devices?.forEach { info ->
            names.put(info.name?.toString() ?: "MIDI 设备")
        }
        val result = JSObject()
        result.put("devices", names)
        call.resolve(result)
    }

    @PluginMethod
    fun start(call: PluginCall) {
        val manager = midiManager
        if (manager == null) {
            call.reject("此设备不支持 Android MIDI")
            return
        }
        manager.registerDeviceCallback(
            object : MidiManager.DeviceCallback() {
                override fun onDeviceAdded(info: MidiDeviceInfo) {
                    openDevice(info)
                }

                override fun onDeviceRemoved(info: MidiDeviceInfo) {
                    closeAll()
                    manager.devices.forEach { openDevice(it) }
                }
            },
            null,
        )
        manager.devices.forEach { openDevice(it) }
        call.resolve()
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        closeAll()
        call.resolve()
    }

    private fun openDevice(info: MidiDeviceInfo) {
        midiManager?.openDevice(
            info,
            { device ->
                val port = device.openInputPort(0)
                if (port == null) {
                    device.close()
                    return@openDevice
                }
                val receiver = object : MidiReceiver() {
                    override fun onSend(message: ByteArray?, offset: Int, count: Int, timestamp: Long) {
                        if (message == null || count < 3) return
                        val status = message[offset].toInt() and 0xff
                        val command = status and 0xf0
                        if (command != 0x90 && command != 0x80) return
                        val note = message[offset + 1].toInt() and 0xff
                        val velocity = message[offset + 2].toInt() and 0xff
                        val event = JSObject()
                        event.put("type", if (command == 0x90 && velocity > 0) "noteon" else "noteoff")
                        event.put("note", note)
                        event.put("velocity", velocity)
                        event.put("timestamp", timestamp / 1_000_000.0)
                        notifyListeners("commandReceive", event)
                    }
                }
                port.connect(receiver)
                openedDevices.add(device)
                inputPorts.add(port)
                receivers.add(receiver)
            },
            null,
        )
    }

    private fun closeAll() {
        inputPorts.forEach { it.close() }
        openedDevices.forEach { it.close() }
        inputPorts.clear()
        openedDevices.clear()
        receivers.clear()
    }
}
