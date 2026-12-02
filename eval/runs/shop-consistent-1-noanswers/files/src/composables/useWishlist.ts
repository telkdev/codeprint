import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useWishlistStore } from '@/stores/wishlist'

export function useWishlist() {
  const store = useWishlistStore()
  const { items, isEmpty } = storeToRefs(store)
  const count = computed(() => items.value.length)

  return { items, isEmpty, count, has: store.has, toggle: store.toggle }
}
