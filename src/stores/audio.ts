import { defineStore } from 'pinia'
import { watch } from 'vue'

export type NoteTimbre = 'piano' | 'soft' | 'bright'
export type ClickTimbre = 'classic' | 'soft' | 'wood'

interface AudioState {
  volume: number
  timbre: NoteTimbre
  clickTimbre: ClickTimbre
}

const STORAGE_KEY = 'piano-lab-audio'

// 默认值与加入音频设置前的声音完全一致，老用户不会突然觉得音量变了
const defaults: AudioState = { volume: 100, timbre: 'piano', clickTimbre: 'classic' }
const noteTimbres: NoteTimbre[] = ['piano', 'soft', 'bright']
const clickTimbres: ClickTimbre[] = ['classic', 'soft', 'wood']

function load(): AudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaults }
    const parsed = JSON.parse(raw) as Partial<AudioState>
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : defaults.volume
    return {
      volume,
      timbre: noteTimbres.includes(parsed.timbre as NoteTimbre) ? (parsed.timbre as NoteTimbre) : defaults.timbre,
      clickTimbre: clickTimbres.includes(parsed.clickTimbre as ClickTimbre)
        ? (parsed.clickTimbre as ClickTimbre)
        : defaults.clickTimbre,
    }
  } catch {
    return { ...defaults }
  }
}

export const useAudioStore = defineStore('audio', {
  state: (): AudioState => load(),

  actions: {
    setVolume(value: number) {
      if (!Number.isFinite(value)) return
      this.volume = Math.max(0, Math.min(100, Math.round(value)))
    },
    setTimbre(value: NoteTimbre) {
      if (noteTimbres.includes(value)) this.timbre = value
    },
    setClickTimbre(value: ClickTimbre) {
      if (clickTimbres.includes(value)) this.clickTimbre = value
    },
    reset() {
      this.$patch(defaults)
    },
  },
})

export const usePersistAudio = (store: ReturnType<typeof useAudioStore>) => {
  watch(
    () => store.$state,
    (state) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    },
    { deep: true },
  )
}
