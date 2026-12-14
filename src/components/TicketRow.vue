<script setup lang="ts">
import { computed } from 'vue'
import StatusBadge from './StatusBadge.vue'

export interface TicketRowData {
  id: string
  name: string
  inv: string
  event: string
  tickets: string | number
  status: string
  hasAvatar?: boolean
  avatar?: string
  initials?: string
  purchaseDate?: string
  verifiedAt?: string | null
}

const props = defineProps<{ ticket: TicketRowData }>()
const emit = defineEmits<{ (e: 'view', id: string): void }>()

const isVerified = computed(() => props.ticket.status === 'Terverifikasi')
const initials = computed(() =>
  props.ticket.initials || (props.ticket.name || '?').charAt(0).toUpperCase()
)
</script>

<template>
  <article
    class="w-full rounded-md bg-surface-container-low border border-outline-variant p-3.5 md:p-4 flex items-center justify-between gap-3 transition-colors duration-state-change ease-state-change hover:bg-surface-container cursor-pointer"
    @click="emit('view', props.ticket.id)"
  >
    <div class="flex items-center gap-3 md:gap-4 min-w-0">
      <div v-if="props.ticket.hasAvatar && props.ticket.avatar" class="w-10 h-10 md:w-11 md:h-11 rounded-full overflow-hidden border border-outline-variant shrink-0">
        <img :src="props.ticket.avatar" alt="Avatar" class="w-full h-full object-cover" />
      </div>
      <div v-else class="w-10 h-10 md:w-11 md:h-11 rounded-full bg-secondary-container text-on-secondary-container border border-outline-variant shrink-0 flex items-center justify-center">
        <span class="font-label text-label-lg">{{ initials }}</span>
      </div>

      <div class="flex flex-col gap-1 min-w-0">
        <div class="flex items-center gap-2 min-w-0">
          <h3 class="font-title text-title-md text-on-surface truncate">{{ props.ticket.name }}</h3>
          <span class="font-body text-body-sm text-on-surface-variant shrink-0">• {{ props.ticket.tickets }} Ticket</span>
        </div>
        <StatusBadge tone="numeric" :label="props.ticket.inv" class="self-start" />
        <div class="flex flex-wrap items-center gap-2 pt-0.5">
          <span class="font-body text-body-sm text-on-surface-variant truncate">{{ props.ticket.event }}</span>
          <StatusBadge
            :tone="isVerified ? 'success' : 'pending'"
            :label="props.ticket.status"
            :icon="isVerified ? 'check_circle' : 'schedule'"
          />
        </div>
        <div v-if="props.ticket.purchaseDate" class="flex flex-wrap gap-3 font-body text-body-sm text-on-surface-variant">
          <span>Pembelian {{ props.ticket.purchaseDate }}</span>
          <span v-if="props.ticket.verifiedAt">Verifikasi {{ props.ticket.verifiedAt }}</span>
          <span v-else>Belum diverifikasi</span>
        </div>
      </div>
    </div>

    <button
      type="button"
      :aria-label="`Lihat detail tiket ${props.ticket.inv}`"
      class="inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full bg-surface-container-high text-primary transition-colors duration-state-change ease-state-change hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
      @click.stop="emit('view', props.ticket.id)"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">visibility</span>
    </button>
  </article>
</template>
