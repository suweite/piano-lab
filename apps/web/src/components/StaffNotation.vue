<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Renderer, Stave, StaveNote, Voice, Formatter } from 'vexflow'
import { midiToName } from '@/utils/music'

const props = withDefaults(
  defineProps<{
    midis: number[]
    clef?: 'treble' | 'bass' | 'auto'
    duration?: string
    width?: number
    height?: number
    grouped?: boolean
    keySignature?: string
    spellings?: string[]
  }>(),
  { clef: 'auto', duration: 'q', width: 480, height: 160, grouped: false, keySignature: '', spellings: () => [] },
)

const container = ref<HTMLDivElement | null>(null)
let renderer: InstanceType<typeof Renderer> | null = null

const durationBeats: Record<string, number> = {
  w: 4,
  h: 2,
  q: 1,
  '8': 0.5,
  '16': 0.25,
}

function actualClef(): 'treble' | 'bass' {
  if (props.clef !== 'auto') return props.clef
  const avg = props.midis.reduce((a, b) => a + b, 0) / (props.midis.length || 1)
  return avg >= 60 ? 'treble' : 'bass'
}

function toVexKey(midi: number): string {
  const name = midiToName(midi)
  const match = /^([A-G]#?)(\d)$/.exec(name)
  if (!match) return 'c/4'
  return `${match[1].toLowerCase()}/${match[2]}`
}

// 调号里的音（如 B♭、E♯）必须按乐谱写法渲染，不能直接用 midiToName 的升号名
function vexKeyFor(midi: number, index: number): string {
  const spelling = props.spellings[index]
  if (!spelling) return toVexKey(midi)
  const normalized = spelling.replace('♯', '#').replace('♭', 'b').toLowerCase()
  return `${normalized}/${Math.floor(midi / 12) - 1}`
}

function addStaveMarks(stave: InstanceType<typeof Stave>) {
  stave.addClef(actualClef())
  if (props.keySignature) stave.addKeySignature(props.keySignature)
  stave.addTimeSignature('4/4')
}

// 根据音符实际 Y 坐标计算所需画布高度与谱表竖直偏移，避免极端音高的加线被裁切
function measure(staveY: number): { top: number; bottom: number } {
  const stave = new Stave(8, staveY, props.width - 16)
  addStaveMarks(stave)
  const keys = props.midis.map(vexKeyFor)
  const notes = props.grouped
    ? [new StaveNote({ keys, duration: props.duration })]
    : keys.map((key) => new StaveNote({ keys: [key], duration: props.duration }))
  notes.forEach((n) => n.setStave(stave))
  const ys = notes.flatMap((n) => n.getYs())
  return { top: Math.min(...ys, 0), bottom: Math.max(...ys, staveY + 40) }
}

function draw() {
  if (!container.value || props.midis.length === 0) return
  container.value.replaceChildren()

  // 先以基准偏移测量音符位置，再据此撑高画布、把谱表移到合适位置
  const baseY = 30
  const { top, bottom } = measure(baseY)
  const pad = 24
  const staveY = baseY + (top < pad ? pad - top : 0)
  const height = Math.ceil(Math.max(props.height, bottom + pad + (staveY - baseY)))

  renderer = new Renderer(container.value, Renderer.Backends.SVG)
  renderer.resize(props.width, height)
  const context = renderer.getContext()
  const stave = new Stave(8, staveY, props.width - 16)
  addStaveMarks(stave)
  stave.setContext(context).draw()

  const keys = props.midis.map(vexKeyFor)
  const staveNotes = props.grouped
    ? [new StaveNote({ keys, duration: props.duration })]
    : keys.map((key) => new StaveNote({ keys: [key], duration: props.duration }))

  const beatsPerNote = durationBeats[props.duration] ?? 1
  const totalBeats = staveNotes.length * beatsPerNote
  const voice = new Voice({ numBeats: totalBeats, beatValue: 4 })
  voice.setMode(Voice.Mode.SOFT)
  voice.addTickables(staveNotes)
  new Formatter().joinVoices([voice]).format([voice], props.width - 120)
  voice.draw(context, stave)
}

onMounted(draw)
watch(
  () => [props.midis.slice(), props.clef, props.duration, props.width, props.height, props.grouped, props.keySignature, props.spellings.slice()],
  draw,
  { deep: true },
)
onBeforeUnmount(() => {
  renderer = null
})
</script>

<template>
  <div
    ref="container"
    class="mx-auto overflow-hidden rounded-xl border border-ink-200 bg-white"
    :style="{ maxWidth: `${width}px` }"
  />
</template>
