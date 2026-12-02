import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useProductsStore } from '@/stores/products'

export function useProductSearch() {
  const store = useProductsStore()
  const { items, isLoading } = storeToRefs(store)
  const query = ref('')

  watch(query, async (value) => {
    await store.search(value)
  })

  return { query, items, isLoading }
}
