<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import GrandStaff from '@/components/GrandStaff.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import { useProgressStore } from '@/stores/progress'
import { midiToName } from '@/utils/music'
import { getHandPattern, HAND_PATTERNS, type HandStep } from '@/utils/hands'
import { playMidi, unlockAudio } from '@/composables/useSynth'

type Stage = 'right' | 'left' | 'both'

const store = useProgressStore()

const KEY_MAP: Record<string, number> = {
  a: 60, s: 62, d: 64, f: 65, g: 67, h: 69, j: 71, k: 72,
  z: 48, x: 50, c: 52, v: 53, b: 55, n: 57, m: 59,
}
const KEY_HINTS: Record<number, string> = {
  48: 'Z', 50: 'X', 52: 'C', 53: 'V', 55: 'B', 57: 'N', 59: 'M',
  60: 'A', 62: 'S', 64: 'D', 65: 'F', 67: 'G', 69: 'H', 71: 'J', 72: 'K',
}
const STAGES: { id: Stage; label: string; desc: string }[] = [
  { id: 'right', label: '先练右手', desc: '只弹上面一行' },
  { id: 'left', label: '再练左手', desc: '只弹下面一行' },
  { id: 'both', label: '双手合奏', desc: '同一拍两个音一起按' },
]

const showGuide = ref(true)
const showAnswer = ref(false)
const showKeyHints = ref(false)
const selectedId = ref(HAND_PATTERNS[0].id)
const stage = ref<Stage>('right')
const beatIndex = ref(0)
const doneKeys = ref<number[]>([])
const flashKeys = ref<number[]>([])
const attempts = ref(0)
const hits = ref(0)
const finished = ref(false)
const feedback = ref<'correct' | 'wrong' | null>(null)

let nextTimer: ReturnType<typeof setTimeout> | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null

const pattern = computed(() => getHandPattern(selectedId.value))
const steps = computed(() => pattern.value.steps)
const currentStep = computed<HandStep | null>(() => steps.value[beatIndex.value] ?? null)
const accuracyLabel = computed(() => (attempts.value ? `${Math.round((hits.value / attempts.value) * 100)}%` : '—'))
const stageLabel = computed(() => STAGES.find((item) => item.id === stage.value)?.label ?? '')

function requiredFor(step: HandStep | null): number[] {
  if (!step) return []
  if (stage.value === 'right') return step.right === null ? [] : [step.right]
  if (stage.value === 'left') return step.left === null ? [] : [step.left]
  return [step.right, step.left].filter((midi): midi is number => midi !== null)
}

const required = computed(() => requiredFor(currentStep.value))

const rightHighlight = computed(() => {
  if (showAnswer.value) {
    return currentStep.value && currentStep.value.right !== null ? [currentStep.value.right] : []
  }
  return flashKeys.value.filter((midi) => currentStep.value?.right === midi)
})

const leftHighlight = computed(() => {
  if (showAnswer.value) {
    return currentStep.value && currentStep.value.left !== null ? [currentStep.value.left] : []
  }
  return flashKeys.value.filter((midi) => currentStep.value?.left === midi)
})

const answerText = computed(() => {
  const step = currentStep.value
  if (!step) return '这一句已经弹完了。'
  const pair = (item: HandStep) => {
    const right = item.right === null ? '休止' : midiToName(item.right)
    const left = item.left === null ? '休止' : midiToName(item.left)
    return `右手 ${right} + 左手 ${left}`
  }
  const rest = steps.value.slice(beatIndex.value).map(pair).join('；')
  return `从第 ${beatIndex.value + 1} 拍开始依次是：${rest}。`
})

function clearTimers() {
  if (nextTimer) clearTimeout(nextTimer)
  if (flashTimer) clearTimeout(flashTimer)
  nextTimer = null
  flashTimer = null
  flashKeys.value = []
}

function skipEmpty() {
  while (beatIndex.value < steps.value.length && requiredFor(steps.value[beatIndex.value]).length === 0) {
    beatIndex.value += 1
  }
  if (beatIndex.value >= steps.value.length) finished.value = true
}

function restart() {
  clearTimers()
  beatIndex.value = 0
  doneKeys.value = []
  attempts.value = 0
  hits.value = 0
  finished.value = false
  feedback.value = null
  showAnswer.value = false
  skipEmpty()
}

function selectPattern(id: string) {
  if (selectedId.value === id) return
  selectedId.value = id
  restart()
}

function setStage(next: Stage) {
  if (stage.value === next) return
  stage.value = next
  restart()
}

function flash(midi: number) {
  if (flashTimer) clearTimeout(flashTimer)
  flashKeys.value = [midi]
  flashTimer = setTimeout(() => {
    flashKeys.value = []
  }, 260)
}

function advance() {
  beatIndex.value += 1
  doneKeys.value = []
  skipEmpty()
  feedback.value = null
}

function press(midi: number) {
  if (finished.value || nextTimer) return
  unlockAudio()
  playMidi(midi, 0.5)
  flash(midi)

  if (doneKeys.value.includes(midi)) return
  if (!required.value.includes(midi)) {
    attempts.value += 1
    store.recordAnswer('hands', false)
    feedback.value = 'wrong'
    store.recordMistake(
      'hands',
      `双手配合《${pattern.value.title}》${stageLabel.value}第 ${beatIndex.value + 1} 拍`,
      `这一拍要按 ${required.value.map(midiToName).join(' + ')}。`,
      midiToName(midi),
    )
    return
  }

  doneKeys.value = [...doneKeys.value, midi]
  attempts.value += 1
  hits.value += 1
  store.recordAnswer('hands', true)
  feedback.value = 'correct'
  if (doneKeys.value.length === required.value.length) {
    nextTimer = setTimeout(advance, 480)
  }
}

function playPattern() {
  unlockAudio()
  steps.value.forEach((step, i) => {
    const delay = i * 0.48
    if (step.right !== null) playMidi(step.right, 0.42, delay)
    if (step.left !== null) playMidi(step.left, 0.42, delay)
  })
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

onMounted(() => {
  skipEmpty()
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimers()
})
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">双手配合练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">先分开练，再合起来弹。两行谱子上下对齐的那一拍，就是两只手一起按的时候。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="hands" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：大谱表怎么读</h2>
            <p class="mt-0.5 text-xs text-ink-400">第一次接触双谱表？花半分钟看一眼</p>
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
            <strong class="font-semibold text-ink-900">上面一行是右手，下面一行是左手。</strong>两行左边的花括号表示：这是一首要两只手一起弹的曲子。下面这行用的是低音谱号，音越低在谱上越靠下。
          </p>
        </div>
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">按「先右手 → 再左手 → 双手合奏」的顺序练。</strong>合奏时同一拍的两个音都要按到，谁先按都可以；弹错会留在这一拍，可以再试。
          </p>
        </div>
        <div class="flex gap-3">
          <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
          <p class="text-sm leading-6 text-ink-700">
            <strong class="font-semibold text-ink-900">琴键上蓝色是右手、绿色是左手。</strong>电脑键盘 A S D F G H J K 对应右手 C4 到 C5，Z X C V B 对应左手 C3 到 G3。拿不准可以先点「听这句」。
          </p>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">当前：{{ stageLabel }}</span>
          <span class="text-xs text-ink-500">第 <strong class="font-semibold text-ink-700">{{ Math.min(beatIndex + 1, steps.length) }}/{{ steps.length }}</strong> 拍</span>
          <span class="text-xs text-ink-500">准确率 <strong class="font-semibold text-ink-700">{{ accuracyLabel }}</strong></span>
          <span class="text-xs text-ink-400">累计 {{ store.hands.total }} 次 · {{ store.accuracy.hands }}% 正确率</span>
          <span
            v-if="feedback"
            class="animate-pop-in rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="feedback === 'correct' ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ feedback === 'correct' ? '✓ 这个音对了' : '✗ 再看一眼这一拍' }}
          </span>
        </div>
        <button class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600" @click="restart">
          从头再来
        </button>
      </div>

      <div class="mt-4 grid gap-2 sm:grid-cols-3">
        <button
          v-for="item in STAGES"
          :key="item.id"
          class="rounded-xl border px-3 py-2.5 text-left transition-colors"
          :class="stage === item.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:border-brand-200'"
          @click="setStage(item.id)"
        >
          <span class="block text-sm font-semibold" :class="stage === item.id ? 'text-brand-700' : 'text-ink-700'">
            {{ item.label }}
          </span>
          <span class="mt-0.5 block text-[11px] leading-4 text-ink-400">{{ item.desc }}</span>
        </button>
      </div>

      <div class="mt-3 grid gap-2 sm:grid-cols-3">
        <button
          v-for="item in HAND_PATTERNS"
          :key="item.id"
          class="rounded-xl border px-3 py-2.5 text-left transition-colors"
          :class="selectedId === item.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:border-brand-200'"
          @click="selectPattern(item.id)"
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
          @click="playPattern"
        >
          <AppIcon name="volume" :size="15" /> 听这句
        </button>

        <div class="text-center">
          <div class="text-xs font-semibold text-ink-400">
            {{ stage === 'both' ? '同一拍两只手都要按到' : `只看${stage === 'right' ? '上面' : '下面'}一行` }}
          </div>
          <div class="mt-1 text-sm font-semibold text-brand-600">
            {{ finished ? '这一句弹完了' : `当前是第 ${Math.min(beatIndex + 1, steps.length)} 拍` }}
          </div>
        </div>

        <div class="mt-4 flex justify-center overflow-x-auto">
          <GrandStaff :steps="steps" :highlight-index="beatIndex" :width="720" />
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px] text-ink-500">
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-brand-500" /> 右手（上）</span>
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-mint-500" /> 左手（下）</span>
        </div>

        <div class="mt-4">
          <div class="mb-2 flex flex-wrap items-center justify-end gap-4">
            <ToggleSwitch v-model="showKeyHints" label="键盘按键" />
          </div>
          <PianoKeyboard
            :start-midi="21"
            :end-midi="108"
            :highlight="rightHighlight"
            :highlight-alt="leftHighlight"
            :key-hints="showKeyHints ? KEY_HINTS : {}"
            :disabled="finished"
            @press="press"
          />
        </div>

        <div v-if="finished" class="mt-5 rounded-xl border border-brand-200 bg-brand-50 p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-semibold text-brand-700">{{ stageLabel }}完成</div>
              <p class="mt-1 text-xs leading-5 text-ink-700">
                准确率 {{ accuracyLabel }} · 弹错 {{ attempts - hits }} 次。可以换一个阶段继续，或者换一首再练。
              </p>
            </div>
            <button
              class="rounded-lg bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
              @click="restart"
            >
              再弹一遍
            </button>
          </div>
        </div>

        <div v-if="showAnswer" class="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-4 text-left">
          <div class="flex items-start justify-between gap-2">
            <span class="text-sm font-semibold text-ink-900">答案 · 这一句的左右手</span>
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
