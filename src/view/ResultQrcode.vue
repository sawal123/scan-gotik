<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import TicketPass from '@/components/TicketPass.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const { handleLogout } = useLogout()

const loading = ref(true)
const verifying = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// ─── Session / device keys ────────────────────────────────────────────────────
const GATE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
const MANUAL_CODE_PATTERN = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/

const PENDING_GATE_TOKEN_KEY = 'pending_gate_token'
const PENDING_MANUAL_CODE_KEY = 'pending_manual_code'
const PENDING_MANUAL_EVENT_UID_KEY = 'pending_manual_event_uid'
const SCAN_DEVICE_ID_KEY = 'scan_device_id'

// ─── Mode detection ───────────────────────────────────────────────────────────
type ScanMode = 'qr' | 'manual' | 'unknown'

const scanMode = ref<ScanMode>('unknown')

const getGateToken = (): string => {
  const token = sessionStorage.getItem(PENDING_GATE_TOKEN_KEY)?.trim() ?? ''
  return GATE_TOKEN_PATTERN.test(token) ? token : ''
}

const getManualCode = (): string => {
  const code = sessionStorage.getItem(PENDING_MANUAL_CODE_KEY)?.trim() ?? ''
  return MANUAL_CODE_PATTERN.test(code) ? code : ''
}

const getManualEventUid = (): string =>
  sessionStorage.getItem(PENDING_MANUAL_EVENT_UID_KEY)?.trim() ?? ''

const detectMode = (): ScanMode => {
  if (getGateToken()) return 'qr'
  if (getManualCode() && getManualEventUid()) return 'manual'
  return 'unknown'
}

// ─── Ticket data ──────────────────────────────────────────────────────────────
const ticketData = ref({
  uid: '',
  event: 'Memuat...',
  image: 'https://go-tik.com/storage/cover/_1773939956_IMG_9883.jpeg',
  buyer: {
    nama: '-',
    email: '-',
    invoice: '-'
  },
  tickets: [] as Array<{ type: string; count: number }>,
  status: '-',
  purchaseDate: '-',
  verifiedAt: null as string | null
})

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getOrCreateScanDeviceId = (): string => {
  const existing = localStorage.getItem(SCAN_DEVICE_ID_KEY)?.trim()
  if (existing) return existing

  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `web-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`

  localStorage.setItem(SCAN_DEVICE_ID_KEY, generated)
  return generated
}

const apiErrorMessage = (error: any, fallback: string): string => {
  const responseMessage = error?.response?.data?.message
  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return responseMessage
  }

  switch (error?.response?.status) {
    case 401:
      return 'Sesi login telah berakhir. Silakan login kembali.'
    case 403:
      return 'Akun ini tidak memiliki akses ke event tiket tersebut.'
    case 404:
      return 'Kode tidak valid atau tiket tidak ditemukan.'
    case 409:
      return 'Tiket sudah pernah digunakan.'
    case 410:
      return 'Aplikasi scanner tidak kompatibel. Muat ulang aplikasi versi terbaru.'
    case 422:
      return 'Tiket belum lunas atau status tiket tidak dapat dipindai.'
    case 429:
      return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
    default:
      return error?.response
        ? fallback
        : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'
  }
}

const clearSessionCredentials = () => {
  sessionStorage.removeItem(PENDING_GATE_TOKEN_KEY)
  sessionStorage.removeItem(PENDING_MANUAL_CODE_KEY)
  sessionStorage.removeItem(PENDING_MANUAL_EVENT_UID_KEY)
}

const mapTicketResponse = (td: any) => {
  ticketData.value = {
    uid: td.uid,
    event: td.event_name,
    image: td.cover
      ? `${import.meta.env.VITE_APP_URL}/storage/cover/${td.cover}`
      : 'https://go-tik.com/storage/cover/_1773939956_IMG_9883.jpeg',
    buyer: {
      nama: td.buyer_name,
      email: td.email,
      invoice: td.invoice
    },
    tickets: Array.isArray(td.ticket_items)
      ? td.ticket_items.map((ticket: any) => ({
          type: ticket.jenis_tiket,
          count: Number(ticket.qty) || 0
        }))
      : [],
    status: td.status_label || (td.konfirmasi ? 'Terverifikasi' : 'Belum Terverifikasi'),
    purchaseDate: td.order_date || '-',
    verifiedAt: td.verified_at || null
  }
  if (td.uid) {
    localStorage.setItem('last_detail_uid', String(td.uid))
  }
}

// ─── QR / handheld mode ───────────────────────────────────────────────────────
const fetchQrTicket = async () => {
  const gateToken = getGateToken()

  if (!gateToken) {
    errorMessage.value =
      'Gate token tidak ditemukan atau format QR tidak valid. Silakan scan ulang tiket terbaru.'
    loading.value = false
    return
  }

  try {
    const response = await api.post('/ticket/search', { gate_token: gateToken })
    const result = response.data

    if (result.success && result.data) {
      mapTicketResponse(result.data)
    } else {
      errorMessage.value = result.message || 'Tiket tidak ditemukan.'
    }
  } catch (error: any) {
    errorMessage.value = apiErrorMessage(error, 'Terjadi kesalahan saat mencari tiket.')
  } finally {
    loading.value = false
  }
}

const verifyQrTicket = async () => {
  const gateToken = getGateToken()
  if (!gateToken) {
    errorMessage.value = 'Gate token tidak tersedia. Silakan scan ulang tiket.'
    return
  }

  try {
    const response = await api.post('/ticket/confirm', {
      gate_token: gateToken,
      scan_device_id: getOrCreateScanDeviceId()
    })
    const result = response.data

    if (result.success) {
      successMessage.value = result.message || 'Check-in berhasil.'
      ticketData.value.status = 'Terverifikasi'
      clearSessionCredentials()
    } else {
      errorMessage.value = result.message || 'Gagal melakukan verifikasi.'
    }
  } catch (error: any) {
    errorMessage.value = apiErrorMessage(error, 'Terjadi kesalahan saat melakukan check-in.')
  }
}

// ─── Manual code mode ─────────────────────────────────────────────────────────
const fetchManualTicket = async () => {
  const manualCode = getManualCode()
  const eventUid = getManualEventUid()

  if (!manualCode || !eventUid) {
    errorMessage.value =
      'Kode manual atau event tidak ditemukan. Silakan kembali dan masukkan kode ulang.'
    loading.value = false
    return
  }

  try {
    const response = await api.post('/ticket/manual/search', {
      manual_code: manualCode,
      event_uid: eventUid
    })
    const result = response.data

    if (result.success && result.data) {
      mapTicketResponse(result.data)
    } else {
      errorMessage.value = result.message || 'Tiket tidak ditemukan.'
    }
  } catch (error: any) {
    errorMessage.value = apiErrorMessage(error, 'Terjadi kesalahan saat mencari tiket.')
  } finally {
    loading.value = false
  }
}

const verifyManualTicket = async () => {
  const manualCode = getManualCode()
  const eventUid = getManualEventUid()

  if (!manualCode || !eventUid) {
    errorMessage.value = 'Kode manual tidak tersedia. Silakan kembali dan masukkan kode ulang.'
    return
  }

  try {
    const response = await api.post('/ticket/manual/confirm', {
      manual_code: manualCode,
      event_uid: eventUid,
      scan_device_id: getOrCreateScanDeviceId()
    })
    const result = response.data

    if (result.success) {
      successMessage.value = result.message || 'Check-in berhasil.'
      ticketData.value.status = 'Terverifikasi'
      clearSessionCredentials()
    } else {
      errorMessage.value = result.message || 'Gagal melakukan verifikasi.'
    }
  } catch (error: any) {
    errorMessage.value = apiErrorMessage(error, 'Terjadi kesalahan saat melakukan check-in.')
  }
}

// ─── Unified entry points ─────────────────────────────────────────────────────
const fetchTicketSearch = async () => {
  const mode = detectMode()
  scanMode.value = mode

  if (mode === 'qr') {
    await fetchQrTicket()
  } else if (mode === 'manual') {
    await fetchManualTicket()
  } else {
    errorMessage.value =
      'Tidak ada data tiket yang ditemukan. Silakan scan ulang atau masukkan kode manual.'
    loading.value = false
  }
}

const handleVerify = async () => {
  // Guard: prevent double-submit
  if (!ticketData.value.uid || verifying.value) return

  verifying.value = true
  errorMessage.value = ''

  try {
    if (scanMode.value === 'manual') {
      await verifyManualTicket()
    } else {
      await verifyQrTicket()
    }
  } finally {
    verifying.value = false
  }
}

const handleBack = () => {
  clearSessionCredentials()
  router.back()
}

const handleRetry = () => {
  clearSessionCredentials()
  if (scanMode.value === 'manual') {
    router.push('/')
  } else {
    router.push('/scan')
  }
}

onMounted(() => {
  void fetchTicketSearch()
})
</script>

<template>
  <AppShell active="detail" title="Hasil Scan" :show-back="true" @back="handleBack" @logout="handleLogout">
    <main class="flex-1 w-full max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-6">
      <!-- Desktop back row -->
      <div class="hidden lg:flex items-center gap-3">
        <button
          type="button"
          aria-label="Kembali"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          @click="handleBack"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        </button>
        <h1 class="font-headline text-headline-md text-on-surface">Hasil Scan</h1>
      </div>

      <div v-if="loading" class="flex-1 flex flex-col items-center justify-center py-16">
        <div class="inline-block w-10 h-10 rounded-full border-4 border-t-primary-container border-surface-container-highest animate-spin mb-4" />
        <p class="font-body text-body-md text-on-surface-variant">Mencari Tiket...</p>
      </div>

      <div v-else-if="errorMessage && !ticketData.uid" class="flex-1 flex flex-col items-center justify-center py-10">
        <div class="w-full max-w-sm rounded-lg bg-surface-container-low border border-outline-variant p-6 text-center">
          <span class="material-symbols-outlined text-[40px] text-error" aria-hidden="true">error</span>
          <p class="mt-2 font-body text-body-md text-on-surface mb-4">{{ errorMessage }}</p>
          <button type="button" class="rounded-md bg-surface-container-high px-5 py-2.5 font-label text-label-lg text-on-surface hover:bg-surface-container-highest" @click="handleRetry">
            Scan Ulang
          </button>
        </div>
      </div>

      <template v-if="!loading && ticketData.uid">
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
          <span class="text-body-sm">Selamat menikmati acara.</span>
        </p>
        <button type="button" class="w-full rounded-md bg-on-surface text-surface font-label text-label-lg py-3.5 hover:opacity-90 transition" @click="router.push('/')">
          Kembali ke Beranda
        </button>
      </div>
    </div>
  </AppShell>
</template>
