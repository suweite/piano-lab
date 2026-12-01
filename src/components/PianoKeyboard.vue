<script setup lang="ts">
import { computed } from 'vue'
import { NOTE_NAMES } from '@/utils/music'

const props = withDefaults(
  defineProps<{
    highlight?: number[]
    highlightAlt?: number[]
    startMidi?: number
    endMidi?: number
    compact?: boolean
    disabled?: boolean
    showLabels?: boolean
    showCLabels?: boolean
    keyHints?: Record<number, string>
  }>(),
  {
    highlight: () => [],
    highlightAlt: () => [],
    startMidi: 48,
    endMidi: 84,
    compact: false,
    disabled: false,
    showLabels: false,
    showCLabels: false,
    keyHints: () => ({}),
  },
)

const emit = defineEmits<{ press: [midi: number] }>()

const BLACK_SET = new Set([1, 3, 6, 8, 10])

const whiteKeys = computed(() => {
  const keys: number[] = []
  for (let m = props.startMidi; m <= props.endMidi; m++) {
    if (!BLACK_SET.has(m % 12)) keys.push(m)
  }
  return keys
})

const blackKeys = computed(() => {
  const keys: { midi: number; afterWhiteIndex: number }[] = []
  let whiteIndex = -1
  for (let m = props.startMidi; m <= props.endMidi; m++) {
    if (!BLACK_SET.has(m % 12)) {
      whiteIndex += 1
    } else {
      keys.push({ midi: m, afterWhiteIndex: whiteIndex })
    }
  }
  return keys
})

const highlightSet = computed(() => new Set(props.highlight))
const highlightAltSet = computed(() => new Set(props.highlightAlt))
const whiteWidthPct = computed(() => 100 / whiteKeys.value.length)

function label(midi: number): string {
  return `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`
}

function isC(midi: number): boolean {
  return midi % 12 === 0
}

function press(midi: number) {
  if (!props.disabled) emit('press', midi)
}
</script>

<template>
  <div class="relative select-none" :class="compact ? 'h-28' : 'h-40'">
    <div class="absolute inset-0 flex gap-[2px] rounded-b-xl bg-ink-900/5 p-1">
      <button
        v-for="midi in whiteKeys"
        :key="midi"
        type="button"
        :data-midi="midi"
        :disabled="disabled"
        class="relative flex flex-1 items-end justify-center rounded-b-md border transition-all duration-100"
        :class="[
          highlightSet.has(midi)
            ? 'border-brand-400 bg-brand-200 shadow-inner'
            : highlightAltSet.has(midi)
              ? 'border-mint-500 bg-mint-100 shadow-inner'
              : 'border-ink-200 bg-white hover:bg-ink-100 active:bg-ink-200',
          disabled ? 'cursor-default opacity-70' : 'cursor-pointer active:translate-y-px',
        ]"
        @click="press(midi)"
      >
        <span class="mb-2 flex flex-col items-center gap-0.5">
          <span
            v-if="showLabels || (showCLabels && isC(midi))"
            class="text-[10px] font-semibold"
            :class="
              highlightSet.has(midi)
                ? 'text-brand-700'
                : highlightAltSet.has(midi)
                  ? 'text-mint-700'
                  : isC(midi)
                    ? 'text-ink-500'
                    : 'text-ink-400'
            "
          >
            {{ showLabels ? label(midi) : `C${Math.floor(midi / 12) - 1}` }}
          </span>
          <span
            v-if="keyHints[midi]"
            class="rounded border border-ink-200 bg-white/80 px-1 text-[10px] font-bold leading-4 text-brand-600"
          >
            {{ keyHints[midi] }}
          </span>
        </span>
      </button>
    </div>

    <button
      v-for="key in blackKeys"
      :key="key.midi"
      type="button"
      :data-midi="key.midi"
      :disabled="disabled"
      class="absolute top-1 z-10 rounded-b-md border shadow-sm transition-all duration-100"
      :class="[
        highlightSet.has(key.midi)
          ? 'border-brand-700 bg-brand-500'
          : highlightAltSet.has(key.midi)
            ? 'border-mint-700 bg-mint-500'
            : 'border-ink-900 bg-ink-900 hover:bg-ink-700',
        compact ? 'h-16' : 'h-24',
        disabled ? 'cursor-default opacity-70' : 'cursor-pointer active:translate-y-px',
      ]"
      :style="{
        width: `${whiteWidthPct * 0.62}%`,
        left: `calc(${(key.afterWhiteIndex + 1) * whiteWidthPct}% - ${whiteWidthPct * 0.31}%)`,
      }"
      :title="label(key.midi)"
      @click="press(key.midi)"
    >
      <span v-if="keyHints[key.midi]" class="absolute inset-x-0 bottom-1 text-center text-[10px] font-bold text-white/90">
        {{ keyHints[key.midi] }}
      </span>
    </button>
  </div>
</template>
