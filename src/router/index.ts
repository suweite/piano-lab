import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import NoteView from '@/views/NoteView.vue'
import SolfegeView from '@/views/SolfegeView.vue'
import IntervalView from '@/views/IntervalView.vue'
import ChordView from '@/views/ChordView.vue'
import RhythmView from '@/views/RhythmView.vue'
import ScaleView from '@/views/ScaleView.vue'
import KeySignatureView from '@/views/KeySignatureView.vue'
import SightView from '@/views/SightView.vue'
import RhythmEarView from '@/views/RhythmEarView.vue'
import SongsView from '@/views/SongsView.vue'
import HandsView from '@/views/HandsView.vue'
import ProgressionView from '@/views/ProgressionView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '首页' } },
    { path: '/solfege', name: 'solfege', component: SolfegeView, meta: { title: '简谱练习' } },
    { path: '/notes', name: 'notes', component: NoteView, meta: { title: '认音练习' } },
    { path: '/intervals', name: 'intervals', component: IntervalView, meta: { title: '音程练习' } },
    { path: '/chords', name: 'chords', component: ChordView, meta: { title: '和弦练习' } },
    { path: '/rhythm', name: 'rhythm', component: RhythmView, meta: { title: '节奏节拍' } },
    { path: '/scales', name: 'scales', component: ScaleView, meta: { title: '音阶练习' } },
    { path: '/keys', name: 'keys', component: KeySignatureView, meta: { title: '调号与五度圈' } },
    { path: '/sight', name: 'sight', component: SightView, meta: { title: '视奏训练' } },
    { path: '/rhythm-ear', name: 'rhythmEar', component: RhythmEarView, meta: { title: '节奏听辨' } },
    { path: '/songs', name: 'songs', component: SongsView, meta: { title: '曲目库' } },
    { path: '/hands', name: 'hands', component: HandsView, meta: { title: '双手配合练习' } },
    { path: '/progressions', name: 'progression', component: ProgressionView, meta: { title: '和弦进行' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  document.title = `${to.meta.title ?? '首页'} · 琴键识谱`
})

export default router
