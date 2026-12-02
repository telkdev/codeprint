<script setup lang="ts">
import { onMounted } from 'vue'
import AlertBanner from '@/components/AlertBanner.vue'
import { useAlerts } from '@/composables/useAlerts'

const { alerts, dismiss, loadMore } = useAlerts()

function onDismiss(id: string) {
  dismiss(id)
}

onMounted(loadMore)
</script>

<template>
  <section class="alerts-panel" aria-label="Alerts">
    <p v-if="alerts.length === 0" class="empty">No alerts</p>
    <AlertBanner
      v-for="alert in alerts"
      :key="alert.id"
      :alert="alert"
      @dismiss="onDismiss"
    />
  </section>
</template>

<style scoped>
.alerts-panel {
  display: grid;
  gap: 8px;
}
</style>
