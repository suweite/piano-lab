<script setup lang="ts">
import { computed, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { INTERVALS, midiToName, pickRandom, randomMidi } from '@/utils/music'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

const root = ref(60)
const semitones = ref(4)
const answered = ref(false)
const correct = ref(false)
const chosen = ref<number | null>(null)
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
const showNotes = ref(false)

const options = computed(() => {
  const answer = semitones.value
  const pool = INTERVALS.filter((i) => i.semitones !== answer)
  const picked: number[] = []
  while (picked.length < 5) {
    const v = pickRandom(pool).semitones
    if (!picked.includes(v)) picked.push(v)
  }
  picked.push(answer)
  return picked.sort(() => Math.random() - 0.5)
})

const upper = computed(() => root.value + semitones.value)
const answerInterval = computed(() => INTERVALS.find((i) => i.semitones === semitones.value))

function newQuestion() {
  root.value = randomMidi(55, 72)
  semitones.value = pickRandom([2, 3, 4, 5, 7, 8, 9, 10, 11, 12])
  answered.value = false
  correct.value = false
  chosen.value = null
  showNotes.value = false
}

function playInterval() {
  unlockAudio()
  playMidi(root.value, 0.55)
  playMidi(upper.value, 0.7, 0.55)
}

function answer(value: number) {
  if (answered.value) return
  unlockAudio()
  answerOnce()
  chosen.value = value
  correct.value = value === semitones.value
  answered.value = true
  sessionTotal.value += 1
  if (correct.value) sessionCorrect.value += 1
  store.recordAnswer('intervals', correct.value)
}

function answerOnce() {
  playMidi(root.value, 0.5)
  playMidi(upper.value, 0.6, 0.4)
}

function reveal() {
  unlockAudio()
  showNotes.value = true
  playInterval()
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
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">音程练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">先听根音，再听上方音，判断两者之间的距离。</p>
    </div>

    <div class="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div class="space-y-5">
        <div class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-7">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-ink-400">这是什么音程？</span>
            <button
              class="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
              @click="playInterval"
            >
              <AppIcon name="volume" :size="15" />
              再听一次
            </button>
          </div>

          <div class="mt-6 rounded-xl bg-ink-50 py-6">
            <div class="mb-4 flex justify-center gap-3">
              <span class="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-ink-500 shadow-sm">根音</span>
              <AppIcon name="arrow" :size="16" class="mt-1.5 text-ink-400" />
              <span class="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-ink-500 shadow-sm">上方音</span>
            </div>
            <div class="flex justify-center gap-3">
              <button
                class="grid h-14 w-14 place-items-center rounded-xl border border-ink-200 bg-white text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
                @click="unlockAudio(); playMidi(root, 0.9)"
              >
                {{ midiToName(root) }}
              </button>
              <button
                class="grid h-14 w-14 place-items-center rounded-xl border border-ink-200 bg-white text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
                @click="unlockAudio(); playMidi(upper, 0.9)"
              >
                {{ midiToName(upper) }}
              </button>
            </div>
          </div>

          <div v-if="showNotes || answered" class="mt-5 flex justify-center overflow-x-auto py-2">
            <StaffNotation :midis="[root, upper]" :width="440" :height="150" />
          </div>
          <div v-else class="mt-5 text-center">
            <button class="text-xs font-medium text-brand-600 underline-offset-2 hover:underline" @click="reveal">
              看谱提示（显示音名与五线谱）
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
              <span class="ml-2 opacity-80">这是{{ answerInterval?.name }}</span>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-ink-200 bg-white p-5">
          <div class="mb-4 text-xs font-semibold text-ink-500">选择音程</div>
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              v-for="opt in options"
              :key="opt"
              type="button"
              :disabled="answered"
              class="rounded-xl border px-4 py-3 text-sm font-semibold transition-all"
              :class="[
                answered && opt === semitones
                  ? 'border-mint-500 bg-mint-100 text-mint-700'
                  : answered && opt === chosen
                    ? 'border-rose-500 bg-rose-100 text-rose-700'
                    : answered
                      ? 'border-ink-200 bg-ink-50 text-ink-400'
                      : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:bg-brand-50',
              ]"
              @click="answer(opt)"
            >
              {{ INTERVALS.find((i) => i.semitones === opt)?.name }}
            </button>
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

        <div class="rounded-2xl border border-brand-100 bg-brand-50 p-5">
          <h2 class="flex items-center gap-2 text-sm font-semibold text-brand-700">
            <AppIcon name="book" :size="17" />
            音程记忆法
          </h2>
          <ul class="mt-3 space-y-2.5 text-sm leading-6 text-ink-700">
            <li>纯五度（7 个半音）是最稳定的协和音程之一。</li>
            <li>大小三度决定和弦的明暗：大三度明亮，小三度忧郁。</li>
            <li>先用熟悉的歌曲当参照，比如生日歌开头是小三度。</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>
