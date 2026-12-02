import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { DateRange } from '@/types'

export const useFiltersStore = defineStore('filters', () => {
  const range = ref<DateRange>('7d')

  function setRange(next: DateRange) {
    range.value = next
  }

  return { range, setRange }
})
