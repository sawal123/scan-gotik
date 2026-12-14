<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import EventCard from '@/components/EventCard.vue'
import TicketRow from '@/components/TicketRow.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const { handleLogout } = useLogout()

const eventsList = ref<any[]>([])

const eventData = ref({
  uid: '',
  name: '...',
  sold: '-',
  verified: '-',
  cover: 'https://go-tik.com/storage/cover/_1773939956_IMG_9883.jpeg'
})

const fetchEventData = async () => {
  try {
    const response = await api.get('/listEvent')
    const result = response.data
    if (result.success && result.data && result.data.length > 0) {
      eventsList.value = result.data
      const eV = result.data[0]
      eventData.value = {
        name: eV.event,
        uid: eV.uid,
        sold: eV.tiket_terjual.toString(),
        verified: eV.tiket_terverifikasi.toString(),
        cover: eV.cover ? `${import.meta.env.VITE_APP_URL}/storage/cover/${eV.cover}` : 'https://go-tik.com/storage/cover/_1773939956_IMG_9883.jpeg'
      }
      fetchVerifiedUsers(eV.uid)
    }
  } catch (error) {
    console.error('Fetch event error:', error)
  }
}

onMounted(() => {
  fetchEventData()
})

// ─── Manual Code Input ────────────────────────────────────────────────────────
const ALLOWED_CHARS = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/
const PENDING_MANUAL_CODE_KEY = 'pending_manual_code'
const PENDING_MANUAL_EVENT_UID_KEY = 'pending_manual_event_uid'

const showInputModal = ref(false)
const showEventPickerModal = ref(false)
const manualCode = ref('')
const manualCodeError = ref('')
const selectedManualEvent = ref<{ uid: string; name: string } | null>(null)

// Open the manual-code modal after ensuring the correct event is selected
const onInputBarcodeClick = () => {
  if (eventsList.value.length === 0) {
    manualCodeError.value = 'Data event belum siap. Coba lagi sebentar.'
    showInputModal.value = true
    return
  }

  if (eventsList.value.length === 1) {
    selectedManualEvent.value = {
      uid: eventsList.value[0].uid,
      name: eventsList.value[0].event
    }
    showInputModal.value = true
  } else {
    showEventPickerModal.value = true
  }
}

const onEventPicked = (ev: any) => {
  selectedManualEvent.value = {
    uid: ev.uid,
    name: ev.event
  }
  showEventPickerModal.value = false
  showInputModal.value = true
}

const closeEventPicker = () => {
  showEventPickerModal.value = false
  selectedManualEvent.value = null
}

const normaliseManualCode = (raw: string): string =>
  raw.toUpperCase().replace(/[\s-]/g, '').slice(0, 8)

const onManualCodeInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  const normalised = normaliseManualCode(target.value)
  manualCode.value = normalised
  target.value = normalised
  manualCodeError.value = ''
}

const validateManualCode = (code: string): string => {
  if (code.length === 0) return 'Kode tidak boleh kosong.'
  if (code.length !== 8) return `Kode harus tepat 8 karakter (sekarang ${code.length} karakter).`
  if (!ALLOWED_CHARS.test(code)) return 'Kode mengandung karakter yang tidak diizinkan.'
  return ''
}

const handleManualSubmit = () => {
  const code = normaliseManualCode(manualCode.value)
  manualCode.value = code

  const err = validateManualCode(code)
  if (err) {
    manualCodeError.value = err
    return
  }

  if (!selectedManualEvent.value?.uid) {
    manualCodeError.value = 'Event belum dipilih. Silakan pilih event terlebih dahulu.'
    return
  }

  sessionStorage.removeItem('pending_gate_token')
  sessionStorage.setItem(PENDING_MANUAL_CODE_KEY, code)
  sessionStorage.setItem(PENDING_MANUAL_EVENT_UID_KEY, selectedManualEvent.value.uid)

  manualCode.value = ''
  manualCodeError.value = ''
  showInputModal.value = false
  selectedManualEvent.value = null

  router.push({ path: '/result' })
}

const handleModalClose = () => {
  manualCode.value = ''
  manualCodeError.value = ''
  showInputModal.value = false
  selectedManualEvent.value = null
}

// ─── Verified Users ───────────────────────────────────────────────────────────
const verifiedUsers = ref<any[]>([])

const fetchVerifiedUsers = async (uid: string) => {
  try {
    const response = await api.get(`/event/${uid}/verified-tickets`)
    const result = response.data

    if (result.success && result.data) {
      verifiedUsers.value = result.data.slice(0, 10).map((item: any) => ({
        id: item.uid,
        name: item.user_name,
        inv: item.invoice,
        event: item.event_name,
        tickets: item.total_qty,
        status: item.konfirmasi === '1' ? 'Terverifikasi' : 'Belum Verifikasi',
        hasAvatar: !!(item.user_image && item.user_image !== ''),
        avatar: item.user_image,
        initials: (item.user_name || '?').charAt(0).toUpperCase(),
        waktu_verifikasi: item.waktu_verifikasi
      }))
    }
  } catch (error) {
    console.error(error)
  }
}

const openEventList = () => {
  if (eventData.value.uid) {
    router.push(`/list/${eventData.value.uid}`)
  }
}

const openTicket = (id: string) => {
  router.push(`/detail/${id}`)
}
</script>

<template>
  <AppShell active="dashboard" @logout="handleLogout">
    <main class="flex-1 w-full max-w-6xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl grid grid-cols-12 gap-6 lg:gap-8 items-start">
      <!-- Current event -->
      <section aria-labelledby="current-event-heading" class="col-span-12 lg:col-span-5 flex flex-col gap-4">
        <div class="flex items-center justify-between gap-3">
          <h1 id="current-event-heading" class="font-headline text-title-lg lg:text-headline-md text-on-surface">
            Event saat ini
          </h1>
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary-container px-3.5 py-1.5 text-on-primary-container font-label text-label-sm transition-colors duration-state-change ease-state-change hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
            @click="router.push('/event')"
          >
            <span>View All</span>
            <span class="material-symbols-outlined text-body-md" aria-hidden="true">arrow_forward</span>
          </button>
        </div>

        <EventCard
          :event="{ uid: eventData.uid, name: eventData.name, sold: eventData.sold, verified: eventData.verified, cover: eventData.cover }"
          @open="openEventList"
        />
      </section>

      <!-- Actions & history -->
      <div class="col-span-12 lg:col-span-7 flex flex-col gap-6">
        <section aria-labelledby="checkin-actions-heading" class="flex flex-col gap-4">
          <h2 id="checkin-actions-heading" class="font-headline text-title-md lg:text-headline-md text-on-surface">
            Verifikasi Tiket
          </h2>
          <div class="grid grid-cols-2 gap-3 lg:gap-4">
            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-md bg-surface-container border border-outline-variant px-3.5 lg:px-4 py-3.5 lg:py-4 text-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              @click="onInputBarcodeClick"
            >
              <span class="material-symbols-outlined text-title-md text-primary" aria-hidden="true">keyboard</span>
              <span>Input Barcode</span>
            </button>

            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-3.5 lg:px-4 py-3.5 lg:py-4 text-on-primary-container font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              @click="router.push('/scan')"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">qr_code_scanner</span>
              <span>Scan Barcode</span>
            </button>
          </div>
        </section>

        <section aria-labelledby="recent-tickets-heading" class="flex flex-col gap-3 lg:gap-4">
          <div class="flex items-center justify-between gap-2">
            <h2 id="recent-tickets-heading" class="font-headline text-title-md lg:text-title-lg text-on-surface">
              Riwayat Verifikasi
            </h2>
            <span class="font-body text-body-sm text-on-surface-variant tabular-nums">
              {{ verifiedUsers.length }} tiket terbaru
            </span>
          </div>

          <div class="flex flex-col gap-3">
            <TicketRow
              v-for="user in verifiedUsers"
              :key="user.id"
              :ticket="user"
              @view="openTicket"
            />

            <div v-if="verifiedUsers.length === 0" class="w-full rounded-md bg-surface-container-low border border-outline-variant p-6 text-center">
              <span class="material-symbols-outlined text-title-lg text-on-surface-variant" aria-hidden="true">confirmation_number</span>
              <p class="font-body text-body-sm text-on-surface-variant mt-2">Belum ada tiket terverifikasi</p>
            </div>
          </div>
        </section>
      </div>
    </main>

    <!-- Modal pilih event (multi-event) -->
    <div v-if="showEventPickerModal" class="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-surface-container-lowest/80 p-4 backdrop-blur-[2px]">
      <div class="w-full max-w-sm rounded-lg bg-surface-container border border-outline-variant p-5 relative shadow-2xl max-h-[80vh] overflow-y-auto">
        <div class="flex items-center justify-between gap-2 mb-3">
          <h3 class="font-headline text-title-lg text-on-surface">Pilih Event</h3>
          <button type="button" aria-label="Tutup" class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface" @click="closeEventPicker">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
          </button>
        </div>
        <p class="font-body text-body-sm text-on-surface-variant mb-4">Anda memiliki lebih dari satu event. Silakan pilih event untuk kode manual:</p>

        <div class="flex flex-col gap-2">
          <button
            v-for="ev in eventsList"
            :key="ev.uid"
            type="button"
            class="w-full text-left rounded-md bg-surface-container-low border border-outline-variant hover:border-primary p-3.5 transition-colors"
            @click="onEventPicked(ev)"
          >
            <span class="font-body text-body-md text-on-surface font-medium block truncate">{{ ev.event }}</span>
            <span class="font-body text-body-sm text-on-surface-variant">{{ ev.tiket_terjual }} terjual · {{ ev.tiket_terverifikasi }} terverifikasi</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal input kode manual -->
    <div v-if="showInputModal" class="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-surface-container-lowest/80 p-4 backdrop-blur-[2px]">
      <div class="w-full max-w-sm rounded-lg bg-surface-container border border-outline-variant p-5 relative shadow-2xl">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-headline text-title-lg text-on-surface">Input Kode Manual</h3>
          <button type="button" aria-label="Tutup" class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface" @click="handleModalClose">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
          </button>
        </div>

        <div v-if="selectedManualEvent" class="inline-flex items-center gap-1.5 rounded-md bg-surface-container-high border border-outline-variant px-2.5 py-1 mt-3 mb-3 max-w-full">
          <span class="material-symbols-outlined text-body-md text-primary" aria-hidden="true">sell</span>
          <span class="font-body text-body-sm text-on-surface truncate">{{ selectedManualEvent.name }}</span>
        </div>
        <p class="font-body text-body-sm text-on-surface-variant mt-2 mb-4">Masukkan kode 8 karakter dari tiket.</p>

        <input
          :value="manualCode"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="characters"
          spellcheck="false"
          class="w-full bg-surface-container-low text-center text-on-surface placeholder:text-outline rounded-md py-4 border border-outline-variant focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary font-mono text-title-lg tracking-[0.25em]"
          :class="{ 'border-error': manualCodeError }"
          placeholder="XXXXXXXX"
          @input="onManualCodeInput"
          @keydown.enter="handleManualSubmit"
        />

        <div class="flex justify-between items-center mt-3 mb-4 gap-2">
          <p v-if="manualCodeError" class="font-body text-body-sm text-error">{{ manualCodeError }}</p>
          <p v-else class="font-body text-body-sm text-on-surface-variant">A-Z, 0-9 (kecuali 0, 1, I, O)</p>
          <span class="font-body text-body-sm text-on-surface-variant ml-auto shrink-0 tabular-nums">{{ manualCode.length }}/8</span>
        </div>

        <button
          type="button"
          :disabled="manualCode.length !== 8"
          class="w-full rounded-md bg-primary-container px-4 py-3 text-on-primary-container font-label text-label-lg hover:bg-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          @click="handleManualSubmit"
        >
          Submit
        </button>
      </div>
    </div>
  </AppShell>
</template>
