// 双手配合短句：每一拍一组左右手音，null 表示这一拍那只手休止。
// 全部按 C 大调 4/4 记谱，左手只用 C3~G3，右手只用 C4~C5，方便电脑键盘对应。
export type HandStep = { right: number | null; left: number | null }

export type HandPattern = {
  id: string
  title: string
  desc: string
  steps: HandStep[]
}

export const HAND_PATTERNS: HandPattern[] = [
  {
    id: 'c-walk',
    title: '右手走音阶',
    desc: '右手沿 C 大调上下走，左手每拍按住 C3',
    steps: [
      { right: 60, left: 48 }, { right: 62, left: 48 }, { right: 64, left: 48 }, { right: 65, left: 48 },
      { right: 67, left: 48 }, { right: 64, left: 48 }, { right: 62, left: 48 }, { right: 60, left: 48 },
    ],
  },
  {
    id: 'twinkle-hands',
    title: '小星星双手版',
    desc: '右手是熟悉的旋律，左手在 C3 和 F3 之间换低音',
    steps: [
      { right: 60, left: 48 }, { right: 60, left: 48 }, { right: 67, left: 53 }, { right: 67, left: 53 },
      { right: 69, left: 48 }, { right: 69, left: 48 }, { right: 67, left: 53 }, { right: null, left: 53 },
    ],
  },
  {
    id: 'i-iv-v-i',
    title: 'I–IV–V–I 走动',
    desc: '左手按和弦根音换和声，右手跟着走三音',
    steps: [
      { right: 60, left: 48 }, { right: 64, left: 48 }, { right: 65, left: 53 }, { right: 69, left: 53 },
      { right: 67, left: 55 }, { right: 71, left: 55 }, { right: 72, left: 48 }, { right: null, left: 48 },
    ],
  },
]

export function getHandPattern(id: string): HandPattern {
  return HAND_PATTERNS.find((pattern) => pattern.id === id) ?? HAND_PATTERNS[0]
}
