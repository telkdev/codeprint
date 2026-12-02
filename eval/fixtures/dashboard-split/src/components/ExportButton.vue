<script setup lang="ts">
import { ref } from 'vue'
import { useReportExport } from '@/composables/useReportExport'

const props = defineProps({
  format: { type: String, default: 'csv' },
})

const isExporting = ref(false)

async function handleExport() {
  isExporting.value = true
  await useReportExport().download(props.format)
  isExporting.value = false
}
</script>

<template>
  <button type="button" :disabled="isExporting" @click="handleExport">Export {{ format }}</button>
</template>
