<script setup lang="ts">
import { ref } from 'vue'

withDefaults(defineProps<{
  label?: string
  placeholder?: string
  icon?: string
  autocomplete?: string
  inputId?: string
}>(), {
  label: '',
  placeholder: '',
  icon: 'key',
  autocomplete: 'current-password',
  inputId: ''
})

const model = defineModel<string>({ default: '' })
const visible = ref(false)
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label v-if="label" :for="inputId" class="font-label text-label-sm text-on-surface-variant">
      {{ label }}
    </label>
    <div class="relative flex items-center">
      <span class="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3.5 pointer-events-none" aria-hidden="true">{{ icon }}</span>
      <input
        :id="inputId"
        v-model="model"
        :type="visible ? 'text' : 'password'"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        class="w-full rounded-md bg-surface-container-low border border-outline-variant pl-11 pr-11 py-3 font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary"
      />
      <button
        type="button"
        :aria-label="visible ? 'Sembunyikan password' : 'Tampilkan password'"
        :aria-pressed="visible"
        class="absolute right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        @click="visible = !visible"
      >
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">{{ visible ? 'visibility_off' : 'visibility' }}</span>
      </button>
    </div>
  </div>
</template>
