<script setup lang="ts">
import type { Metric } from '@/types'
import TrendBadge from './TrendBadge.vue'

interface Props {
  metric: Metric
}

const props = defineProps<Props>()
</script>

<template>
  <section class="metric">
    <h3>{{ metric.label }}</h3>
    <strong>{{ metric.value }}</strong>
    <TrendBadge :change="metric.change" />
  </section>
</template>

<style scoped>
.metric {
  padding: 16px;
}
</style>
