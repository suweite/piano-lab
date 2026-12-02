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

export interface KeySignatureDef {
  id: string
  tonic: number
  label: string
  name: string
  accidental: 'none' | 'sharp' | 'flat'
  count: number
  signs: string[]
  keySignature: string
  scaleNames: string[]
  relativeMinor: string
}

// 五度圈顺时针：C G D A E B F♯ D♭ A♭ E♭ B♭ F
// F♯ 之后用等音 D♭ 记谱，避免 7 个升号对初学者造成负担
export const KEY_SIGNATURES: KeySignatureDef[] = [
  {
    id: 'C', tonic: 0, label: 'C', name: 'C 大调', accidental: 'none', count: 0,
    signs: [], keySignature: 'C',
    scaleNames: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], relativeMinor: 'a 小调',
  },
  {
    id: 'G', tonic: 7, label: 'G', name: 'G 大调', accidental: 'sharp', count: 1,
    signs: ['F♯'], keySignature: 'G',
    scaleNames: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯', 'G'], relativeMinor: 'e 小调',
  },
  {
    id: 'D', tonic: 2, label: 'D', name: 'D 大调', accidental: 'sharp', count: 2,
    signs: ['F♯', 'C♯'], keySignature: 'D',
    scaleNames: ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯', 'D'], relativeMinor: 'b 小调',
  },
  {
    id: 'A', tonic: 9, label: 'A', name: 'A 大调', accidental: 'sharp', count: 3,
    signs: ['F♯', 'C♯', 'G♯'], keySignature: 'A',
    scaleNames: ['A', 'B', 'C♯', 'D', 'E', 'F♯', 'G♯', 'A'], relativeMinor: '♯f 小调',
  },
  {
    id: 'E', tonic: 4, label: 'E', name: 'E 大调', accidental: 'sharp', count: 4,
    signs: ['F♯', 'C♯', 'G♯', 'D♯'], keySignature: 'E',
    scaleNames: ['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯', 'E'], relativeMinor: '♯c 小调',
  },
  {
    id: 'B', tonic: 11, label: 'B', name: 'B 大调', accidental: 'sharp', count: 5,
    signs: ['F♯', 'C♯', 'G♯', 'D♯', 'A♯'], keySignature: 'B',
    scaleNames: ['B', 'C♯', 'D♯', 'E', 'F♯', 'G♯', 'A♯', 'B'], relativeMinor: '♯g 小调',
  },
  {
    id: 'F#', tonic: 6, label: 'F♯', name: 'F♯ 大调', accidental: 'sharp', count: 6,
    signs: ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯'], keySignature: 'F#',
    scaleNames: ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯', 'F♯'], relativeMinor: '♯d 小调',
  },
  {
    id: 'Db', tonic: 1, label: 'D♭', name: 'D♭ 大调', accidental: 'flat', count: 5,
    signs: ['B♭', 'E♭', 'A♭', 'D♭', 'G♭'], keySignature: 'Db',
    scaleNames: ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C', 'D♭'], relativeMinor: '♭b 小调',
  },
  {
    id: 'Ab', tonic: 8, label: 'A♭', name: 'A♭ 大调', accidental: 'flat', count: 4,
    signs: ['B♭', 'E♭', 'A♭', 'D♭'], keySignature: 'Ab',
    scaleNames: ['A♭', 'B♭', 'C', 'D♭', 'E♭', 'F', 'G', 'A♭'], relativeMinor: 'f 小调',
  },
  {
    id: 'Eb', tonic: 3, label: 'E♭', name: 'E♭ 大调', accidental: 'flat', count: 3,
    signs: ['B♭', 'E♭', 'A♭'], keySignature: 'Eb',
    scaleNames: ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D', 'E♭'], relativeMinor: 'c 小调',
  },
  {
    id: 'Bb', tonic: 10, label: 'B♭', name: 'B♭ 大调', accidental: 'flat', count: 2,
    signs: ['B♭', 'E♭'], keySignature: 'Bb',
    scaleNames: ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A', 'B♭'], relativeMinor: 'g 小调',
  },
  {
    id: 'F', tonic: 5, label: 'F', name: 'F 大调', accidental: 'flat', count: 1,
    signs: ['B♭'], keySignature: 'F',
    scaleNames: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E', 'F'], relativeMinor: 'd 小调',
  },
]

export function getKeySignature(id: string): KeySignatureDef {
  return KEY_SIGNATURES.find((k) => k.id === id) ?? KEY_SIGNATURES[0]
}

export function keyScaleMidis(key: KeySignatureDef, baseMidi = 60): number[] {
  const root = baseMidi + key.tonic
  return [0, 2, 4, 5, 7, 9, 11, 12].map((step) => root + step)
}

export function keySignSummary(key: KeySignatureDef): string {
  if (key.count === 0) return '没有升降号'
  const kind = key.accidental === 'sharp' ? '升号' : '降号'
  return `${kind} ${key.count} 个：${key.signs.join('、')}`
}

export function randomMidi(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
