<script setup lang="ts">
import type { Metric } from '@/types'
import MetricCard from './MetricCard.vue'

interface Props {
  metrics: Metric[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  refresh: []
}>()

function onRefresh() {
  emit('refresh')
}
</script>

<template>
  <div class="grid">
    <MetricCard v-for="metric in metrics" :key="metric.id" :metric="metric" />
    <button type="button" @click="onRefresh">Refresh</button>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 12px;
}
</style>
