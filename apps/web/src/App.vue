<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useProgressStore, usePersistProgress } from '@/stores/progress'
import { useAudioStore, usePersistAudio } from '@/stores/audio'
import { initMidi } from '@/composables/useMidi'
import AppIcon from '@/components/AppIcon.vue'

onMounted(initMidi)

const store = useProgressStore()
usePersistProgress(store)
const audio = useAudioStore()
usePersistAudio(audio)
const route = useRoute()

const currentLabel = computed(() => (route.meta.title as string | undefined) ?? '首页')
</script>

<template>
  <div class="min-h-screen flex flex-col bg-ink-50 text-ink-900">
    <header class="sticky top-0 z-30 border-b border-ink-200/70 bg-white/85 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <RouterLink to="/" class="flex shrink-0 items-center gap-2.5">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-white shadow-sm">
            <AppIcon name="note" :size="20" />
          </span>
          <span class="font-semibold tracking-tight text-ink-900">
            琴键识谱
            <span class="ml-1 hidden text-xs font-normal text-ink-400 sm:inline">Piano Lab</span>
          </span>
        </RouterLink>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-7 sm:px-6">
      <div v-if="route.path !== '/'" class="mb-5 flex items-center gap-2 text-sm text-ink-400">
        <RouterLink to="/" class="transition-colors hover:text-brand-600">首页</RouterLink>
        <span>/</span>
        <span class="font-semibold text-ink-700">{{ currentLabel }}</span>
      </div>
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer class="border-t border-ink-200/60 py-5 text-center text-xs text-ink-400">
      琴键识谱 · 从认谱到弹曲，一步一步来
    </footer>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
