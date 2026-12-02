import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useCartStore } from '@/stores/cart'

export function useCart() {
  const store = useCartStore()
  const { lines, totals } = storeToRefs(store)
  const drawer = ref({ open: false, lastOpenedAt: 0 })
  const count = computed(() => totals.value.items)

  function openDrawer() {
    drawer.value = { open: true, lastOpenedAt: Date.now() }
  }

  function closeDrawer() {
    drawer.value.open = false
  }

  return { lines, count, drawer, openDrawer, closeDrawer }
}
