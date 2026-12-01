<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { INTERVALS, midiToName, pickRandom, randomMidi } from '@/utils/music'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()
const ROUND_SIZE = 10

const root = ref(60)
const semitones = ref(4)
const answered = ref(false)
const correct = ref(false)
const chosen = ref<number | null>(null)
const questionIndex = ref(0)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
const showAnswer = ref(false)
const showNotes = ref(false)
let nextTimer: ReturnType<typeof setTimeout> | null = null

const options = computed(() => {
  const answer = semitones.value
  const pool = INTERVALS.filter((i) => i.semitones !== answer)
  const picked: number[] = []
  while (picked.length < 5) {
    const v = pickRandom(pool).semitones
    if (!picked.includes(v)) picked.push(v)
  }
  picked.push(answer)
  return picked.sort(() => Math.random() - 0.5)
})

const upper = computed(() => root.value + semitones.value)
const answerInterval = computed(() => INTERVALS.find((i) => i.semitones === semitones.value))
const accuracyLabel = computed(() =>
  sessionTotal.value ? `${Math.round((sessionCorrect.value / sessionTotal.value) * 100)}%` : '—',
)
const answerTip = computed(
  () =>
    `从 ${midiToName(root.value)} 到 ${midiToName(upper.value)}，往上数 ${semitones.value} 个半音` +
    `（相邻琴键算 1 个半音，黑键白键都算），这就是${answerInterval.value?.name}。`,
)

function clearTimer() {
  if (nextTimer) clearTimeout(nextTimer)
  nextTimer = null
}

function newQuestion() {
  clearTimer()
  root.value = randomMidi(55, 72)
  semitones.value = pickRandom([2, 3, 4, 5, 7, 8, 9, 10, 11, 12])
  answered.value = false
  correct.value = false
  chosen.value = null
  showAnswer.value = false
  showNotes.value = false
  questionIndex.value += 1
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  questionIndex.value = 0
  newQuestion()
}

function playInterval() {
  unlockAudio()
  playMidi(root.value, 0.55)
  playMidi(upper.value, 0.7, 0.55)
}

function answer(value: number) {
  if (answered.value) return
  unlockAudio()
  playMidi(root.value, 0.5)
  playMidi(upper.value, 0.6, 0.4)
  chosen.value = value
  correct.value = value === semitones.value
  sessionTotal.value += 1
  store.recordAnswer('intervals', correct.value)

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

function revealNotes() {
  unlockAudio()
  showNotes.value = true
  playInterval()
}

onBeforeUnmount(clearTimer)

newQuestion()
</script>

<template>
  <div>
    <div class="mb-5">
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">音程练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">先听根音，再听上方音，判断两者之间的距离。</p>
    </div>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">
            第 {{ questionIndex }} / {{ ROUND_SIZE }} 题
          </span>
          <span class="text-xs text-ink-500">已作答 <strong class="font-semibold text-ink-800">{{ sessionTotal }}</strong></span>
          <span class="text-xs text-ink-500">正确率 <strong class="font-semibold text-ink-800">{{ accuracyLabel }}</strong></span>
          <span class="text-xs text-ink-400">累计 {{ store.intervals.total }} 次 · {{ store.accuracy.intervals }}% 正确率</span>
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

      <div class="relative sm:pt-12">
        <button
          class="mb-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:absolute sm:right-0 sm:top-0 sm:mb-0 sm:w-auto"
          @click="playInterval"
        >
          <AppIcon name="volume" :size="15" /> 再听一次
        </button>

        <div class="text-center">
          <div class="text-xs font-semibold text-ink-400">这两个音相差多少？</div>
          <div class="mt-3 flex items-center justify-center gap-3">
            <button
              class="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-ink-500 shadow-sm ring-1 ring-ink-100 transition-colors hover:ring-brand-300"
              @click="unlockAudio(); playMidi(root, 0.9)"
            >
              根音 {{ midiToName(root) }}
            </button>
            <AppIcon name="arrow" :size="16" class="text-ink-400" />
            <button
              class="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-ink-500 shadow-sm ring-1 ring-ink-100 transition-colors hover:ring-brand-300"
              @click="unlockAudio(); playMidi(upper, 0.9)"
            >
              上方音 {{ midiToName(upper) }}
            </button>
          </div>
          <div class="mt-2 text-[11px] text-ink-400">点音名可以单独再听一次</div>
        </div>

        <div class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button
            v-for="opt in options"
            :key="opt"
            type="button"
            :disabled="answered"
            class="rounded-xl border px-4 py-3 text-sm font-semibold transition-all"
            :class="[
              answered && opt === semitones
                ? 'border-mint-500 bg-mint-100 text-mint-700'
                : !answered && chosen === opt && !correct
                  ? 'border-rose-500 bg-rose-100 text-rose-700'
                  : answered
                    ? 'border-ink-200 bg-ink-50 text-ink-400'
                    : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50',
            ]"
            @click="answer(opt)"
          >
            {{ INTERVALS.find((i) => i.semitones === opt)?.name }}
          </button>
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex items-start justify-between gap-2">
            <span class="text-sm font-semibold text-ink-900">答案 · {{ answerInterval?.name }}</span>
            <button class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700" @click="showAnswer = false">
              隐藏答案
            </button>
          </div>
          <p class="mt-2 text-sm leading-6 text-ink-700">{{ answerTip }}</p>
        </div>
        <button
          v-else
          class="mt-5 w-full rounded-xl border border-dashed border-ink-200 py-2.5 text-xs font-medium text-ink-400 transition-colors hover:border-brand-200 hover:text-brand-600"
          @click="showAnswer = true"
        >
          答案已隐藏 · 点击显示答案
        </button>

        <div class="mt-3 text-center">
          <button class="text-xs font-medium text-brand-600 underline-offset-2 hover:underline" @click="revealNotes">
            看谱提示（显示五线谱）
          </button>
          <div v-if="showNotes" class="mt-3 flex justify-center overflow-x-auto">
            <StaffNotation :midis="[root, upper]" :width="440" :height="150" />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
