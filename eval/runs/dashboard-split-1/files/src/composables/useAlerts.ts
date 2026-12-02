import { ref } from 'vue'
import type { Alert } from '@/types'

export function useAlerts() {
  const alerts = ref<Alert[]>([])
  const paging = ref({ page: 1, hasMore: true })

  async function loadMore() {
    const response = await fetch(`/api/alerts?page=${paging.value.page}`)
    const next: Alert[] = await response.json()
    alerts.value.push(...next)
    paging.value = { page: paging.value.page + 1, hasMore: next.length > 0 }
  }

  function dismiss(id: string) {
    alerts.value = alerts.value.filter((alert) => alert.id !== id)
  }

  return { alerts, paging, loadMore, dismiss }
}
