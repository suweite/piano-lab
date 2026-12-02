<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useAudioStore, type ClickTimbre, type NoteTimbre } from '@/stores/audio'
import { playClick, playMidi, unlockAudio } from '@/composables/useSynth'

const audio = useAudioStore()
const expanded = ref(false)
const lastVolume = ref(100)

const noteOptions: { value: NoteTimbre; label: string; desc: string }[] = [
  { value: 'soft', label: '柔和', desc: '正弦波，听起来最轻' },
  { value: 'piano', label: '标准', desc: '默认音色，接近电钢琴' },
  { value: 'bright', label: '明亮', desc: '泛音更多，更清脆' },
]

const clickOptions: { value: ClickTimbre; label: string; desc: string }[] = [
  { value: 'soft', label: '柔和', desc: '低而轻的滴答声' },
  { value: 'classic', label: '经典', desc: '默认节拍器声音' },
  { value: 'wood', label: '木质', desc: '短促的木鱼感' },
]

const noteLabel = () => noteOptions.find((o) => o.value === audio.timbre)?.label ?? '标准'
const clickLabel = () => clickOptions.find((o) => o.value === audio.clickTimbre)?.label ?? '经典'

function toggleMute() {
  if (audio.volume > 0) {
    lastVolume.value = audio.volume
    audio.setVolume(0)
  } else {
    audio.setVolume(lastVolume.value || 100)
  }
}

function previewNote() {
  unlockAudio()
  playMidi(60, 0.5, 0)
  playMidi(64, 0.5, 0.18)
  playMidi(67, 0.7, 0.36)
}

function previewClick() {
  unlockAudio()
  playClick(false, 0)
  playClick(false, 0.25)
  playClick(true, 0.5)
  playClick(false, 0.75)
}

function reset() {
  audio.reset()
  lastVolume.value = 100
}
</script>

<template>
  <div class="mt-5 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="flex items-center gap-2.5">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-mint-100 text-mint-700">
          <AppIcon name="volume" :size="16" />
        </span>
        <div>
          <h3 class="text-sm font-semibold text-ink-900">音频设置</h3>
          <p class="mt-0.5 text-[11px] text-ink-400">
            音量 {{ audio.volume }}% · 琴声「{{ noteLabel() }}」· 节拍「{{ clickLabel() }}」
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
        这里只调整本网站的示范音和节拍器，不会影响你真实电钢琴的声音。
      </p>

      <div class="mt-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-ink-700">音量</span>
          <div class="flex items-center gap-3">
            <span class="text-xs font-medium text-brand-600">{{ audio.volume }}%</span>
            <button
              class="rounded-lg border border-ink-200 px-2.5 py-1 text-[11px] font-semibold text-ink-500 transition-colors hover:border-brand-200 hover:text-brand-600"
              @click="toggleMute"
            >
              {{ audio.volume > 0 ? '静音' : '恢复' }}
            </button>
          </div>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          :value="audio.volume"
          class="mt-2 w-full accent-brand-500"
          aria-label="音量"
          @input="audio.setVolume(Number(($event.target as HTMLInputElement).value))"
        />
        <div class="mt-1 flex justify-between text-[11px] text-ink-400">
          <span>静音</span><span>最大</span>
        </div>
      </div>

      <div class="mt-5">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-ink-700">琴声音色</span>
          <button
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 transition-colors hover:text-brand-700"
            @click="previewNote"
          >
            <AppIcon name="play" :size="12" /> 试听
          </button>
        </div>
        <div class="grid gap-2 sm:grid-cols-3">
          <button
            v-for="option in noteOptions"
            :key="option.value"
            class="rounded-xl border px-3 py-2 text-left transition-colors"
            :class="audio.timbre === option.value ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:border-brand-200'"
            @click="audio.setTimbre(option.value)"
          >
            <span class="block text-xs font-semibold" :class="audio.timbre === option.value ? 'text-brand-700' : 'text-ink-700'">
              {{ option.label }}
            </span>
            <span class="mt-0.5 block text-[11px] text-ink-400">{{ option.desc }}</span>
          </button>
        </div>
      </div>

      <div class="mt-5">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-ink-700">节拍器音色</span>
          <button
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 transition-colors hover:text-brand-700"
            @click="previewClick"
          >
            <AppIcon name="play" :size="12" /> 试听
          </button>
        </div>
        <div class="grid gap-2 sm:grid-cols-3">
          <button
            v-for="option in clickOptions"
            :key="option.value"
            class="rounded-xl border px-3 py-2 text-left transition-colors"
            :class="audio.clickTimbre === option.value ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:border-brand-200'"
            @click="audio.setClickTimbre(option.value)"
          >
            <span class="block text-xs font-semibold" :class="audio.clickTimbre === option.value ? 'text-brand-700' : 'text-ink-700'">
              {{ option.label }}
            </span>
            <span class="mt-0.5 block text-[11px] text-ink-400">{{ option.desc }}</span>
          </button>
        </div>
      </div>

      <button
        class="mt-5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-500 transition-colors hover:border-brand-200 hover:text-brand-600"
        @click="reset"
      >
        恢复默认设置
      </button>
    </div>
  </div>
</template>
