<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useMidiStatus } from '@/composables/useMidi'
import type { MidiStatus } from '@piano-lab/midi-contract'

const { status, devices, refresh } = useMidiStatus()
const expanded = ref(false)

const labels: Record<MidiStatus, string> = {
  unsupported: '此浏览器不支持',
  idle: '等待连接',
  ready: '已就绪',
  connected: '已连接电钢琴',
  error: '连接出错',
}

const statusLabel = computed(() => labels[status.value])
const badgeClass = computed(() => {
  if (status.value === 'connected') return 'bg-mint-100 text-mint-700'
  if (status.value === 'ready') return 'bg-brand-50 text-brand-700'
  return 'bg-ink-100 text-ink-500'
})
</script>

<template>
  <div class="mt-5 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600">
          <AppIcon name="note" :size="16" />
        </span>
        <div>
          <h3 class="text-sm font-semibold text-ink-900">电钢琴连接</h3>
          <p class="mt-0.5 text-[11px] text-ink-400">
            {{ statusLabel }}<span v-if="devices.length"> · {{ devices[0] }}</span>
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
      <p class="text-xs leading-5 text-ink-500">
        浏览器版只在桌面 Chrome / Edge 上能识别电钢琴；iPad 和安卓平板请用打包后的 App。连上后，练习页里的琴键会跟着真琴一起亮。
      </p>

      <div class="mt-3 flex flex-wrap items-center gap-2">
        <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold" :class="badgeClass">
          {{ statusLabel }}
        </span>
        <button
          class="rounded-lg border border-ink-200 px-2.5 py-1 text-[11px] font-semibold text-ink-500 transition-colors hover:border-brand-200 hover:text-brand-600"
          @click="refresh"
        >
          刷新设备
        </button>
      </div>

      <div v-if="devices.length" class="mt-3 space-y-1.5">
        <div
          v-for="(name, index) in devices"
          :key="`${name}-${index}`"
          class="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-700"
        >
          {{ name }}
        </div>
      </div>
      <p v-else class="mt-3 text-xs text-ink-400">还没发现 MIDI 设备。接好电钢琴后点「刷新设备」再看看。</p>
    </div>
  </div>
</template>
