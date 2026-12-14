<script setup lang="ts">
import { computed } from 'vue'
import StatusBadge from './StatusBadge.vue'

export interface EventCardData {
  id?: string | number
  uid?: string
  name: string
  sold: string | number
  verified: string | number
  image?: string
  cover?: string
}

const props = defineProps<{ event: EventCardData }>()
const emit = defineEmits<{ (e: 'open'): void }>()

const sold = computed(() => Number(props.event.sold))
const verified = computed(() => Number(props.event.verified))
const hasMetrics = computed(() =>
  Number.isFinite(sold.value) && Number.isFinite(verified.value)
)
const percent = computed(() =>
  hasMetrics.value && sold.value > 0
    ? Math.min(100, Math.round((verified.value / sold.value) * 100))
    : 0
)
const soldDisplay = computed(() => (hasMetrics.value ? sold.value : props.event.sold))
const verifiedDisplay = computed(() => (hasMetrics.value ? verified.value : props.event.verified))
</script>

<template>
  <article
    class="w-full rounded-lg bg-surface-container border border-outline-variant overflow-hidden cursor-pointer transition-colors duration-state-change ease-state-change hover:border-outline"
    @click="emit('open')"
  >
    <div class="relative w-full aspect-video bg-surface-container-high overflow-hidden">
      <img
        v-if="props.event.image || props.event.cover"
        :src="props.event.image || props.event.cover"
        :alt="props.event.name"
        class="w-full h-full object-cover"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-surface-container via-transparent to-transparent" aria-hidden="true" />
      <div class="absolute top-3 right-3">
        <StatusBadge tone="live" label="Aktif" dot />
      </div>
    </div>

    <div class="p-4 md:p-5 flex flex-col gap-4">
      <div class="flex items-baseline justify-between gap-2">
        <h2 class="font-headline text-headline-md text-on-surface tracking-tight truncate">{{ props.event.name }}</h2>
        <span class="font-body text-body-sm text-on-surface-variant tabular-nums shrink-0">{{ percent }}% check-in</span>
      </div>

      <div
        class="w-full h-1.5 md:h-2 rounded-full bg-surface-container-highest overflow-hidden"
        role="progressbar"
        :aria-valuenow="verified"
        :aria-valuemin="0"
        :aria-valuemax="sold"
        aria-label="Progres verifikasi tiket"
      >
        <div class="h-full rounded-full bg-primary-container transition-all duration-300" :style="{ width: `${percent}%` }" />
      </div>

      <div class="grid grid-cols-2 gap-3 md:gap-4 pt-1 md:pt-2 border-t border-outline-variant">
        <div class="flex flex-col gap-0.5 pt-2">
          <span class="font-body text-body-sm text-on-surface-variant">Tiket terjual</span>
          <span class="font-headline text-title-lg md:text-display-lg text-on-surface tabular-nums">{{ soldDisplay }}</span>
        </div>
        <div class="flex flex-col gap-0.5 pt-2 border-l border-outline-variant pl-3 md:pl-4">
          <span class="font-body text-body-sm text-on-surface-variant">Terverifikasi</span>
          <span class="font-headline text-title-lg md:text-display-lg text-primary tabular-nums">{{ verifiedDisplay }}</span>
        </div>
      </div>
    </div>
  </article>
</template>
