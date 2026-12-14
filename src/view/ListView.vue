<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import TicketRow from '@/components/TicketRow.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const route = useRoute()
const { handleLogout } = useLogout()

const users = ref<any[]>([])
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const searchQuery = ref('')
const filteredUsers = computed(() => {
  if (!searchQuery.value) return users.value
  const query = searchQuery.value.toLowerCase()
  return users.value.filter(user => user.inv.toLowerCase().includes(query))
})

const eventTitle = ref('Memuat Event...')
const ticketSold = ref('-')
const ticketVerified = ref('-')

const fetchEventDetails = async () => {
  const uid = route.params.uid
  if (!uid) return
  try {
    const response = await api.get('/listEvent')
    const result = response.data
    if (result.success && result.data) {
      const currentEvent = result.data.find((e: any) => e.uid === uid)
      if (currentEvent) {
        ticketSold.value = currentEvent.tiket_terjual.toString()
        ticketVerified.value = currentEvent.tiket_terverifikasi.toString()
        eventTitle.value = currentEvent.event
      } else {
        eventTitle.value = 'Event Tidak Ditemukan'
      }
    }
  } catch (error) {
    console.error('Failed to fetch event details:', error)
  }
}

const fetchVerifiedTickets = async () => {
  const uid = route.params.uid
  if (!uid) {
    loading.value = false
    errorMessage.value = 'Tidak ada data event'
    return
  }

  loading.value = true
  try {
    const response = await api.get(`/event/${uid}/verified-tickets`)
    const result = response.data

    if (result.success) {
      successMessage.value = result.message
      users.value = (result.data || []).map((item: any) => ({
        id: item.uid,
        name: item.user_name,
        inv: item.invoice,
        event: item.event_name,
        tickets: item.total_qty,
        status: item.konfirmasi === '1' ? 'Terverifikasi' : 'Belum Verifikasi',
        hasAvatar: !!(item.user_image && item.user_image !== ''),
        avatar: item.user_image,
        initials: (item.user_name || '?').charAt(0).toUpperCase(),
        waktu_verifikasi: item.waktu_verifikasi,
        purchaseDate: item.purchase_date || '-',
        verifiedAt: item.verified_at || null
      }))
      if (users.value.length > 0 && eventTitle.value === 'Memuat Event...') {
        eventTitle.value = users.value[0].event
      }
    } else {
      errorMessage.value = result.message || 'Gagal memuat data tiket'
    }
  } catch (error: any) {
    console.error('Failed to fetch verified tickets:', error)
    const res = error.response?.data || {}
    errorMessage.value = res.message || 'Terjadi kesalahan jaringan'
  } finally {
    loading.value = false
  }
}

const openTicket = (id: string) => {
  router.push(`/detail/${id}`)
}

onMounted(() => {
  fetchEventDetails()
  fetchVerifiedTickets()
})
</script>

<template>
    <AppShell active="dashboard" :title="eventTitle" @logout="handleLogout">
    <div class="w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl pt-gutter-lg lg:pt-gutter-xl">
      <h1 class="hidden lg:block font-headline text-headline-md text-on-surface mb-6">{{ eventTitle }}</h1>

      <!-- Search -->
      <div class="relative">
        <span class="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">search</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search by Invoice ..."
          class="block w-full pl-11 pr-4 py-3 rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-body text-body-md"
        />
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-2 gap-3 mt-4">
        <div class="flex items-center gap-3 rounded-md bg-surface-container border border-outline-variant p-3">
          <span class="material-symbols-outlined text-title-lg text-on-surface" aria-hidden="true">confirmation_number</span>
          <div class="flex flex-col min-w-0">
            <span class="font-body text-body-sm text-on-surface-variant uppercase tracking-wide leading-tight">Ticket terjual</span>
            <span class="font-headline text-title-lg text-primary tabular-nums">{{ ticketSold }}</span>
          </div>
        </div>
        <div class="flex items-center gap-3 rounded-md bg-surface-container border border-outline-variant p-3">
          <span class="material-symbols-outlined text-title-lg text-on-surface" aria-hidden="true">verified</span>
          <div class="flex flex-col min-w-0">
            <span class="font-body text-body-sm text-on-surface-variant uppercase tracking-wide leading-tight">Ticket terverifikasi</span>
            <span class="font-headline text-title-lg text-primary tabular-nums">{{ ticketVerified }}</span>
          </div>
        </div>
      </div>
    </div>

    <main class="w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl pb-12 pt-6 flex-1">
      <section class="flex flex-col gap-4">
        <div v-if="loading" class="text-center py-10">
          <div class="inline-block w-8 h-8 rounded-full border-4 border-t-primary-container border-surface-container-highest animate-spin" />
          <p class="mt-4 font-body text-body-sm text-on-surface-variant">Memuat data tiket...</p>
        </div>

        <div v-else-if="users.length === 0" class="text-center py-10 px-4 rounded-lg bg-surface-container-low border border-outline-variant">
          <span class="material-symbols-outlined text-[40px] text-on-surface-variant" aria-hidden="true">description</span>
          <p class="mt-2 font-body text-body-md text-on-surface-variant">
            {{ errorMessage || successMessage || 'Belum ada tiket terverifikasi' }}
          </p>
        </div>

        <div v-else-if="filteredUsers.length === 0" class="text-center py-10 px-4 rounded-lg bg-surface-container-low border border-outline-variant">
          <p class="font-body text-body-md text-on-surface-variant">Invoice tidak ditemukan</p>
        </div>

        <template v-else>
          <TicketRow
            v-for="user in filteredUsers"
            :key="user.id"
            :ticket="user"
            @view="openTicket"
          />
        </template>
      </section>
    </main>
  </AppShell>
</template>
