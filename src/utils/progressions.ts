// C 大调常见和弦进行。级数是罗马数字，和弦名是实际要按的三个音的名字。
// 只选最常听到的五种，避免新手被生僻进行干扰。
export type Progression = {
  id: string
  degrees: string[]
  chords: string[]
  midis: number[][]
  desc: string
}

export const CHORD_LIBRARY: Record<string, { name: string; midis: number[] }> = {
  I: { name: 'C', midis: [60, 64, 67] },
  ii: { name: 'Dm', midis: [62, 65, 69] },
  IV: { name: 'F', midis: [65, 69, 72] },
  V: { name: 'G', midis: [67, 71, 74] },
  vi: { name: 'Am', midis: [69, 72, 76] },
}

export const PROGRESSIONS: Progression[] = [
  {
    id: 'I-IV-V-I',
    degrees: ['I', 'IV', 'V', 'I'],
    chords: ['C', 'F', 'G', 'C'],
    midis: [CHORD_LIBRARY.I.midis, CHORD_LIBRARY.IV.midis, CHORD_LIBRARY.V.midis, CHORD_LIBRARY.I.midis],
    desc: '最经典的「出发—走远—回来」，很多儿歌都用它',
  },
  {
    id: 'I-V-vi-IV',
    degrees: ['I', 'V', 'vi', 'IV'],
    chords: ['C', 'G', 'Am', 'F'],
    midis: [CHORD_LIBRARY.I.midis, CHORD_LIBRARY.V.midis, CHORD_LIBRARY.vi.midis, CHORD_LIBRARY.IV.midis],
    desc: '流行歌里很常见的四和弦循环',
  },
  {
    id: 'I-vi-IV-V',
    degrees: ['I', 'vi', 'IV', 'V'],
    chords: ['C', 'Am', 'F', 'G'],
    midis: [CHORD_LIBRARY.I.midis, CHORD_LIBRARY.vi.midis, CHORD_LIBRARY.IV.midis, CHORD_LIBRARY.V.midis],
    desc: '老歌常用的明亮进行，听着就很熟悉',
  },
  {
    id: 'I-IV-I-V',
    degrees: ['I', 'IV', 'I', 'V'],
    chords: ['C', 'F', 'C', 'G'],
    midis: [CHORD_LIBRARY.I.midis, CHORD_LIBRARY.IV.midis, CHORD_LIBRARY.I.midis, CHORD_LIBRARY.V.midis],
    desc: '在主和弦和下属和弦之间来回，最后停在 V',
  },
  {
    id: 'vi-IV-I-V',
    degrees: ['vi', 'IV', 'I', 'V'],
    chords: ['Am', 'F', 'C', 'G'],
    midis: [CHORD_LIBRARY.vi.midis, CHORD_LIBRARY.IV.midis, CHORD_LIBRARY.I.midis, CHORD_LIBRARY.V.midis],
    desc: '从小调色彩开头，再回到明亮的大调',
  },
]

export function shuffled<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = result[i]
    result[i] = result[j]
    result[j] = temp
  }
  return result
}
