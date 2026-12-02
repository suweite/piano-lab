<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import {
  KEY_SIGNATURES,
  getKeySignature,
  keyScaleMidis,
  keySignSummary,
  pickRandom,
  type KeySignatureDef,
} from '@/utils/music'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()
const ROUND_SIZE = 10

type Mode = 'sign-to-tonic' | 'tonic-to-sign'

const modes: { id: Mode; label: string; question: string }[] = [
  { id: 'sign-to-tonic', label: '看调号选主音', question: '这个调号属于哪个大调？' },
  { id: 'tonic-to-sign', label: '看主音选调号', question: '这个主音的大调用什么调号？' },
]

const mode = ref<Mode>('sign-to-tonic')
const questionKeyId = ref('G')
const selectedKeyId = ref('C')
const chosen = ref<string | null>(null)
const answered = ref(false)
const correct = ref(false)
const questionIndex = ref(0)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
const showAnswer = ref(false)
const showGuide = ref(true)
const showKeyLabels = ref(false)
let nextTimer: ReturnType<typeof setTimeout> | null = null

const circleItems = KEY_SIGNATURES.map((key, i) => {
  const angle = ((i * 30 - 90) * Math.PI) / 180
  return { key, x: 160 + 116 * Math.cos(angle), y: 160 + 116 * Math.sin(angle) }
})

const questionKey = computed(() => getKeySignature(questionKeyId.value))
const selectedKey = computed(() => getKeySignature(selectedKeyId.value))
const currentMode = computed(() => modes.find((m) => m.id === mode.value) ?? modes[0])
const signText = computed(() => keySignSummary(questionKey.value))
const accuracyLabel = computed(() =>
  sessionTotal.value ? `${Math.round((sessionCorrect.value / sessionTotal.value) * 100)}%` : '—',
)

const options = computed(() => {
  const pool = KEY_SIGNATURES.filter((k) => k.id !== questionKeyId.value)
  const picked: KeySignatureDef[] = []
  while (picked.length < 3) {
    const key = pickRandom(pool)
    if (!picked.some((p) => p.id === key.id)) picked.push(key)
  }
  picked.push(questionKey.value)
  return picked.sort(() => Math.random() - 0.5)
})

const answerText = computed(() => {
  const key = questionKey.value
  const sign = keySignSummary(key)
  const detail = `音阶：${key.scaleNames.join(' → ')}；关系小调：${key.relativeMinor}。`
  return mode.value === 'sign-to-tonic'
    ? `${sign}，对应 ${key.name}，主音是 ${key.label}。${detail}`
    : `主音 ${key.label} 对应 ${key.name}，调号是 ${sign}。${detail}`
})

const selectedOneOctave = computed(() => keyScaleMidis(selectedKey.value))
const selectedKeyboardHighlights = computed(() => {
  const pitchClasses = new Set(selectedOneOctave.value.slice(0, 7).map((m) => m % 12))
  const result: number[] = []
  for (let midi = 21; midi <= 108; midi += 1) {
    if (pitchClasses.has(midi % 12)) result.push(midi)
  }
  return result
})

function optionLabel(key: KeySignatureDef): string {
  return mode.value === 'sign-to-tonic' ? key.label : key.name
}

function clearTimer() {
  if (nextTimer) clearTimeout(nextTimer)
  nextTimer = null
}

function newQuestion() {
  clearTimer()
  const pool = KEY_SIGNATURES.filter((k) => k.id !== questionKeyId.value)
  questionKeyId.value = pickRandom(pool).id
  chosen.value = null
  answered.value = false
  correct.value = false
  showAnswer.value = false
  questionIndex.value += 1
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  questionIndex.value = 0
  newQuestion()
}

function setMode(next: Mode) {
  if (mode.value === next) return
  mode.value = next
  newQuestion()
}

function answer(id: string) {
  if (answered.value) return
  unlockAudio()
  chosen.value = id
  correct.value = id === questionKeyId.value
  sessionTotal.value += 1
  store.recordAnswer('keys', correct.value)
  if (!correct.value) {
    const prompt = mode.value === 'sign-to-tonic' ? `${signText.value} 是哪个大调` : `主音 ${questionKey.value.label} 的调号`
    store.recordMistake('keys', `调号：${prompt}`, answerText.value, optionLabel(selectedKey.value))
  }

  if (correct.value) {
    sessionCorrect.value += 1
    answered.value = true
    showAnswer.value = true
    nextTimer = setTimeout(() => {
      if (questionIndex.value >= ROUND_SIZE) resetSession()
      else newQuestion()
    }, 1300)
  }
}

function selectKey(id: string) {
  selectedKeyId.value = id
}

function playScale() {
  unlockAudio()
  selectedOneOctave.value.forEach((midi, i) => playMidi(midi, 0.4, i * 0.28))
}

function previewKey(midi: number) {
  unlockAudio()
  playMidi(midi, 0.5)
}

onBeforeUnmount(clearTimer)
newQuestion()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">调号与五度圈</h1>
      <p class="mt-1.5 text-sm text-ink-500">搞懂乐谱开头的升降号从哪来，点一圈就能看见每个调弹哪些音。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒调号入门</h2>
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
          <div class="mb-2 text-xs font-semibold text-ink-500">调号示意 · G 大调</div>
          <svg
            viewBox="0 0 280 150"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="G 大调调号示意，谱号后一个升号表示 F 要弹成 F 升"
          >
            <g stroke="currentColor" stroke-width="1" class="text-ink-300">
              <line x1="12" y1="32" x2="268" y2="32" />
              <line x1="12" y1="46" x2="268" y2="46" />
              <line x1="12" y1="60" x2="268" y2="60" />
              <line x1="12" y1="74" x2="268" y2="74" />
              <line x1="12" y1="88" x2="268" y2="88" />
            </g>
            <text x="18" y="70" font-size="12" class="fill-ink-500">谱号</text>
            <text x="92" y="82" font-size="52" font-weight="bold" fill="#2563eb">♯</text>
            <line x1="122" y1="60" x2="104" y2="72" stroke="#2563eb" stroke-width="1.5" />
            <text x="128" y="58" font-size="12" font-weight="bold" fill="#1d4ed8">F♯</text>
            <text x="140" y="116" text-anchor="middle" font-size="11" class="fill-ink-500">
              G 大调：谱号后 1 个 ♯ = F 弹成 F♯
            </text>
            <text x="140" y="136" text-anchor="middle" font-size="10" class="fill-ink-400">
              这个 ♯ 管整首曲子的所有 F
            </text>
          </svg>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">调号写在五线谱开头、谱号后面。</strong>它告诉你这首曲子里哪些音要改成黑键，不用每个音符前面都写升降号。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">♯ 升半个音，♭ 降半个音。</strong>比如一个 ♯ 写在 F 的位置，所有 F 都要弹成 F♯（F 右边的黑键）；一个 ♭ 写在 B 的位置，所有 B 都要弹成 B♭（B 左边的黑键）。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">五度圈把这些调排成一圈。</strong>顺时针每走一格，主音高一个纯五度（相差 7 个半音，比如 C 到 G）。主音就是这个调的起点，G 大调就是从 G 弹到高八度的 G。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            先记四个就够用：C 没有升降号、G 升 F、F 降 B、B♭ 降 B 和 E。点下方五度圈可以慢慢看其他的。
          </div>
        </div>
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
          <span class="text-xs text-ink-400">累计 {{ store.keys.total }} 次 · {{ store.accuracy.keys }}% 正确率</span>
          <span
            v-if="chosen !== null"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="correct ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ correct ? '✓ 答对了' : '✗ 答错了，再试试' }}
          </span>
        </div>
        <button class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600" @click="resetSession">
          重置本轮
        </button>
      </div>

      <div class="relative sm:pt-16">
        <div class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 sm:absolute sm:left-0 sm:top-3 sm:mb-0">
          <span class="text-xs font-semibold text-ink-500">题型</span>
          <div class="flex rounded-lg bg-ink-100 p-0.5">
            <button
              v-for="m in modes"
              :key="m.id"
              class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="mode === m.id ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
              @click="setMode(m.id)"
            >
              {{ m.label }}
            </button>
          </div>
        </div>

        <div class="text-center">
          <div class="text-xs font-semibold text-ink-400">{{ currentMode.question }}</div>
          <div class="mt-3 text-3xl font-bold tracking-tight text-brand-600">
            {{ mode === 'sign-to-tonic' ? signText : questionKey.label }}
          </div>
          <div class="mt-2 text-[11px] text-ink-400">
            {{ mode === 'sign-to-tonic' ? '看谱号后面的升降号' : '这是大调的主音' }}
          </div>
        </div>

        <div class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <button
            v-for="key in options"
            :key="key.id"
            type="button"
            :disabled="answered"
            class="rounded-xl border px-3 py-3 text-sm font-semibold transition-all"
            :class="[
              answered && key.id === questionKeyId
                ? 'border-mint-500 bg-mint-100 text-mint-700'
                : !answered && chosen === key.id && !correct
                  ? 'border-rose-500 bg-rose-100 text-rose-700'
                  : answered
                    ? 'border-ink-200 bg-ink-50 text-ink-400'
                    : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50',
            ]"
            @click="answer(key.id)"
          >
            {{ optionLabel(key) }}
          </button>
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex items-start justify-between gap-2">
            <span class="text-sm font-semibold text-ink-900">答案 · {{ questionKey.name }}</span>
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

        <div class="mt-6 border-t border-ink-100 pt-5">
          <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 class="text-sm font-semibold text-ink-900">五度圈 · 点一个调看看</h3>
            <span class="text-[11px] text-ink-400">顺时针每格是纯五度（相差 7 个半音）</span>
          </div>

          <div class="grid gap-5 lg:grid-cols-[320px_1fr]">
            <div class="rounded-xl border border-ink-200 bg-ink-50/60 p-3">
              <svg
                viewBox="0 0 320 320"
                class="mx-auto w-full max-w-[320px]"
                role="img"
                aria-label="五度圈，点击任意大调查看调号与音阶"
              >
                <circle cx="160" cy="160" r="116" fill="none" stroke="currentColor" stroke-width="1.5" class="text-ink-200" />
                <circle cx="160" cy="160" r="54" fill="white" stroke="currentColor" stroke-width="1.5" class="text-brand-200" />
                <text x="160" y="152" text-anchor="middle" font-size="18" font-weight="bold" class="fill-brand-600">
                  {{ selectedKey.label }}
                </text>
                <text x="160" y="176" text-anchor="middle" font-size="11" class="fill-ink-500">
                  {{ selectedKey.count === 0 ? '无升降号' : `${selectedKey.accidental === 'sharp' ? '♯' : '♭'} ${selectedKey.count}` }}
                </text>
                <g
                  v-for="item in circleItems"
                  :key="item.key.id"
                  role="button"
                  tabindex="0"
                  class="cursor-pointer outline-none"
                  @click="selectKey(item.key.id)"
                  @keydown.enter.prevent="selectKey(item.key.id)"
                  @keydown.space.prevent="selectKey(item.key.id)"
                >
                  <circle
                    :cx="item.x"
                    :cy="item.y"
                    r="23"
                    :class="item.key.id === selectedKeyId ? 'fill-brand-500' : 'fill-white stroke-ink-200'"
                    :stroke-width="item.key.id === selectedKeyId ? 0 : 1.5"
                    class="transition-all"
                  />
                  <text
                    :x="item.x"
                    :y="item.y + 4"
                    text-anchor="middle"
                    font-size="12"
                    font-weight="bold"
                    :class="item.key.id === selectedKeyId ? 'fill-white' : 'fill-ink-700'"
                  >
                    {{ item.key.label }}
                  </text>
                </g>
              </svg>
            </div>

            <div class="space-y-4">
              <div class="rounded-xl bg-ink-50 p-4">
                <div class="text-xs text-ink-400">当前查看</div>
                <div class="mt-1 text-lg font-semibold text-ink-900">{{ selectedKey.name }}</div>
                <div class="mt-2 text-sm text-ink-700">调号：{{ keySignSummary(selectedKey) }}</div>
                <div class="mt-1 text-sm text-ink-700">关系小调：{{ selectedKey.relativeMinor }}</div>
                <div class="mt-2 text-[11px] leading-5 text-ink-400">关系小调 = 和这个大调共用同一组音的小调。</div>
              </div>

              <button
                class="flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:w-auto"
                @click="playScale"
              >
                <AppIcon name="volume" :size="15" /> 听一遍音阶
              </button>

              <div class="flex justify-center overflow-x-auto">
                <StaffNotation
                  :midis="selectedOneOctave"
                  :spellings="selectedKey.scaleNames"
                  :key-signature="selectedKey.keySignature"
                  :width="560"
                  :height="150"
                />
              </div>
            </div>
          </div>

          <div class="mt-4">
            <div class="mb-2 flex justify-end">
              <span class="flex items-center gap-2">
                <span class="text-xs font-semibold text-ink-500">琴键音名</span>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="showKeyLabels"
                  class="relative h-5 w-9 shrink-0 rounded-full transition-colors"
                  :class="showKeyLabels ? 'bg-brand-500' : 'bg-ink-300'"
                  :title="showKeyLabels ? '琴键音名已显示，点击隐藏' : '琴键音名已隐藏，点击显示'"
                  @click="showKeyLabels = !showKeyLabels"
                >
                  <span
                    class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
                    :class="showKeyLabels ? 'left-[18px]' : 'left-0.5'"
                  />
                </button>
              </span>
            </div>
            <PianoKeyboard
              :start-midi="21"
              :end-midi="108"
              :highlight="selectedKeyboardHighlights"
              :show-labels="showKeyLabels"
              @press="previewKey"
            />
          </div>
          <p class="mt-2 text-center text-[11px] text-ink-400">高亮的琴键就是这个调用到的音，点任意琴键可以试听</p>
        </div>
      </div>
    </section>
  </div>
</template>
