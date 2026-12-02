<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { MISTAKE_MODULE_NAMES, useProgressStore, type MistakeModule } from '@/stores/progress'

const store = useProgressStore()

const expanded = ref(true)
const filter = ref<'all' | MistakeModule>('all')
const openId = ref('')
const confirmingClear = ref(false)

const routes: Record<MistakeModule, string> = {
  notes: '/notes',
  intervals: '/intervals',
  chords: '/chords',
  solfege: '/solfege',
  scales: '/scales',
  keys: '/keys',
  sight: '/sight',
  rhythmEar: '/rhythm-ear',
  songs: '/songs',
  hands: '/hands',
  progression: '/progressions',
}

const moduleOptions = computed(() => {
  const counts = new Map<MistakeModule, number>()
  store.mistakes.forEach((m) => counts.set(m.module, (counts.get(m.module) ?? 0) + 1))
  return (Object.keys(MISTAKE_MODULE_NAMES) as MistakeModule[])
    .filter((key) => counts.has(key))
    .map((key) => ({ id: key, label: MISTAKE_MODULE_NAMES[key], count: counts.get(key) ?? 0 }))
})

const visible = computed(() => {
  const list = store.mistakes.filter((m) => filter.value === 'all' || m.module === filter.value)
  return [...list].sort((a, b) => b.count - a.count || b.lastAt - a.lastAt)
})

const totalWrong = computed(() => store.mistakes.reduce((sum, m) => sum + m.count, 0))

function toggle(id: string) {
  openId.value = openId.value === id ? '' : id
}

function clearAll() {
  store.clearMistakes()
  confirmingClear.value = false
  openId.value = ''
}

function formatDate(ts: number): string {
  if (!ts) return ''
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()}`
}
</script>

<template>
  <div class="mt-5 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-rose-100 text-rose-600">
          <AppIcon name="book" :size="16" />
        </span>
        <div>
          <h3 class="text-sm font-semibold text-ink-900">错题本</h3>
          <p class="mt-0.5 text-[11px] text-ink-400">
            {{ store.mistakes.length ? `${store.mistakes.length} 道待复习 · 累计错 ${totalWrong} 次` : '答错的题会自动收进这里' }}
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="store.mistakes.length && expanded"
          class="text-xs font-semibold text-ink-400 transition-colors hover:text-rose-600"
          @click="confirmingClear = true"
        >
          清空
        </button>
        <button
          class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="expanded = !expanded"
        >
          {{ expanded ? '收起' : '展开' }}
        </button>
      </div>
    </div>

    <div v-if="confirmingClear" class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
      <span class="text-xs text-ink-700">确定清空所有错题？此操作不可撤销。</span>
      <div class="flex gap-2">
        <button class="rounded-md bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white" @click="clearAll">确认清空</button>
        <button class="rounded-md border border-ink-200 px-2.5 py-1 text-xs font-semibold text-ink-500" @click="confirmingClear = false">取消</button>
      </div>
    </div>

    <div v-if="expanded" class="mt-4 border-t border-ink-100 pt-4">
      <div v-if="!store.mistakes.length" class="flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed border-ink-200 bg-ink-50/40 px-6 text-center">
        <p class="text-sm font-semibold text-ink-700">还没有错题</p>
        <p class="mt-1.5 text-xs leading-5 text-ink-400">答错的题会自动收进来，同一道错题会合并计数，方便集中复习。</p>
      </div>

      <template v-else>
        <div class="mb-3 flex flex-wrap gap-1.5">
          <button
            class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
            :class="filter === 'all' ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-500 hover:bg-ink-200'"
            @click="filter = 'all'"
          >
            全部 {{ store.mistakes.length }}
          </button>
          <button
            v-for="m in moduleOptions"
            :key="m.id"
            class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
            :class="filter === m.id ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-500 hover:bg-ink-200'"
            @click="filter = m.id"
          >
            {{ m.label }} {{ m.count }}
          </button>
        </div>

        <div class="space-y-2">
          <div v-for="m in visible" :key="m.id" class="rounded-xl border border-ink-200 bg-ink-50/40 px-3 py-2.5">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span class="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">{{ MISTAKE_MODULE_NAMES[m.module] }}</span>
              <span class="flex-1 text-sm font-medium text-ink-800">{{ m.question }}</span>
              <span class="text-[11px] font-semibold text-rose-600">错 {{ m.count }} 次</span>
            </div>

            <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
              <button class="font-semibold text-brand-600 transition-colors hover:text-brand-700" @click="toggle(m.id)">
                {{ openId === m.id ? '收起答案' : '看答案' }}
              </button>
              <RouterLink :to="routes[m.module]" class="font-semibold text-ink-500 transition-colors hover:text-brand-600">回到练习</RouterLink>
              <button class="text-ink-400 transition-colors hover:text-rose-600" @click="store.removeMistake(m.id)">移除</button>
              <span v-if="m.lastAt" class="text-ink-300">最近 {{ formatDate(m.lastAt) }}</span>
            </div>

            <div v-if="openId === m.id" class="mt-2.5 space-y-1.5 border-t border-ink-100 pt-2.5">
              <p class="text-xs leading-5 text-ink-700"><strong class="font-semibold text-ink-900">正确答案：</strong>{{ m.answer }}</p>
              <p v-if="m.wrong" class="text-xs leading-5 text-ink-500"><strong class="font-semibold">当时选了：</strong>{{ m.wrong }}</p>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
