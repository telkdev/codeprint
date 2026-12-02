<script setup lang="ts">
import { computed } from 'vue'
import { useMutedAlertsStore } from '@/stores/mutedAlerts'

interface Props {
  alertId: string
}

const props = defineProps<Props>()

const mutedAlerts = useMutedAlertsStore()

const muted = computed(() => mutedAlerts.isMuted(props.alertId))

function onToggle() {
  mutedAlerts.toggle(props.alertId)
}
</script>

<template>
  <button type="button" class="mute-toggle" :aria-pressed="muted" @click="onToggle">
    {{ muted ? 'Unmute' : 'Mute' }}
  </button>
</template>

<style scoped>
.mute-toggle {
  padding: 4px 8px;
}
</style>
