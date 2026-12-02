import { ref } from 'vue'
import { useFiltersStore } from '@/stores/filters'
import type { SavedView, ViewFilters } from '@/types'

const STORAGE_KEY = 'saved-views'

function readStored(): SavedView[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw) : []
}

export function useSavedViews() {
  const filtersStore = useFiltersStore()
  const views = ref<SavedView[]>(readStored())
  const activeId = ref<string | null>(null)

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(views.value))
  }

  function save(name: string, filters: ViewFilters = filtersStore.capture()) {
    const view: SavedView = { id: crypto.randomUUID(), name, filters: { ...filters } }
    views.value.push(view)
    activeId.value = view.id
    persist()
  }

  function apply(id: string) {
    const view = views.value.find((item) => item.id === id)
    if (!view) return
    filtersStore.restore(view.filters)
    activeId.value = id
  }

  function remove(id: string) {
    views.value = views.value.filter((view) => view.id !== id)
    if (activeId.value === id) activeId.value = null
    persist()
  }

  return { views, activeId, save, apply, remove }
}
