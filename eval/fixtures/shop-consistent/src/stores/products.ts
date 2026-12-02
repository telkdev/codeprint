import { ref } from 'vue'
import { defineStore } from 'pinia'
import { listProducts } from '@/api/client'
import type { Product } from '@/types'

export const useProductsStore = defineStore('products', () => {
  const items = ref<Product[]>([])
  const isLoading = ref(false)

  async function search(query: string) {
    isLoading.value = true
    try {
      items.value = await listProducts(query)
    } finally {
      isLoading.value = false
    }
  }

  return { items, isLoading, search }
})
