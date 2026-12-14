<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { buildAvatarUrl, getRoleLabel, readUser } from '@/utils/user'

type ActiveNav = 'dashboard' | 'scan' | 'detail' | 'profile'

const props = withDefaults(defineProps<{
  active?: ActiveNav
  title?: string
  showBack?: boolean
  bare?: boolean
  hideMobileLogout?: boolean
}>(), {
  active: 'dashboard',
  title: '',
  showBack: false,
  bare: false,
  hideMobileLogout: false
})

const emit = defineEmits<{
  (e: 'logout'): void
  (e: 'back'): void
}>()

const router = useRouter()

const userName = ref('User')
const userAvatar = ref('')
const userRoleLabel = ref('Penyelenggara Event')
const lastDetailUid = ref('')

const syncUser = () => {
  const user = readUser()
  if (!user) return
  userName.value = user.name
  userAvatar.value = buildAvatarUrl(user.gambar)
  userRoleLabel.value = getRoleLabel(user.role)
}

onMounted(() => {
  lastDetailUid.value = localStorage.getItem('last_detail_uid') || ''
  syncUser()
  window.addEventListener('user-updated', syncUser)
})

onBeforeUnmount(() => {
  window.removeEventListener('user-updated', syncUser)
})

const detailTarget = computed(() =>
  lastDetailUid.value ? `/detail/${lastDetailUid.value}` : '/event'
)

const navItems = computed(() => [
  { key: 'dashboard', label: 'Event saat ini', icon: 'dashboard', to: '/' },
  { key: 'scan', label: 'Scan Barcode', icon: 'qr_code_scanner', to: '/scan' },
  { key: 'detail', label: 'Detail Ticket', icon: 'confirmation_number', to: detailTarget.value },
  { key: 'profile', label: 'Profil', icon: 'person', to: '/profile' }
])

const goBack = () => {
  if (props.showBack) {
    emit('back')
  } else {
    router.back()
  }
}
</script>

<template>
  <div class="min-h-screen bg-surface flex flex-col">
    <!-- Desktop shell header -->
    <header class="hidden lg:block w-full border-b border-outline-variant bg-surface-container-low">
      <div class="max-w-6xl mx-auto px-gutter-xl py-gutter-lg flex items-center justify-between gap-6">
        <RouterLink to="/" class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-surface-container-high border border-outline-variant overflow-hidden shrink-0 flex items-center justify-center">
            <img v-if="userAvatar" :src="userAvatar" alt="Avatar" class="w-full h-full object-cover" />
            <span v-else class="material-symbols-outlined text-on-surface-variant">person</span>
          </div>
          <div>
            <p class="font-title text-title-md text-on-surface">{{ userName }}</p>
            <p class="font-body text-body-sm text-on-surface-variant">{{ userRoleLabel }}</p>
          </div>
        </RouterLink>

        <nav aria-label="Navigasi utama" class="flex items-center gap-2">
          <RouterLink
            v-for="item in navItems"
            :key="item.key"
            :to="item.to"
            class="inline-flex items-center gap-2 rounded-md px-4 py-2 font-label text-label-lg transition-colors duration-state-change ease-state-change"
            :class="props.active === item.key
              ? 'bg-surface-container-high text-primary'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </RouterLink>
        </nav>

        <button
          type="button"
          aria-label="Keluar akun"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          @click="emit('logout')"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
        </button>
      </div>
    </header>

    <!-- Mobile contextual header -->
    <header v-if="!props.bare" class="lg:hidden px-gutter-lg pt-gutter-lg pb-gutter-md flex items-center justify-between gap-3 border-b border-outline-variant">
      <template v-if="props.title">
        <button
          type="button"
          aria-label="Kembali"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          @click="goBack"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
        </button>
        <h1 class="font-headline text-title-lg text-on-surface text-center">{{ props.title }}</h1>
      </template>

      <template v-else>
        <RouterLink to="/profile" class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-full bg-surface-container-high border border-outline-variant overflow-hidden shrink-0 flex items-center justify-center">
            <img v-if="userAvatar" :src="userAvatar" alt="Avatar" class="w-full h-full object-cover" />
            <span v-else class="material-symbols-outlined text-on-surface-variant">person</span>
          </div>
          <div class="min-w-0">
            <p class="font-title text-title-md text-on-surface truncate">{{ userName }}</p>
            <p class="font-body text-body-sm text-on-surface-variant truncate">{{ userRoleLabel }}</p>
          </div>
        </RouterLink>
      </template>

      <slot name="mobileRight">
        <div v-if="props.hideMobileLogout" class="w-10 h-10 shrink-0" aria-hidden="true" />
        <button
          v-else
          type="button"
          aria-label="Keluar akun"
          class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          @click="emit('logout')"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
        </button>
      </slot>
    </header>

    <div class="flex-1 w-full flex flex-col">
      <slot />
    </div>
  </div>
</template>
