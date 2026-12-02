import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useSessionStore = defineStore('session', () => {
  const name = ref('')
  const preferences = ref({ compact: false, team: '' })

  function setTeam(team: string) {
    preferences.value.team = team
  }

  return { name, preferences, setTeam }
})
