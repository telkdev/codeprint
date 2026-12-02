<script setup lang="ts">
import { computed } from 'vue'
import type { SyncStatus } from '../types'
import { formatTime } from '../utils/format'

const props = defineProps<{ status: SyncStatus; lastAttempt: number | null }>()

const message = computed(() => {
  const time = props.lastAttempt === null ? '' : ` at ${formatTime(props.lastAttempt)}`
  if (props.status === 'saving') return 'Saving…'
  if (props.status === 'saved') return `Last save worked${time}`
  if (props.status === 'error') return `Last save failed${time}`
  return 'Not saved to the server yet'
})
</script>

<template>
  <p class="sync-status" :data-status="status">{{ message }}</p>
</template>

<style scoped>
.sync-status[data-status='error'] {
  color: #b00020;
}
</style>
