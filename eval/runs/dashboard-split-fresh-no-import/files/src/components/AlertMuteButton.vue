<script setup lang="ts">
import { computed } from 'vue'
import { useMutedAlertsStore } from '@/stores/mutedAlerts'

interface Props {
  alertId: string
}

const props = defineProps<Props>()

const mutedAlerts = useMutedAlertsStore()

const isMuted = computed(() => mutedAlerts.isMuted(props.alertId))

function onToggle() {
  mutedAlerts.toggle(props.alertId)
}
</script>

<template>
  <button type="button" class="mute-button" :aria-pressed="isMuted" @click="onToggle">
    {{ isMuted ? 'Unmute' : 'Mute' }}
  </button>
</template>

<style scoped>
.mute-button {
  padding: 4px 8px;
}
</style>
