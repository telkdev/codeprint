import { reactive } from 'vue'
import { defineStore } from 'pinia'
import type { DateRange, ViewFilters } from '@/types'

export const useFiltersStore = defineStore('filters', () => {
  const filters = reactive<ViewFilters>({ range: '7d', teamId: '' })

  function setRange(next: DateRange) {
    filters.range = next
  }

  function setTeamId(next: string) {
    filters.teamId = next
  }

  function capture(): ViewFilters {
    return { ...filters }
  }

  function restore(next: ViewFilters) {
    Object.assign(filters, next)
  }

  return { filters, setRange, setTeamId, capture, restore }
})
