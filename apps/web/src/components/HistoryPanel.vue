<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'

const store = useProgressStore()

type Point = { date: string; label: string; total: number; accuracy: number | null }
const range = ref<7 | 30>(7)
const expanded = ref(true)

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const points = computed<Point[]>(() => {
  const result: Point[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = range.value - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = dateKey(d)
    const stat = store.daily[key]
    const total = stat?.total ?? 0
    result.push({
      date: key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      total,
      accuracy: total > 0 ? Math.round((stat!.correct / total) * 100) : null,
    })
  }
  return result
})

const hasData = computed(() => points.value.some((p) => p.total > 0))
const activeDays = computed(() => points.value.filter((p) => p.total > 0).length)
const rangeTotal = computed(() => points.value.reduce((sum, p) => sum + p.total, 0))
const rangeAccuracy = computed(() => {
  if (rangeTotal.value === 0) return null
  const correct = points.value.reduce((sum, p) => sum + (p.accuracy === null ? 0 : Math.round((p.accuracy * p.total) / 100)), 0)
  return Math.round((correct / rangeTotal.value) * 100)
})
const maxTotal = computed(() => Math.max(1, ...points.value.map((p) => p.total)))
const bestDay = computed(() => {
  const withData = points.value.filter((p) => p.accuracy !== null)
  if (!withData.length) return null
  return withData.reduce((best, p) => ((p.accuracy ?? 0) > (best.accuracy ?? 0) ? p : best))
})

const chart = { w: 720, h: 260, left: 38, right: 12, top: 16, bottom: 34 }
const plotW = chart.w - chart.left - chart.right
const plotH = chart.h - chart.top - chart.bottom

function xAt(i: number): number {
  const n = points.value.length
  return chart.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW)
}

function yAt(accuracy: number): number {
  return chart.top + (1 - accuracy / 100) * plotH
}

const gridLines = [0, 25, 50, 75, 100]

// 只连接连续有数据的点，中断的日子不画穿过空白的折线
const lineSegments = computed(() => {
  const segments: string[] = []
  let current: string[] = []
  points.value.forEach((p, i) => {
    if (p.accuracy === null) {
      if (current.length) segments.push(current.join(' '))
      current = []
    } else {
      current.push(`${current.length ? 'L' : 'M'} ${xAt(i).toFixed(1)} ${yAt(p.accuracy).toFixed(1)}`)
    }
  })
  if (current.length) segments.push(current.join(' '))
  return segments
})

const labelStep = computed(() => (range.value === 7 ? 1 : 5))
const barWidth = computed(() => (range.value === 7 ? 26 : 10))
</script>

<template>
  <div class="mt-6 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <AppIcon name="chart" :size="16" />
        </span>
        <div>
          <h3 class="text-sm font-semibold text-ink-900">练习历史</h3>
          <p class="mt-0.5 text-[11px] text-ink-400">折线是正确率，柱子是当天答题数</p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex gap-1.5">
          <button
            v-for="v in ([7, 30] as const)"
            :key="v"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="range === v ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-500 hover:bg-ink-200'"
            @click="range = v"
          >
            {{ v }} 天
          </button>
        </div>
        <button
          class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="expanded = !expanded"
        >
          {{ expanded ? '收起' : '展开' }}
        </button>
      </div>
    </div>

    <div v-if="expanded" class="mt-4 border-t border-ink-100 pt-4">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
        <span>练习 <strong class="font-semibold text-ink-800">{{ activeDays }}</strong> 天</span>
        <span>答题 <strong class="font-semibold text-ink-800">{{ rangeTotal }}</strong> 次</span>
        <span v-if="rangeAccuracy !== null">
          平均正确率 <strong class="font-semibold text-brand-600">{{ rangeAccuracy }}%</strong>
        </span>
      </div>

      <div
        v-if="!hasData"
        class="mt-4 flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-ink-200 bg-ink-50/40 px-6 text-center"
      >
        <p class="text-sm font-semibold text-ink-700">这几天的记录还是空的</p>
        <p class="mt-1.5 text-xs leading-5 text-ink-400">去任意练习页答几道题，回来就能看到你的第一条曲线。</p>
      </div>

      <div v-else class="mt-4">
        <div class="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-ink-400">
          <span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-5 rounded bg-brand-500" /> 折线 = 正确率</span>
          <span class="inline-flex items-center gap-1.5"><span class="h-3 w-3 rounded-sm bg-brand-100" /> 柱子 = 答题数</span>
          <span>没练的日子留空，不会硬连过去</span>
        </div>

        <svg viewBox="0 0 720 260" class="w-full" role="img" :aria-label="`最近 ${range} 天练习正确率折线图`">
          <g v-for="v in gridLines" :key="v">
            <line
              :x1="chart.left"
              :x2="chart.w - chart.right"
              :y1="yAt(v)"
              :y2="yAt(v)"
              stroke="currentColor"
              class="text-ink-100"
              stroke-width="1"
            />
            <text :x="chart.left - 8" :y="yAt(v) + 4" text-anchor="end" font-size="11" class="fill-ink-400">{{ v }}%</text>
          </g>

          <rect
            v-for="(p, i) in points"
            :key="`bar-${p.date}`"
            :x="xAt(i) - barWidth / 2"
            :y="chart.top + plotH - (p.total / maxTotal) * plotH * 0.55"
            :width="barWidth"
            :height="(p.total / maxTotal) * plotH * 0.55"
            rx="3"
            class="fill-brand-100"
          >
            <title>{{ p.label }}：答 {{ p.total }} 题</title>
          </rect>

          <path
            v-for="(d, i) in lineSegments"
            :key="`line-${i}`"
            :d="d"
            fill="none"
            stroke="currentColor"
            class="text-brand-500"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <circle
            v-for="(p, i) in points"
            v-show="p.accuracy !== null"
            :key="`point-${p.date}`"
            :cx="xAt(i)"
            :cy="yAt(p.accuracy ?? 0)"
            r="5"
            class="fill-white stroke-brand-500"
            stroke-width="2.5"
          >
            <title>{{ p.label }}：{{ p.total }} 题，正确率 {{ p.accuracy }}%</title>
          </circle>

          <text
            v-for="(p, i) in points"
            v-show="i % labelStep === 0 || i === points.length - 1"
            :key="`label-${p.date}`"
            :x="xAt(i)"
            :y="chart.h - 10"
            text-anchor="middle"
            font-size="11"
            class="fill-ink-400"
          >
            {{ p.label }}
          </text>
        </svg>

        <div v-if="bestDay" class="mt-3 flex items-start gap-2.5 rounded-lg bg-brand-50 px-3 py-2.5">
          <AppIcon name="spark" :size="15" class="mt-0.5 shrink-0 text-brand-600" />
          <p class="text-xs leading-5 text-ink-700">
            {{ range }} 天里 <strong class="font-semibold text-brand-700">{{ bestDay.label }}</strong> 正确率最高（{{ bestDay.accuracy }}%），保持这个节奏就好。
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
