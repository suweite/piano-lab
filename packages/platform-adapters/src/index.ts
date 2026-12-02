import { Capacitor } from '@capacitor/core'
import type { MidiNote, MidiSource, MidiStatus } from '@piano-lab/midi-contract'
import { CapacitorMidiSource } from './capacitor'
import { WebMidiSource } from './web'

export type { MidiNote, MidiSource, MidiStatus } from '@piano-lab/midi-contract'
export { CapacitorMidiSource } from './capacitor'
export { WebMidiSource } from './web'

class NoopMidiSource implements MidiSource {
  status(): MidiStatus {
    return 'unsupported'
  }

  async devices(): Promise<string[]> {
    return []
  }

  async start(): Promise<void> {}

  async stop(): Promise<void> {}

  onNote(): () => void {
    return () => {}
  }

  onStatus(): () => void {
    return () => {}
  }
}

function pressFromNote(event: MidiNote): void {
  if (event.type !== 'noteon' || event.velocity === 0) return
  if (typeof document === 'undefined') return
  const key = document.querySelector<HTMLButtonElement>(`button[data-midi="${event.note}"]`)
  key?.click()
}

export function attachMidiToKeyboard(source: MidiSource): () => void {
  const off = source.onNote(pressFromNote)
  if (typeof window !== 'undefined') {
    window.__PIANO_MIDI_NOTE__ = pressFromNote
  }
  return () => {
    off()
    if (typeof window !== 'undefined') {
      delete window.__PIANO_MIDI_NOTE__
    }
  }
}

export function createMidiSource(): MidiSource {
  if (typeof window !== 'undefined' && window.__PIANO_MIDI__) return window.__PIANO_MIDI__
  if (Capacitor.isNativePlatform()) return new CapacitorMidiSource()
  if (typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator) return new WebMidiSource()
  return new NoopMidiSource()
}
