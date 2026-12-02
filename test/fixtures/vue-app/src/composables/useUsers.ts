import { ref } from 'vue'
import type { User } from '@/types'

export function useUsers() {
  const users = ref<User[]>([])
  const filters = ref({ query: '' })

  async function load() {
    const res = await fetch('/api/users')
    users.value = await res.json()
  }

  return { users, filters, load }
}
