<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/api/api'
import AppShell from '@/components/AppShell.vue'
import EventCard from '@/components/EventCard.vue'
import { useLogout } from '@/composables/useLogout'

const router = useRouter()
const { handleLogout } = useLogout()

const events = ref<any[]>([])

const fetchEvents = async () => {
  try {
    const response = await api.get('/listEvent')
    const result = response.data
    if (result.success && result.data) {
      events.value = result.data.map((eV: any) => ({
        id: eV.id,
        name: eV.event,
        uid: eV.uid,
        sold: eV.tiket_terjual.toString(),
        verified: eV.tiket_terverifikasi.toString(),
        image: eV.cover ? `${import.meta.env.VITE_APP_URL}/storage/cover/${eV.cover}` : 'https://go-tik.com/storage/cover/_1773939956_IMG_9883.jpeg'
      }))
    }
  } catch (error) {
    console.error('Failed to fetch events:', error)
  }
}

onMounted(() => {
  fetchEvents()
})
</script>

<template>
  <AppShell active="dashboard" title="Event Kamu" @logout="handleLogout">
    <main class="flex-1 w-full max-w-6xl mx-auto px-gutter-lg lg:px-gutter-xl py-gutter-xl">
      <h1 class="hidden lg:block font-headline text-headline-md text-on-surface mb-6">Event Kamu</h1>

      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        <EventCard
          v-for="event in events"
          :key="event.id"
          :event="event"
          @open="router.push(`/list/${event.uid}`)"
        />
      </section>

      <div v-if="events.length === 0" class="w-full rounded-lg bg-surface-container-low border border-outline-variant p-8 text-center">
        <span class="material-symbols-outlined text-[40px] text-on-surface-variant" aria-hidden="true">event_busy</span>
        <p class="font-body text-body-md text-on-surface-variant mt-2">Belum ada event</p>
      </div>
    </main>
  </AppShell>
</template>
