<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import SightStaff from '@/components/SightStaff.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import { useProgressStore } from '@/stores/progress'
import { midiToName } from '@/utils/music'
import { getSong, phraseNotes, SONGS } from '@/utils/songs'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

const KEY_MAP: Record<string, number> = {
  a: 60, s: 62, d: 64, f: 65, g: 67, h: 69, j: 71, k: 72,
  w: 61, e: 63, t: 66, y: 68, u: 70,
}
const KEY_HINTS: Record<number, string> = {
  60: 'A', 61: 'W', 62: 'S', 63: 'E', 64: 'D', 65: 'F', 66: 'T',
  67: 'G', 68: 'Y', 69: 'H', 70: 'U', 71: 'J', 72: 'K',
}

const showGuide = ref(true)
const showAnswer = ref(false)
const showKeyHints = ref(false)
const selectedId = ref(SONGS[0].id)
const song = computed(() => getSong(selectedId.value))
const phraseIndex = ref(0)
const playedIndex = ref(0)
const attempts = ref(0)
const hits = ref(0)
const finished = ref(false)
const feedback = ref<'correct' | 'wrong' | null>(null)
const keyFlash = ref<number | null>(null)

let nextTimer: ReturnType<typeof setTimeout> | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null

const measures = computed(() => song.value.phrases[phraseIndex.value]?.measures ?? [])
const notes = computed(() => phraseNotes(song.value, phraseIndex.value))
const currentNote = computed(() => notes.value[playedIndex.value] ?? null)
const accuracyLabel = computed(() => (attempts.value ? `${Math.round((hits.value / attempts.value) * 100)}%` : '—'))
const answerText = computed(() => {
  const remaining = notes.value.slice(playedIndex.value)
  if (!remaining.length) return '这一句已经弹完了。'
  return `从这里开始依次是：${remaining.map(midiToName).join(' → ')}。`
})
const keyboardHighlight = computed(() => {
  if (keyFlash.value !== null) return [keyFlash.value]
  if (showAnswer.value) return notes.value.slice(playedIndex.value)
  return []
})

function clearTimers() {
  if (nextTimer) clearTimeout(nextTimer)
  if (flashTimer) clearTimeout(flashTimer)
  nextTimer = null
  flashTimer = null
  keyFlash.value = null
}

function flashKey(midi: number) {
  if (flashTimer) clearTimeout(flashTimer)
  keyFlash.value = midi
  flashTimer = setTimeout(() => {
    keyFlash.value = null
  }, 220)
}

function reset() {
  clearTimers()
  phraseIndex.value = 0
  playedIndex.value = 0
  attempts.value = 0
  hits.value = 0
  finished.value = false
  feedback.value = null
  showAnswer.value = false
}

function selectSong(id: string) {
  if (selectedId.value === id) return
  selectedId.value = id
  reset()
}

function advancePhrase() {
  if (phraseIndex.value + 1 >= song.value.phrases.length) {
    finished.value = true
    return
  }
  phraseIndex.value += 1
  playedIndex.value = 0
  feedback.value = null
  showAnswer.value = false
}

function press(midi: number) {
  if (finished.value || nextTimer) return
  unlockAudio()
  playMidi(midi, 0.5)

  attempts.value += 1
  const ok = midi === currentNote.value
  store.recordAnswer('songs', ok)

  if (ok) {
    hits.value += 1
    playedIndex.value += 1
    feedback.value = 'correct'
    flashKey(midi)
    if (playedIndex.value >= notes.value.length) {
      feedback.value = null
      nextTimer = setTimeout(advancePhrase, 900)
    }
  } else {
    feedback.value = 'wrong'
    store.recordMistake(
      'songs',
      `《${song.value.title}》第 ${phraseIndex.value + 1} 句第 ${playedIndex.value + 1} 个音`,
      `应弹 ${midiToName(currentNote.value)}，看准它在谱上的高低位置。`,
      midiToName(midi),
    )
  }
}

function playPhrase() {
  unlockAudio()
  notes.value.forEach((midi, i) => playMidi(midi, 0.42, i * 0.48))
}

function onKeydown(event: KeyboardEvent) {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  const el = event.target as HTMLElement | null
  if (el && ['INPUT', 'TEXTAREA'].includes(el.tagName)) return
  const midi = KEY_MAP[event.key.toLowerCase()]
  if (midi === undefined) return
  event.preventDefault()
  press(midi)
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimers()
})
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">曲目库</h1>
      <p class="mt-1.5 text-sm text-ink-500">从一首短曲开始，一句一句连起来弹。这里的旋律都可以免费使用。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：曲目库怎么玩</h2>
            <p class="mt-0.5 text-xs text-ink-400">第一次来？花半分钟看一眼，后面就顺了</p>
          </div>
        </div>
        <button
          class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="showGuide = !showGuide"
        >
          {{ showGuide ? '收起说明' : '展开说明' }}
        </button>
      </div>

      <div v-if="showGuide" class="mt-5 space-y-4">
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">选一首曲子，从第一句开始。</strong>每句只有几小节，弹完一句会自动进入下一句，不用一次记完整首。
          </p>
        </div>
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">看着谱面从左到右弹。</strong>音在谱上越高，琴键就越靠右。按顺序弹对才进入下一个音，弹错可以留在原处再试。
          </p>
        </div>
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">下方 88 键或电脑键盘都能弹。</strong>A S D F G H J K 对应 C4 到 C5。拿不准时可以先点「听这句」，再点底部的「答案已隐藏」。
          </p>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">
            《{{ song.title }}》第 {{ phraseIndex + 1 }} / {{ song.phrases.length }} 句
          </span>
          <span class="text-xs text-ink-500">已弹 <strong class="font-semibold text-ink-700">{{ playedIndex }}/{{ notes.length }}</strong></span>
          <span class="text-xs text-ink-500">准确率 <strong class="font-semibold text-ink-700">{{ accuracyLabel }}</strong></span>
          <span class="text-xs text-ink-400">累计 {{ store.songs.total }} 次 · {{ store.accuracy.songs }}% 正确率</span>
          <span
            v-if="feedback"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="feedback === 'correct' ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ feedback === 'correct' ? '✓ 这个音对了' : '✗ 再看一眼这个音' }}
          </span>
        </div>
        <button class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600" @click="reset">
          从头再来
        </button>
      </div>

      <div class="mt-4 grid gap-2 sm:grid-cols-3">
        <button
          v-for="item in SONGS"
          :key="item.id"
          class="rounded-xl border px-3 py-2.5 text-left transition-colors"
          :class="selectedId === item.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:border-brand-200'"
          @click="selectSong(item.id)"
        >
          <span class="block text-sm font-semibold" :class="selectedId === item.id ? 'text-brand-700' : 'text-ink-700'">
            {{ item.title }}
          </span>
          <span class="mt-0.5 block text-[11px] leading-4 text-ink-400">{{ item.desc }}</span>
        </button>
      </div>

      <div class="relative mt-5 sm:pt-12">
        <button
          class="mb-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:absolute sm:right-0 sm:top-3 sm:mb-0 sm:w-auto"
          @click="playPhrase"
        >
          <AppIcon name="volume" :size="15" /> 听这句
        </button>

        <div class="text-center">
          <div class="text-xs font-semibold text-ink-400">从左到右弹出这句旋律</div>
          <div class="mt-1 text-sm font-semibold text-brand-600">当前是第 {{ Math.min(playedIndex + 1, notes.length) }} 个音</div>
        </div>

        <div class="mt-4 flex justify-center overflow-x-auto">
          <SightStaff :measures="measures" :highlight-index="playedIndex" :width="720" :height="300" />
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          <span
            v-for="(note, i) in notes"
            :key="`${i}-${note}`"
            class="h-2.5 w-2.5 rounded-full transition-colors"
            :class="i < playedIndex ? 'bg-brand-500' : i === playedIndex ? 'bg-brand-200 ring-2 ring-brand-400' : 'bg-ink-200'"
          />
        </div>

        <div class="mt-4">
          <div class="mb-2 flex flex-wrap items-center justify-end gap-4">
            <ToggleSwitch v-model="showKeyHints" label="键盘按键" />
          </div>
          <PianoKeyboard
            :start-midi="21"
            :end-midi="108"
            :highlight="keyboardHighlight"
            :key-hints="showKeyHints ? KEY_HINTS : {}"
            :disabled="finished"
            @press="press"
          />
        </div>

        <div v-if="finished" class="mt-5 rounded-xl border border-brand-200 bg-brand-50 p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-semibold text-brand-700">《{{ song.title }}》弹完了</div>
              <p class="mt-1 text-xs leading-5 text-ink-700">
                准确率 {{ accuracyLabel }} · 弹错 {{ attempts - hits }} 次 · 共 {{ song.phrases.length }} 句。可以再来一遍，或换一首试试。
              </p>
            </div>
            <button
              class="rounded-lg bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
              @click="reset"
            >
              再弹一遍
            </button>
          </div>
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex items-start justify-between gap-2">
            <span class="text-sm font-semibold text-ink-900">答案 · 剩下的音</span>
            <button class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700" @click="showAnswer = false">
              隐藏答案
            </button>
          </div>
          <p class="mt-2 text-sm leading-6 text-ink-700">{{ answerText }}</p>
        </div>
        <button
          v-else
          class="mt-5 w-full rounded-xl border border-dashed border-ink-200 py-2.5 text-xs font-medium text-ink-400 transition-colors hover:border-brand-200 hover:text-brand-600"
          @click="showAnswer = true"
        >
          答案已隐藏 · 点击显示答案
        </button>
      </div>
    </section>
  </div>
</template>
