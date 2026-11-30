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
const subDivision = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const patterns = [
  { id: 'quarter', name: '四分音符', desc: '每拍一个音，最基础的均匀律动', steps: [1, 1, 1, 1] },
  { id: 'eighth', name: '八分音符', desc: '每拍两个音，节奏更密集', steps: [1, 1, 1, 1, 1, 1, 1, 1] },
  { id: 'syncopation', name: '切分节奏', desc: '重音落在弱拍，产生推动感', steps: [1, 0.5, 1, 0.5] },
  { id: 'rest', name: '带休止符', desc: '有停顿的节奏，注意时值', steps: [1, 0, 1, 0] },
] as const

const patternId = ref<string>('quarter')
const pattern = computed(() => patterns.find((p) => p.id === patternId.value) ?? patterns[0])
const totalSteps = computed(() => pattern.value.steps.length)
const intervalMs = computed(() => (60000 / bpm.value) * (4 / totalSteps.value))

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

function restart() {
  stop()
  start()
}

function setBpm(v: number) {
  bpm.value = Math.max(40, Math.min(200, v))
  if (running.value) restart()
}

function setBeats(v: number) {
  beatsPerBar.value = v
  currentBeat.value = 0
}

onBeforeUnmount(stop)

const activeBeat = computed(() => currentBeat.value % (beatsPerBar.value * (totalSteps.value / 4)))
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">节奏节拍</h1>
      <p class="mt-1.5 text-sm text-ink-500">跟着节拍器数拍子，建立稳定的内心节奏感。</p>
    </div>

    <div class="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div class="space-y-5">
        <div class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-8">
          <div class="flex flex-col items-center">
            <div class="text-xs font-semibold uppercase tracking-wider text-ink-400">当前速度</div>
            <div class="mt-2 flex items-baseline gap-2">
              <span class="text-6xl font-bold tracking-tight text-ink-900">{{ bpm }}</span>
              <span class="text-sm font-medium text-ink-400">BPM</span>
            </div>

            <div class="mt-7 flex items-center gap-3">
              <button
                class="grid h-10 w-10 place-items-center rounded-full border border-ink-200 bg-white text-lg font-semibold text-ink-500 transition-colors hover:bg-ink-50"
                @click="setBpm(bpm - 5)"
              >
                −
              </button>
              <input
                type="range"
                min="40"
                max="200"
                v-model.number="bpm"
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

            <div class="mt-7 flex gap-2">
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
          </div>

          <div class="mt-8 border-t border-ink-100 pt-7">
            <div class="mb-4 text-center text-xs font-semibold text-ink-400">拍子指示</div>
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

          <div class="mt-8 flex justify-center gap-3">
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

        <div class="rounded-2xl border border-ink-200 bg-white p-5">
          <h2 class="text-sm font-semibold text-ink-900">拍号</h2>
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
          <p class="mt-3 text-xs leading-5 text-ink-400">
            4/4 最常见，每小节 4 拍；3/4 是圆舞曲的律动；6/8 常用于摇摆感强的曲子。
          </p>
        </div>
      </div>

      <aside class="space-y-4">
        <div class="rounded-2xl border border-ink-200 bg-white p-5">
          <h2 class="text-sm font-semibold text-ink-900">节奏型</h2>
          <div class="mt-3 space-y-2">
            <button
              v-for="p in patterns"
              :key="p.id"
              class="w-full rounded-xl border px-4 py-3 text-left transition-colors"
              :class="patternId === p.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:bg-ink-50'"
              @click="patternId = p.id; currentBeat = 0"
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

        <div class="rounded-2xl border border-brand-100 bg-brand-50 p-5">
          <h2 class="flex items-center gap-2 text-sm font-semibold text-brand-700">
            <AppIcon name="book" :size="17" />
            练习建议
          </h2>
          <ul class="mt-3 space-y-2.5 text-sm leading-6 text-ink-700">
            <li>从 60 BPM 开始，确保每一拍都稳定再提速。</li>
            <li>边听边大声数"1、2、3、4"，让身体记住律动。</li>
            <li>切分和休止练熟后，再回到完整曲目里感受它们。</li>
          </ul>
          <div class="mt-4 border-t border-brand-100 pt-3 text-xs text-brand-700">
            累计启动节拍器 <strong>{{ store.rhythmSessions }}</strong> 次
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
