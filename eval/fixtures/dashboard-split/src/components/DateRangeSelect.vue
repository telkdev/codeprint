<script setup lang="ts">
import type { DateRange } from '@/types'

interface Props {
  range: DateRange
}

const props = defineProps<Props>()

const emit = defineEmits<{
  change: [range: DateRange]
}>()

function onChange(event: Event) {
  emit('change', (event.target as HTMLSelectElement).value as DateRange)
}
</script>

<template>
  <select :value="range" @change="onChange">
    <option value="7d">Last 7 days</option>
    <option value="30d">Last 30 days</option>
  </select>
</template>
