import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Product } from '@/types'

const STORAGE_KEY = 'wishlist'

function load(): Product[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export const useWishlistStore = defineStore('wishlist', () => {
  const items = ref<Product[]>(load())
  const isEmpty = computed(() => items.value.length === 0)

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))
  }

  function has(productId: string) {
    return items.value.some((p) => p.id === productId)
  }

  function toggle(product: Product) {
    if (has(product.id)) items.value = items.value.filter((p) => p.id !== product.id)
    else items.value.push(product)
    persist()
  }

  return { items, isEmpty, has, toggle }
})
