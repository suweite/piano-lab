<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useProgressStore, parseBackup } from '@/stores/progress'
import AppIcon from '@/components/AppIcon.vue'

const store = useProgressStore()

const steps = [
  {
    to: '/solfege',
    icon: 'solfege',
    title: '简谱练习',
    stage: '第一步 · 认识记号',
    desc: '记住 1=do=C，用键盘直接按出对应的白键',
    iconTone: 'bg-brand-50 text-brand-600',
    stageTone: 'text-brand-600',
    stat: () => (store.solfege.total ? `${store.accuracy.solfege}% 正确率` : '从零开始'),
  },
  {
    to: '/notes',
    icon: 'note',
    title: '认音练习',
    stage: '第二步 · 认谱入门',
    desc: '看五线谱找琴键，从中央 C 建立音位直觉',
    iconTone: 'bg-rose-100 text-rose-700',
    stageTone: 'text-rose-700',
    stat: () => (store.notes.total ? `${store.accuracy.notes}% 正确率` : '从零开始'),
  },
  {
    to: '/rhythm',
    icon: 'rhythm',
    title: '节奏节拍',
    stage: '第三步 · 节奏入门',
    desc: '用节拍器稳住拍子，练四分、八分与休止',
    iconTone: 'bg-rose-100 text-rose-700',
    stageTone: 'text-rose-700',
    stat: () => (store.rhythmSessions ? `已练 ${store.rhythmSessions} 次` : '从零开始'),
  },
  {
    to: '/intervals',
    icon: 'interval',
    title: '音程练习',
    stage: '第四步 · 音程听辨',
    desc: '听两个音的距离，掌握二度到八度听感',
    iconTone: 'bg-mint-100 text-mint-700',
    stageTone: 'text-mint-700',
    stat: () => (store.intervals.total ? `${store.accuracy.intervals}% 正确率` : '从零开始'),
  },
  {
    to: '/chords',
    icon: 'chord',
    title: '和弦练习',
    stage: '第五步 · 和弦色彩',
    desc: '辨认大小三和弦与七和弦，理解音乐色彩',
    iconTone: 'bg-amber-100 text-amber-700',
    stageTone: 'text-amber-700',
    stat: () => (store.chords.total ? `${store.accuracy.chords}% 正确率` : '从零开始'),
  },
]

const fileInput = ref<HTMLInputElement | null>(null)
const pendingAction = ref<'reset' | 'import' | null>(null)
const pendingFile = ref<{ name: string; text: string } | null>(null)
const notice = ref('')

function exportData() {
  const backup = store.exportData()
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `piano-lab-progress-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  notice.value = '进度已导出为 JSON 文件'
}

function openImport() {
  notice.value = ''
  fileInput.value?.click()
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (file.size > 1024 * 1024) {
    notice.value = '文件过大，请选择小于 1MB 的备份文件'
    return
  }
  try {
    const text = await file.text()
    parseBackup(text)
    pendingFile.value = { name: file.name, text }
    pendingAction.value = 'import'
    notice.value = ''
  } catch (error) {
    notice.value = `导入失败：${error instanceof Error ? error.message : '文件无法读取'}`
  }
}

function confirmAction() {
  if (pendingAction.value === 'reset') {
    store.reset()
    notice.value = '进度已重置'
  } else if (pendingAction.value === 'import' && pendingFile.value) {
    store.importData(pendingFile.value.text)
    notice.value = '进度已导入'
  }
  pendingAction.value = null
  pendingFile.value = null
}

function cancelAction() {
  pendingAction.value = null
  pendingFile.value = null
}

const suggestion = computed(() => {
  if (store.totalAnswered === 0) return '还没有练习记录。建议从「简谱练习」开始，先记住 1=do=C，每天 10 分钟。'
  const items = [
    { label: '简谱练习', accuracy: store.accuracy.solfege, total: store.solfege.total },
    { label: '认音练习', accuracy: store.accuracy.notes, total: store.notes.total },
    { label: '音程练习', accuracy: store.accuracy.intervals, total: store.intervals.total },
    { label: '和弦练习', accuracy: store.accuracy.chords, total: store.chords.total },
  ]
  const lowest = [...items].sort((a, b) => a.accuracy - b.accuracy)[0]
  if (lowest.accuracy < 60 && lowest.total >= 5) {
    return `${lowest.label}正确率偏低（${lowest.accuracy}%），建议回到这一项多练几轮。`
  }
  if (store.streak < 3) return '保持连续练习很重要，试着连续学习 3 天养成习惯。'
  return '状态不错！可以继续挑战音域更广、含升降号的认音练习。'
})
</script>

<template>
  <div class="space-y-8">
    <section class="rounded-2xl border border-ink-200 bg-white p-6 sm:p-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-semibold tracking-tight text-ink-900">学习统计</h1>
          <p class="mt-1 text-sm text-ink-400">进度保存在本机浏览器，可导出备份</p>
        </div>
        <div v-if="!pendingAction" class="flex flex-wrap gap-2">
          <button
            class="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-600"
            @click="exportData"
          >
            <AppIcon name="download" :size="14" /> 导出进度
          </button>
          <button
            class="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-600"
            @click="openImport"
          >
            <AppIcon name="upload" :size="14" /> 导入进度
          </button>
          <button
            class="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-500 transition-colors hover:border-rose-500 hover:text-rose-700"
            @click="pendingAction = 'reset'"
          >
            <AppIcon name="refresh" :size="14" /> 重置进度
          </button>
        </div>
      </div>

      <input
        ref="fileInput"
        type="file"
        accept="application/json,.json"
        class="hidden"
        @change="onFileChange"
      />

      <div
        v-if="pendingAction"
        class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3"
      >
        <span class="text-sm text-ink-700">
          {{
            pendingAction === 'reset'
              ? '确定清除所有学习记录？此操作不可撤销。'
              : `确定用「${pendingFile?.name}」覆盖当前进度？`
          }}
        </span>
        <div class="flex gap-2">
          <button
            class="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
            @click="confirmAction"
          >
            {{ pendingAction === 'reset' ? '确认清除' : '确认导入' }}
          </button>
          <button
            class="rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-500"
            @click="cancelAction"
          >
            取消
          </button>
        </div>
      </div>
      <p v-if="notice" class="mt-4 text-xs font-medium text-brand-600">{{ notice }}</p>

      <div class="mt-6 grid gap-4 sm:grid-cols-3">
        <div class="flex items-center gap-3 rounded-xl bg-ink-50 p-4">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-500">
            <AppIcon name="flame" :size="20" />
          </span>
          <div>
            <div class="text-2xl font-bold text-ink-900">{{ store.streak }}</div>
            <div class="text-xs text-ink-400">连续学习天数</div>
          </div>
        </div>
        <div class="flex items-center gap-3 rounded-xl bg-ink-50 p-4">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-500">
            <AppIcon name="check" :size="20" />
          </span>
          <div>
            <div class="text-2xl font-bold text-ink-900">{{ store.totalAnswered }}</div>
            <div class="text-xs text-ink-400">累计答题数</div>
          </div>
        </div>
        <div class="flex items-center gap-3 rounded-xl bg-ink-50 p-4">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-500">
            <AppIcon name="rhythm" :size="20" />
          </span>
          <div>
            <div class="text-2xl font-bold text-ink-900">{{ store.rhythmSessions }}</div>
            <div class="text-xs text-ink-400">节拍器练习次数</div>
          </div>
        </div>
      </div>

      <div class="mt-5 flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50 p-4">
        <AppIcon name="spark" :size="18" class="mt-0.5 shrink-0 text-brand-600" />
        <div>
          <div class="text-sm font-semibold text-brand-700">下一步建议</div>
          <p class="mt-1 text-sm leading-6 text-ink-700">{{ suggestion }}</p>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-6 sm:p-8">
      <div class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 class="text-xl font-semibold tracking-tight text-ink-900">学习路径</h2>
          <p class="mt-1 text-sm text-ink-400">由上到下依次练习，点任意一步即可进入</p>
        </div>
        <span class="text-xs text-ink-400">每天十分钟，循环着练就有进步</span>
      </div>
      <ol class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <li v-for="(s, i) in steps" :key="s.to">
          <RouterLink
            :to="s.to"
            class="group flex h-full flex-col rounded-2xl border border-ink-200 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
          >
            <div class="flex items-start justify-between gap-2">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">
                {{ i + 1 }}
              </span>
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl" :class="s.iconTone">
                <AppIcon :name="s.icon" :size="18" />
              </span>
            </div>
            <div class="mt-5 text-xs font-medium" :class="s.stageTone">{{ s.stage }}</div>
            <div class="mt-1 text-base font-semibold text-ink-900">{{ s.title }}</div>
            <div class="mt-1.5 flex-1 text-sm leading-6 text-ink-500">{{ s.desc }}</div>
            <div class="mt-4 flex items-center justify-between border-t border-ink-100 pt-3">
              <span class="text-xs font-medium text-ink-400">{{ s.stat() }}</span>
              <span class="flex items-center gap-0.5 text-xs font-semibold text-brand-600 transition-transform group-hover:translate-x-0.5">
                去练习 <AppIcon name="arrow" :size="13" />
              </span>
            </div>
          </RouterLink>
        </li>
      </ol>
    </section>
  </div>
</template>
