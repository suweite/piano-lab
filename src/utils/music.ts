export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export const NOTE_NAMES_CN = ['do', '', 're', '', 'mi', 'fa', '', 'sol', '', 'la', '', 'si'] as const

export function midiToName(midi: number): string {
  return `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`
}

export function nameToMidi(name: string): number {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(name)
  if (!match) return 60
  const [, letter, accidental, octaveStr] = match
  let index = NOTE_NAMES.indexOf(letter as (typeof NOTE_NAMES)[number])
  if (accidental === '#') index += 1
  if (accidental === 'b') index -= 1
  return (Number(octaveStr) + 1) * 12 + index
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export const INTERVALS = [
  { semitones: 0, name: '纯一度', short: 'P1' },
  { semitones: 1, name: '小二度', short: 'm2' },
  { semitones: 2, name: '大二度', short: 'M2' },
  { semitones: 3, name: '小三度', short: 'm3' },
  { semitones: 4, name: '大三度', short: 'M3' },
  { semitones: 5, name: '纯四度', short: 'P4' },
  { semitones: 6, name: '三全音', short: 'TT' },
  { semitones: 7, name: '纯五度', short: 'P5' },
  { semitones: 8, name: '小六度', short: 'm6' },
  { semitones: 9, name: '大六度', short: 'M6' },
  { semitones: 10, name: '小七度', short: 'm7' },
  { semitones: 11, name: '大七度', short: 'M7' },
  { semitones: 12, name: '纯八度', short: 'P8' },
] as const

export interface ChordDef {
  name: string
  quality: string
  intervals: number[]
  label: string
}

export const CHORDS: ChordDef[] = [
  { name: '大三和弦', quality: 'major', intervals: [0, 4, 7], label: '明亮、稳定' },
  { name: '小三和弦', quality: 'minor', intervals: [0, 3, 7], label: '柔和、忧郁' },
  { name: '增三和弦', quality: 'augmented', intervals: [0, 4, 8], label: '紧张、悬疑' },
  { name: '减三和弦', quality: 'diminished', intervals: [0, 3, 6], label: '不安、收缩' },
  { name: '大七和弦', quality: 'maj7', intervals: [0, 4, 7, 11], label: '温暖、松弛' },
  { name: '小七和弦', quality: 'min7', intervals: [0, 3, 7, 10], label: '柔和、爵士' },
  { name: '属七和弦', quality: 'dom7', intervals: [0, 4, 7, 10], label: '倾向解决' },
]

export function buildChord(rootMidi: number, intervals: number[]): number[] {
  return intervals.map((i) => rootMidi + i)
}

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]

export function majorScale(rootMidi: number): number[] {
  return MAJOR_STEPS.map((s) => rootMidi + s)
}

export const SCALES = [
  {
    id: 'major',
    name: '大调',
    steps: [0, 2, 4, 5, 7, 9, 11, 12],
    gaps: ['全', '全', '半', '全', '全', '全', '半'],
    label: '明亮、稳定',
  },
  {
    id: 'natural-minor',
    name: '自然小调',
    steps: [0, 2, 3, 5, 7, 8, 10, 12],
    gaps: ['全', '半', '全', '全', '半', '全', '全'],
    label: '柔和、忧郁',
  },
] as const

export type ScaleId = (typeof SCALES)[number]['id']

export function getScale(id: ScaleId) {
  return SCALES.find((s) => s.id === id) ?? SCALES[0]
}

export function scaleNotes(rootMidi: number, id: ScaleId): number[] {
  return getScale(id).steps.map((s) => rootMidi + s)
}

export function randomMidi(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
