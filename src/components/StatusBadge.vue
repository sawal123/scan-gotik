<script setup lang="ts">
import { computed } from 'vue'

type Tone = 'success' | 'pending' | 'live' | 'numeric' | 'error'

const props = withDefaults(defineProps<{
  label: string
  tone?: Tone
  icon?: string
  dot?: boolean
}>(), {
  tone: 'pending',
  icon: '',
  dot: false
})

const toneClass = computed(() => {
  switch (props.tone) {
    case 'success':
      return 'bg-success-container text-on-success-container rounded-full'
    case 'live':
      return 'bg-surface-container-lowest/90 border border-outline-variant text-success rounded-full'
    case 'numeric':
      return 'bg-primary-container text-on-primary-container rounded-sm'
    case 'error':
      return 'bg-error/10 border border-error/40 text-error rounded-full'
    default:
      return 'bg-surface-container-high text-on-surface-variant rounded-full'
  }
})
</script>

<template>
  <span class="inline-flex items-center gap-1 px-2.5 py-0.5" :class="toneClass">
    <span v-if="dot" class="w-2 h-2 rounded-full bg-current" aria-hidden="true" />
    <span v-else-if="icon" class="material-symbols-outlined text-body-sm" aria-hidden="true">{{ icon }}</span>
    <span class="font-label text-label-sm">{{ label }}</span>
  </span>
</template>
