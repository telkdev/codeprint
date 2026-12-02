<script setup lang="ts">
import { onMounted } from 'vue'
import { useAlerts } from '@/composables/useAlerts'
import AlertBanner from './AlertBanner.vue'

const { alerts, paging, loadMore, dismiss } = useAlerts()

onMounted(loadMore)

function onDismiss(id: string) {
  dismiss(id)
}

function onLoadMore() {
  loadMore()
}
</script>

<template>
  <section class="alerts-panel" aria-label="Alerts">
    <h2>Alerts</h2>
    <p v-if="alerts.length === 0" class="empty">No current alerts.</p>
    <AlertBanner v-for="alert in alerts" :key="alert.id" :alert="alert" @dismiss="onDismiss" />
    <button v-if="paging.hasMore" type="button" @click="onLoadMore">Load more</button>
  </section>
</template>

<style scoped>
.alerts-panel {
  display: grid;
  gap: 8px;
}

.empty {
  color: var(--muted);
}
</style>
