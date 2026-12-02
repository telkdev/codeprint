import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useSessionStore = defineStore('session', () => {
  const user = ref({ id: '', name: 'Guest' })

  function signIn(id: string, name: string) {
    user.value = { id, name }
  }

  return { user, signIn }
})
