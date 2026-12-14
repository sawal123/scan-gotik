<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import PasswordField from '@/components/PasswordField.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const { handleLogout } = useLogout()

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)

const goToProfile = () => {
  router.push('/profile')
}

const finishPasswordChange = (message: string) => {
  // Token lama tidak dipakai lagi setelah password berubah.
  localStorage.removeItem('auth_token')
  localStorage.removeItem('user_data')
  sessionStorage.setItem('flash_message', message)
  router.push('/login')
}

const handleSubmit = async () => {
  errorMessage.value = ''

  if (!currentPassword.value) {
    errorMessage.value = 'Password saat ini wajib diisi.'
    return
  }

  if (newPassword.value.length < 8) {
    errorMessage.value = 'Password baru minimal 8 karakter.'
    return
  }

  if (newPassword.value === currentPassword.value) {
    errorMessage.value = 'Password baru harus berbeda dari password saat ini.'
    return
  }

  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi password baru tidak cocok.'
    return
  }

  isSubmitting.value = true
  try {
    const response = await api.post('/profile/password', {
      current_password: currentPassword.value,
      new_password: newPassword.value,
      new_password_confirmation: confirmPassword.value
    })

    const message = response.data?.message || 'Password berhasil diubah. Silakan login kembali.'
    finishPasswordChange(message)
  } catch (error: any) {
    const data = error.response?.data
    const errors = data?.errors

    if (errors && typeof errors === 'object') {
      const firstError = Object.values(errors)[0] as unknown
      errorMessage.value = Array.isArray(firstError) && firstError.length > 0
        ? String(firstError[0])
        : (data.message || 'Data yang dikirim tidak valid.')
    } else {
      errorMessage.value = data?.message || 'Gagal mengubah password. Coba lagi.'
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <AppShell active="profile" title="Ubah Password" :show-back="true" hide-mobile-logout @back="goToProfile" @logout="handleLogout">
    <main class="flex-1 w-full max-w-2xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-6">
      <!-- Desktop back row -->
      <div class="hidden lg:flex items-center gap-3">
        <button
          type="button"
          aria-label="Kembali ke Profil"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          @click="goToProfile"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        </button>
        <h1 class="font-headline text-headline-md text-on-surface">Ubah Password</h1>
      </div>

      <section aria-label="Form ubah password" class="rounded-lg bg-surface-container border border-outline-variant p-5 lg:p-6 flex flex-col gap-5">
        <div class="flex flex-col gap-1">
          <h2 class="font-headline text-title-md lg:text-title-lg text-on-surface">Perbarui Kata Sandi</h2>
          <p class="font-body text-body-md text-on-surface-variant text-pretty">
            Pastikan kata sandi baru minimal 8 karakter dengan kombinasi huruf dan angka.
          </p>
        </div>

        <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
          <div v-if="errorMessage" class="rounded-md bg-error/10 border border-error/40 px-3 py-2.5 font-body text-body-sm text-error text-center">
            {{ errorMessage }}
          </div>

          <PasswordField
            v-model="currentPassword"
            input-id="current-password"
            label="Password Saat Ini"
            placeholder="Masukkan password saat ini"
            icon="lock"
            autocomplete="current-password"
          />

          <PasswordField
            v-model="newPassword"
            input-id="new-password"
            label="Password Baru"
            placeholder="Minimal 8 karakter"
            icon="key"
            autocomplete="new-password"
          />

          <PasswordField
            v-model="confirmPassword"
            input-id="confirm-password"
            label="Konfirmasi Password Baru"
            placeholder="Ulangi password baru"
            icon="key"
            autocomplete="new-password"
          />

          <div class="pt-3 flex items-center justify-stretch lg:justify-end gap-3">
            <button
              type="button"
              class="inline-flex items-center justify-center rounded-md bg-surface-container-low border border-outline-variant px-5 py-3 text-on-surface font-label text-label-lg transition-colors hover:bg-surface-container-high flex-1 lg:flex-none"
              @click="goToProfile"
            >
              Batal
            </button>
            <button
              type="submit"
              :disabled="isSubmitting"
              class="inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-5 py-3 text-on-primary-container font-label text-label-lg transition-colors hover:bg-primary disabled:opacity-60 disabled:cursor-not-allowed flex-1 lg:flex-none"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">check_circle</span>
              <span>{{ isSubmitting ? 'Menyimpan...' : 'Simpan Password' }}</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  </AppShell>
</template>
