<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'

const store = useProgressStore()
const expanded = ref(true)

type Badge = {
  id: string
  name: string
  desc: string
  icon: string
  tone: string
  target: number
  unit: string
  current: () => number
  // 额外的前置条件，例如「总正确率」要先答满一定题数才算数
  gate?: () => { ok: boolean; text: string }
}

type Group = { label: string; caption: string; badges: Badge[] }

const moduleTotals = computed(() => [
  store.solfege.total,
  store.notes.total,
  store.intervals.total,
  store.chords.total,
  store.scales.total,
  store.keys.total,
  store.sight.total,
  store.rhythmEar.total,
])

const overallRate = computed(() => {
  if (store.totalAnswered === 0) return 0
  const correct =
    store.solfege.correct +
    store.notes.correct +
    store.intervals.correct +
    store.chords.correct +
    store.scales.correct +
    store.keys.correct +
    store.sight.correct +
    store.rhythmEar.correct
  return Math.round((correct / store.totalAnswered) * 100)
})

const groups: Group[] = [
  {
    label: '起步',
    caption: '完成这些，就算真正开始了',
    badges: [
      {
        id: 'first',
        name: '第一步',
        desc: '完成第一道练习',
        icon: 'check',
        tone: 'bg-brand-50 text-brand-600',
        target: 1,
        unit: '题',
        current: () => store.totalAnswered,
      },
      {
        id: 'warmup',
        name: '小试身手',
        desc: '累计答 20 道题',
        icon: 'note',
        tone: 'bg-rose-100 text-rose-600',
        target: 20,
        unit: '题',
        current: () => store.totalAnswered,
      },
      {
        id: 'metronome',
        name: '跟上拍子',
        desc: '用节拍器练 1 次',
        icon: 'rhythm',
        tone: 'bg-amber-100 text-amber-700',
        target: 1,
        unit: '次',
        current: () => store.rhythmSessions,
      },
    ],
  },
  {
    label: '坚持',
    caption: '每天回来一点点，就会慢慢亮起来',
    badges: [
      {
        id: 'streak3',
        name: '三日不断',
        desc: '连续学习 3 天',
        icon: 'flame',
        tone: 'bg-amber-100 text-amber-700',
        target: 3,
        unit: '天',
        current: () => store.streak,
      },
      {
        id: 'streak7',
        name: '七日成习',
        desc: '连续学习 7 天',
        icon: 'flame',
        tone: 'bg-rose-100 text-rose-600',
        target: 7,
        unit: '天',
        current: () => store.streak,
      },
      {
        id: 'allround',
        name: '全面开花',
        desc: '八个练习模块各答 5 题',
        icon: 'spark',
        tone: 'bg-mint-100 text-mint-700',
        target: 8,
        unit: '项',
        current: () => moduleTotals.value.filter((n) => n >= 5).length,
      },
    ],
  },
  {
    label: '精进',
    caption: '开始追求更稳、更连贯的弹奏',
    badges: [
      {
        id: 'hundred',
        name: '百题达人',
        desc: '累计答 100 道题',
        icon: 'chart',
        tone: 'bg-brand-50 text-brand-600',
        target: 100,
        unit: '题',
        current: () => store.totalAnswered,
      },
      {
        id: 'accurate',
        name: '稳操胜券',
        desc: '答满 20 题后，总正确率达到 90%',
        icon: 'check',
        tone: 'bg-mint-100 text-mint-700',
        target: 90,
        unit: '%',
        current: () => overallRate.value,
        gate: () =>
          store.totalAnswered >= 20
            ? { ok: true, text: '' }
            : { ok: false, text: `先答满 20 题（${store.totalAnswered}/20）` },
      },
      {
        id: 'sight',
        name: '视奏起步',
        desc: '视奏练习弹对 20 个音',
        icon: 'sight',
        tone: 'bg-amber-100 text-amber-700',
        target: 20,
        unit: '音',
        current: () => store.sight.correct,
      },
    ],
  },
]

const allBadges = groups.flatMap((g) => g.badges)

function isUnlocked(badge: Badge): boolean {
  if (badge.gate && !badge.gate().ok) return false
  return badge.current() >= badge.target
}

const unlockedCount = computed(() => allBadges.filter(isUnlocked).length)

function progress(badge: Badge): number {
  return Math.min(100, Math.round((badge.current() / badge.target) * 100))
}

function statusText(badge: Badge): string {
  if (badge.gate && !badge.gate().ok) return badge.gate().text
  return `${Math.min(badge.current(), badge.target)} / ${badge.target} ${badge.unit}`
}
</script>

<template>
  <div class="mt-5 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-amber-100 text-amber-700">
          <AppIcon name="spark" :size="16" />
        </span>
        <div>
          <h3 class="text-sm font-semibold text-ink-900">成就徽章</h3>
          <p class="mt-0.5 text-[11px] text-ink-400">
            已点亮 <span class="font-semibold text-brand-600">{{ unlockedCount }}</span> / {{ allBadges.length }} 枚
          </p>
        </div>
      </div>
      <button
        class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起' : '展开' }}
      </button>
    </div>

    <div v-if="expanded" class="mt-4 border-t border-ink-100 pt-4">
      <p class="text-xs leading-5 text-ink-500">每完成一个小目标就点亮一枚徽章，不用刻意去刷，正常练习就会亮起来。</p>

      <div v-for="group in groups" :key="group.label" class="mt-4">
        <div class="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h4 class="text-xs font-semibold text-ink-700">{{ group.label }}</h4>
          <span class="text-[11px] text-ink-400">{{ group.caption }}</span>
        </div>
        <div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="badge in group.badges"
            :key="badge.id"
            class="rounded-xl border p-3 transition-colors"
            :class="isUnlocked(badge) ? 'border-brand-200 bg-brand-50/40' : 'border-ink-200 bg-ink-50/40'"
          >
            <div class="flex items-start gap-2.5">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg" :class="isUnlocked(badge) ? badge.tone : 'bg-ink-100 text-ink-400'">
                <AppIcon :name="badge.icon" :size="16" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="truncate text-sm font-semibold" :class="isUnlocked(badge) ? 'text-ink-900' : 'text-ink-500'">
                    {{ badge.name }}
                  </span>
                  <AppIcon v-if="isUnlocked(badge)" name="check" :size="13" class="shrink-0 text-brand-600" />
                </div>
                <p class="mt-0.5 text-[11px] leading-4 text-ink-400">{{ badge.desc }}</p>
              </div>
            </div>
            <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100">
              <div
                class="h-full rounded-full transition-all"
                :class="isUnlocked(badge) ? 'bg-brand-500' : 'bg-ink-200'"
                :style="{ width: `${progress(badge)}%` }"
              />
            </div>
            <div class="mt-1.5 text-right text-[11px]" :class="isUnlocked(badge) ? 'font-semibold text-brand-600' : 'text-ink-400'">
              {{ isUnlocked(badge) ? '已点亮' : statusText(badge) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
