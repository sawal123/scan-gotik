<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '@/api/api'
import PasswordField from '@/components/PasswordField.vue'
import { normalizeUser, writeUser } from '@/utils/user'
import { GOOGLE_AUTH_URL, getGoogleRedirectErrorMessage } from '@/utils/googleAuth'

const router = useRouter()
const route = useRoute()
const email = ref('')
const password = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const handleGoogleLogin = () => {
  window.location.href = GOOGLE_AUTH_URL
}

onMounted(() => {
  const flash = sessionStorage.getItem('flash_message')
  if (flash) {
    successMessage.value = flash
    sessionStorage.removeItem('flash_message')
  }

  const authError = route.query.error
  if (typeof authError === 'string' && authError) {
    errorMessage.value = getGoogleRedirectErrorMessage(authError)
    window.history.replaceState({}, '', '/login')
  }
})

const handleLogin = async () => {
  if (!email.value || !password.value) return

  isSubmitting.value = true
  errorMessage.value = ''

  try {
    const response = await api.post('/login', {
      email: email.value,
      password: password.value
    })
    const result = response.data

    const user = result.user || result.data?.user
    if (user) {
      writeUser(normalizeUser({
        ...user,
        email: user.email || result.email || result.data?.email || ''
      }))
    }

    const token = result.token || result.data?.token
    if (token) {
      localStorage.setItem('auth_token', token)
    }

    router.push('/')
  } catch (error: any) {
    console.error('Login error:', error)
    const result = error.response?.data || {}
    errorMessage.value = result.message || 'Terjadi kesalahan jaringan atau login gagal.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen w-full bg-surface flex flex-col p-gutter-lg md:p-gutter-xl">
    <div class="w-full max-w-4xl mx-auto flex-1 flex flex-col justify-center">
      <!-- Mobile brand & welcome -->
      <header class="md:hidden flex flex-col items-center text-center gap-3 mb-8">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-display-lg-mobile" aria-hidden="true">confirmation_number</span>
          </div>
          <span class="font-display text-display-lg-mobile tracking-tight">
            <span class="text-on-surface">Go</span><span class="text-primary-container">Tik</span>
          </span>
        </div>
        <div class="flex flex-col gap-1 pt-2">
          <h1 class="font-headline text-headline-md text-on-surface">Welcome Back</h1>
          <p class="font-body text-body-md text-on-surface-variant">Let's continue your journey</p>
        </div>
      </header>

      <!-- Auth card -->
      <main class="w-full rounded-lg bg-surface-container border border-outline-variant overflow-hidden grid grid-cols-12">
        <!-- Brand panel (desktop) -->
        <section class="hidden md:flex md:col-span-5 relative min-h-80 bg-surface-container-high flex-col justify-between p-6 overflow-hidden border-r border-outline-variant">
          <span class="material-symbols-outlined absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[180px] text-primary-container/10 select-none" aria-hidden="true">confirmation_number</span>
          <div class="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/75 to-surface-container-lowest/40" aria-hidden="true" />
          <div class="relative z-10 flex items-center gap-3">
            <div class="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">confirmation_number</span>
            </div>
            <span class="font-display text-headline-md tracking-tight">
              <span class="text-on-surface">Go</span><span class="text-primary-container">Tik</span>
            </span>
          </div>
          <div class="relative z-10 flex flex-col gap-2 pt-16">
            <h2 class="font-headline text-title-lg text-on-surface text-balance">Event Check-In &amp; Ticket Verification</h2>
            <p class="font-body text-body-sm text-on-surface-variant text-pretty">
              Kelola penjualan tiket, pindai barcode pengunjung, dan pantau kehadiran acara secara real-time.
            </p>
          </div>
        </section>

        <!-- Form panel -->
        <section class="col-span-12 md:col-span-7 p-6 md:p-8 flex flex-col justify-center gap-6">
          <header class="hidden md:flex flex-col gap-1">
            <h1 class="font-headline text-display-lg text-on-surface">Welcome Back</h1>
            <p class="font-body text-body-md text-on-surface-variant">Let's continue your journey</p>
          </header>

          <form class="flex flex-col gap-4" @submit.prevent="handleLogin">
            <div v-if="successMessage" class="rounded-md bg-success-container border border-success/40 px-3 py-2.5 font-body text-body-sm text-on-success-container text-center">
              {{ successMessage }}
            </div>
            <div v-if="errorMessage" class="rounded-md bg-error/10 border border-error/40 px-3 py-2.5 font-body text-body-sm text-error text-center">
              {{ errorMessage }}
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="login-email" class="font-label text-label-sm text-on-surface-variant">Email</label>
              <div class="relative flex items-center">
                <span class="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3.5 pointer-events-none" aria-hidden="true">person</span>
                <input
                  id="login-email"
                  v-model="email"
                  type="email"
                  placeholder="nama@email.com"
                  autocomplete="email"
                  required
                  class="w-full rounded-md bg-surface-container-low border border-outline-variant pl-11 pr-4 py-3 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <PasswordField
              v-model="password"
              input-id="login-password"
              label="Password"
              placeholder="Masukkan password"
              icon="key"
              autocomplete="current-password"
            />

            <div class="pt-2">
              <button
                type="submit"
                :disabled="isSubmitting"
                class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-3.5 text-on-primary-container font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span v-if="!isSubmitting">Continue</span>
                <span v-else>Processing...</span>
                <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
              </button>
            </div>
          </form>

          <div class="flex items-center gap-3">
            <div class="flex-1 h-px bg-outline-variant" aria-hidden="true" />
            <span class="font-body text-body-sm text-on-surface-variant">or</span>
            <div class="flex-1 h-px bg-outline-variant" aria-hidden="true" />
          </div>

          <button
            type="button"
            class="w-full inline-flex items-center justify-center gap-3 rounded-md bg-surface-container-low border border-outline-variant px-4 py-3.5 text-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            @click="handleGoogleLogin"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" class="shrink-0">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        </section>
      </main>
    </div>

    <footer class="text-center py-6">
      <p class="font-body text-body-sm text-on-surface-variant">App Go-Tik V.0.1</p>
    </footer>
  </div>
</template>
