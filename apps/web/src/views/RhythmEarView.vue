<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { playClick, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

type Pattern = { id: string; name: string; desc: string; steps: number[] }

// 一小节 4/4 拆成 8 个半拍格；steps 里是发声的格子（0 起）
const patterns: Pattern[] = [
  { id: 'quarter', name: '四分音符', desc: '每拍一下，四下一样匀', steps: [0, 2, 4, 6] },
  { id: 'eighth', name: '八分音符', desc: '每拍两下，八下连着来', steps: [0, 1, 2, 3, 4, 5, 6, 7] },
  { id: 'syncopation', name: '切分节奏', desc: '中间变密，重音错开', steps: [0, 2, 3, 4, 6, 7] },
  { id: 'rest', name: '带休止符', desc: '中间有停顿，只响三下', steps: [0, 2, 6] },
]

const showGuide = ref(true)
const bpm = ref(80)
const roundSize = 10
const questionIndex = ref(0)
const roundCorrect = ref(0)
const finished = ref(false)
const answer = ref<Pattern>(patterns[0])
const options = ref<Pattern[]>([])
const selectedId = ref<string>('')
const revealed = ref(false)
const played = ref(false)

let playTimer: ReturnType<typeof setTimeout> | null = null
let nextTimer: ReturnType<typeof setTimeout> | null = null

const slotMs = computed(() => (60000 / bpm.value) / 2)
const progressText = computed(() => `第 ${Math.min(questionIndex.value + 1, roundSize)} / ${roundSize} 题`)
const isCorrect = computed(() => selectedId.value === answer.value.id)

function shuffle<T>(list: T[]): T[] {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function playCurrent() {
  unlockAudio()
  played.value = true
  answer.value.steps.forEach((step, i) => playClick(i === 0, (step * slotMs.value) / 1000))
}

function nextQuestion() {
  playTimer = null
  nextTimer = null
  if (questionIndex.value + 1 >= roundSize) {
    finished.value = true
    return
  }
  questionIndex.value += 1
  buildQuestion()
}

function buildQuestion() {
  if (playTimer) clearTimeout(playTimer)
  if (nextTimer) clearTimeout(nextTimer)
  answer.value = patterns[Math.floor(Math.random() * patterns.length)]
  options.value = shuffle([answer.value, ...shuffle(patterns.filter((p) => p.id !== answer.value.id)).slice(0, 3)])
  selectedId.value = ''
  revealed.value = false
  played.value = false
  playTimer = setTimeout(playCurrent, 300)
}

function choose(p: Pattern) {
  // 答错要留在原题继续试；重复点同一张不重复计数；答对或看答案后锁定等待跳题
  if (finished.value || revealed.value || p.id === selectedId.value || (selectedId.value && isCorrect.value)) return
  selectedId.value = p.id
  const correct = p.id === answer.value.id
  store.recordAnswer('rhythmEar', correct)
  if (!correct) {
    store.recordMistake('rhythmEar', '节奏听辨：听到的这段节奏', `答案是「${answer.value.name}」：${answer.value.desc}`, p.name)
  }
  if (correct) {
    roundCorrect.value += 1
    nextTimer = setTimeout(nextQuestion, 1300)
  }
}

function reveal() {
  if (finished.value || revealed.value || isCorrect.value) return
  selectedId.value = answer.value.id
  revealed.value = true
  store.recordAnswer('rhythmEar', false)
  store.recordMistake('rhythmEar', '节奏听辨：听到的这段节奏', `答案是「${answer.value.name}」：${answer.value.desc}`)
  nextTimer = setTimeout(nextQuestion, 1300)
}

function restart() {
  questionIndex.value = 0
  roundCorrect.value = 0
  finished.value = false
  buildQuestion()
}

function setBpm(v: number) {
  bpm.value = v
}

onBeforeUnmount(() => {
  if (playTimer) clearTimeout(playTimer)
  if (nextTimer) clearTimeout(nextTimer)
})

buildQuestion()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">节奏听辨</h1>
      <p class="mt-1.5 text-sm text-ink-500">闭上眼睛听一听，这段节奏是哪种节奏型？</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒节奏听辨入门</h2>
            <p class="mt-0.5 text-xs text-ink-400">第一次来？花半分钟看一眼，后面练起来就顺了</p>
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
          <div class="mb-2 text-xs font-semibold text-ink-500">一小节 4/4 · 切成 8 个半拍格</div>
          <svg
            viewBox="0 0 280 150"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="四分音符节奏示意，四个实心点代表四下声音"
          >
            <g>
              <rect x="10" y="42" width="260" height="62" rx="10" fill="white" stroke="currentColor" class="text-ink-200" />
              <g class="fill-brand-500">
                <circle cx="44" cy="73" r="15" />
                <circle cx="108" cy="73" r="15" />
                <circle cx="172" cy="73" r="15" />
                <circle cx="236" cy="73" r="15" />
              </g>
              <g font-size="12" text-anchor="middle" class="fill-ink-500">
                <text x="44" y="125">哒</text>
                <text x="108" y="125">哒</text>
                <text x="172" y="125">哒</text>
                <text x="236" y="125">哒</text>
              </g>
            </g>
          </svg>
          <p class="mt-2 text-center text-[11px] text-ink-400">实心点 = 有声音，空格 = 停顿</p>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">节奏型就是声音出现的疏密。</strong>四下匀着来是四分音符，八下连着来是八分音符，中间空一下就是带休止符。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">先听，再选。</strong>题目会自动播放一小节，拿不准就点「再听一遍」。选项卡片上的小圆点，就是那张节奏型的样子。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">第一下是重拍。</strong>听起来最响的那一下算「1」，数着「1、2、3、4」会更容易分辨。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            先用慢速 80 BPM 练，听清「匀不匀、有几下、有没有空拍」，再慢慢提速。
          </div>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="text-xs font-semibold text-ink-500">{{ progressText }}</span>
          <span class="text-xs font-semibold text-ink-500">本轮答对 <strong class="font-semibold text-brand-600">{{ roundCorrect }}</strong></span>
          <span v-if="store.rhythmEar.total" class="text-xs text-ink-400">累计 {{ store.accuracy.rhythmEar }}% 正确率</span>
        </div>
        <button
          class="inline-flex items-center gap-1 text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600"
          @click="restart"
        >
          <AppIcon name="refresh" :size="13" /> 重置本轮
        </button>
      </div>

      <template v-if="!finished">
        <div class="pt-6">
          <div class="flex justify-center">
            <button
              class="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
              @click="playCurrent"
            >
              <AppIcon name="volume" :size="16" /> {{ played ? '再听一遍' : '播放节奏' }}
            </button>
          </div>
          <p class="mt-2 text-center text-xs text-ink-400">选项卡片上的圆点只是提示，答题请以外放出来的声音为准</p>

          <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span class="text-xs font-semibold text-ink-400">播放速度</span>
            <button
              v-for="v in [60, 80, 100]"
              :key="v"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="bpm === v ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-500 hover:bg-ink-200'"
              @click="setBpm(v)"
            >
              {{ v }} BPM
            </button>
          </div>

          <div class="mt-6 min-h-7 text-center">
            <span
              v-if="selectedId"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
              :class="revealed
                ? 'bg-ink-100 text-ink-500'
                : isCorrect
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-rose-100 text-rose-700'"
            >
              <AppIcon :name="revealed ? 'book' : isCorrect ? 'check' : 'close'" :size="14" />
              {{ revealed ? `答案是「${answer.name}」` : isCorrect ? '答对了' : '再听一遍，换个试试' }}
            </span>
          </div>
        </div>

        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            v-for="p in options"
            :key="p.id"
            class="rounded-xl border px-4 py-3 text-left transition-all"
            :class="selectedId === p.id && !revealed && !isCorrect
              ? 'border-rose-300 bg-rose-50'
              : selectedId === p.id && isCorrect
                ? 'border-emerald-400 bg-emerald-50'
                : 'border-ink-200 hover:border-brand-300 hover:bg-brand-50/60'"
            :disabled="revealed || isCorrect || finished"
            @click="choose(p)"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-semibold text-ink-900">{{ p.name }}</span>
              <span class="text-[11px] text-ink-400">{{ p.desc }}</span>
            </div>
            <div class="mt-3 flex items-center gap-1">
              <span
                v-for="slot in 8"
                :key="slot"
                class="h-2.5 w-2.5 rounded-full"
                :class="[
                  p.steps.includes(slot - 1) ? 'bg-brand-500' : 'bg-ink-200',
                  slot % 2 === 0 ? 'mr-1.5' : '',
                ]"
              />
            </div>
          </button>
        </div>

        <div class="mt-5 border-t border-ink-100 pt-4 text-center">
          <button
            class="text-xs font-semibold text-ink-400 transition-colors hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="revealed || isCorrect || finished"
            @click="reveal"
          >
            听不出来？看答案
          </button>
        </div>
      </template>

      <div v-else class="py-10 text-center">
        <div class="text-4xl font-bold text-brand-600">{{ roundCorrect }} / {{ roundSize }}</div>
        <p class="mt-2 text-sm text-ink-500">本轮完成，答对 {{ roundCorrect }} 题</p>
        <button
          class="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
          @click="restart"
        >
          <AppIcon name="refresh" :size="16" /> 再来一轮
        </button>
      </div>
    </section>
  </div>
</template>
