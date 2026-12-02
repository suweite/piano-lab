// 放到 Capacitor iOS 工程的 App/PianoMidiPlugin.swift，并在 AppDelegate 的 capacitorDidLoad 中注册。
import Foundation
import CoreMIDI
import Capacitor

@objc(PianoMidiPlugin)
public class PianoMidiPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PianoMidiPlugin"
    public let jsName = "PianoMidi"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "listDevices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
    ]

    private var client: MIDIClientRef = 0
    private var inputPort: MIDIPortRef = 0
    private var connectedSources: [MIDIEndpointRef] = []

    @objc func listDevices(_ call: CAPPluginCall) {
        var names: [String] = []
        for index in 0..<MIDIGetNumberOfSources() {
            let source = MIDIGetSource(index)
            var name: CFString?
            MIDIObjectGetStringProperty(source, kMIDIPropertyName, &name)
            names.append(name as String? ?? "MIDI 设备 \(index + 1)")
        }
        call.resolve(["devices": names])
    }

    @objc func start(_ call: CAPPluginCall) {
        if client == 0 {
            let status = MIDIClientCreate("PianoMidi Client" as CFString, nil, nil, &client)
            if status != noErr {
                call.reject("CoreMIDI 初始化失败: \(status)")
                return
            }
        }
        if inputPort == 0 {
            let status = MIDIInputPortCreateWithBlock(client, "PianoMidi Input" as CFString, &inputPort) { packetList, _ in
                self.handle(packetList: packetList)
            }
            if status != noErr {
                call.reject("MIDI 输入端口创建失败: \(status)")
                return
            }
        }
        for index in 0..<MIDIGetNumberOfSources() {
            let source = MIDIGetSource(index)
            if !connectedSources.contains(source) {
                MIDIPortConnectSource(inputPort, source, nil)
                connectedSources.append(source)
            }
        }
        call.resolve()
    }

    @objc func stop(_ call: CAPPluginCall) {
        for source in connectedSources {
            MIDIPortDisconnectSource(inputPort, source)
        }
        connectedSources.removeAll()
        if inputPort != 0 {
            MIDIPortDispose(inputPort)
            inputPort = 0
        }
        if client != 0 {
            MIDIClientDispose(client)
            client = 0
        }
        call.resolve()
    }

    private func handle(packetList: UnsafePointer<MIDIPacketList>) {
        var packet = packetList.pointee.packet
        for _ in 0..<packetList.pointee.numPackets {
            let length = Int(packet.length)
            let bytes = Array(UnsafeBufferPointer(start: packet.data, count: length))
            if bytes.count >= 3 {
                let command = Int(bytes[0]) & 0xF0
                if command == 0x90 || command == 0x80 {
                    let velocity = Int(bytes[2])
                    let event: [String: Any] = [
                        "type": command == 0x90 && velocity > 0 ? "noteon" : "noteoff",
                        "note": Int(bytes[1]),
                        "velocity": velocity,
                        "timestamp": Double(packet.timeStamp) / 1_000_000_000.0,
                    ]
                    notifyListeners("commandReceive", data: event)
                }
            }
            packet = MIDIPacketNext(&packet).pointee
        }
    }
}
