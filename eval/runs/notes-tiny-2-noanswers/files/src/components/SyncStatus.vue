<script setup lang="ts">
import type { SyncStatus } from '../composables/useNoteSync'

defineProps<{ status: SyncStatus; error: Error | null }>()
</script>

<template>
  <p class="sync" :data-status="status">
    <template v-if="status === 'syncing'">Saving…</template>
    <template v-else-if="status === 'saved'">Last save worked</template>
    <template v-else-if="status === 'failed'">Last save failed: {{ error?.message }}</template>
    <template v-else>Not saved to the server yet</template>
  </p>
</template>

<style scoped>
.sync[data-status='failed'] {
  color: #b00020;
}
</style>
