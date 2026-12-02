<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Renderer, Stave, StaveNote, Voice, Formatter, StaveConnector } from 'vexflow'
import { midiToName } from '@/utils/music'
import type { HandStep } from '@/utils/hands'

const props = withDefaults(
  defineProps<{
    steps: HandStep[]
    highlightIndex?: number
    width?: number
  }>(),
  { highlightIndex: -1, width: 720 },
)

const container = ref<HTMLDivElement | null>(null)
let renderer: InstanceType<typeof Renderer> | null = null

function vexKey(midi: number): string {
  const match = /^([A-G]#?)(\d)$/.exec(midiToName(midi))
  return match ? `${match[1].toLowerCase()}/${match[2]}` : 'c/4'
}

function noteAt(midi: number | null, index: number, color: string): StaveNote {
  const note = new StaveNote({
    keys: [midi === null ? 'b/4' : vexKey(midi)],
    duration: midi === null ? 'qr' : 'q',
  })
  if (index === props.highlightIndex && midi !== null) {
    note.setStyle({ fillStyle: color, strokeStyle: color })
  }
  return note
}

function draw() {
  if (!container.value || props.steps.length === 0) return
  container.value.replaceChildren()

  const drawVoice = (notes: StaveNote[], stave: Stave, width: number) => {
    const voice = new Voice({ numBeats: 4, beatValue: 4 })
    voice.setMode(Voice.Mode.SOFT)
    voice.addTickables(notes)
    new Formatter().joinVoices([voice]).format([voice], width)
    voice.draw(context, stave)
  }

  const rows = Math.ceil(props.steps.length / 4)
  const canvasHeight = rows * 180 + 20
  const staveWidth = props.width - 40
  renderer = new Renderer(container.value, Renderer.Backends.SVG)
  renderer.resize(props.width, canvasHeight)
  const context = renderer.getContext()

  for (let row = 0; row < rows; row++) {
    const y = 20 + row * 180
    const top = new Stave(20, y, staveWidth)
    const bottom = new Stave(20, y + 70, staveWidth)
    top.addClef('treble')
    bottom.addClef('bass')
    if (row === 0) {
      top.addTimeSignature('4/4')
      bottom.addTimeSignature('4/4')
    }
    top.setContext(context).draw()
    bottom.setContext(context).draw()

    const brace = new StaveConnector(top, bottom)
    brace.setType('brace')
    brace.setContext(context).draw()
    const barline = new StaveConnector(top, bottom)
    barline.setType('singleRight')
    barline.setContext(context).draw()

    const slice = props.steps.slice(row * 4, row * 4 + 4)
    const rightNotes = slice.map((step, i) => noteAt(step.right, row * 4 + i, '#2563eb'))
    const leftNotes = slice.map((step, i) => noteAt(step.left, row * 4 + i, '#059669'))
    drawVoice(rightNotes, top, staveWidth - 60)
    drawVoice(leftNotes, bottom, staveWidth - 60)
  }
}

onMounted(draw)
watch(
  () => [props.steps.map((s) => [s.right, s.left]), props.highlightIndex, props.width],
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
