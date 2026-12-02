<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Renderer, Stave, StaveNote, Voice, Formatter } from 'vexflow'
import { midiToName } from '@/utils/music'

const props = withDefaults(
  defineProps<{
    measures: number[][]
    highlightIndex?: number
    width?: number
    height?: number
  }>(),
  { highlightIndex: -1, width: 720, height: 300 },
)

const container = ref<HTMLDivElement | null>(null)
let renderer: InstanceType<typeof Renderer> | null = null

function vexKey(midi: number): string {
  const match = /^([A-G]#?)(\d)$/.exec(midiToName(midi))
  return match ? `${match[1].toLowerCase()}/${match[2]}` : 'c/4'
}

function draw() {
  if (!container.value || props.measures.length === 0) return
  container.value.replaceChildren()

  const rows = Math.ceil(props.measures.length / 2)
  const canvasHeight = Math.max(props.height, rows * 150 + 20)
  renderer = new Renderer(container.value, Renderer.Backends.SVG)
  renderer.resize(props.width, canvasHeight)
  const context = renderer.getContext()

  const staveWidth = (props.width - 60) / 2
  let noteIndex = 0

  props.measures.forEach((measure, i) => {
    const row = Math.floor(i / 2)
    const col = i % 2
    const x = 20 + col * (staveWidth + 20)
    const y = 30 + row * 150

    const stave = new Stave(x, y, staveWidth)
    stave.addClef('treble')
    if (i === 0) stave.addTimeSignature('4/4')
    stave.setContext(context).draw()

    const notes = measure.map((midi, j) => {
      const note = new StaveNote({ keys: [vexKey(midi)], duration: 'q' })
      if (noteIndex + j === props.highlightIndex) {
        note.setStyle({ fillStyle: '#2563eb', strokeStyle: '#2563eb' })
      }
      return note
    })

    const voice = new Voice({ numBeats: 4, beatValue: 4 })
    voice.setMode(Voice.Mode.SOFT)
    voice.addTickables(notes)
    new Formatter().joinVoices([voice]).format([voice], staveWidth - 60)
    voice.draw(context, stave)

    noteIndex += measure.length
  })
}

onMounted(draw)
watch(
  () => [props.measures.map((m) => m.slice()), props.highlightIndex, props.width, props.height],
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
