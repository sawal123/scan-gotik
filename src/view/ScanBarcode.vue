<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Html5Qrcode } from 'html5-qrcode'
import AppShell from '@/components/AppShell.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const { handleLogout } = useLogout()

const errorMsg = ref('')
const handheldStatus = ref('Scanner handheld siap digunakan')
const scanLocked = ref(false)
const manualInput = ref('')
const torchOn = ref(false)
let html5QrCode: Html5Qrcode | null = null
let handheldBuffer = ''
let lastKeyAt = 0
let fastKeyCount = 0
let bufferResetTimer: number | undefined
let componentUnmounted = false

type ScanSource = 'camera' | 'handheld'

const MAX_KEY_GAP = 200
const BUFFER_RESET_DELAY = 500
const MINIMUM_CODE_LENGTH = 3
const CAMERA_UNAVAILABLE_MESSAGE = 'Kamera tidak tersedia. Scanner handheld tetap dapat digunakan.'
const GATE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
const PENDING_GATE_TOKEN_KEY = 'pending_gate_token'
const PENDING_SCAN_SOURCE_KEY = 'pending_scan_source'

const normalizeScanValue = (rawValue: string) => {
  const trimmedValue = rawValue.trim()

  if (!trimmedValue) {
    return ''
  }

  if (!/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue
  }

  try {
    const url = new URL(trimmedValue)
    const queryValue = url.searchParams.get('gate_token')
      ?? url.searchParams.get('token')
      ?? url.searchParams.get('code')
      ?? url.searchParams.get('ticket')

    if (queryValue?.trim()) {
      return queryValue.trim()
    }

    const lastPathSegment = url.pathname.split('/').filter(Boolean).pop()
    return lastPathSegment ? decodeURIComponent(lastPathSegment).trim() : trimmedValue
  } catch {
    return trimmedValue
  }
}

const clearBufferResetTimer = () => {
  if (bufferResetTimer !== undefined) {
    window.clearTimeout(bufferResetTimer)
    bufferResetTimer = undefined
  }
}

const resetHandheldBuffer = () => {
  handheldBuffer = ''
  lastKeyAt = 0
  fastKeyCount = 0
  clearBufferResetTimer()
}

const scheduleBufferReset = () => {
  clearBufferResetTimer()
  bufferResetTimer = window.setTimeout(() => {
    resetHandheldBuffer()
    if (!scanLocked.value) {
      handheldStatus.value = 'Scanner handheld siap digunakan'
    }
  }, BUFFER_RESET_DELAY)
}

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  const tagName = target.tagName.toLowerCase()
  return target.isContentEditable || tagName === 'input' || tagName === 'textarea' || tagName === 'select'
}

const stopCamera = async () => {
  if (!html5QrCode) {
    return
  }

  const activeQrCode = html5QrCode

  try {
    if (activeQrCode.isScanning) {
      await activeQrCode.stop()
    }

    activeQrCode.clear()
  } catch {
    // Kamera mungkin sudah berhenti ketika komponen berpindah halaman.
  } finally {
    if (html5QrCode === activeQrCode) {
      html5QrCode = null
    }
  }
}

const releaseInvalidScanLock = () => {
  window.setTimeout(() => {
    if (componentUnmounted) {
      return
    }

    scanLocked.value = false
    handheldStatus.value = 'Scanner handheld siap digunakan'
  }, 1500)
}

const processScanResult = async (rawValue: string, source: ScanSource) => {
  const gateToken = normalizeScanValue(rawValue)

  if (!gateToken || scanLocked.value) {
    return
  }

  if (!GATE_TOKEN_PATTERN.test(gateToken)) {
    scanLocked.value = true
    errorMsg.value = 'QR tiket lama atau tidak valid. Gunakan tiket terbaru yang berisi gate token.'
    handheldStatus.value = 'Barcode ditolak: format tidak valid'
    releaseInvalidScanLock()
    return
  }

  scanLocked.value = true
  errorMsg.value = ''
  handheldStatus.value = source === 'handheld'
    ? 'Barcode handheld diterima'
    : 'QR Code kamera diterima'

  try {
    sessionStorage.setItem(PENDING_GATE_TOKEN_KEY, gateToken)
    sessionStorage.setItem(PENDING_SCAN_SOURCE_KEY, source)

    await stopCamera()
    await router.push({ path: '/result' })
  } catch {
    sessionStorage.removeItem(PENDING_GATE_TOKEN_KEY)
    sessionStorage.removeItem(PENDING_SCAN_SOURCE_KEY)
    scanLocked.value = false
    handheldStatus.value = 'Scanner handheld siap digunakan'
    errorMsg.value = 'Gagal membuka halaman hasil scan. Silakan coba scan ulang.'

    if (!componentUnmounted) {
      await startCamera()
    }
  }
}

const handleHandheldKeydown = (event: KeyboardEvent) => {
  if (scanLocked.value || isEditableTarget(event.target) || event.ctrlKey || event.altKey || event.metaKey) {
    return
  }

  if (event.key === 'Enter' || event.key === 'Tab') {
    const now = Date.now()
    const bufferedValue = handheldBuffer.trim()
    const isScannerTiming = lastKeyAt > 0 && now - lastKeyAt <= MAX_KEY_GAP && fastKeyCount > 0

    if (bufferedValue) {
      event.preventDefault()
    }

    resetHandheldBuffer()

    if (bufferedValue.length >= MINIMUM_CODE_LENGTH && isScannerTiming) {
      void processScanResult(bufferedValue, 'handheld')
    }

    return
  }

  if (event.key.length !== 1) {
    return
  }

  const now = Date.now()
  const keyGap = lastKeyAt > 0 ? now - lastKeyAt : 0

  if (lastKeyAt > 0 && keyGap > MAX_KEY_GAP) {
    resetHandheldBuffer()
  } else if (lastKeyAt > 0) {
    fastKeyCount += 1
  }

  handheldBuffer += event.key
  lastKeyAt = now
  handheldStatus.value = 'Menerima data scanner handheld...'
  scheduleBufferReset()
}

const startCamera = async () => {
  if (componentUnmounted) {
    return
  }

  errorMsg.value = ''

  await nextTick()

  try {
    await stopCamera()
    html5QrCode = new Html5Qrcode('reader')

    // Disable qrbox so html5-qrcode does not draw its own shaded box on top
    // of our custom reticle (that caused a double, off-center rectangle).
    const config = {
      fps: 10,
      aspectRatio: 1.0
    }

    await html5QrCode.start(
      { facingMode: 'environment' },
      config,
      (decodedText) => {
        void processScanResult(decodedText, 'camera')
      },
      () => {
        // Error pencarian per frame memang normal dan tidak perlu ditampilkan.
      }
    )
  } catch {
    errorMsg.value = CAMERA_UNAVAILABLE_MESSAGE
    await stopCamera()
  }
}

const toggleTorch = async () => {
  if (!html5QrCode) return
  try {
    await html5QrCode.applyVideoConstraints({
      advanced: [{ torch: !torchOn.value }]
    } as any)
    torchOn.value = !torchOn.value
  } catch {
    torchOn.value = false
  }
}

const submitManualInput = () => {
  const value = manualInput.value.trim()
  if (!value) return
  void processScanResult(value, 'handheld')
}

const goManual = () => {
  router.push('/')
}

onMounted(() => {
  window.addEventListener('keydown', handleHandheldKeydown)
  void startCamera()
})

onBeforeUnmount(() => {
  componentUnmounted = true
  window.removeEventListener('keydown', handleHandheldKeydown)
  resetHandheldBuffer()
  void stopCamera()
})
</script>

<template>
  <AppShell active="scan" bare @logout="handleLogout">
    <main class="flex-1 w-full lg:max-w-6xl lg:mx-auto lg:px-gutter-xl lg:py-gutter-xl flex flex-col">
      <!-- Desktop back row -->
      <div class="hidden lg:flex items-center gap-3 mb-6">
        <button
          type="button"
          aria-label="Kembali ke Event Check-In"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          @click="router.back()"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        </button>
        <h1 class="font-headline text-headline-md text-on-surface">Scan Barcode</h1>
      </div>

      <div class="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <!-- Camera viewfinder -->
        <section class="relative lg:col-span-7 overflow-hidden lg:rounded-lg lg:border border-outline-variant bg-surface-container-lowest min-h-[100svh] lg:min-h-[560px] flex flex-col justify-between p-4 lg:p-6">
          <!-- Reader (html5-qrcode target) -->
          <div class="absolute inset-0 z-0 overflow-hidden">
            <div id="reader" class="w-full h-full" />
            <div class="absolute inset-0 pointer-events-none bg-gradient-to-b from-surface-container-lowest/70 via-transparent to-surface-container-lowest/80" aria-hidden="true" />
          </div>

          <!-- Mobile overlay header -->
          <header class="lg:hidden relative z-20 flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Kembali"
              class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container/90 border border-outline-variant text-on-surface transition-colors hover:bg-surface-container-high"
              @click="router.back()"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            </button>
            <h1 class="font-headline text-title-lg text-on-surface">Scan Barcode</h1>
            <button
              type="button"
              aria-label="Lampu kilat"
              :aria-pressed="torchOn"
              class="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant transition-colors"
              :class="torchOn ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container/90 text-on-surface hover:bg-surface-container-high'"
              @click="toggleTorch"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">{{ torchOn ? 'flashlight_off' : 'flashlight_on' }}</span>
            </button>
          </header>

          <!-- Desktop top row -->
          <div class="hidden lg:flex relative z-20 items-center justify-between gap-2">
            <StatusBadge :tone="errorMsg ? 'error' : 'live'" :label="errorMsg ? 'Kamera Tidak Aktif' : 'Kamera Aktif'" dot />
            <button
              type="button"
              aria-label="Lampu kilat"
              :aria-pressed="torchOn"
              class="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline-variant transition-colors"
              :class="torchOn ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'"
              @click="toggleTorch"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">{{ torchOn ? 'flashlight_off' : 'flashlight_on' }}</span>
            </button>
          </div>

          <!-- Reticle & guidance -->
          <div class="relative z-10 flex-1 flex flex-col items-center justify-center gap-5 my-8 pointer-events-none">
            <div class="relative w-64 h-64 rounded-xl border border-outline-variant bg-surface/10 overflow-hidden flex items-center justify-center">
              <span class="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-primary-container rounded-tl-xl" aria-hidden="true" />
              <span class="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-primary-container rounded-tr-xl" aria-hidden="true" />
              <span class="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-primary-container rounded-bl-xl" aria-hidden="true" />
              <span class="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-primary-container rounded-br-xl" aria-hidden="true" />
              <div class="absolute left-4 right-4 h-0.5 bg-primary-container rounded-full opacity-90 animate-scan" aria-hidden="true" />
            </div>

            <p class="font-body text-body-md text-on-surface text-center max-w-sm text-pretty">
              Arahkan kamera ke QR Code atau gunakan scanner handheld
            </p>

            <StatusBadge tone="live" :label="handheldStatus" dot />
          </div>

          <!-- Mobile fallback action -->
          <footer class="lg:hidden relative z-20 flex flex-col gap-3">
            <button
              type="button"
              class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-surface-container/95 border border-outline-variant px-4 py-3.5 text-on-surface font-label text-label-lg transition-colors hover:bg-surface-container-high"
              @click="goManual"
            >
              <span class="material-symbols-outlined text-title-md text-primary" aria-hidden="true">keyboard</span>
              <span>Input Barcode Manual</span>
            </button>
          </footer>

          <!-- Camera error -->
          <div v-if="errorMsg" class="absolute left-4 right-4 bottom-24 lg:bottom-6 z-30 rounded-md border border-error/40 bg-surface-container/95 p-4 text-center shadow-xl">
            <p class="font-body text-body-sm text-error mb-3">{{ errorMsg }}</p>
            <button type="button" class="rounded-md bg-primary-container px-4 py-2.5 font-label text-label-lg text-on-primary-container hover:bg-primary" @click="startCamera">
              Coba Kamera Lagi
            </button>
          </div>
        </section>

        <!-- Desktop manual & status panel -->
        <aside class="hidden lg:flex lg:col-span-5 rounded-lg bg-surface-container border border-outline-variant p-6 flex-col justify-between gap-6">
          <div class="flex flex-col gap-5">
            <div class="flex flex-col gap-2">
              <h2 class="font-headline text-title-lg text-on-surface">Status Pemindai</h2>
              <StatusBadge tone="live" :label="handheldStatus" dot class="self-start" />
            </div>

            <div class="pt-4 border-t border-outline-variant flex flex-col gap-4">
              <h3 class="font-headline text-title-md text-on-surface">Input Barcode Manual</h3>
              <p class="font-body text-body-sm text-on-surface-variant text-pretty">
                Tempel gate token hasil scan manual atau masukkan kode tiket, lalu tekan Verifikasi Tiket.
              </p>
              <div class="flex flex-col gap-1.5">
                <label for="desktop-barcode-input" class="font-label text-label-sm text-on-surface-variant">Gate Token / Kode Tiket</label>
                <input
                  id="desktop-barcode-input"
                  v-model="manualInput"
                  type="text"
                  placeholder="Tempel gate token / kode tiket"
                  autocomplete="off"
                  class="w-full rounded-md bg-surface-container-low border border-outline-variant px-3.5 py-3 font-mono text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary"
                  @keydown.enter="submitManualInput"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            :disabled="!manualInput || scanLocked"
            class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-3.5 text-on-primary-container font-label text-label-lg transition-colors hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed"
            @click="submitManualInput"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">check_circle</span>
            <span>Verifikasi Tiket</span>
          </button>
        </aside>
      </div>
    </main>
  </AppShell>
</template>

<style scoped>
.animate-scan {
  animation: scan 2.5s infinite ease-in-out;
}

@keyframes scan {
  0% { top: 8%; }
  50% { top: 92%; }
  100% { top: 8%; }
}

:deep(#reader) video {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
}

/* Safety net: never render html5-qrcode's built-in shaded scan box. */
:deep(#qr-shaded-region) {
  display: none !important;
}
</style>
