import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useMutedAlertsStore = defineStore('mutedAlerts', () => {
  const mutedIds = ref<string[]>([])

  function isMuted(id: string) {
    return mutedIds.value.includes(id)
  }

  function toggle(id: string) {
    mutedIds.value = isMuted(id) ? mutedIds.value.filter((mutedId) => mutedId !== id) : [...mutedIds.value, id]
  }

  return { mutedIds, isMuted, toggle }
})
