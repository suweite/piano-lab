import type { MidiNote, MidiSource, MidiStatus } from '@piano-lab/midi-contract'

export class WebMidiSource implements MidiSource {
  private access: MIDIAccess | null = null
  private current: MidiStatus = 'unsupported'
  private noteListeners = new Set<(event: MidiNote) => void>()
  private statusListeners = new Set<(status: MidiStatus) => void>()

  status(): MidiStatus {
    return this.current
  }

  async devices(): Promise<string[]> {
    if (!this.access) return []
    return Array.from(this.access.inputs.values()).map((input, index) => input.name || `MIDI 设备 ${index + 1}`)
  }

  async start(): Promise<void> {
    if (typeof navigator.requestMIDIAccess !== 'function') {
      this.setStatus('unsupported')
      return
    }
    try {
      const access = await navigator.requestMIDIAccess()
      this.access = access
      this.bindInputs()
      access.onstatechange = () => {
        this.bindInputs()
        this.setStatus(this.access?.inputs.size ? 'connected' : 'ready')
      }
      this.setStatus(access.inputs.size ? 'connected' : 'ready')
    } catch {
      this.setStatus('error')
    }
  }

  async stop(): Promise<void> {
    this.access?.inputs.forEach((input) => {
      input.onmidimessage = null
    })
    this.access = null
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

  private bindInputs() {
    this.access?.inputs.forEach((input) => {
      input.onmidimessage = (event) => this.handleMessage(event)
    })
  }

  private handleMessage(event: { data: Uint8Array | null }) {
    const data = event.data
    if (!data || data.length < 3) return
    const command = data[0] & 0xf0
    if (command !== 0x90 && command !== 0x80) return
    const velocity = data[2]
    const note: MidiNote = {
      note: data[1],
      velocity,
      type: command === 0x90 && velocity > 0 ? 'noteon' : 'noteoff',
      timestamp: performance.now(),
    }
    this.noteListeners.forEach((cb) => cb(note))
  }
}
