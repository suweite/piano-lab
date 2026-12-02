import { defineStore } from 'pinia'
import { watch } from 'vue'

type Counter = { total: number; correct: number }
type DailyLog = Record<string, Counter>

export type MistakeModule = 'notes' | 'intervals' | 'chords' | 'solfege' | 'scales' | 'keys' | 'sight' | 'rhythmEar' | 'songs' | 'hands' | 'progression'
export type Mistake = {
  id: string
  module: MistakeModule
  question: string
  answer: string
  wrong: string
  count: number
  lastAt: number
}

export const MISTAKE_MODULE_NAMES: Record<MistakeModule, string> = {
  notes: '认音',
  intervals: '音程',
  chords: '和弦',
  solfege: '简谱',
  scales: '音阶',
  keys: '调号',
  sight: '视奏',
  rhythmEar: '节奏听辨',
  songs: '曲目库',
  hands: '双手配合',
  progression: '和弦进行',
}

interface ProgressState {
  notes: Counter
  intervals: Counter
  chords: Counter
  solfege: Counter
  scales: Counter
  keys: Counter
  sight: Counter
  rhythmEar: Counter
  songs: Counter
  hands: Counter
  progression: Counter
  rhythmSessions: number
  daily: DailyLog
  mistakes: Mistake[]
  streak: number
  lastActiveDate: string
}

interface ProgressBackup {
  app: string
  version: number
  exportedAt: string
  progress: ProgressState
}

const STORAGE_KEY = 'piano-lab-progress'

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function load(): ProgressState {
  const fallback: ProgressState = {
    notes: { total: 0, correct: 0 },
    intervals: { total: 0, correct: 0 },
    chords: { total: 0, correct: 0 },
    solfege: { total: 0, correct: 0 },
    scales: { total: 0, correct: 0 },
    keys: { total: 0, correct: 0 },
    sight: { total: 0, correct: 0 },
    rhythmEar: { total: 0, correct: 0 },
    songs: { total: 0, correct: 0 },
    hands: { total: 0, correct: 0 },
    progression: { total: 0, correct: 0 },
    rhythmSessions: 0,
    daily: {},
    mistakes: [],
    streak: 0,
    lastActiveDate: '',
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<ProgressState>
    return {
      notes: { ...fallback.notes, ...parsed.notes },
      intervals: { ...fallback.intervals, ...parsed.intervals },
      chords: { ...fallback.chords, ...parsed.chords },
      solfege: { ...fallback.solfege, ...parsed.solfege },
      scales: { ...fallback.scales, ...parsed.scales },
      keys: { ...fallback.keys, ...parsed.keys },
      sight: { ...fallback.sight, ...parsed.sight },
      rhythmEar: { ...fallback.rhythmEar, ...parsed.rhythmEar },
      songs: { ...fallback.songs, ...parsed.songs },
      hands: { ...fallback.hands, ...parsed.hands },
      progression: { ...fallback.progression, ...parsed.progression },
      rhythmSessions: parsed.rhythmSessions ?? 0,
      daily: normalizeDaily(parsed.daily),
      mistakes: normalizeMistakes(parsed.mistakes),
      streak: parsed.streak ?? 0,
      lastActiveDate: parsed.lastActiveDate ?? '',
    }
  } catch {
    return fallback
  }
}

function nonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.max(0, Math.floor(value))
}

function normalizeCounter(value: unknown): Counter {
  if (!value || typeof value !== 'object') return { total: 0, correct: 0 }
  const raw = value as Record<string, unknown>
  const total = nonNegativeInt(raw.total)
  return { total, correct: Math.min(nonNegativeInt(raw.correct), total) }
}

function normalizeDaily(value: unknown): DailyLog {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: DailyLog = {}
  const entries = Object.entries(value as Record<string, unknown>).slice(0, 2000)
  for (const [date, item] of entries) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    const counter = normalizeCounter(item)
    if (counter.total > 0) result[date] = counter
  }
  return result
}

const mistakeModules: MistakeModule[] = ['notes', 'intervals', 'chords', 'solfege', 'scales', 'keys', 'sight', 'rhythmEar', 'songs', 'hands', 'progression']

function normalizeMistakes(value: unknown): Mistake[] {
  if (!Array.isArray(value)) return []
  const result: Mistake[] = []
  for (const raw of value.slice(0, 200)) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Record<string, unknown>
    const module = item.module
    if (typeof module !== 'string' || !mistakeModules.includes(module as MistakeModule)) continue
    const question = typeof item.question === 'string' ? item.question.slice(0, 200) : ''
    const answer = typeof item.answer === 'string' ? item.answer.slice(0, 300) : ''
    if (!question || !answer) continue
    result.push({
      id: typeof item.id === 'string' ? item.id.slice(0, 240) : `${module}|${question}`,
      module: module as MistakeModule,
      question,
      answer,
      wrong: typeof item.wrong === 'string' ? item.wrong.slice(0, 80) : '',
      count: Math.max(1, Math.min(nonNegativeInt(item.count), 9999)),
      lastAt: nonNegativeInt(item.lastAt),
    })
  }
  return result
}

export function parseBackup(json: string): ProgressState {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('文件不是有效的 JSON 格式')
  }

  if (!parsed || typeof parsed !== 'object') throw new Error('文件内容无法识别')
  const outer = parsed as Record<string, unknown>
  const nested = outer.progress
  const raw = nested && typeof nested === 'object' ? (nested as Record<string, unknown>) : outer

  const knownKeys = ['notes', 'intervals', 'chords', 'solfege', 'scales', 'keys', 'sight', 'rhythmEar', 'songs', 'hands', 'progression', 'rhythmSessions', 'daily', 'mistakes', 'streak', 'lastActiveDate']
  if (!knownKeys.some((key) => key in raw)) throw new Error('文件不是本应用的学习进度备份')

  return {
    notes: normalizeCounter(raw.notes),
    intervals: normalizeCounter(raw.intervals),
    chords: normalizeCounter(raw.chords),
    solfege: normalizeCounter(raw.solfege),
    scales: normalizeCounter(raw.scales),
    keys: normalizeCounter(raw.keys),
    sight: normalizeCounter(raw.sight),
    rhythmEar: normalizeCounter(raw.rhythmEar),
    songs: normalizeCounter(raw.songs),
    hands: normalizeCounter(raw.hands),
    progression: normalizeCounter(raw.progression),
    rhythmSessions: nonNegativeInt(raw.rhythmSessions),
    daily: normalizeDaily(raw.daily),
    mistakes: normalizeMistakes(raw.mistakes),
    streak: nonNegativeInt(raw.streak),
    lastActiveDate: typeof raw.lastActiveDate === 'string' ? raw.lastActiveDate : '',
  }
}

export const useProgressStore = defineStore('progress', {
  state: (): ProgressState => load(),

  getters: {
    accuracy(state): Record<'notes' | 'intervals' | 'chords' | 'solfege' | 'scales' | 'keys' | 'sight' | 'rhythmEar' | 'songs' | 'hands' | 'progression', number> {
      const rate = (c: Counter) => (c.total === 0 ? 0 : Math.round((c.correct / c.total) * 100))
      return {
        notes: rate(state.notes),
        intervals: rate(state.intervals),
        chords: rate(state.chords),
        solfege: rate(state.solfege),
        scales: rate(state.scales),
        keys: rate(state.keys),
        sight: rate(state.sight),
        rhythmEar: rate(state.rhythmEar),
        songs: rate(state.songs),
        hands: rate(state.hands),
        progression: rate(state.progression),
      }
    },
    totalAnswered(state): number {
      return (
        state.notes.total +
        state.intervals.total +
        state.chords.total +
        state.solfege.total +
        state.scales.total +
        state.keys.total +
        state.sight.total +
        state.rhythmEar.total +
        state.songs.total +
        state.hands.total +
        state.progression.total
      )
    },
  },

  actions: {
    markActive() {
      const today = todayKey()
      if (this.lastActiveDate === today) return
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
      this.streak = this.lastActiveDate === yKey ? this.streak + 1 : 1
      this.lastActiveDate = today
    },
    recordAnswer(kind: 'notes' | 'intervals' | 'chords' | 'solfege' | 'scales' | 'keys' | 'sight' | 'rhythmEar' | 'songs' | 'hands' | 'progression', correct: boolean) {
      this[kind].total += 1
      if (correct) this[kind].correct += 1
      const today = todayKey()
      if (!this.daily[today]) this.daily[today] = { total: 0, correct: 0 }
      this.daily[today].total += 1
      if (correct) this.daily[today].correct += 1
      this.markActive()
    },
    recordMistake(module: MistakeModule, question: string, answer: string, wrong = '') {
      const id = `${module}|${question}`
      const existing = this.mistakes.find((m) => m.id === id)
      if (existing) {
        existing.count += 1
        existing.lastAt = Date.now()
        existing.wrong = wrong || existing.wrong
        existing.answer = answer
        return
      }
      this.mistakes.unshift({
        id,
        module,
        question: question.slice(0, 200),
        answer: answer.slice(0, 300),
        wrong: wrong.slice(0, 80),
        count: 1,
        lastAt: Date.now(),
      })
      if (this.mistakes.length > 200) this.mistakes.length = 200
    },
    removeMistake(id: string) {
      this.mistakes = this.mistakes.filter((m) => m.id !== id)
    },
    clearMistakes() {
      this.mistakes = []
    },
    recordRhythm() {
      this.rhythmSessions += 1
      this.markActive()
    },
    reset() {
      this.notes = { total: 0, correct: 0 }
      this.intervals = { total: 0, correct: 0 }
      this.chords = { total: 0, correct: 0 }
      this.solfege = { total: 0, correct: 0 }
      this.scales = { total: 0, correct: 0 }
      this.keys = { total: 0, correct: 0 }
      this.sight = { total: 0, correct: 0 }
      this.rhythmEar = { total: 0, correct: 0 }
      this.songs = { total: 0, correct: 0 }
      this.hands = { total: 0, correct: 0 }
      this.progression = { total: 0, correct: 0 }
      this.rhythmSessions = 0
      this.daily = {}
      this.mistakes = []
      this.streak = 0
      this.lastActiveDate = ''
    },
    exportData(): ProgressBackup {
      return {
        app: 'piano-lab',
        version: 1,
        exportedAt: new Date().toISOString(),
        progress: { ...this.$state },
      }
    },
    importData(json: string) {
      this.$patch(parseBackup(json))
    },
  },
})

export const usePersistProgress = (store: ReturnType<typeof useProgressStore>) => {
  watch(
    () => store.$state,
    (state) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    },
    { deep: true },
  )
}
