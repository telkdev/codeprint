import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CartLine, Product } from '@/types'

export const useCartStore = defineStore('cart', () => {
  const lines = ref<CartLine[]>([])
  const totals = ref({ items: 0, amount: 0 })
  const isEmpty = computed(() => lines.value.length === 0)

  function recalculate() {
    totals.value = {
      items: lines.value.reduce((sum, line) => sum + line.quantity, 0),
      amount: lines.value.reduce((sum, line) => sum + line.price * line.quantity, 0),
    }
  }

  function add(product: Product) {
    const line = lines.value.find((l) => l.productId === product.id)
    if (line) line.quantity += 1
    else lines.value.push({ productId: product.id, name: product.name, price: product.price, quantity: 1 })
    recalculate()
  }

  function setQuantity(productId: string, quantity: number) {
    const line = lines.value.find((l) => l.productId === productId)
    if (line) line.quantity = quantity
    recalculate()
  }

  function remove(productId: string) {
    lines.value = lines.value.filter((l) => l.productId !== productId)
    recalculate()
  }

  return { lines, totals, isEmpty, add, setQuantity, remove }
})
