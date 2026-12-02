<script setup lang="ts">
import type { PropType } from 'vue'
import type { Report } from '@/types'
import { useReportsStore } from '@/stores/reports'

const props = defineProps({
  report: { type: Object as PropType<Report>, required: true },
})

function handleOpen() {
  useReportsStore().open(props.report.id)
}
</script>

<template>
  <tr @click="handleOpen">
    <td>{{ report.name }}</td>
    <td>{{ report.owner }}</td>
  </tr>
</template>
