// 曲目均为公共领域的传统儿歌/古典旋律，按 C 大调 4/4 记谱，全部用四分音符，
// 让初学者先把「看谱 → 找键 → 按序弹」这条链路走顺。每个二维数组是一小节。
export type SongPhrase = { measures: number[][] }

export type Song = {
  id: string
  title: string
  desc: string
  phrases: SongPhrase[]
}

// C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69
export const SONGS: Song[] = [
  {
    id: 'twinkle',
    title: '小星星',
    desc: '最经典的入门曲，只有 5 个音，适合第一次连起来弹',
    phrases: [
      { measures: [[60, 60, 67, 67], [69, 69, 67]] },
      { measures: [[65, 65, 64, 64], [62, 62, 60]] },
      { measures: [[67, 67, 65, 65], [64, 64, 62]] },
      { measures: [[67, 67, 65, 65], [64, 64, 62]] },
      { measures: [[60, 60, 67, 67], [69, 69, 67]] },
      { measures: [[65, 65, 64, 64], [62, 62, 60]] },
    ],
  },
  {
    id: 'frere',
    title: '两只老虎',
    desc: '旋律来回重复，练习左右手位置感',
    phrases: [
      { measures: [[60, 62, 64, 60], [60, 62, 64, 60]] },
      { measures: [[64, 65, 67], [64, 65, 67]] },
      { measures: [[67, 69, 67, 65], [64, 60]] },
      { measures: [[60, 62, 64, 60], [60, 62, 64, 60]] },
    ],
  },
  {
    id: 'ode',
    title: '欢乐颂',
    desc: '贝多芬的著名旋律，音域稍宽，适合进阶练习',
    phrases: [
      { measures: [[64, 64, 65, 67], [67, 65, 64, 62]] },
      { measures: [[60, 60, 62, 64], [64, 62, 62]] },
      { measures: [[64, 64, 65, 67], [67, 65, 64, 62]] },
      { measures: [[60, 60, 62, 64], [62, 60]] },
    ],
  },
]

export function getSong(id: string): Song {
  return SONGS.find((song) => song.id === id) ?? SONGS[0]
}

export function phraseNotes(song: Song, phraseIndex: number): number[] {
  return song.phrases[phraseIndex]?.measures.flat() ?? []
}
