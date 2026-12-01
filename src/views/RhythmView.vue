<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { playClick, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

const bpm = ref(90)
const beatsPerBar = ref(4)
const running = ref(false)
const currentBeat = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const patterns = [
  { id: 'quarter', name: '四分音符', desc: '每拍一个音，最基础的均匀律动', steps: [1, 1, 1, 1] },
  { id: 'eighth', name: '八分音符', desc: '每拍两个音，节奏更密集', steps: [1, 1, 1, 1, 1, 1, 1, 1] },
  { id: 'syncopation', name: '切分节奏', desc: '重音落在弱拍，产生推动感', steps: [1, 0.5, 1, 0.5] },
  { id: 'rest', name: '带休止符', desc: '有停顿的节奏，注意时值', steps: [1, 0, 1, 0] },
] as const

const showGuide = ref(true)
const patternId = ref<string>('quarter')
const pattern = computed(() => patterns.find((p) => p.id === patternId.value) ?? patterns[0])
const totalSteps = computed(() => pattern.value.steps.length)
const intervalMs = computed(() => (60000 / bpm.value) * (4 / totalSteps.value))
const activeBeat = computed(() => currentBeat.value % (beatsPerBar.value * (totalSteps.value / 4)))

function tick() {
  const step = currentBeat.value % totalSteps.value
  const isAccent = step === 0
  const strength = pattern.value.steps[step]
  if (strength > 0) playClick(isAccent)
  currentBeat.value = (currentBeat.value + 1) % (beatsPerBar.value * (totalSteps.value / 4))
}

function start() {
  unlockAudio()
  if (running.value) return
  running.value = true
  currentBeat.value = 0
  tick()
  timer = setInterval(tick, intervalMs.value)
  store.recordRhythm()
}

function stop() {
  running.value = false
  if (timer) clearInterval(timer)
  timer = null
}

function setBpm(v: number) {
  bpm.value = Math.max(40, Math.min(200, v))
  if (running.value) {
    stop()
    start()
  }
}

function setBeats(v: number) {
  beatsPerBar.value = v
  currentBeat.value = 0
}

function setPattern(id: string) {
  patternId.value = id
  currentBeat.value = 0
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">节奏节拍</h1>
      <p class="mt-1.5 text-sm text-ink-500">跟着节拍器数拍子，建立稳定的内心节奏感。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒节拍入门</h2>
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
          <div class="mb-2 text-xs font-semibold text-ink-500">4/4 拍示意 · 第一拍重</div>
          <svg
            viewBox="0 0 260 155"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="四四拍示意，四拍循环，第一拍是重拍"
          >
            <g>
              <circle cx="42" cy="70" r="26" fill="currentColor" class="text-brand-500" />
              <circle cx="110" cy="70" r="22" fill="currentColor" class="text-brand-200" />
              <circle cx="172" cy="70" r="22" fill="currentColor" class="text-brand-200" />
              <circle cx="234" cy="70" r="22" fill="currentColor" class="text-brand-200" />
            </g>
            <g font-size="13" text-anchor="middle" font-weight="bold" fill="white">
              <text x="42" y="75">1</text>
              <text x="110" y="75" fill="#0e7053">2</text>
              <text x="172" y="75" fill="#0e7053">3</text>
              <text x="234" y="75" fill="#0e7053">4</text>
            </g>
            <g font-size="11" text-anchor="middle" class="fill-ink-500">
              <text x="42" y="116">重拍</text>
              <text x="110" y="116">轻</text>
              <text x="172" y="116">轻</text>
              <text x="234" y="116">轻</text>
            </g>
            <text x="130" y="144" text-anchor="middle" font-size="11" class="fill-ink-500">数到 4 再回到 1，循环往复</text>
          </svg>
          <p class="mt-2 text-center text-[11px] text-ink-400">圈越大、颜色越深 = 声音越响</p>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">速度看 BPM。</strong>数字越大越快，90 BPM 就是每分钟 90 拍，大约每秒 1.5 拍。刚开始建议从 60–90 练起。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">拍号决定几拍一循环。</strong>4/4 就是「4 拍一小节，每拍一个四分音符」；第一拍声音最响，叫重拍，其余是轻拍。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">跟着方块数拍。</strong>点「开始」后，下方方块会按顺序亮起；嘴里跟着数「1、2、3、4」，第一拍数得响一点。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            先用「四分音符 + 90 BPM」练稳，再切换到八分音符（每拍两下）和切分节奏。
          </div>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink-100 pb-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="text-xs font-semibold text-ink-500">速度 <strong class="font-semibold text-ink-800">{{ bpm }} BPM</strong></span>
          <span class="text-xs font-semibold text-ink-500">拍号 <strong class="font-semibold text-ink-800">{{ beatsPerBar }}/4</strong></span>
          <span class="text-xs text-ink-400">累计启动 {{ store.rhythmSessions }} 次</span>
        </div>
      </div>

      <div class="pt-6 text-center">
        <div class="text-xs font-semibold text-ink-400">当前速度</div>
        <div class="mt-2 flex items-baseline justify-center gap-2">
          <span class="text-6xl font-bold tracking-tight text-ink-900">{{ bpm }}</span>
          <span class="text-sm font-medium text-ink-400">BPM</span>
        </div>

        <div class="mt-6 flex items-center justify-center gap-3">
          <button
            class="grid h-10 w-10 place-items-center rounded-full border border-ink-200 bg-white text-lg font-semibold text-ink-500 transition-colors hover:bg-ink-50"
            @click="setBpm(bpm - 5)"
          >
            −
          </button>
          <input
            v-model.number="bpm"
            type="range"
            min="40"
            max="200"
            class="h-1.5 w-56 cursor-pointer accent-brand-500"
            @input="setBpm(bpm)"
          />
          <button
            class="grid h-10 w-10 place-items-center rounded-full border border-ink-200 bg-white text-lg font-semibold text-ink-500 transition-colors hover:bg-ink-50"
            @click="setBpm(bpm + 5)"
          >
            +
          </button>
        </div>

        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button
            v-for="v in [60, 80, 100, 120]"
            :key="v"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="bpm === v ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-500 hover:bg-ink-200'"
            @click="setBpm(v)"
          >
            {{ v }}
          </button>
        </div>

        <div class="mt-6 border-t border-ink-100 pt-6">
          <div class="mb-4 text-xs font-semibold text-ink-400">拍子指示</div>
          <div class="flex justify-center gap-3">
            <div
              v-for="i in beatsPerBar"
              :key="i"
              class="grid h-14 w-14 place-items-center rounded-xl border-2 text-lg font-bold transition-all duration-100"
              :class="running && activeBeat % beatsPerBar === i - 1
                ? 'border-brand-500 bg-brand-500 text-white scale-105'
                : 'border-ink-200 bg-ink-50 text-ink-400'"
            >
              {{ i }}
            </div>
          </div>
        </div>

        <div class="mt-6 flex justify-center">
          <button
            v-if="!running"
            class="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
            @click="start"
          >
            <AppIcon name="play" :size="16" />
            开始
          </button>
          <button
            v-else
            class="inline-flex items-center gap-2 rounded-xl bg-ink-900 px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-ink-700"
            @click="stop"
          >
            <AppIcon name="pause" :size="16" />
            停止
          </button>
        </div>
      </div>

      <div class="mt-8 border-t border-ink-100 pt-6">
        <div class="text-xs font-semibold text-ink-500">拍号</div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="v in [2, 3, 4, 6]"
            :key="v"
            class="rounded-lg border px-4 py-2 text-sm font-semibold transition-colors"
            :class="beatsPerBar === v ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-ink-200 text-ink-500 hover:bg-ink-50'"
            @click="setBeats(v)"
          >
            {{ v }}/4
          </button>
        </div>
      </div>

      <div class="mt-6 border-t border-ink-100 pt-6">
        <div class="text-xs font-semibold text-ink-500">节奏型</div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <button
            v-for="p in patterns"
            :key="p.id"
            class="rounded-xl border px-4 py-3 text-left transition-colors"
            :class="patternId === p.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:bg-ink-50'"
            @click="setPattern(p.id)"
          >
            <div class="text-sm font-semibold" :class="patternId === p.id ? 'text-brand-700' : 'text-ink-900'">
              {{ p.name }}
            </div>
            <div class="mt-0.5 text-xs text-ink-400">{{ p.desc }}</div>
            <div class="mt-2 flex gap-1">
              <span
                v-for="(s, i) in p.steps"
                :key="i"
                class="h-1.5 w-5 rounded-full"
                :class="s === 0 ? 'bg-ink-200' : s < 1 ? 'bg-amber-500' : 'bg-brand-500'"
              />
            </div>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
