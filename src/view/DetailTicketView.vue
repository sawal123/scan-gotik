<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import TicketPass from '@/components/TicketPass.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const route = useRoute()
const { handleLogout } = useLogout()

const loading = ref(true)
const verifying = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const ticketData = ref({
  uid: '',
  event: 'Memuat...',
  image: 'https://go-tik.com/storage/cover/_1773939956_IMG_9883.jpeg',
  buyer: {
    nama: '-',
    email: '-',
    invoice: '-'
  },
  tickets: [] as any[],
  status: '-',
  purchaseDate: '-',
  verifiedAt: null as string | null
})

const fetchTicketDetail = async () => {
  const uid = route.params.uid
  if (!uid) {
    errorMessage.value = 'Tidak ada UID tiket'
    loading.value = false
    return
  }

  try {
    const response = await api.get(`/ticket/${uid}/detail`)
    const result = response.data
    if (result.success && result.data) {
      const td = result.data
      ticketData.value = {
        uid: uid as string,
        event: td.event_name,
        image: `${import.meta.env.VITE_APP_URL}/storage/cover/${td.event_cover}`,
        buyer: {
          nama: td.buyer_name,
          email: td.email,
          invoice: td.invoice
        },
        tickets: td.ticket_items.map((t: any) => ({
          type: t.jenis_tiket,
          count: t.qty
        })),
        status: td.status_verifikasi,
        purchaseDate: td.order_date || '-',
        verifiedAt: td.verified_at || null
      }
      localStorage.setItem('last_detail_uid', String(uid))
    } else {
      errorMessage.value = result.message || 'Gagal memuat detail tiket'
    }
  } catch (error: any) {
    console.error('Failed to fetch ticket detail:', error)
    const res = error.response?.data || {}
    errorMessage.value = res.message || 'Terjadi kesalahan jaringan'
  } finally {
    loading.value = false
  }
}

const handleVerify = async () => {
  const uid = ticketData.value.uid
  if (!uid) return
  verifying.value = true
  errorMessage.value = ''

  try {
    const response = await api.post(`/ticket/confirm/${uid}`)
    const result = response.data

    if (result.success) {
      successMessage.value = result.message || 'Check-in Berhasil! Selamat datang.'
      ticketData.value.status = 'Terverifikasi'
    } else {
      errorMessage.value = result.message || 'Gagal melakukan verifikasi'
    }
  } catch (error: any) {
    console.error('Failed to verify ticket:', error)
    const res = error.response?.data || {}
    errorMessage.value = res.message || 'Terjadi kesalahan saat verifikasi'
  } finally {
    verifying.value = false
  }
}

onMounted(() => {
  fetchTicketDetail()
})
</script>

<template>
  <AppShell active="detail" title="Detail Ticket" @logout="handleLogout">
    <main class="flex-1 w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-6">
      <!-- Desktop back row -->
      <div class="hidden lg:flex items-center gap-3">
        <button
          type="button"
          aria-label="Kembali"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          @click="router.back()"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        </button>
        <h1 class="font-headline text-headline-md text-on-surface">Detail Ticket</h1>
      </div>

      <div v-if="loading" class="text-center py-16">
        <div class="inline-block w-10 h-10 rounded-full border-4 border-t-primary-container border-surface-container-highest animate-spin" />
        <p class="mt-4 font-body text-body-sm text-on-surface-variant">Memuat detail tiket...</p>
      </div>

      <div v-else-if="errorMessage && !ticketData.uid" class="rounded-lg bg-surface-container-low border border-outline-variant p-6 text-center">
        <span class="material-symbols-outlined text-[40px] text-error" aria-hidden="true">error</span>
        <p class="mt-2 font-body text-body-md text-on-surface-variant">{{ errorMessage }}</p>
      </div>

      <template v-else>
        <TicketPass :ticket="ticketData">
          <template #action>
            <button
              v-if="ticketData.status !== 'Terverifikasi'"
              type="button"
              :disabled="verifying"
              class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-3.5 text-on-primary-container font-label text-label-lg transition-colors hover:bg-primary disabled:opacity-60 disabled:cursor-not-allowed"
              @click="handleVerify"
            >
              <span v-if="verifying" class="inline-block w-5 h-5 border-[2.5px] border-t-on-primary-container border-on-primary-container/30 rounded-full animate-spin" />
              <span v-else class="material-symbols-outlined text-title-md" aria-hidden="true">verified</span>
              <span>{{ verifying ? 'Memverifikasi...' : 'Verifikasi' }}</span>
            </button>
            <button
              v-else
              type="button"
              disabled
              class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-surface-container-high border border-outline-variant px-4 py-3.5 text-on-surface-variant font-label text-label-lg cursor-not-allowed"
            >
              <span class="material-symbols-outlined text-title-md text-success" aria-hidden="true">verified</span>
              <span>Sudah Terverifikasi</span>
            </button>
          </template>
        </TicketPass>

        <div v-if="errorMessage" class="rounded-md bg-error/10 border border-error/40 px-3 py-2.5 font-body text-body-sm text-error text-center">
          {{ errorMessage }}
        </div>
      </template>
    </main>

    <!-- Success modal -->
    <div v-if="successMessage" class="fixed inset-0 z-[100] flex items-center justify-center bg-surface-container-lowest/85 px-5 backdrop-blur-sm">
      <div class="w-full max-w-sm rounded-xl bg-surface-container border border-primary-container p-6 text-center shadow-[0_0_40px_rgba(245,183,0,0.15)] flex flex-col items-center">
        <div class="w-24 h-24 bg-primary-container rounded-full flex items-center justify-center text-on-primary-container mb-5 shadow-lg relative">
          <div class="absolute inset-0 rounded-full border border-primary-container animate-ping opacity-75" />
          <span class="material-symbols-outlined text-[48px]" aria-hidden="true">check_circle</span>
        </div>
        <h3 class="font-headline text-headline-md text-on-surface mb-2">Check-in Berhasil!</h3>
        <p class="font-body text-body-md text-on-surface-variant mb-8 leading-relaxed">
          {{ successMessage }}<br />
          <span class="text-body-sm">Verifikasi telah dikonfirmasi.</span>
        </p>
        <button
          type="button"
          class="w-full rounded-md bg-on-surface text-surface font-label text-label-lg py-3.5 hover:opacity-90 transition"
          @click="router.back()"
        >
          Kembali
        </button>
      </div>
    </div>
  </AppShell>
</template>
