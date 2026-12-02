export type MidiNoteType = 'noteon' | 'noteoff'

export interface MidiNote {
  note: number
  velocity: number
  type: MidiNoteType
  timestamp: number
  device?: string
}

export type MidiStatus = 'unsupported' | 'idle' | 'ready' | 'connected' | 'error'

export interface MidiSource {
  status(): MidiStatus
  devices(): Promise<string[]>
  start(): Promise<void>
  stop(): Promise<void>
  onNote(cb: (event: MidiNote) => void): () => void
  onStatus(cb: (status: MidiStatus) => void): () => void
}

declare global {
  interface Window {
    __PIANO_MIDI__?: MidiSource
    __PIANO_MIDI_NOTE__?: (event: MidiNote) => void
  }
}

export {}
