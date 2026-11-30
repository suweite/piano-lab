<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import StaffNotation from '@/components/StaffNotation.vue'
import PianoKeyboard from '@/components/PianoKeyboard.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useProgressStore } from '@/stores/progress'
import { NOTE_NAMES_CN, midiToName, randomMidi } from '@/utils/music'
import { playMidi, unlockAudio } from '@/composables/useSynth'

const store = useProgressStore()

const BLACK_SET = new Set([1, 3, 6, 8, 10])
const ROUND_SIZE = 10

const KEY_POSITIONS: Record<number, string> = {
  0: '两个黑键组左边的白键',
  1: '两个黑键组的左键（升 C / 降 D）',
  2: '两个黑键组中间的白键',
  3: '两个黑键组的右键（升 D / 降 E）',
  4: '两个黑键组右边的白键',
  5: '三个黑键组左边的白键',
  6: '三个黑键组的第一个键（升 F / 降 G）',
  7: '三个黑键组中间的白键',
  8: '三个黑键组的第二个键（升 G / 降 A）',
  9: '三个黑键组右边的白键',
  10: '三个黑键组的第三个键（升 A / 降 B）',
  11: '三个黑键组右边紧邻的白键',
}

const difficulty = ref<'white' | 'all'>('white')
const range = ref<'basic' | 'wide' | 'full'>('basic')

const showGuide = ref(true)
const showAnswer = ref(true)
const showSymbols = ref(false)

const target = ref(60)
const answered = ref(false) // 已答对，锁定等待跳题
const correct = ref(false)
const chosen = ref<number | null>(null)
const questionIndex = ref(0) // 当前第几题（1-based），与作答次数分开
const sessionTotal = ref(0)
const sessionCorrect = ref(0)
let nextTimer: ReturnType<typeof setTimeout> | null = null

const rangeBounds = computed((): readonly [number, number] => {
  if (range.value === 'basic') return [60, 72]
  if (range.value === 'wide') return [48, 84]
  return [21, 108] // 完整 88 键 A0–C8
})

function newQuestion() {
  clearTimer()
  const [min, max] = rangeBounds.value
  let m = randomMidi(min, max)
  if (difficulty.value === 'white') {
    while (BLACK_SET.has(m % 12)) m = randomMidi(min, max)
  }
  target.value = m
  questionIndex.value += 1
  answered.value = false
  chosen.value = null
  correct.value = false
}

function answer(midi: number) {
  if (answered.value) return
  unlockAudio()
  playMidi(midi, 0.7)
  chosen.value = midi
  correct.value = midi === target.value
  sessionTotal.value += 1
  store.recordAnswer('notes', correct.value)

  if (correct.value) {
    sessionCorrect.value += 1
    answered.value = true
    setTimeout(() => playMidi(target.value, 0.5, 0.12), 130)
    // 只有答对才自动跳下一题；答满一轮自动重开
    nextTimer = setTimeout(() => {
      if (questionIndex.value >= ROUND_SIZE) resetSession()
      else newQuestion()
    }, 1300)
  }
  // 答错不跳题：留在原题，反馈消失后可继续点琴键重试
}

function setDifficulty(value: 'white' | 'all') {
  if (difficulty.value === value) return
  difficulty.value = value
  newQuestion()
}

function setRange(value: 'basic' | 'wide' | 'full') {
  if (range.value === value) return
  range.value = value
  newQuestion()
}

function playTarget() {
  unlockAudio()
  playMidi(target.value, 0.9)
}

function resetSession() {
  sessionTotal.value = 0
  sessionCorrect.value = 0
  questionIndex.value = 0
  newQuestion()
}

function clearTimer() {
  if (nextTimer) clearTimeout(nextTimer)
  nextTimer = null
}

onBeforeUnmount(clearTimer)

const accuracyLabel = computed(() =>
  sessionTotal.value ? `${Math.round((sessionCorrect.value / sessionTotal.value) * 100)}%` : '—',
)

const answerName = computed(() => midiToName(target.value))
const answerSyllable = computed(() => (NOTE_NAMES_CN as readonly string[])[target.value % 12] || '')
const answerOctave = computed(() => Math.floor(target.value / 12) - 1)

// 符号说明跟随当前谱面：谱号按音高自动切换，加线条数按音在谱表上的位置计算
const LETTER_DEGREE: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }
const currentClef = computed(() => (target.value >= 60 ? 'treble' : 'bass') as 'treble' | 'bass')
const clefDescription = computed(() =>
  currentClef.value === 'treble'
    ? '当前是高音谱号（G 谱号）：五条线从下往上依次是 E、G、B、D、F；音更低时会自动切换到低音谱号。'
    : '当前是低音谱号（F 谱号）：两个小点夹住的那条线是 F3，五条线从下往上依次是 G、B、D、F、A。',
)
const ledgerDescription = computed(() => {
  const m = /^([A-G])#?(\d)$/.exec(answerName.value)
  if (!m) return '音太高或太低、超出五条线时临时补的线，每多一条就升高或降低一个音级。'
  const dia = Number(m[2]) * 7 + LETTER_DEGREE[m[1]]
  const lowest = currentClef.value === 'treble' ? 30 : 18 // 高音谱表最低线 E4 / 低音谱表最低线 G2
  const highest = currentClef.value === 'treble' ? 38 : 26 // 高音谱表最高线 F5 / 低音谱表最高线 A3
  const below = dia < lowest ? Math.floor((lowest - dia) / 2) : 0
  const above = dia > highest ? Math.floor((dia - highest) / 2) : 0
  if (below > 0) return `当前这个音在谱表下方有 ${below} 条加线，每多一条音就低一个音级。`
  if (above > 0) return `当前这个音在谱表上方有 ${above} 条加线，每多一条音就高一个音级。`
  return '这个音在五条线范围内，不需要加线；音太高或太低超出谱表时才补线。'
})

const keyNumber = computed(() => target.value - 20)
const keyPosition = computed(() => KEY_POSITIONS[target.value % 12] ?? '')

// 答案说明按当前音动态生成：字母、唱名、距中央 C 的半音数、音级序号
const LETTERS = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B']
const letterName = computed(() => LETTERS[target.value % 12] ?? '')
const scaleDegree = computed(() => NOTE_NAMES_CN[target.value % 12] || '')
const answerTip = computed(() => {
  const pc = target.value % 12
  const white = !BLACK_SET.has(pc)
  const base = `${letterName.value}唱作${scaleDegree.value ? ` ${scaleDegree.value}` : '（黑键无固定唱名）'}`
  const diff = target.value - 60 // 相对中央 C（C4）的半音数
  let offset: string
  if (diff === 0) {
    offset = '正好是中央 C'
  } else {
    const lo = Math.min(60, target.value) + 1
    const hi = Math.max(60, target.value) - 1
    let blackBetween = 0
    for (let m = lo; m <= hi; m++) if (BLACK_SET.has(m % 12)) blackBetween++
    const hint = blackBetween > 0 ? `，中间夹着 ${blackBetween} 个黑键，白键相邻不等于只差 1 个半音` : ''
    offset = `比中央 C ${diff > 0 ? '高' : '低'} ${Math.abs(diff)} 个半音${hint}`
  }
  return `${base}；${offset}。${white ? '它是白键' : '它是黑键'}，在每组琴键里位置固定。`
})

const currentQuestion = computed(() => Math.min(questionIndex.value, ROUND_SIZE))
const roundComplete = computed(() => questionIndex.value >= ROUND_SIZE)
const progressPercent = computed(() => Math.min((questionIndex.value / ROUND_SIZE) * 100, 100))

newQuestion()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-ink-900">认音练习</h1>
      <p class="mt-1.5 text-sm text-ink-500">看五线谱上的音符，在下方完整 88 键上弹出对应的音。</p>
    </div>

    <section class="rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <AppIcon name="book" :size="18" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-ink-900">先看懂再练：30 秒读谱入门</h2>
            <p class="mt-0.5 text-xs text-ink-400">第一次来？花半分钟看一眼，后面做题就顺了</p>
          </div>
        </div>
        <button
          class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="showGuide = !showGuide"
        >
          {{ showGuide ? '收起说明' : '展开说明' }}
        </button>
      </div>

      <div v-if="showGuide" class="mt-5 grid gap-6 md:grid-cols-[290px_1fr]">
        <div class="rounded-xl border border-ink-200 bg-ink-50/60 p-3">
          <div class="mb-2 text-xs font-semibold text-ink-500">高音谱号 · 音位对照</div>
          <svg
            viewBox="0 0 240 190"
            class="mx-auto w-full max-w-[290px]"
            role="img"
            aria-label="高音谱号各线各间的音名对照"
          >
            <g stroke="currentColor" stroke-width="1" class="text-ink-300">
              <line x1="6" y1="32" x2="88" y2="32" />
              <line x1="6" y1="60" x2="88" y2="60" />
              <line x1="6" y1="88" x2="88" y2="88" />
              <line x1="6" y1="116" x2="88" y2="116" />
              <line x1="6" y1="144" x2="88" y2="144" />
              <line x1="6" y1="172" x2="62" y2="172" />
            </g>
            <g fill="currentColor" class="text-brand-500">
              <circle cx="52" cy="32" r="4" />
              <circle cx="52" cy="60" r="4" />
              <circle cx="52" cy="88" r="4" />
              <circle cx="52" cy="116" r="4" />
              <circle cx="52" cy="144" r="4" />
              <circle cx="52" cy="172" r="4" />
            </g>
            <g fill="white" stroke="currentColor" stroke-width="1.5" class="text-ink-400">
              <circle cx="52" cy="46" r="4" />
              <circle cx="52" cy="74" r="4" />
              <circle cx="52" cy="102" r="4" />
              <circle cx="52" cy="130" r="4" />
            </g>
            <g fill="currentColor" class="text-ink-600" font-size="11">
              <text x="104" y="36">F5</text><text x="124" y="36">·</text><text x="136" y="36">第五线</text>
              <text x="104" y="50">E5</text><text x="124" y="50">·</text><text x="136" y="50">第四间</text>
              <text x="104" y="64">D5</text><text x="124" y="64">·</text><text x="136" y="64">第四线</text>
              <text x="104" y="78">C5</text><text x="124" y="78">·</text><text x="136" y="78">第三间</text>
              <text x="104" y="92">B4</text><text x="124" y="92">·</text><text x="136" y="92">第三线</text>
              <text x="104" y="106">A4</text><text x="124" y="106">·</text><text x="136" y="106">第二间</text>
              <text x="104" y="120">G4</text><text x="124" y="120">·</text><text x="136" y="120">第二线</text>
              <text x="104" y="134">F4</text><text x="124" y="134">·</text><text x="136" y="134">第一间</text>
              <text x="104" y="148">E4</text><text x="124" y="148">·</text><text x="136" y="148">第一线</text>
              <text x="104" y="176">C4</text><text x="124" y="176">·</text><text x="136" y="176">下加一线（中央 C）</text>
            </g>
          </svg>
          <p class="mt-2 text-center text-[11px] text-ink-400">实心 = 线上音，空心 = 间内音</p>
        </div>

        <div class="space-y-4">
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">1</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">看音符位置。</strong>音符落在"线"上或"间"里，每往上挪一格，音就高一个。对照左图找到它的音名。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">2</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">找到琴键。</strong>白键从左到右按 C、D、E、F、G、A、B 循环，琴键上已标出音名；中央 C（C4）就是下加一线那个音。
            </p>
          </div>
          <div class="flex gap-3">
            <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">3</span>
            <p class="text-sm leading-6 text-ink-700">
              <strong class="font-semibold text-ink-900">点键作答。</strong>点击琴键会发声，答错会显示正确答案。拿不准时点"听一听"，边听边找。
            </p>
          </div>
          <div class="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            建议先用默认的「只出白键 + 中央 C 附近」把 C D E F G A B 认熟，再依次挑战「三个八度」和「整个键盘」。
          </div>
        </div>
      </div>
    </section>

    <div class="rounded-xl border border-ink-200 bg-white px-4 py-3.5">
      <div class="flex flex-wrap items-start gap-x-6 gap-y-4">
        <div class="flex items-center gap-2 pt-1">
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-600">
            第 {{ currentQuestion }} / {{ ROUND_SIZE }} 题
          </span>
          <span
            v-if="chosen !== null"
            class="animate-pop-in rounded-full px-2.5 py-1 text-[11px] font-semibold"
            :class="correct ? 'bg-mint-100 text-mint-700' : 'bg-rose-100 text-rose-700'"
          >
            {{ correct ? '✓ 答对了' : '✗ 答错了，再试试' }}
          </span>
          <span v-if="roundComplete" class="text-[11px] font-semibold text-brand-600">本轮完成</span>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-ink-500">出哪些音</span>
            <div class="flex rounded-lg bg-ink-100 p-0.5">
              <button
                v-for="opt in [{ v: 'white', l: '只出白键' }, { v: 'all', l: '含黑键' }] as const"
                :key="opt.v"
                class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
                :class="difficulty === opt.v ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
                @click="setDifficulty(opt.v)"
              >
                {{ opt.l }}
              </button>
            </div>
          </div>
          <p class="mt-1.5 text-[11px] leading-4 text-ink-400">
            白键 = C、D、E、F、G、A、B 七个音；含黑键会加入 # 音，更难
          </p>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-ink-500">音高范围</span>
            <div class="flex rounded-lg bg-ink-100 p-0.5">
              <button
                v-for="opt in [
                  { v: 'basic', l: '中央 C 附近' },
                  { v: 'wide', l: '三个八度' },
                  { v: 'full', l: '整个键盘' },
                ] as const"
                :key="opt.v"
                class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
                :class="range === opt.v ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500 hover:text-ink-900'"
                @click="setRange(opt.v)"
              >
                {{ opt.l }}
              </button>
            </div>
          </div>
          <p class="mt-1.5 text-[11px] leading-4 text-ink-400">
            中央 C 附近 C4–C5；三个八度 C3–C6；整个键盘 A0–C8（88 键都可能抽到）
          </p>
        </div>
        <button
          class="ml-auto flex items-center gap-1.5 rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-200"
          @click="playTarget"
        >
          <AppIcon name="volume" :size="15" />
          听一听
        </button>
      </div>
    </div>

    <section class="rounded-2xl border border-ink-200 bg-white p-5 sm:p-7">
      <div class="flex justify-center overflow-x-auto py-2">
        <StaffNotation :midis="[target]" :width="440" :height="150" />
      </div>

      <div class="mt-1">
        <button
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          @click="showSymbols = !showSymbols"
        >
          <AppIcon name="book" :size="14" />
          {{ showSymbols ? '收起符号说明' : '谱面上的符号都是什么意思？' }}
        </button>
        <div
          v-if="showSymbols"
          class="mt-2 grid gap-2 rounded-xl border border-ink-200 bg-ink-50/60 p-3 text-xs leading-5 text-ink-700"
        >
          <p>
            <strong class="font-semibold text-ink-900">谱号（最左边的花体）</strong>：决定五条线对应哪些音。{{ clefDescription }}
          </p>
          <p>
            <strong class="font-semibold text-ink-900">拍号 4/4（上下两个 4）</strong>：下面的 4 表示以四分音符为一拍，上面的 4 表示每小节有 4 拍。
          </p>
          <p>
            <strong class="font-semibold text-ink-900">音符（黑色圆头 + 竖线）</strong>：这是四分音符，占 1 拍。圆头叫符头，它在谱线上的高低决定音高；竖线叫符干，不影响音高。
          </p>
          <p>
            <strong class="font-semibold text-ink-900">五条线与线之间的间</strong>：线和间交替，位置越往上音越高，具体音名对照见上方的读谱入门。
          </p>
          <p>
            <strong class="font-semibold text-ink-900">加线（谱表上下的短横线）</strong>：{{ ledgerDescription }}
          </p>
        </div>
      </div>

      <div v-if="showAnswer" class="mt-4 rounded-xl border border-brand-100 bg-brand-50 p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span class="flex items-baseline gap-1.5">
              <span class="text-xs font-medium text-ink-500">音名</span>
              <span class="text-2xl font-bold text-brand-700">{{ answerName }}</span>
            </span>
            <span v-if="answerSyllable" class="flex items-baseline gap-1.5">
              <span class="text-xs font-medium text-ink-500">唱名</span>
              <span class="text-sm font-semibold text-brand-600">{{ answerSyllable }}</span>
            </span>
          </div>
          <button
            class="text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
            @click="showAnswer = false"
          >
            隐藏答案
          </button>
        </div>
        <div class="mt-2 space-y-1 text-xs leading-5 text-ink-600">
          <p>
            <strong class="font-semibold text-ink-900">88 键位置：</strong>第 {{ keyNumber }} 键（从最左端 A0 数起）。中央 C（C4）是第 40 键，可作参照。
          </p>
          <p><strong class="font-semibold text-ink-900">琴键特征：</strong>{{ keyPosition }}</p>
          <p class="rounded-lg bg-white/70 px-2.5 py-1.5 leading-5">
            <strong class="font-semibold text-brand-700">{{ letterName }}</strong> 是这个音的字母名，{{ answerTip }} 末尾的
            <strong class="font-semibold text-brand-700">{{ answerOctave }}</strong> 是八度编号（同一字母每隔一组琴键重复，音高不同），
            所以 88 键里<strong class="font-semibold text-ink-900">只有高亮的这一颗</strong>是 {{ answerName }}。
          </p>
        </div>
      </div>
      <button
        v-else
        class="mt-4 w-full rounded-xl border border-dashed border-ink-200 py-2.5 text-xs font-medium text-ink-400 transition-colors hover:border-brand-200 hover:text-brand-600"
        @click="showAnswer = true"
      >
        答案已隐藏 · 点击显示答案
      </button>

    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-4 sm:p-5">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-semibold text-ink-500">虚拟琴键 · 完整 88 键（A0 – C8）</span>
        <span class="text-xs text-ink-400">蓝色高亮 = 本题答案</span>
      </div>
      <PianoKeyboard
        :start-midi="21"
        :end-midi="108"
        :highlight="showAnswer || (answered && correct) ? [target] : []"
        :show-labels="true"
        @press="answer"
      />
    </section>

    <section class="rounded-2xl border border-ink-200 bg-white p-4 sm:p-5">
      <div class="flex flex-wrap items-center gap-x-8 gap-y-4">
        <h2 class="text-sm font-semibold text-ink-900">本轮统计</h2>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl font-bold text-ink-900">{{ sessionTotal }}</span>
          <span class="text-xs text-ink-400">已作答</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl font-bold text-brand-600">{{ accuracyLabel }}</span>
          <span class="text-xs text-ink-400">正确率</span>
        </div>
        <div class="min-w-[160px] flex-1">
          <div class="flex items-center justify-between text-xs text-ink-400">
            <span>本轮进度</span>
            <span>{{ sessionTotal }} / {{ ROUND_SIZE }}</span>
          </div>
          <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
            <div
              class="h-full rounded-full bg-brand-500 transition-all"
              :style="{ width: progressPercent + '%' }"
            />
          </div>
        </div>
        <div class="text-xs text-ink-500">
          累计练习 <strong class="text-ink-900">{{ store.notes.total }}</strong> 题 · 正确
          <strong class="text-ink-900">{{ store.notes.correct }}</strong> 题
        </div>
        <button
          class="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-ink-50"
          @click="resetSession"
        >
          <AppIcon name="refresh" :size="14" />
          重置本轮
        </button>
      </div>
    </section>
  </div>
</template>
