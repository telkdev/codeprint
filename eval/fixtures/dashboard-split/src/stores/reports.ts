import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Report } from '@/types'

export const useReportsStore = defineStore('reports', () => {
  const items = ref<Report[]>([])
  const openId = ref<string | null>(null)

  function open(id: string) {
    openId.value = id
  }

  return { items, openId, open }
})
