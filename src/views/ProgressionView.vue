<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { midiToName } from '@/utils/music'
import { PROGRESSIONS, shuffled, type Progression } from '@/utils/progressions'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()
const ROUND_SIZE = 10

const showGuide = ref(true)
const showAnswer = ref(false)
const questionIndex = ref(0)
const roundCorrect = ref(0)
const current = ref<Progression>(PROGRESSIONS[0])
const options = ref<Progression[]>([])
const mode = ref<'listen' | 'match'>('listen')
const selectedId = ref('')
const wrongId = ref('')
const revealed = ref(false)
const finished = ref(false)
const feedback = ref<'correct' | 'wrong' | null>(null)
const answerChordIndex = ref(0)

let playTimer: ReturnType<typeof setTimeout> | null = null
let nextTimer: ReturnType<typeof setTimeout> | null = null

const answerMidis = computed(() => current.value.midis[answerChordIndex.value] ?? [])
const modeLabel = computed(() => (mode.value === 'listen' ? '听进行选级数' : '看级数选和弦'))

function clearTimers() {
  if (playTimer) clearTimeout(playTimer)
  if (nextTimer) clearTimeout(nextTimer)
  playTimer = null
  nextTimer = null
}

function play() {
  unlockAudio()
  current.value.midis.forEach((chord, i) => {
    chord.forEach((midi, j) => playMidi(midi, 0.7, i * 0.85 + j * 0.035))
  })
}

function buildQuestion() {
  clearTimers()
  const pool = shuffled(PROGRESSIONS)
  current.value = pool[0]
  options.value = shuffled(pool.slice(0, 4))
  selectedId.value = ''
  wrongId.value = ''
  revealed.value = false
  showAnswer.value = false
  feedback.value = null
  answerChordIndex.value = 0
  mode.value = questionIndex.value % 2 === 0 ? 'listen' : 'match'
  if (mode.value === 'listen') playTimer = setTimeout(play, 350)
}

function restart() {
  questionIndex.value = 0
  roundCorrect.value = 0
  finished.value = false
  buildQuestion()
}

function optionLabel(item: Progression): string {
  return (mode.value === 'listen' ? item.degrees : item.chords).join(' – ')
}

function next() {
  questionIndex.value += 1
  if (questionIndex.value >= ROUND_SIZE) {
    finished.value = true
    clearTimers()
  } else {
    buildQuestion()
  }
}

function choose(item: Progression) {
  if (finished.value || revealed.value || selectedId.value) return
  const ok = item.id === current.value.id
  store.recordAnswer('progression', ok)
  if (ok) {
    selectedId.value = item.id
    feedback.value = 'correct'
    roundCorrect.value += 1
    nextTimer = setTimeout(next, 1300)
  } else {
    wrongId.value = item.id
    feedback.value = 'wrong'
    store.recordMistake(
      'progression',
      `${mode.value === 'listen' ? '听进行选级数' : '看级数选和弦'}：${current.value.degrees.join('–')}`,
      `正确顺序是 ${current.value.degrees.join('–')}，也就是 ${current.value.chords.join('–')}。`,
      optionLabel(item),
    )
  }
}

function reveal() {
  if (finished.value || revealed.value || selectedId.value) return
  revealed.value = true
  showAnswer.value = true
  feedback.value = null
  store.recordAnswer('progression', false)
  store.recordMistake(
    'progression',
    `${modeLabel.value}：${current.value.degrees.join('–')}`,
    `正确顺序是 ${current.value.degrees.join('–')}，也就是 ${current.value.chords.join('–')}。`,
    '看了答案',
  )
  nextTimer = setTimeout(next, 1600)
}

onMounted(buildQuestion)
onBeforeUnmount(clearTimers)
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">和弦进行</h1>
      <p class="mt-1.5 text-sm text-ink-500">几个和弦按顺序连起来，就有了一句「话」。先听懂它往哪儿走，再学着认出来。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="progression" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：级数是什么</h2>
            <p class="mt-0.5 text-xs text-ink-400">第一次见到罗马数字？花半分钟看一眼</p>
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
            <strong class="font-semibold text-ink-900">和弦进行就是几个和弦按顺序连着弹。</strong>像一句话有开头和结尾，曲子也常从主和弦出发，最后回到主和弦。
          </p>
        </div>
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">罗马数字是和弦在大调里的编号。</strong>在 C 大调里，I 就是第一个和弦 C，IV 是第四个 F，V 是第五个 G；小写 vi 表示小三和弦 Am。
          </p>
        </div>
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">两种题型轮流出现。</strong>有时听一段进行选级数，有时看级数选和弦名。听不清就点「再听一遍」，实在听不出来可以看答案。
          </p>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">第 {{ Math.min(questionIndex + 1, ROUND_SIZE) }} / {{ ROUND_SIZE }} 题</span>
          <span class="text-xs text-ink-500">题型 <strong class="font-semibold text-ink-700">{{ modeLabel }}</strong></span>
          <span class="text-xs text-ink-500">本轮答对 <strong class="font-semibold text-ink-700">{{ roundCorrect }}</strong></span>
          <span class="text-xs text-ink-400">累计 {{ store.progression.total }} 次 · {{ store.accuracy.progression }}% 正确率</span>
          <span
            v-if="feedback"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="feedback === 'correct' ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ feedback === 'correct' ? '✓ 对了，就是这个顺序' : '✗ 再听一遍试试' }}
          </span>
        </div>
        <button class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600" @click="restart">
          重置本轮
        </button>
      </div>

      <div v-if="!finished" class="mt-5">
        <div class="rounded-xl border border-ink-100 bg-ink-50/60 p-5 text-center">
          <template v-if="mode === 'listen'">
            <p class="text-sm font-semibold text-ink-700">听这段进行，选出你听到的顺序</p>
            <button
              class="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
              @click="play"
            >
              <AppIcon name="volume" :size="16" /> 播放进行
            </button>
            <p class="mt-2 text-xs text-ink-400">四个和弦各响一下，可以反复听</p>
          </template>
          <template v-else>
            <p class="text-sm font-semibold text-ink-700">下面这串级数，对应哪一组和弦？</p>
            <p class="mt-3 text-2xl font-bold tracking-wide text-brand-600">{{ current.degrees.join(' – ') }}</p>
            <p class="mt-2 text-xs text-ink-400">I = C，IV = F，V = G，vi = Am</p>
          </template>
        </div>

        <div class="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            v-for="item in options"
            :key="item.id"
            class="rounded-xl border px-4 py-3 text-center transition-colors"
            :class="[
              selectedId === item.id
                ? 'border-mint-500 bg-mint-50'
                : wrongId === item.id
                  ? 'border-rose-300 bg-rose-50'
                  : 'border-ink-200 hover:border-brand-200',
            ]"
            :disabled="!!selectedId || revealed"
            @click="choose(item)"
          >
            <span class="block text-base font-semibold text-ink-900">{{ optionLabel(item) }}</span>
            <span class="mt-0.5 block text-[11px] text-ink-400">{{ item.desc }}</span>
          </button>
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="text-sm font-semibold text-ink-900">答案 · {{ current.degrees.join(' – ') }}</div>
              <p class="mt-1 text-xs text-ink-500">{{ current.desc }}</p>
            </div>
            <button class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700" @click="showAnswer = false">
              隐藏答案
            </button>
          </div>

          <div class="mt-3 flex flex-wrap gap-2">
            <button
              v-for="(chord, i) in current.chords"
              :key="i"
              class="rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
              :class="answerChordIndex === i ? 'border-brand-500 bg-white text-brand-700' : 'border-ink-200 bg-white/60 text-ink-500'"
              @click="answerChordIndex = i"
            >
              {{ current.degrees[i] }} · {{ chord }}
            </button>
          </div>

          <div class="mt-3 overflow-x-auto">
            <div class="flex gap-2">
              <div v-for="(chord, i) in current.midis" :key="i" class="shrink-0 text-center">
                <div class="mb-1 text-[11px] font-semibold text-ink-500">{{ current.degrees[i] }} · {{ current.chords[i] }}</div>
                <StaffNotation :midis="chord" grouped :width="160" :height="130" />
              </div>
            </div>
          </div>

          <div class="mt-3">
            <div class="mb-1.5 text-[11px] text-ink-500">
              第 {{ answerChordIndex + 1 }} 个和弦 {{ current.chords[answerChordIndex] }} 的组成音：
              {{ answerMidis.map(midiToName).join(' + ') }}
            </div>
            <PianoKeyboard :start-midi="21" :end-midi="108" :highlight="answerMidis" :disabled="true" :compact="true" />
          </div>
        </div>
        <button
          v-else
          class="mt-5 w-full rounded-xl border border-dashed border-ink-200 py-2.5 text-xs font-medium text-ink-400 transition-colors hover:border-brand-200 hover:text-brand-600"
          @click="reveal"
        >
          答案已隐藏 · 点击显示答案
        </button>
      </div>

      <div v-else class="mt-5 rounded-xl border border-brand-200 bg-brand-50 p-5 text-center">
        <div class="text-lg font-semibold text-brand-700">这一轮完成：答对 {{ roundCorrect }} / {{ ROUND_SIZE }}</div>
        <p class="mt-1.5 text-xs leading-5 text-ink-600">累计正确率 {{ store.accuracy.progression }}%。可以把常听错的级数记下来，再练一轮。</p>
        <button
          class="mt-4 rounded-lg bg-brand-500 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
          @click="restart"
        >
          再来一轮
        </button>
      </div>
    </section>
  </div>
</template>
