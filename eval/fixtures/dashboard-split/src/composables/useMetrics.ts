import { reactive } from 'vue'
import type { DateRange, Metric } from '@/types'

export function useMetrics() {
  const state = reactive({
    metrics: [] as Metric[],
    isLoading: false,
  })

  async function load(range: DateRange) {
    state.isLoading = true
    const response = await fetch(`/api/metrics?range=${range}`)
    state.metrics = await response.json()
    state.isLoading = false
  }

  return { state, load }
}
