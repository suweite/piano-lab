import { registerPlugin } from '@capacitor/core'
import type { MidiNote, MidiSource, MidiStatus } from '@piano-lab/midi-contract'

type PluginEvent = {
  type?: string
  note?: number
  velocity?: number
  timestamp?: number
}

type PianoMidiPlugin = {
  listDevices(): Promise<{ devices?: string[] }>
  start(): Promise<void>
  stop(): Promise<void>
  addListener(name: string, cb: (event: PluginEvent) => void): Promise<{ remove: () => void }>
}

const nativePlugin = registerPlugin<PianoMidiPlugin>('PianoMidi')

export class CapacitorMidiSource implements MidiSource {
  private current: MidiStatus = 'unsupported'
  private deviceNames: string[] = []
  private listener: { remove: () => void } | null = null
  private noteListeners = new Set<(event: MidiNote) => void>()
  private statusListeners = new Set<(status: MidiStatus) => void>()

  status(): MidiStatus {
    return this.current
  }

  async devices(): Promise<string[]> {
    return this.deviceNames
  }

  async start(): Promise<void> {
    try {
      const result = await nativePlugin.listDevices()
      this.deviceNames = result.devices ?? []
      this.listener = await nativePlugin.addListener('commandReceive', (event) => {
        if (event.note === undefined) return
        const note: MidiNote = {
          note: event.note,
          velocity: event.velocity ?? 100,
          type: event.type === 'noteoff' ? 'noteoff' : 'noteon',
          timestamp: event.timestamp ?? Date.now(),
        }
        this.noteListeners.forEach((cb) => cb(note))
      })
      await nativePlugin.start()
      this.setStatus(this.deviceNames.length ? 'connected' : 'ready')
    } catch {
      this.setStatus('error')
    }
  }

  async stop(): Promise<void> {
    this.listener?.remove()
    this.listener = null
    await nativePlugin.stop()
    this.setStatus('idle')
  }

  onNote(cb: (event: MidiNote) => void): () => void {
    this.noteListeners.add(cb)
    return () => this.noteListeners.delete(cb)
  }

  onStatus(cb: (status: MidiStatus) => void): () => void {
    this.statusListeners.add(cb)
    return () => this.statusListeners.delete(cb)
  }

  private setStatus(status: MidiStatus) {
    this.current = status
    this.statusListeners.forEach((cb) => cb(status))
  }
}
