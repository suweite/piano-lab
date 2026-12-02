import { midiToFreq } from '@/utils/music'
import { useAudioStore } from '@/stores/audio'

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
  const level = gainValue * (useAudioStore().volume / 100)
  if (level <= 0.0001) return
  const context = getContext()
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)

  const attack = 0.012
  const release = Math.min(0.25, duration * 0.6)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(level, start + attack)
  gain.gain.setValueAtTime(level, start + Math.max(attack, duration - release))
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
  const timbre = useAudioStore().timbre
  if (timbre === 'soft') {
    tone(freq, start, duration, 0.17, 'sine')
    tone(freq * 2, start, duration * 0.6, 0.025, 'sine')
  } else if (timbre === 'bright') {
    tone(freq, start, duration, 0.12, 'triangle')
    tone(freq * 2, start, duration * 0.7, 0.07, 'square')
  } else {
    tone(freq, start, duration, 0.18, 'triangle')
    tone(freq * 2, start, duration * 0.7, 0.04, 'sine')
  }
}

export function playChord(midis: number[], duration = 1.2, stagger = 0.04) {
  midis.forEach((m, i) => playMidi(m, duration, i * stagger))
}

export function playClick(accent = false, delay = 0) {
  const { clickTimbre, volume } = useAudioStore()
  if (volume <= 0) return
  const context = getContext()
  const start = context.currentTime + delay
  const osc = context.createOscillator()
  const gain = context.createGain()

  let freq: number
  let peak: number
  let wave: OscillatorType
  let length: number
  if (clickTimbre === 'soft') {
    freq = accent ? 880 : 660
    peak = (accent ? 0.05 : 0.03) * (volume / 100)
    wave = 'sine'
    length = 0.08
  } else if (clickTimbre === 'wood') {
    freq = accent ? 660 : 440
    peak = (accent ? 0.08 : 0.05) * (volume / 100)
    wave = 'triangle'
    length = 0.045
  } else {
    freq = accent ? 1320 : 880
    peak = (accent ? 0.09 : 0.05) * (volume / 100)
    wave = 'square'
    length = 0.06
  }

  osc.type = wave
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(peak, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain)
  gain.connect(context.destination)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
  osc.start(start)
  osc.stop(start + length + 0.01)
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
