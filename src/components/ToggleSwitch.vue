<script setup lang="ts">
const props = defineProps<{ modelValue: boolean; label: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <span class="flex items-center gap-2">
    <span class="text-xs font-semibold text-ink-500">{{ label }}</span>
    <button
      type="button"
      role="switch"
      :aria-checked="modelValue"
      :aria-label="label"
      class="relative h-5 w-9 shrink-0 rounded-full ring-1 ring-inset transition-colors"
      :class="modelValue ? 'bg-brand-500 ring-brand-500 hover:bg-brand-600' : 'bg-ink-200 ring-ink-400/30 hover:bg-ink-100'"
      :title="`${label}已${modelValue ? '显示' : '隐藏'}，点击${modelValue ? '隐藏' : '显示'}`"
      @click="emit('update:modelValue', !props.modelValue)"
    >
      <span
        class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm ring-1 ring-ink-200 transition-all"
        :class="modelValue ? 'left-[18px]' : 'left-0.5'"
      />
    </button>
  </span>
</template>
