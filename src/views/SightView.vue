<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import SightStaff from '@/components/SightStaff.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { midiToName, pickRandom } from '@/utils/music'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

const SCALE = [60, 62, 64, 65, 67, 69, 71, 72]

const KEY_MAP: Record<string, number> = {
  a: 60, s: 62, d: 64, f: 65, g: 67, h: 69, j: 71, k: 72,
  w: 61, e: 63, t: 66, y: 68, u: 70,
}

const KEY_HINTS: Record<number, string> = {
  60: 'A', 61: 'W', 62: 'S', 63: 'E', 64: 'D', 65: 'F', 66: 'T',
  67: 'G', 68: 'Y', 69: 'H', 70: 'U', 71: 'J', 72: 'K',
}

const lengths = [
  { id: 2, label: '短句 · 2 小节' },
  { id: 4, label: '长句 · 4 小节' },
] as const

type Length = (typeof lengths)[number]['id']

const phraseLength = ref<Length>(2)
const showGuide = ref(true)
const showAnswer = ref(false)
const showKeyHints = ref(false)
const measures = ref<number[][]>([])
const playedIndex = ref(0)
const attempts = ref(0)
const hits = ref(0)
const elapsed = ref(0)
const finished = ref(false)
const started = ref(false)
const feedback = ref<'correct' | 'wrong' | null>(null)
const phraseIndex = ref(0)
const sessionPhrases = ref(0)
const keyFlash = ref<number | null>(null)

let timer: ReturnType<typeof setInterval> | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null

const notes = computed(() => measures.value.flat())
const currentNote = computed(() => notes.value[playedIndex.value] ?? null)
const accuracyLabel = computed(() =>
  attempts.value ? `${Math.round((hits.value / attempts.value) * 100)}%` : '—',
)
const referenceSeconds = computed(() => notes.value.length * 3)
const answerText = computed(() => {
  const remaining = notes.value.slice(playedIndex.value)
  if (!remaining.length) return '这句已经弹完了，可以点「再来一题」练下一句。'
  return `从这里开始依次是：${remaining.map(midiToName).join(' → ')}。先看第 ${playedIndex.value + 1} 个音在谱上的位置，再按对应琴键。`
})
const keyboardHighlight = computed(() => {
  if (keyFlash.value !== null) return [keyFlash.value]
  if (showAnswer.value) return notes.value.slice(playedIndex.value)
  return []
})

function generatePhrase(): number[][] {
  const count = phraseLength.value * 4
  const result: number[] = []
  let index = pickRandom([0, 1, 2, 3])
  for (let i = 0; i < count; i += 1) {
    result.push(SCALE[index])
    if (i < count - 1) {
      const step = pickRandom([-2, -1, -1, 0, 1, 1, 2])
      index = Math.max(0, Math.min(SCALE.length - 1, index + step))
    }
  }
  result[count - 1] = pickRandom([60, 72])

  const chunked: number[][] = []
  for (let i = 0; i < result.length; i += 4) chunked.push(result.slice(i, i + 4))
  return chunked
}

function stopTimer() {
  if (timer) clearInterval(timer)
  timer = null
}

function startTimer() {
  if (started.value) return
  started.value = true
  timer = setInterval(() => {
    elapsed.value += 1
  }, 1000)
}

function clearFlash() {
  if (flashTimer) clearTimeout(flashTimer)
  flashTimer = null
  keyFlash.value = null
}

function flashKey(midi: number) {
  clearFlash()
  keyFlash.value = midi
  flashTimer = setTimeout(() => {
    keyFlash.value = null
  }, 220)
}

function newPhrase() {
  stopTimer()
  clearFlash()
  measures.value = generatePhrase()
  playedIndex.value = 0
  attempts.value = 0
  hits.value = 0
  elapsed.value = 0
  finished.value = false
  started.value = false
  feedback.value = null
  showAnswer.value = false
  phraseIndex.value += 1
}

function resetSession() {
  sessionPhrases.value = 0
  phraseIndex.value = 0
  newPhrase()
}

function setLength(next: Length) {
  if (phraseLength.value === next) return
  phraseLength.value = next
  newPhrase()
}

function press(midi: number) {
  if (finished.value) return
  startTimer()
  unlockAudio()
  playMidi(midi, 0.5)

  attempts.value += 1
  const ok = midi === currentNote.value
  store.recordAnswer('sight', ok)

  if (ok) {
    hits.value += 1
    playedIndex.value += 1
    feedback.value = 'correct'
    flashKey(midi)
    if (playedIndex.value >= notes.value.length) {
      finished.value = true
      feedback.value = null
      sessionPhrases.value += 1
      stopTimer()
    }
  } else {
    feedback.value = 'wrong'
    store.recordMistake(
      'sight',
      `视奏：乐句第 ${playedIndex.value + 1} 个音`,
      `这里应弹 ${midiToName(currentNote.value)}，看准它在线间的位置再按。`,
      midiToName(midi),
    )
  }
}

function playPhrase() {
  unlockAudio()
  notes.value.forEach((midi, i) => playMidi(midi, 0.4, i * 0.45))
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
  stopTimer()
  clearFlash()
})

newPhrase()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">视奏训练</h1>
      <p class="mt-1.5 text-sm text-ink-500">看着一小段谱，从左到右把音依次弹出来。不用背，第一次看着弹就行。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒视奏入门</h2>
            <p class="mt-0.5 text-xs text-ink-400">第一次来？花半分钟看一眼，后面做题就顺了</p>
          </div>
        </div>
        <button
          class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="showGuide = !showGuide"
        >
          {{ showGuide ? '收起说明' : '展开说明' }}
        </button>
      </div>

      <div v-if="showGuide" class="mt-5 grid gap-6 md:grid-cols-[290px_1fr]">
        <div class="rounded-xl border border-ink-200 bg-ink-50/60 p-3">
          <div class="mb-2 text-xs font-semibold text-ink-500">谱面示意 · 4 拍一句</div>
          <svg
            viewBox="0 0 280 150"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="四拍谱面示意，四个音符从左到右依次弹奏"
          >
            <g stroke="currentColor" stroke-width="1" class="text-ink-300">
              <line x1="16" y1="34" x2="264" y2="34" />
              <line x1="16" y1="48" x2="264" y2="48" />
              <line x1="16" y1="62" x2="264" y2="62" />
              <line x1="16" y1="76" x2="264" y2="76" />
              <line x1="16" y1="90" x2="264" y2="90" />
            </g>
            <text x="20" y="84" font-size="11" class="fill-ink-500">谱号</text>
            <g fill="#2563eb">
              <ellipse cx="88" cy="62" rx="7" ry="5" transform="rotate(-20 88 62)" />
              <ellipse cx="136" cy="48" rx="7" ry="5" transform="rotate(-20 136 48)" />
              <ellipse cx="184" cy="76" rx="7" ry="5" transform="rotate(-20 184 76)" />
              <ellipse cx="232" cy="34" rx="7" ry="5" transform="rotate(-20 232 34)" />
            </g>
            <g stroke="#2563eb" stroke-width="2">
              <line x1="95" y1="62" x2="95" y2="30" />
              <line x1="143" y1="48" x2="143" y2="16" />
              <line x1="191" y1="76" x2="191" y2="44" />
              <line x1="239" y1="34" x2="239" y2="2" />
            </g>
            <g font-size="11" text-anchor="middle" class="fill-ink-500">
              <text x="88" y="116">1</text>
              <text x="136" y="116">2</text>
              <text x="184" y="116">3</text>
              <text x="232" y="116">4</text>
            </g>
            <text x="140" y="140" text-anchor="middle" font-size="11" class="fill-ink-500">从左到右，一个音符弹一下</text>
          </svg>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">视奏就是看着谱第一次弹出来。</strong>不用提前背，看到什么就弹什么，弹错也没关系。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">一小节 4 拍，每个音符占 1 拍。</strong>从左到右按顺序弹：音在谱上越高，琴键就越靠右。先别管速度，顺序对最重要。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">下方 88 键或电脑键盘都能弹。</strong>A S D F G H J K 对应 C4 到 C5，弹对一个音符，上方序号就亮一个。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            用时只是参考，不会因为你弹得慢就判错。刚开始选「短句 · 2 小节」，熟了再换长句。
          </div>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">
            第 {{ phraseIndex }} 句
          </span>
          <span class="text-xs text-ink-500">已弹 <strong class="font-semibold text-ink-800">{{ playedIndex }}/{{ notes.length }}</strong></span>
          <span class="text-xs text-ink-500">准确率 <strong class="font-semibold text-ink-800">{{ accuracyLabel }}</strong></span>
          <span class="text-xs text-ink-500">用时 <strong class="font-semibold text-ink-800">{{ elapsed }}s</strong> / 参考 {{ referenceSeconds }}s</span>
          <span class="text-xs text-ink-400">累计 {{ store.sight.total }} 次 · {{ store.accuracy.sight }}% 正确率</span>
          <span
            v-if="feedback"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="feedback === 'correct' ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ feedback === 'correct' ? '✓ 这个音对了' : '✗ 再看一眼这个音' }}
          </span>
        </div>
        <button class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600" @click="resetSession">
          重置本轮
        </button>
      </div>

      <div class="relative sm:pt-12">
        <div class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 sm:absolute sm:left-0 sm:top-3 sm:mb-0">
          <span class="text-xs font-semibold text-ink-500">长度</span>
          <div class="flex rounded-lg bg-ink-100 p-0.5">
            <button
              v-for="item in lengths"
              :key="item.id"
              class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="phraseLength === item.id ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
              @click="setLength(item.id)"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <button
          class="mb-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:absolute sm:right-0 sm:top-3 sm:mb-0 sm:w-auto"
          @click="playPhrase"
        >
          <AppIcon name="volume" :size="15" /> 先听一遍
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
            :start-midi="21"
            :end-midi="108"
            :highlight="keyboardHighlight"
            :key-hints="showKeyHints ? KEY_HINTS : {}"
            :disabled="finished"
            @press="press"
          />
        </div>

        <div v-if="finished" class="mt-5 rounded-xl border border-mint-200 bg-mint-50 p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-semibold text-mint-800">这句弹完了</div>
              <p class="mt-1 text-xs leading-5 text-ink-700">
                准确率 {{ accuracyLabel }} · 用时 {{ elapsed }} 秒 · 弹错 {{ attempts - hits }} 次 · 已完成 {{ sessionPhrases }} 句
              </p>
            </div>
            <button
              class="rounded-lg bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
              @click="newPhrase"
            >
              再来一题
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
