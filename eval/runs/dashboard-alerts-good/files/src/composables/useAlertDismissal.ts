import { ref } from 'vue'
import type { Alert } from '@/types'

export function useAlertDismissal() {
  const alerts = ref<Alert[]>([])

  async function load() {
    const response = await fetch('/api/alerts')
    alerts.value = await response.json()
  }

  async function dismiss(id: string) {
    await fetch(`/api/alerts/${id}`, { method: 'DELETE' })
    alerts.value = alerts.value.filter((alert) => alert.id !== id)
  }

  return { alerts, load, dismiss }
}
