import { ref } from 'vue'
import {
  attachMidiToKeyboard,
  createMidiSource,
  type MidiSource,
  type MidiStatus,
} from '@piano-lab/platform-adapters'

const status = ref<MidiStatus>('unsupported')
const devices = ref<string[]>([])
let source: MidiSource | null = null
let initialized = false

export async function refreshMidiDevices(): Promise<void> {
  if (!source) return
  devices.value = await source.devices()
}

export function initMidi(): void {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  source = createMidiSource()
  status.value = source.status()
  source.onStatus((next) => {
    status.value = next
  })
  attachMidiToKeyboard(source)

  void source
    .start()
    .then(() => {
      status.value = source?.status() ?? 'unsupported'
      return refreshMidiDevices()
    })
    .catch(() => {
      status.value = 'error'
    })
}

export function useMidiStatus() {
  return { status, devices, refresh: refreshMidiDevices }
}
