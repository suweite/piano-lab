<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import {
  NOTE_NAMES,
  SCALES,
  getScale,
  midiToName,
  pickRandom,
  scaleNotes,
  type ScaleId,
} from '@/utils/music'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()
const ROUND_SIZE = 5
const ROOT_CHOICES = Array.from({ length: 12 }, (_, i) => 60 + i)

const root = ref(60)
const scaleId = ref<ScaleId>('major')
const played = ref(0)
const mistakes = ref(0)
const answered = ref(false)
const feedback = ref<'correct' | 'wrong' | null>(null)
const showGuide = ref(true)
const showAnswer = ref(false)
const showKeyLabels = ref(false)
const questionIndex = ref(0)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
let nextTimer: ReturnType<typeof setTimeout> | null = null

const scale = computed(() => getScale(scaleId.value))
const notes = computed(() => scaleNotes(root.value, scaleId.value))
const rootName = computed(() => NOTE_NAMES[root.value % 12])
const scaleName = computed(() => `${rootName.value} ${scale.value.name}`)
const accuracyLabel = computed(() =>
  sessionTotal.value ? `${Math.round((sessionCorrect.value / sessionTotal.value) * 100)}%` : '—',
)
const answerText = computed(
  () =>
    `${scaleName.value}的音阶：${notes.value.map(midiToName).join(' → ')}。` +
    `相邻音的关系是「${scale.value.gaps.join('、')}」，也就是大调的全全半全全全半规律。`,
)

function clearTimer() {
  if (nextTimer) clearTimeout(nextTimer)
  nextTimer = null
}

function restartQuestion() {
  clearTimer()
  played.value = 0
  mistakes.value = 0
  answered.value = false
  feedback.value = null
  showAnswer.value = false
}

function newQuestion() {
  restartQuestion()
  const pool = ROOT_CHOICES.filter((m) => m !== root.value)
  root.value = pickRandom(pool)
  questionIndex.value += 1
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  questionIndex.value = 0
  newQuestion()
}

function setScale(id: ScaleId) {
  if (scaleId.value === id) return
  scaleId.value = id
  restartQuestion()
}

function setRoot(midi: number) {
  if (root.value === midi) return
  root.value = midi
  restartQuestion()
}

function playScale() {
  unlockAudio()
  notes.value.forEach((m, i) => playMidi(m, 0.45, i * 0.3))
}

function pressKey(midi: number) {
  if (answered.value) return
  unlockAudio()
  playMidi(midi, 0.5)
  const expected = notes.value[played.value]
  const ok = midi === expected

  sessionTotal.value += 1
  store.recordAnswer('scales', ok)

  if (ok) {
    sessionCorrect.value += 1
    played.value += 1
    feedback.value = 'correct'
    if (played.value >= notes.value.length) {
      answered.value = true
      showAnswer.value = true
      nextTimer = setTimeout(() => {
        if (questionIndex.value >= ROUND_SIZE) resetSession()
        else newQuestion()
      }, 1300)
    }
  } else {
    mistakes.value += 1
    feedback.value = 'wrong'
    store.recordMistake(
      'scales',
      `音阶：${scaleName.value} 的第 ${played.value + 1} 个音`,
      answerText.value,
      midiToName(midi),
    )
  }
}

onBeforeUnmount(clearTimer)
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">音阶练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">把音阶的 8 个音按顺序弹一遍，边弹边记住全音和半音的规律。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒音阶入门</h2>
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
          <div class="mb-2 text-xs font-semibold text-ink-500">音阶示意 · C 大调</div>
          <svg
            viewBox="0 0 280 158"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="C 大调音阶在键盘上的位置，相邻音的距离是全全半全全全半"
          >
            <g font-size="11" text-anchor="middle" fill="#0e7053">
              <text x="67" y="24">全</text>
              <text x="95" y="24">全</text>
              <text x="123" y="24">半</text>
              <text x="151" y="24">全</text>
              <text x="179" y="24">全</text>
              <text x="207" y="24">全</text>
              <text x="235" y="24">半</text>
            </g>
            <g>
              <rect x="28" y="36" width="26" height="72" rx="3" fill="currentColor" class="text-brand-200" stroke="currentColor" stroke-width="1.5" />
              <rect x="56" y="36" width="26" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="84" y="36" width="26" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="112" y="36" width="26" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="140" y="36" width="26" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="168" y="36" width="26" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="196" y="36" width="26" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="224" y="36" width="26" height="72" rx="3" fill="currentColor" class="text-brand-200" stroke="currentColor" stroke-width="1.5" />
            </g>
            <g fill="currentColor" class="text-ink-900">
              <rect x="48" y="36" width="12" height="42" rx="2" />
              <rect x="76" y="36" width="12" height="42" rx="2" />
              <rect x="132" y="36" width="12" height="42" rx="2" />
              <rect x="160" y="36" width="12" height="42" rx="2" />
              <rect x="188" y="36" width="12" height="42" rx="2" />
            </g>
            <g font-size="10" text-anchor="middle" class="fill-ink-500">
              <text x="41" y="126">C</text>
              <text x="69" y="126">D</text>
              <text x="97" y="126">E</text>
              <text x="125" y="126">F</text>
              <text x="153" y="126">G</text>
              <text x="181" y="126">A</text>
              <text x="209" y="126">B</text>
              <text x="237" y="126">C</text>
            </g>
            <text x="140" y="150" text-anchor="middle" font-size="11" class="fill-ink-500">从 C 弹到下一个 C，共 8 个音</text>
          </svg>
          <p class="mt-2 text-center text-[11px] text-ink-400">全 = 隔一个黑键，半 = 紧挨着</p>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">音阶是从主音弹到下一个主音。</strong>C 大调就从 C 弹到高八度的 C，一共 8 个音。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">全音和半音决定音阶的味道。</strong>相邻琴键（黑键白键都算）差 1 个半音，隔一个黑键就是全音。大调的规律是「全全半全全全半」。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">照着五线谱按顺序弹。</strong>每弹对一个音，上方序号就亮一个；拿不准时点「答案」，键盘会指出下一个音。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            先把 C 大调弹熟，再换其他主音；最后试试自然小调，感受「全半全全半全全」带来的柔和色彩。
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
          <span class="text-xs text-ink-400">累计 {{ store.scales.total }} 次 · {{ store.accuracy.scales }}% 正确率</span>
          <span
            v-if="feedback"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="feedback === 'correct' ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ feedback === 'correct' ? '✓ 弹对了' : '✗ 弹错了，再试试' }}
          </span>
        </div>
        <button class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600" @click="resetSession">
          重置本轮
        </button>
      </div>

      <div class="relative sm:pt-16">
        <div class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 sm:absolute sm:left-0 sm:top-3 sm:mb-0">
          <span class="text-xs font-semibold text-ink-500">调式</span>
          <div class="flex rounded-lg bg-ink-100 p-0.5">
            <button
              v-for="s in SCALES"
              :key="s.id"
              class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="scaleId === s.id ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
              @click="setScale(s.id)"
            >
              {{ s.name }}
            </button>
          </div>
          <span class="text-xs font-semibold text-ink-500">主音</span>
          <select
            class="rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-xs font-semibold text-ink-700"
            :value="root"
            @change="setRoot(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="m in ROOT_CHOICES" :key="m" :value="m">{{ NOTE_NAMES[m % 12] }}</option>
          </select>
        </div>

        <button
          class="mb-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:absolute sm:right-0 sm:top-3 sm:mb-0 sm:w-auto"
          @click="playScale"
        >
          <AppIcon name="volume" :size="15" /> 听一遍
        </button>

        <div class="text-center">
          <div class="text-xs font-semibold text-ink-400">按顺序弹出这个音阶</div>
          <div class="mt-2 text-4xl font-bold tracking-tight text-brand-600">{{ scaleName }}</div>
          <div class="mt-3 flex flex-wrap items-center justify-center gap-x-1 gap-y-1">
            <template v-for="(m, i) in notes" :key="m">
              <span v-if="i > 0" class="text-[10px] text-ink-400">{{ scale.gaps[i - 1] }}</span>
              <span
                class="grid h-7 w-7 place-items-center rounded-lg text-xs font-semibold transition-colors"
                :class="i < played ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-400'"
              >
                {{ i + 1 }}
              </span>
            </template>
          </div>
        </div>

        <div class="mt-4 flex justify-center overflow-x-auto">
          <StaffNotation :midis="notes" :width="560" :height="150" />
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
            :highlight="notes.slice(0, played)"
            :highlight-alt="showAnswer && played < notes.length ? [notes[played]] : []"
            :show-labels="showKeyLabels"
            @press="pressKey"
          />
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex items-start justify-between gap-2">
            <span class="text-sm font-semibold text-ink-900">答案 · {{ scaleName }}</span>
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
