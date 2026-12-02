<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { playMidi, unlockAudio } from '@/composables/useSynth'
import { NOTE_NAMES, NOTE_NAMES_CN } from '@/utils/music'

const store = useProgressStore()
const ROUND_SIZE = 10

const WHITE_KEYS = [60, 62, 64, 65, 67, 69, 71]
const NUMBER_LABELS = ['1', '2', '3', '4', '5', '6', '7']

const KEY_MAP: Record<string, number> = {
  a: 60,
  s: 62,
  d: 64,
  f: 65,
  g: 67,
  h: 69,
  j: 71,
  w: 61,
  e: 63,
  t: 66,
  y: 68,
  u: 70,
}

const KEY_HINTS: Record<number, string> = {
  60: 'A',
  61: 'W',
  62: 'S',
  63: 'E',
  64: 'D',
  65: 'F',
  66: 'T',
  67: 'G',
  68: 'Y',
  69: 'H',
  70: 'U',
  71: 'J',
}

const modes = [
  { id: 'number', label: '简谱数字' },
  { id: 'syllable', label: '唱名' },
  { id: 'note', label: '音名' },
] as const

type Mode = (typeof modes)[number]['id']

const mode = ref<Mode>('number')
const showGuide = ref(true)
const showAnswer = ref(false)
const showKeyHints = ref(false)
const index = ref(0)
const questionIndex = ref(0)
const chosen = ref<number | null>(null)
const answered = ref(false)
const correct = ref(false)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
let nextTimer: ReturnType<typeof setTimeout> | null = null

const target = computed(() => WHITE_KEYS[index.value])
const noteName = computed(() => NOTE_NAMES[target.value % 12])
const syllable = computed(() => NOTE_NAMES_CN[target.value % 12] || '')
const numberLabel = computed(() => NUMBER_LABELS[index.value])
const answerNote = computed(() => `${noteName.value}${Math.floor(target.value / 12) - 1}`)
const primary = computed(() => {
  if (mode.value === 'syllable') return syllable.value
  if (mode.value === 'note') return noteName.value
  return numberLabel.value
})
const secondary = computed(() => {
  if (mode.value === 'number') return [syllable.value, noteName.value]
  if (mode.value === 'syllable') return [numberLabel.value, noteName.value]
  return [numberLabel.value, syllable.value]
})
const answerText = computed(() => {
  if (mode.value === 'number') return `「${numberLabel.value}」唱作 ${syllable.value}，对应音名 ${answerNote.value}`
  if (mode.value === 'syllable') return `「${syllable.value}」是简谱里的 ${numberLabel.value}，对应音名 ${answerNote.value}`
  return `音名「${answerNote.value}」唱作 ${syllable.value}，简谱写作 ${numberLabel.value}`
})
const accuracyLabel = computed(() =>
  sessionTotal.value ? `${Math.round((sessionCorrect.value / sessionTotal.value) * 100)}%` : '—',
)

function clearTimer() {
  if (nextTimer) clearTimeout(nextTimer)
  nextTimer = null
}

function newQuestion() {
  clearTimer()
  let next = Math.floor(Math.random() * WHITE_KEYS.length)
  if (next === index.value) next = (next + 1) % WHITE_KEYS.length
  index.value = next
  questionIndex.value += 1
  chosen.value = null
  answered.value = false
  correct.value = false
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  questionIndex.value = 0
  newQuestion()
}

function setMode(value: Mode) {
  if (mode.value === value) return
  mode.value = value
  newQuestion()
}

function playTarget() {
  unlockAudio()
  playMidi(target.value, 0.9)
}

function press(midi: number) {
  if (answered.value) return
  unlockAudio()
  playMidi(midi, 0.7)
  chosen.value = midi
  correct.value = midi === target.value
  sessionTotal.value += 1
  store.recordAnswer('solfege', correct.value)
  if (!correct.value) {
    store.recordMistake('solfege', `简谱：数字 ${numberLabel.value}（${syllable.value}）`, answerText.value, NOTE_NAMES[midi % 12] || String(midi))
  }

  if (correct.value) {
    sessionCorrect.value += 1
    answered.value = true
    setTimeout(() => playMidi(target.value, 0.5, 0.12), 130)
    nextTimer = setTimeout(() => {
      if (questionIndex.value >= ROUND_SIZE) resetSession()
      else newQuestion()
    }, 1300)
  }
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
  clearTimer()
})

newQuestion()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">简谱练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">屏幕给一个提示，你按对应的琴键——用电脑键盘或点下方琴键都行。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">三套记号，说的是同一个音</h2>
            <p class="mt-0.5 text-xs text-ink-400">先花半分钟看懂，后面做题就顺了</p>
          </div>
        </div>
        <button
          class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="showGuide = !showGuide"
        >
          {{ showGuide ? '收起说明' : '展开说明' }}
        </button>
      </div>

      <div v-if="showGuide" class="mt-5">
        <div class="overflow-hidden rounded-xl border border-ink-200">
          <div class="grid grid-cols-[88px_repeat(7,1fr)] text-center text-xs">
            <div class="bg-ink-50 py-2 font-semibold text-ink-500">记号</div>
            <div v-for="(n, i) in NUMBER_LABELS" :key="`num-${i}`" class="bg-brand-50 py-2 font-semibold text-brand-700">{{ n }}</div>
            <div class="border-t border-ink-100 bg-ink-50 py-2 font-semibold text-ink-500">唱名</div>
            <div v-for="s in ['do', 're', 'mi', 'fa', 'sol', 'la', 'si']" :key="s" class="border-t border-ink-100 bg-white py-2 text-ink-700">{{ s }}</div>
            <div class="border-t border-ink-100 bg-ink-50 py-2 font-semibold text-ink-500">音名</div>
            <div v-for="n in ['C', 'D', 'E', 'F', 'G', 'A', 'B']" :key="n" class="border-t border-ink-100 bg-white py-2 text-ink-700">{{ n }}</div>
          </div>
        </div>
        <p class="mt-3 text-xs leading-5 text-ink-500">
          音名是固定的（C 永远是那个白键）；简谱数字是唱名的数字写法，<strong class="font-semibold text-ink-700">1=do、2=re……7=si</strong>。
          这里能一一对应，是因为<strong class="font-semibold text-ink-700">默认按 C 大调</strong>（没有升降号）；
          换成别的调，do 和 1 会跟着主音走。
        </p>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">
            第 {{ questionIndex }} / {{ ROUND_SIZE }} 题
          </span>
          <span class="text-xs text-ink-500">已作答 <strong class="font-semibold text-ink-800">{{ sessionTotal }}</strong></span>
          <span class="text-xs text-ink-500">正确率 <strong class="font-semibold text-ink-800">{{ accuracyLabel }}</strong></span>
          <span class="text-xs text-ink-400">累计 {{ store.solfege.total }} 次 · {{ store.accuracy.solfege }}% 正确率</span>
          <span
            v-if="chosen !== null"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="correct ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ correct ? '✓ 答对了' : '✗ 答错了，再试试' }}
          </span>
        </div>
        <button
          class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600"
          @click="resetSession"
        >
          重置本轮
        </button>
      </div>

      <div class="relative sm:pt-24">
        <div class="mb-4 sm:absolute sm:left-0 sm:top-3 sm:mb-0">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-ink-500">提示类型</span>
            <div class="flex rounded-lg bg-ink-100 p-0.5">
              <button
                v-for="m in modes"
                :key="m.id"
                class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
                :class="mode === m.id ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
                :title="`以${m.label}为主，同时显示另外两种`"
                @click="setMode(m.id)"
              >
                {{ m.label }}
              </button>
            </div>
          </div>
          <p class="mt-1.5 text-[11px] leading-4 text-ink-400">
            三种记号会同时显示，选中的那种放大
          </p>
        </div>
        <button
          class="mb-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:absolute sm:right-0 sm:top-3 sm:mb-0 sm:w-auto"
          @click="playTarget"
        >
          <AppIcon name="volume" :size="15" /> 听一听
        </button>

        <div class="text-center">
          <div class="flex items-center justify-center gap-4">
            <span class="text-6xl font-bold tracking-tight text-brand-600">{{ primary }}</span>
            <div class="flex flex-col items-center gap-0.5 text-left">
              <span v-for="value in secondary" :key="value" class="text-lg font-semibold leading-tight text-ink-500">{{ value }}</span>
            </div>
          </div>
          <div class="relative mt-4">
            <div class="mb-2 flex justify-end sm:absolute sm:-top-9 sm:right-0 sm:mb-0">
              <span class="flex items-center gap-2">
                <span class="text-xs font-semibold text-ink-500">键盘按键</span>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="showKeyHints"
                  class="relative h-5 w-9 shrink-0 rounded-full transition-colors"
                  :class="showKeyHints ? 'bg-brand-500' : 'bg-ink-300'"
                  :title="showKeyHints ? '键盘按键已显示，点击隐藏' : '键盘按键已隐藏，点击显示'"
                  @click="showKeyHints = !showKeyHints"
                >
                  <span
                    class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
                    :class="showKeyHints ? 'left-[18px]' : 'left-0.5'"
                  />
                </button>
              </span>
            </div>
            <PianoKeyboard
              :start-midi="60"
              :end-midi="71"
              :highlight="showAnswer || (answered && correct) ? [target] : []"
              :key-hints="showKeyHints ? KEY_HINTS : {}"
              @press="press"
            />
          </div>
          <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
            <div class="flex items-start justify-between gap-2">
              <span class="text-sm font-semibold text-ink-900">答案</span>
              <button
                class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
                @click="showAnswer = false"
              >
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
      </div>
    </section>
  </div>
</template>
