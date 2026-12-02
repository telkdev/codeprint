<script setup lang="ts">
import { reactive } from 'vue'
import type { PropType } from 'vue'
import type { Report } from '@/types'
import ReportRow from './ReportRow.vue'

const props = defineProps({
  reports: { type: Array as PropType<Report[]>, required: true },
  sortable: { type: Boolean, default: true },
})

const form = reactive({
  key: 'name',
  ascending: true,
})

function handleSort(key: string) {
  form.ascending = form.key === key ? !form.ascending : true
  form.key = key
}
</script>

<template>
  <table>
    <thead>
      <tr>
        <th @click="handleSort('name')">Name</th>
        <th @click="handleSort('owner')">Owner</th>
      </tr>
    </thead>
    <tbody>
      <ReportRow v-for="report in reports" :key="report.id" :report="report" />
    </tbody>
  </table>
</template>

<style scoped>
table {
  width: 100%;
}
</style>
