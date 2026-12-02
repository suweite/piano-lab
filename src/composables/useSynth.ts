import { midiToFreq } from '@/utils/music'

let ctx: AudioContext | null = null
const activeNodes = new Set<OscillatorNode>()

function getContext(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function unlockAudio(): void {
  getContext()
}

function tone(freq: number, start: number, duration: number, gainValue: number, type: OscillatorType) {
  const context = getContext()
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)

  const attack = 0.012
  const release = Math.min(0.25, duration * 0.6)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(gainValue, start + attack)
  gain.gain.setValueAtTime(gainValue, start + Math.max(attack, duration - release))
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)

  osc.connect(gain)
  gain.connect(context.destination)
  osc.onended = () => {
    activeNodes.delete(osc)
    osc.disconnect()
    gain.disconnect()
  }
  activeNodes.add(osc)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

export function playMidi(midi: number, duration = 0.6, delay = 0) {
  const start = getContext().currentTime + delay
  const freq = midiToFreq(midi)
  tone(freq, start, duration, 0.18, 'triangle')
  tone(freq * 2, start, duration * 0.7, 0.04, 'sine')
}

export function playChord(midis: number[], duration = 1.2, stagger = 0.04) {
  midis.forEach((m, i) => playMidi(m, duration, i * stagger))
}

export function playClick(accent = false, delay = 0) {
  const context = getContext()
  const start = context.currentTime + delay
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(accent ? 1320 : 880, start)
  gain.gain.setValueAtTime(accent ? 0.09 : 0.05, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06)
  osc.connect(gain)
  gain.connect(context.destination)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
  osc.start(start)
  osc.stop(start + 0.07)
}

export function stopAll() {
  activeNodes.forEach((osc) => {
    try {
      osc.stop()
    } catch {
      // already stopped
    }
  })
  activeNodes.clear()
}
