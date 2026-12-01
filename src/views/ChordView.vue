<script setup lang="ts">
import { computed, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { CHORDS, buildChord, midiToName, pickRandom, randomMidi } from '@/utils/music'
import { playChord, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

const root = ref(60)
const chordIndex = ref(0)
const answered = ref(false)
const correct = ref(false)
const chosen = ref<number | null>(null)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
const showNotes = ref(false)

const chord = computed(() => CHORDS[chordIndex.value])
const notes = computed(() => buildChord(root.value, chord.value.intervals))

const options = computed(() => {
  const answer = chordIndex.value
  const pool = CHORDS.map((_, i) => i).filter((i) => i !== answer)
  const picked: number[] = []
  while (picked.length < 4) {
    const v = pickRandom(pool)
    if (!picked.includes(v)) picked.push(v)
  }
  picked.push(answer)
  return picked.sort(() => Math.random() - 0.5)
})

function newQuestion() {
  root.value = randomMidi(55, 67)
  chordIndex.value = randomMidi(0, CHORDS.length - 1)
  answered.value = false
  correct.value = false
  chosen.value = null
  showNotes.value = false
}

function playCurrent() {
  unlockAudio()
  playChord(notes.value, 1.4)
}

function answer(index: number) {
  if (answered.value) return
  playCurrent()
  chosen.value = index
  correct.value = index === chordIndex.value
  answered.value = true
  sessionTotal.value += 1
  if (correct.value) sessionCorrect.value += 1
  store.recordAnswer('chords', correct.value)
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  newQuestion()
}

const accuracy = computed(() =>
  sessionTotal.value ? Math.round((sessionCorrect.value / sessionTotal.value) * 100) : 0,
)

newQuestion()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">和弦练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">听一听同时响起的几个音，判断它是哪种和弦。</p>
    </div>

    <div class="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div class="space-y-5">
        <div class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-7">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-ink-400">这是什么和弦？</span>
            <button
              class="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
              @click="playCurrent"
            >
              <AppIcon name="volume" :size="15" />
              播放和弦
            </button>
          </div>

          <div class="mt-6 rounded-xl bg-ink-50 py-5">
            <div class="flex flex-wrap justify-center gap-2">
              <span
                v-for="(m, i) in notes"
                :key="m"
                class="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-ink-700 shadow-sm"
                :class="i === 0 ? 'ring-2 ring-brand-200' : ''"
              >
                {{ midiToName(m) }}
              </span>
            </div>
            <p class="mt-3 text-center text-xs text-ink-400">根音 {{ midiToName(root) }} 起，共 {{ notes.length }} 个音</p>
          </div>

          <div v-if="showNotes || answered" class="mt-5 flex justify-center overflow-x-auto py-2">
            <StaffNotation :midis="notes" :width="460" :height="160" grouped />
          </div>
          <div v-else class="mt-5 text-center">
            <button class="text-xs font-medium text-brand-600 underline-offset-2 hover:underline" @click="showNotes = true; playCurrent()">
              看谱提示（显示五线谱）
            </button>
          </div>

          <div
            v-if="answered"
            class="animate-pop-in mt-4 flex items-center gap-3 rounded-xl px-4 py-3"
            :class="correct ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            <AppIcon :name="correct ? 'check' : 'close'" :size="20" />
            <div class="flex-1 text-sm">
              <span class="font-semibold">{{ correct ? '答对了！' : '差一点' }}</span>
              <span class="ml-2 opacity-80">这是{{ chord.name }}（{{ chord.label }}）</span>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-ink-200 bg-white p-5">
          <div class="mb-4 text-xs font-semibold text-ink-500">选择和弦类型</div>
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              v-for="idx in options"
              :key="idx"
              type="button"
              :disabled="answered"
              class="rounded-xl border px-4 py-3 text-sm font-semibold transition-all"
              :class="[
                answered && idx === chordIndex
                  ? 'border-mint-500 bg-mint-100 text-mint-700'
                  : answered && idx === chosen
                    ? 'border-rose-500 bg-rose-100 text-rose-700'
                    : answered
                      ? 'border-ink-200 bg-ink-50 text-ink-400'
                      : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50',
              ]"
              @click="answer(idx)"
            >
              {{ CHORDS[idx].name }}
            </button>
          </div>
        </div>

        <div class="rounded-2xl border border-ink-200 bg-white p-5">
          <div class="mb-3 flex items-center justify-between">
            <span class="text-xs font-semibold text-ink-500">在琴键上试弹</span>
            <span class="text-xs text-ink-400">点击发声</span>
          </div>
          <div class="overflow-x-auto pb-1">
            <div class="min-w-[520px]">
              <PianoKeyboard
                :start-midi="55"
                :end-midi="76"
                :highlight="showNotes || answered ? notes : []"
                show-c-labels
              />
            </div>
          </div>
        </div>

        <div class="flex flex-wrap justify-center gap-3">
          <button
            v-if="answered"
            class="animate-pulse-ring inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
            @click="newQuestion"
          >
            <AppIcon name="arrow" :size="16" />
            下一题
          </button>
          <button
            class="inline-flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-5 py-3 text-sm font-semibold text-ink-700 transition-colors hover:bg-ink-50"
            @click="resetSession"
          >
            <AppIcon name="refresh" :size="16" />
            重置本轮
          </button>
        </div>
      </div>

      <aside class="space-y-4">
        <div class="rounded-2xl border border-ink-200 bg-white p-5">
          <h2 class="text-sm font-semibold text-ink-900">本轮统计</h2>
          <div class="mt-4 grid grid-cols-2 gap-3">
            <div class="rounded-xl bg-ink-50 p-3">
              <div class="text-2xl font-bold text-ink-900">{{ sessionTotal }}</div>
              <div class="mt-0.5 text-xs text-ink-400">已作答</div>
            </div>
            <div class="rounded-xl bg-brand-50 p-3">
              <div class="text-2xl font-bold text-brand-600">{{ accuracy }}%</div>
              <div class="mt-0.5 text-xs text-ink-400">正确率</div>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-amber-100 bg-amber-100/50 p-5">
          <h2 class="flex items-center gap-2 text-sm font-semibold text-amber-700">
            <AppIcon name="book" :size="17" />
            和弦色彩速记
          </h2>
          <ul class="mt-3 space-y-2.5 text-sm leading-6 text-ink-700">
            <li>大三和弦 = 根音 + 大三度 + 纯五度，明亮。</li>
            <li>小三和弦把大三度换成小三度，立刻变柔和。</li>
            <li>七和弦是在三和弦上再加一个七度音，更有张力。</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>
