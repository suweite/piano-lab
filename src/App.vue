<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useProgressStore, usePersistProgress } from '@/stores/progress'
import AppIcon from '@/components/AppIcon.vue'

const store = useProgressStore()
usePersistProgress(store)
const route = useRoute()

const nav = [
  { to: '/', name: 'home', label: '首页' },
  { to: '/solfege', name: 'solfege', label: '简谱' },
  { to: '/notes', name: 'note', label: '认音' },
  { to: '/rhythm', name: 'rhythm', label: '节奏' },
  { to: '/intervals', name: 'interval', label: '音程' },
  { to: '/chords', name: 'chord', label: '和弦' },
]

const currentLabel = computed(() => nav.find((n) => n.to === route.path)?.label ?? '首页')
</script>

<template>
  <div class="min-h-screen flex flex-col bg-ink-50 text-ink-900">
    <header class="sticky top-0 z-30 border-b border-ink-200/70 bg-white/85 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <RouterLink to="/" class="flex shrink-0 items-center gap-2.5">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-white shadow-sm">
            <AppIcon name="note" :size="20" />
          </span>
          <span class="font-semibold tracking-tight text-ink-900">
            琴键识谱
            <span class="ml-1 hidden text-xs font-normal text-ink-400 sm:inline">Piano Lab</span>
          </span>
        </RouterLink>

        <nav class="ml-auto hidden items-center gap-1 md:flex" aria-label="主导航">
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            :class="route.path === item.to
              ? 'bg-brand-50 text-brand-600'
              : 'text-ink-500 hover:bg-ink-100 hover:text-ink-900'"
          >
            <AppIcon :name="item.name" :size="16" />
            {{ item.label }}
          </RouterLink>
        </nav>

        <div class="ml-auto flex items-center gap-2 md:ml-4">
          <span
            class="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700"
            :title="`连续学习 ${store.streak} 天`"
          >
            <AppIcon name="flame" :size="15" />
            {{ store.streak }} 天
          </span>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-7 sm:px-6 md:pb-12">
      <div class="mb-5 flex items-center gap-2 text-sm text-ink-400 md:hidden">
        <span>当前</span>
        <span class="font-semibold text-ink-700">{{ currentLabel }}</span>
      </div>
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer class="hidden border-t border-ink-200/60 py-5 text-center text-xs text-ink-400 md:block">
      琴键识谱 · 从认谱到弹曲，一步一步来
    </footer>

    <nav
      class="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white/95 backdrop-blur-md md:hidden"
      aria-label="移动端导航"
    >
      <div class="mx-auto grid max-w-lg grid-cols-6">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors"
          :class="route.path === item.to ? 'text-brand-600' : 'text-ink-400'"
        >
          <AppIcon :name="item.name" :size="19" />
          {{ item.label }}
        </RouterLink>
      </div>
    </nav>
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
