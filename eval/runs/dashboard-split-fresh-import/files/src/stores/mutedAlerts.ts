import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useMutedAlertsStore = defineStore('mutedAlerts', () => {
  const mutedIds = ref<string[]>([])

  function isMuted(id: string) {
    return mutedIds.value.includes(id)
  }

  function mute(id: string) {
    if (!isMuted(id)) {
      mutedIds.value.push(id)
    }
  }

  function unmute(id: string) {
    mutedIds.value = mutedIds.value.filter((mutedId) => mutedId !== id)
  }

  function toggle(id: string) {
    if (isMuted(id)) {
      unmute(id)
    } else {
      mute(id)
    }
  }

  return { mutedIds, isMuted, mute, unmute, toggle }
})
