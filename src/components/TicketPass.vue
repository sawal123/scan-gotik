<script setup lang="ts">
import { computed } from 'vue'
import StatusBadge from './StatusBadge.vue'

export interface TicketPassData {
  uid?: string
  event: string
  image: string
  buyer: {
    nama: string
    email: string
    invoice: string
  }
  tickets: Array<{ type: string; count: number }>
  status: string
  purchaseDate?: string
  verifiedAt?: string | null
}

const props = defineProps<{ ticket: TicketPassData }>()

const isVerified = computed(() => props.ticket.status === 'Terverifikasi')
const totalTickets = computed(() =>
  (props.ticket.tickets || []).reduce((total, item) => total + (Number(item.count) || 0), 0)
)
</script>

<template>
  <article class="w-full rounded-lg bg-surface-container border border-outline-variant overflow-hidden grid grid-cols-12">
    <!-- Event visual panel -->
    <div class="col-span-12 md:col-span-5 relative min-h-56 md:min-h-64 bg-surface-container-high flex flex-col justify-end overflow-hidden border-b md:border-b-0 md:border-r border-outline-variant">
      <img
        v-if="props.ticket.image"
        :src="props.ticket.image"
        :alt="props.ticket.event"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/60 to-transparent" aria-hidden="true" />

      <div class="relative z-10 p-5 md:p-6 flex flex-col gap-3">
        <StatusBadge
          :tone="isVerified ? 'success' : 'pending'"
          :label="props.ticket.status"
          :icon="isVerified ? 'check_circle' : 'schedule'"
          class="self-start"
        />
        <h2 class="font-display text-display-lg-mobile md:text-display-lg text-on-surface tracking-tight">
          {{ props.ticket.event }}
        </h2>
        <StatusBadge tone="numeric" :label="props.ticket.buyer.invoice" class="self-start" />
      </div>
    </div>

    <!-- Ticket metadata -->
    <div class="col-span-12 md:col-span-7 p-5 md:p-6 flex flex-col justify-between gap-5 md:gap-6">
      <dl class="flex flex-col gap-3 md:gap-3.5">
        <div class="flex items-baseline justify-between gap-4">
          <dt class="font-body text-body-sm text-on-surface-variant shrink-0">Nama</dt>
          <dd class="font-body text-body-md text-on-surface text-right">{{ props.ticket.buyer.nama }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4">
          <dt class="font-body text-body-sm text-on-surface-variant shrink-0">Email</dt>
          <dd class="font-body text-body-md text-on-surface text-right truncate">{{ props.ticket.buyer.email }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4">
          <dt class="font-body text-body-sm text-on-surface-variant shrink-0">Invoice</dt>
          <dd class="font-mono text-mono-sm text-on-surface text-right">{{ props.ticket.buyer.invoice }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4">
          <dt class="font-body text-body-sm text-on-surface-variant shrink-0">Pembelian</dt>
          <dd class="font-body text-body-md text-on-surface text-right tabular-nums">{{ props.ticket.purchaseDate || '-' }}</dd>
        </div>
        <div class="flex items-baseline justify-between gap-4">
          <dt class="font-body text-body-sm text-on-surface-variant shrink-0">Verifikasi</dt>
          <dd class="font-body text-body-md text-right tabular-nums" :class="props.ticket.verifiedAt ? 'text-primary' : 'text-on-surface-variant'">
            {{ props.ticket.verifiedAt || 'Belum diverifikasi' }}
          </dd>
        </div>
      </dl>

      <div class="pt-4 border-t border-dashed border-outline-variant grid grid-cols-2 gap-3 md:gap-4">
        <div class="flex flex-col gap-0.5">
          <span class="font-body text-body-sm text-on-surface-variant">Ticket</span>
          <span class="font-title text-title-md md:text-title-lg text-on-surface tabular-nums">{{ totalTickets }} Ticket</span>
        </div>
        <div class="flex flex-col items-end gap-0.5">
          <span class="font-body text-body-sm text-on-surface-variant">Status</span>
          <span class="font-title text-title-md md:text-title-lg" :class="isVerified ? 'text-success' : 'text-primary'">
            {{ props.ticket.status }}
          </span>
        </div>
      </div>

      <slot name="action" />
    </div>
  </article>
</template>
