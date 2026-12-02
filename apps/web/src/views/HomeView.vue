<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useProgressStore, parseBackup } from '@/stores/progress'
import AppIcon from '@/components/AppIcon.vue'
import HistoryPanel from '@/components/HistoryPanel.vue'
import MistakePanel from '@/components/MistakePanel.vue'
import AchievementPanel from '@/components/AchievementPanel.vue'
import AudioSettingsPanel from '@/components/AudioSettingsPanel.vue'
import MidiStatusPanel from '@/components/MidiStatusPanel.vue'

const store = useProgressStore()

type Practice = {
  to: string
  icon: string
  title: string
  desc: string
  stat: () => string
  tone: string
}

type Stage = {
  label: string
  caption: string
  practices: Practice[]
}

const stages: Stage[] = [
  {
    label: '第一阶段 · 认得音',
    caption: '把谱面上的符号和琴键对上号',
    practices: [
      {
        to: '/solfege',
        icon: 'solfege',
        title: '简谱练习',
        desc: '记住 1=do=C，用键盘直接按出对应白键',
        stat: () => (store.solfege.total ? `${store.accuracy.solfege}% 正确率` : '从零开始'),
        tone: 'bg-brand-50 text-brand-600',
      },
      {
        to: '/notes',
        icon: 'note',
        title: '认音练习',
        desc: '看五线谱找琴键，从中央 C 建立音位直觉',
        stat: () => (store.notes.total ? `${store.accuracy.notes}% 正确率` : '从零开始'),
        tone: 'bg-rose-100 text-rose-700',
      },
      {
        to: '/rhythm',
        icon: 'rhythm',
        title: '节奏节拍',
        desc: '用节拍器稳住拍子，练四分、八分与休止',
        stat: () => (store.rhythmSessions ? `已练 ${store.rhythmSessions} 次` : '从零开始'),
        tone: 'bg-amber-100 text-amber-700',
      },
      {
        to: '/rhythm-ear',
        icon: 'ear',
        title: '节奏听辨',
        desc: '听一小节节奏，选出对应的节奏型',
        stat: () => (store.rhythmEar.total ? `${store.accuracy.rhythmEar}% 正确率` : '从零开始'),
        tone: 'bg-mint-100 text-mint-700',
      },
    ],
  },
  {
    label: '第二阶段 · 听得懂',
    caption: '从单个音走向音与音之间的关系',
    practices: [
      {
        to: '/intervals',
        icon: 'interval',
        title: '音程练习',
        desc: '听两个音的距离，掌握二度到八度听感',
        stat: () => (store.intervals.total ? `${store.accuracy.intervals}% 正确率` : '从零开始'),
        tone: 'bg-mint-100 text-mint-700',
      },
      {
        to: '/chords',
        icon: 'chord',
        title: '和弦练习',
        desc: '辨认大小三和弦与七和弦，理解音乐色彩',
        stat: () => (store.chords.total ? `${store.accuracy.chords}% 正确率` : '从零开始'),
        tone: 'bg-rose-100 text-rose-700',
      },
      {
        to: '/progressions',
        icon: 'progression',
        title: '和弦进行',
        desc: '听 I–IV–V–I 这类常见顺序，认出和弦怎么连',
        stat: () => (store.progression.total ? `${store.accuracy.progression}% 正确率` : '从零开始'),
        tone: 'bg-mint-100 text-mint-700',
      },
      {
        to: '/scales',
        icon: 'scale',
        title: '音阶练习',
        desc: '按顺序弹完一个音阶，搞懂全音与半音',
        stat: () => (store.scales.total ? `${store.accuracy.scales}% 正确率` : '从零开始'),
        tone: 'bg-brand-50 text-brand-600',
      },
      {
        to: '/keys',
        icon: 'key',
        title: '调号与五度圈',
        desc: '看懂升降号从哪来，点一圈找到每个调',
        stat: () => (store.keys.total ? `${store.accuracy.keys}% 正确率` : '从零开始'),
        tone: 'bg-amber-100 text-amber-700',
      },
    ],
  },
  {
    label: '第三阶段 · 连起来弹',
    caption: '把认音和节奏合起来，看着谱连续弹',
    practices: [
      {
        to: '/sight',
        icon: 'sight',
        title: '视奏训练',
        desc: '看着一小段谱，从左到右把音弹出来',
        stat: () => (store.sight.total ? `${store.accuracy.sight}% 正确率` : '从零开始'),
        tone: 'bg-mint-100 text-mint-700',
      },
      {
        to: '/songs',
        icon: 'song',
        title: '曲目库',
        desc: '选一首儿歌，一句一句连成完整旋律',
        stat: () => (store.songs.total ? `${store.accuracy.songs}% 正确率` : '从零开始'),
        tone: 'bg-brand-50 text-brand-600',
      },
      {
        to: '/hands',
        icon: 'hands',
        title: '双手配合',
        desc: '先右手再左手，最后看大谱表合起来弹',
        stat: () => (store.hands.total ? `${store.accuracy.hands}% 正确率` : '从零开始'),
        tone: 'bg-amber-100 text-amber-700',
      },
    ],
  },
]

const modules = computed(() => [
  { label: '简谱', total: store.solfege.total, accuracy: store.accuracy.solfege },
  { label: '认音', total: store.notes.total, accuracy: store.accuracy.notes },
  { label: '节奏', total: store.rhythmSessions, accuracy: null },
  { label: '音程', total: store.intervals.total, accuracy: store.accuracy.intervals },
  { label: '和弦', total: store.chords.total, accuracy: store.accuracy.chords },
  { label: '进行', total: store.progression.total, accuracy: store.accuracy.progression },
  { label: '音阶', total: store.scales.total, accuracy: store.accuracy.scales },
  { label: '调号', total: store.keys.total, accuracy: store.accuracy.keys },
  { label: '视奏', total: store.sight.total, accuracy: store.accuracy.sight },
  { label: '节奏听辨', total: store.rhythmEar.total, accuracy: store.accuracy.rhythmEar },
  { label: '曲目', total: store.songs.total, accuracy: store.accuracy.songs },
  { label: '双手', total: store.hands.total, accuracy: store.accuracy.hands },
])

const overallAccuracy = computed(() => {
  if (store.totalAnswered === 0) return '—'
  const correct =
    store.solfege.correct +
    store.notes.correct +
    store.intervals.correct +
    store.chords.correct +
    store.scales.correct +
    store.keys.correct +
    store.sight.correct +
    store.rhythmEar.correct +
    store.songs.correct +
    store.hands.correct +
    store.progression.correct
  return `${Math.round((correct / store.totalAnswered) * 100)}%`
})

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
    { label: '和弦进行', accuracy: store.accuracy.progression, total: store.progression.total },
    { label: '和弦练习', accuracy: store.accuracy.chords, total: store.chords.total },
    { label: '音阶练习', accuracy: store.accuracy.scales, total: store.scales.total },
    { label: '调号与五度圈', accuracy: store.accuracy.keys, total: store.keys.total },
    { label: '视奏训练', accuracy: store.accuracy.sight, total: store.sight.total },
    { label: '节奏听辨', accuracy: store.accuracy.rhythmEar, total: store.rhythmEar.total },
    { label: '曲目库', accuracy: store.accuracy.songs, total: store.songs.total },
    { label: '双手配合', accuracy: store.accuracy.hands, total: store.hands.total },
  ].filter((m) => m.total >= 5)
  const lowest = [...items].sort((a, b) => a.accuracy - b.accuracy)[0]
  if (lowest && lowest.accuracy < 60) {
    return `${lowest.label}正确率偏低（${lowest.accuracy}%），建议回到这一项多练几轮。`
  }
  if (store.streak < 3) return '保持连续练习很重要，试着连续学习 3 天养成习惯。'
  return '状态不错！可以继续挑战调号与五度圈，或去曲目库把一首儿歌完整弹下来。'
})
</script>

<template>
  <div class="space-y-8">
    <section class="rounded-2xl border border-ink-200 bg-white p-6 sm:p-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-semibold tracking-tight text-ink-900">学习看板</h1>
          <p class="mt-1 text-sm text-ink-400">所有记录只保存在本机浏览器，可导出备份</p>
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

      <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div class="rounded-xl bg-ink-50 p-4">
          <div class="text-2xl font-bold text-ink-900">{{ store.streak }}</div>
          <div class="mt-1 text-xs text-ink-400">连续学习（天）</div>
        </div>
        <div class="rounded-xl bg-ink-50 p-4">
          <div class="text-2xl font-bold text-ink-900">{{ store.totalAnswered }}</div>
          <div class="mt-1 text-xs text-ink-400">累计答题（次）</div>
        </div>
        <div class="rounded-xl bg-ink-50 p-4">
          <div class="text-2xl font-bold text-brand-600">{{ overallAccuracy }}</div>
          <div class="mt-1 text-xs text-ink-400">总正确率</div>
        </div>
        <div class="rounded-xl bg-ink-50 p-4">
          <div class="text-2xl font-bold text-ink-900">{{ store.rhythmSessions }}</div>
          <div class="mt-1 text-xs text-ink-400">节拍练习（次）</div>
        </div>
      </div>

      <div class="mt-5">
        <div class="mb-3 text-xs font-semibold text-ink-500">各模块掌握情况</div>
        <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div v-for="m in modules" :key="m.label" class="flex items-center gap-3">
            <span class="w-14 shrink-0 whitespace-nowrap text-right text-xs font-medium text-ink-600">{{ m.label }}</span>
            <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
              <div
                class="h-full rounded-full bg-brand-500 transition-all"
                :style="{ width: `${m.accuracy ?? Math.min((m.total / 10) * 100, 100)}%` }"
              />
            </div>
            <span class="w-14 shrink-0 text-right text-[11px] text-ink-400">
              {{ m.total ? (m.accuracy !== null ? `${m.accuracy}%` : `${m.total} 次`) : '未开始' }}
            </span>
          </div>
        </div>
      </div>

      <HistoryPanel />
      <MistakePanel />
      <AchievementPanel />
      <AudioSettingsPanel />
      <MidiStatusPanel />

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
          <p class="mt-1 text-sm text-ink-400">按阶段往下练，点任意一张卡片即可进入</p>
        </div>
        <span class="text-xs text-ink-400">每天十分钟，循环着练就有进步</span>
      </div>

      <div v-for="stage in stages" :key="stage.label" class="mt-6">
        <div class="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 class="text-sm font-semibold text-ink-900">{{ stage.label }}</h3>
          <span class="text-xs text-ink-400">{{ stage.caption }}</span>
        </div>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <RouterLink
            v-for="p in stage.practices"
            :key="p.to"
            :to="p.to"
            class="group flex h-full flex-col rounded-2xl border border-ink-200 p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
          >
            <div class="flex items-center justify-between">
              <span class="grid h-9 w-9 place-items-center rounded-xl" :class="p.tone">
                <AppIcon :name="p.icon" :size="18" />
              </span>
              <span class="flex items-center gap-0.5 text-xs font-semibold text-brand-600 transition-transform group-hover:translate-x-0.5">
                去练习 <AppIcon name="arrow" :size="13" />
              </span>
            </div>
            <div class="mt-4 text-base font-semibold text-ink-900">{{ p.title }}</div>
            <div class="mt-1.5 flex-1 text-sm leading-6 text-ink-500">{{ p.desc }}</div>
            <div class="mt-4 border-t border-ink-100 pt-3 text-xs font-medium text-ink-400">{{ p.stat() }}</div>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>
