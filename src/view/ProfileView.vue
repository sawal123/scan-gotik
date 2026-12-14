<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import { useLogout } from '@/composables/useLogout'
import { buildAvatarUrl, getRoleLabel, normalizeUser, readUser, writeUser } from '@/utils/user'

const router = useRouter()
const { handleLogout } = useLogout()

const profile = ref({
  uid: '',
  name: 'User',
  email: '',
  role: '',
  owner_name: '',
  gambar: ''
})

const savedMessage = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isSaving = ref(false)

const applyProfile = (source: any) => {
  profile.value = normalizeUser(source)
  writeUser(profile.value)
}

const loadStoredProfile = () => {
  const user = readUser()
  if (user) profile.value = user
}

const fetchProfile = async () => {
  isLoading.value = true
  try {
    const response = await api.get('/profile')
    const data = response.data?.data || response.data
    if (data) applyProfile(data)
  } catch {
    // GET /profile belum tersedia / gagal: tetap tampilkan data localStorage.
  } finally {
    isLoading.value = false
  }
}

const avatarUrl = computed(() => buildAvatarUrl(profile.value.gambar))
const initials = computed(() => (profile.value.name || 'U').charAt(0).toUpperCase())
const roleLabel = computed(() => getRoleLabel(profile.value.role))

const saveProfile = async () => {
  if (isSaving.value) return

  savedMessage.value = ''
  errorMessage.value = ''

  if (!profile.value.name.trim()) {
    errorMessage.value = 'Nama lengkap wajib diisi.'
    return
  }

  isSaving.value = true
  try {
    const response = await api.put('/profile', { name: profile.value.name.trim() })
    const data = response.data?.data

    if (data) {
      applyProfile(data)
    } else {
      writeUser({ ...profile.value })
    }

    savedMessage.value = response.data?.message || 'Profil berhasil diperbarui.'
    window.setTimeout(() => {
      savedMessage.value = ''
    }, 2500)
  } catch (error: any) {
    const data = error.response?.data
    const status = error.response?.status

    if (status === 422 && data?.errors?.name) {
      errorMessage.value = Array.isArray(data.errors.name)
        ? data.errors.name[0]
        : 'Nama tidak valid.'
    } else {
      errorMessage.value = data?.message || 'Gagal menyimpan profil. Coba lagi.'
    }
  } finally {
    isSaving.value = false
  }
}

onMounted(() => {
  loadStoredProfile()
  fetchProfile()
})
</script>

<template>
  <AppShell active="profile" title="Profil Saya" hide-mobile-logout @logout="handleLogout">
    <main class="flex-1 w-full max-w-6xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl flex flex-col gap-6">
      <h1 class="hidden lg:block font-headline text-headline-md text-on-surface">Profil Saya</h1>

      <div class="grid grid-cols-12 gap-6 lg:gap-8 items-start">
        <!-- Identity card -->
        <aside class="col-span-12 lg:col-span-4 rounded-lg bg-surface-container border border-outline-variant p-5 lg:p-6 flex flex-col items-center text-center gap-4">
          <div class="w-16 h-16 lg:w-24 lg:h-24 rounded-full bg-surface-container-high border border-outline-variant overflow-hidden shrink-0 flex items-center justify-center">
            <img v-if="avatarUrl" :src="avatarUrl" alt="Foto profil" class="w-full h-full object-cover" />
            <span v-else class="font-display text-display-lg-mobile text-on-surface-variant">{{ initials }}</span>
          </div>

          <div class="flex flex-col items-center gap-1">
            <h2 class="font-headline text-headline-md text-on-surface">{{ profile.name }}</h2>
            <p class="font-body text-body-sm lg:text-body-md text-on-surface-variant">{{ profile.email || 'Email belum diisi' }}</p>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low border border-outline-variant px-2.5 py-0.5 lg:px-3 lg:py-1 text-primary mt-2 font-label text-label-sm">
              {{ roleLabel }}
            </span>
          </div>

          <div class="w-full pt-4 border-t border-outline-variant flex flex-col gap-3">
            <button
              type="button"
              class="w-full inline-flex items-center justify-center gap-2 rounded-md bg-surface-container-low border border-outline-variant px-4 py-3 text-error font-label text-label-lg transition-colors hover:bg-surface-container-high"
              @click="handleLogout"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
              <span>Keluar Akun</span>
            </button>
            <p class="font-body text-body-sm text-on-surface-variant text-center">App Go-Tik V.0.1</p>
          </div>
        </aside>

        <!-- Account info & security -->
        <div class="col-span-12 lg:col-span-8 flex flex-col gap-6">
          <section aria-labelledby="account-info-heading" class="rounded-lg bg-surface-container border border-outline-variant p-5 lg:p-6 flex flex-col gap-4 lg:gap-5">
            <h2 id="account-info-heading" class="font-headline text-title-md lg:text-title-lg text-on-surface">Informasi Akun</h2>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="md:col-span-2 flex flex-col gap-1.5">
                <label for="profile-name" class="font-label text-label-sm text-on-surface-variant">Nama Lengkap</label>
                <input id="profile-name" v-model="profile.name" type="text" class="w-full rounded-md bg-surface-container-low border border-outline-variant px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary" />
              </div>
              <div class="md:col-span-2 flex flex-col gap-1.5">
                <label for="profile-email" class="font-label text-label-sm text-on-surface-variant">Email</label>
                <input id="profile-email" v-model="profile.email" type="email" disabled class="w-full rounded-md bg-surface-container-low border border-outline-variant px-3.5 py-2.5 font-body text-body-md text-on-surface disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:cursor-not-allowed focus:border-primary focus:ring-1 focus:ring-primary" />
              </div>
            </div>

            <div class="flex items-center justify-between gap-3 pt-2">
              <div class="flex flex-col gap-1">
                <p v-if="savedMessage" class="font-body text-body-sm text-success">{{ savedMessage }}</p>
                <p v-if="errorMessage" class="font-body text-body-sm text-error">{{ errorMessage }}</p>
              </div>
              <div class="ml-auto">
                <button
                  type="button"
                  :disabled="isSaving || isLoading"
                  class="inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-5 py-3 text-on-primary-container font-label text-label-lg transition-colors hover:bg-primary disabled:opacity-60 disabled:cursor-not-allowed"
                  @click="saveProfile"
                >
                  <span v-if="isSaving" class="inline-block w-4 h-4 border-2 border-t-on-primary-container border-on-primary-container/30 rounded-full animate-spin" />
                  <span v-else class="material-symbols-outlined text-title-md" aria-hidden="true">save</span>
                  <span>{{ isSaving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
                </button>
              </div>
            </div>
          </section>

          <section aria-labelledby="security-heading" class="rounded-lg bg-surface-container border border-outline-variant p-5 lg:p-6 flex flex-col gap-4">
            <h2 id="security-heading" class="font-headline text-title-md lg:text-title-lg text-on-surface">Keamanan</h2>

            <button
              type="button"
              class="w-full rounded-md bg-surface-container-low border border-outline-variant p-4 flex items-center justify-between gap-3 transition-colors hover:bg-surface-container-high text-left"
              @click="router.push('/password')"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-full bg-surface-container-high text-primary flex items-center justify-center shrink-0">
                  <span class="material-symbols-outlined text-title-md" aria-hidden="true">lock</span>
                </div>
                <div class="flex flex-col gap-0.5 min-w-0">
                  <span class="font-title text-title-md text-on-surface">Ubah Password</span>
                  <span class="font-body text-body-sm text-on-surface-variant">Perbarui kata sandi akun secara berkala</span>
                </div>
              </div>
              <span class="material-symbols-outlined text-title-md text-on-surface-variant shrink-0" aria-hidden="true">chevron_right</span>
            </button>
          </section>
        </div>
      </div>
    </main>
  </AppShell>
</template>
