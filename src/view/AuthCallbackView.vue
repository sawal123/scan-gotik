<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '@/api/api'
import { normalizeUser, writeUser } from '@/utils/user'
import { GOOGLE_AUTH_URL, getGoogleExchangeErrorMessage, getGoogleRedirectErrorMessage } from '@/utils/googleAuth'

const route = useRoute()
const router = useRouter()

const status = ref<'loading' | 'error'>('loading')
const errorMessage = ref('')

const retryGoogle = () => {
  window.location.href = GOOGLE_AUTH_URL
}

const exchangeCode = async (code: string) => {
  try {
    const response = await api.post('/auth/google/exchange', { code })
    const result = response.data
    const user = result?.data?.user || result?.user
    const token = result?.data?.token || result?.token

    if (!user || !token) {
      status.value = 'error'
      errorMessage.value = 'Respons login Google tidak valid. Silakan coba lagi.'
      return
    }

    writeUser(normalizeUser(user))
    localStorage.setItem('auth_token', token)
    await router.replace('/')
  } catch (error: any) {
    status.value = 'error'
    errorMessage.value = getGoogleExchangeErrorMessage(
      error.response?.status,
      error.response?.data?.message
    )
  }
}

onMounted(async () => {
  const redirectError = route.query.error
  if (typeof redirectError === 'string' && redirectError) {
    status.value = 'error'
    errorMessage.value = getGoogleRedirectErrorMessage(redirectError)
    return
  }

  const code = route.query.code
  if (typeof code !== 'string' || !code) {
    status.value = 'error'
    errorMessage.value = 'Kode login Google tidak ditemukan.'
    return
  }

  // Jangan biarkan one-time code tertinggal di address bar / history.
  await router.replace({ path: '/auth/callback' })
  void exchangeCode(code)
})
</script>

<template>
  <div class="min-h-screen w-full bg-surface flex flex-col items-center justify-center px-gutter-lg py-gutter-xl">
    <main class="w-full max-w-md rounded-lg bg-surface-container border border-outline-variant p-6 text-center">
      <div class="flex items-center justify-center gap-3 mb-6">
        <div class="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
          <span class="material-symbols-outlined text-title-lg" aria-hidden="true">confirmation_number</span>
        </div>
        <span class="font-display text-headline-md tracking-tight">
          <span class="text-on-surface">Go</span><span class="text-primary-container">Tik</span>
        </span>
      </div>

      <template v-if="status === 'loading'">
        <div class="inline-block w-10 h-10 rounded-full border-4 border-t-primary-container border-surface-container-highest animate-spin mb-4" />
        <h1 class="font-headline text-title-lg text-on-surface mb-1">Menghubungkan akun Google</h1>
        <p class="font-body text-body-sm text-on-surface-variant">Mohon tunggu sebentar...</p>
      </template>

      <template v-else>
        <span class="material-symbols-outlined text-[44px] text-error" aria-hidden="true">error</span>
        <h1 class="font-headline text-title-lg text-on-surface mt-2 mb-1">Login Google Gagal</h1>
        <p class="font-body text-body-md text-on-surface-variant mb-6">{{ errorMessage }}</p>

        <div class="flex flex-col gap-3">
          <button
            type="button"
            class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-3 text-on-primary-container font-label text-label-lg transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            @click="retryGoogle"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">login</span>
            <span>Coba Login Google Lagi</span>
          </button>
          <button
            type="button"
            class="w-full inline-flex items-center justify-center rounded-md bg-surface-container-low border border-outline-variant px-4 py-3 text-on-surface font-label text-label-lg transition-colors hover:bg-surface-container-high"
            @click="router.push('/login')"
          >
            Kembali ke Login
          </button>
        </div>
      </template>
    </main>

    <footer class="text-center pt-6">
      <p class="font-body text-body-sm text-on-surface-variant">App Go-Tik V.0.1</p>
    </footer>
  </div>
</template>
