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
  <button type="button" :aria-pressed="muted" @click="onToggle">{{ muted ? 'Unmute' : 'Mute' }}</button>
</template>
