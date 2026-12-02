<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { CHORDS, buildChord, midiToName, pickRandom, randomMidi } from '@/utils/music'
import { playChord, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()
const ROUND_SIZE = 10

const root = ref(60)
const chordIndex = ref(0)
const answered = ref(false)
const correct = ref(false)
const chosen = ref<number | null>(null)
const questionIndex = ref(0)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
const showAnswer = ref(false)
const showKeyLabels = ref(false)
const showGuide = ref(true)
let nextTimer: ReturnType<typeof setTimeout> | null = null

const chord = computed(() => CHORDS[chordIndex.value])
const notes = computed(() => buildChord(root.value, chord.value.intervals))
const accuracyLabel = computed(() =>
  sessionTotal.value ? `${Math.round((sessionCorrect.value / sessionTotal.value) * 100)}%` : '—',
)
const answerTip = computed(
  () =>
    `这是${chord.value.name}：${notes.value.map(midiToName).join('、')} 这几个音一起响，` +
    `听起来${chord.value.label}。`,
)

const options = computed(() => {
  const answer = chordIndex.value
  const pool = CHORDS.map((_, i) => i).filter((i) => i !== answer)
  const picked: number[] = []
  while (picked.length < 4) {
    const v = pickRandom(pool)
    if (!picked.includes(v)) picked.push(v)
  }
  picked.push(answer)
  return picked.sort(() => Math.random() - 0.5)
})

function clearTimer() {
  if (nextTimer) clearTimeout(nextTimer)
  nextTimer = null
}

function newQuestion() {
  clearTimer()
  root.value = randomMidi(55, 67)
  chordIndex.value = randomMidi(0, CHORDS.length - 1)
  answered.value = false
  correct.value = false
  chosen.value = null
  showAnswer.value = false
  questionIndex.value += 1
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  questionIndex.value = 0
  newQuestion()
}

function playCurrent() {
  unlockAudio()
  playChord(notes.value, 1.4)
}

function answer(index: number) {
  if (answered.value) return
  playCurrent()
  chosen.value = index
  correct.value = index === chordIndex.value
  sessionTotal.value += 1
  store.recordAnswer('chords', correct.value)
  if (!correct.value) {
    store.recordMistake('chords', `和弦：以 ${midiToName(root.value)} 为根音`, answerTip.value, CHORDS[index]?.name ?? String(index))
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

onBeforeUnmount(clearTimer)

newQuestion()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">和弦练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">听一听同时响起的几个音，判断它是哪种和弦。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒和弦入门</h2>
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
          <div class="mb-2 text-xs font-semibold text-ink-500">和弦示意 · C 大三和弦</div>
          <svg
            viewBox="0 0 260 155"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="C 大三和弦由 C E G 三个音同时响起"
          >
            <g>
              <rect x="14" y="20" width="36" height="72" rx="3" fill="currentColor" class="text-brand-200" stroke="currentColor" stroke-width="1.5" />
              <rect x="52" y="20" width="36" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="90" y="20" width="36" height="72" rx="3" fill="currentColor" class="text-mint-100" stroke="#17a87b" stroke-width="1.5" />
              <rect x="128" y="20" width="36" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
              <rect x="166" y="20" width="36" height="72" rx="3" fill="currentColor" class="text-brand-200" stroke="currentColor" stroke-width="1.5" />
              <rect x="204" y="20" width="36" height="72" rx="3" fill="white" stroke="currentColor" stroke-width="1" class="text-ink-300" />
            </g>
            <g fill="currentColor" class="text-ink-900">
              <rect x="44" y="20" width="14" height="44" rx="2" />
              <rect x="82" y="20" width="14" height="44" rx="2" />
              <rect x="158" y="20" width="14" height="44" rx="2" />
              <rect x="196" y="20" width="14" height="44" rx="2" />
            </g>
            <g font-size="11" text-anchor="middle">
              <text x="32" y="112" class="fill-brand-700" font-weight="bold">C</text>
              <text x="108" y="112" fill="#0e7053" font-weight="bold">E</text>
              <text x="184" y="112" class="fill-brand-700" font-weight="bold">G</text>
            </g>
            <text x="130" y="142" text-anchor="middle" font-size="11" class="fill-ink-500">三个音同时响 = C 大三和弦</text>
          </svg>
          <p class="mt-2 text-center text-[11px] text-ink-400">蓝 / 绿高亮的三个键一起按下</p>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">和弦是几个音一起响。</strong>比如 C、E、G 三个键同时按下，就是一个 C 大三和弦。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">听整体感觉。</strong>大三和弦听起来明亮，小三和弦偏柔和。点「播放和弦」反复听，注意三个音一起响的色彩。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">选出名字。</strong>下方五线谱显示是哪几个音，完整键盘高亮了对应琴键，答不出来可以对照着数。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            刚开始先分清「大三和弦」和「小三和弦」：两者只差中间那个音，多听几次就能感到明暗区别。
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
          <span class="text-xs text-ink-400">累计 {{ store.chords.total }} 次 · {{ store.accuracy.chords }}% 正确率</span>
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
          class="mb-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200 sm:absolute sm:right-0 sm:top-3 sm:mb-0 sm:w-auto"
          @click="playCurrent"
        >
          <AppIcon name="volume" :size="15" /> 播放和弦
        </button>

        <div class="text-center">
          <div class="text-xs font-semibold text-ink-400">这几个音合起来是什么和弦？</div>
          <div class="mt-3 flex flex-wrap justify-center gap-2">
            <button
              v-for="(m, i) in notes"
              :key="m"
              class="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-ink-700 shadow-sm ring-1 ring-ink-100 transition-colors hover:ring-brand-300"
              :class="i === 0 ? 'ring-brand-300' : ''"
              @click="unlockAudio(); playChord([m], 0.9)"
            >
              {{ midiToName(m) }}
            </button>
          </div>
          <div class="mt-2 text-[11px] text-ink-400">点音名可以单独听这个音</div>
        </div>

        <div class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button
            v-for="idx in options"
            :key="idx"
            type="button"
            :disabled="answered"
            class="rounded-xl border px-4 py-3 text-sm font-semibold transition-all"
            :class="[
              answered && idx === chordIndex
                ? 'border-mint-500 bg-mint-100 text-mint-700'
                : !answered && chosen === idx && !correct
                  ? 'border-rose-500 bg-rose-100 text-rose-700'
                  : answered
                    ? 'border-ink-200 bg-ink-50 text-ink-400'
                    : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50',
            ]"
            @click="answer(idx)"
          >
            {{ CHORDS[idx].name }}
          </button>
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex items-start justify-between gap-2">
            <span class="text-sm font-semibold text-ink-900">答案 · {{ chord.name }}</span>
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

        <div class="mt-5 flex justify-center overflow-x-auto">
          <StaffNotation :midis="notes" :width="460" :height="160" grouped />
        </div>

        <div class="relative mt-6">
          <div class="mb-2 flex justify-end sm:absolute sm:-top-9 sm:right-0 sm:mb-0">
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
            :start-midi="55"
            :end-midi="76"
            :highlight="showAnswer || answered ? notes : []"
            :show-labels="showKeyLabels"
          />
        </div>
      </div>
    </section>
  </div>
</template>
