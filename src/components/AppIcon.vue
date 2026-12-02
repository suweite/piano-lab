<script setup lang="ts">
defineProps<{ name: string; size?: number; stroke?: number }>()

const paths: Record<string, string[]> = {
  home: ['M3 10.5 12 3l9 7.5', 'M5.5 9.5V20h13V9.5', 'M10 20v-6h4v6'],
  note: ['M9 18V5l11-2v13', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  solfege: ['M8 6l4-2v13', 'M5 19h14'],
  interval: ['M4 12h16', 'M4 7v10', 'M20 7v10', 'M9 9v6', 'M15 9v6'],
  chord: ['M5 4v14', 'M12 4v14', 'M19 4v14', 'M2 8h20'],
  scale: ['M4 20V8', 'M9 20V4', 'M14 20v-9', 'M19 20V6'],
  key: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 3v6', 'M21 12h-6', 'M12 21v-6', 'M3 12h6'],
  sight: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  rhythm: ['M4 14h3v6H4z', 'M10 8h3v12h-3z', 'M16 4h3v16h-3z'],
  ear: ['M7 9a5 5 0 0 1 10 0c0 3-2 4-2 6a3 3 0 0 1-6 0', 'M10 20a2 2 0 0 0 4 0'],
  chart: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  flame: ['M12 2s4 4.5 4 8a4 4 0 0 1-8 0c0-1 .5-2 .5-2S7 11 7 14a5 5 0 0 0 10 0c0-5-5-12-5-12Z'],
  play: ['M7 4l13 8-13 8V4Z'],
  pause: ['M7 4v16', 'M17 4v16'],
  refresh: ['M20 11a8 8 0 1 0-2 6', 'M20 4v7h-7'],
  check: ['M4 12l5 5L20 6'],
  close: ['M5 5l14 14', 'M19 5 5 19'],
  volume: ['M4 9v6h4l5 4V5L8 9H4Z', 'M17 9a4 4 0 0 1 0 6'],
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  spark: ['M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z', 'M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z'],
  book: ['M4 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4V4Z', 'M20 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3V4Z'],
  song: ['M9 18V5l11-2v13', 'M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M17 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M9 9l11-2'],
  hands: ['M3 13V8a2 2 0 0 1 4 0v3', 'M7 11V6a2 2 0 0 1 4 0v5', 'M11 11V7a2 2 0 0 1 4 0v4', 'M15 11V9a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6v-2'],
  progression: ['M4 18h4V9H4v9Z', 'M10 18h4V5h-4v13Z', 'M16 18h4v-7h-4v7Z', 'M2 20h20'],
  download: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 20h16'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'],
}
</script>

<template>
  <svg
    :width="size ?? 20"
    :height="size ?? 20"
    viewBox="0 0 24 24"
    fill="none"
    :stroke-width="stroke ?? 1.8"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="(d, i) in paths[name] ?? paths.note" :key="i" :d="d" />
  </svg>
</template>
