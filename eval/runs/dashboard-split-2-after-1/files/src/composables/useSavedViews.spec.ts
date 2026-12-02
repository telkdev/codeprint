import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useFiltersStore } from '@/stores/filters'
import { useSavedViews } from './useSavedViews'

describe('useSavedViews', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('saves the current filters under a name', () => {
    const store = useFiltersStore()
    store.setRange('30d')
    store.setTeamId('t2')
    const { views, save } = useSavedViews()
    save('Monthly growth')
    expect(views.value[0]).toMatchObject({ name: 'Monthly growth', filters: { range: '30d', teamId: 't2' } })
  })

  it('applies a saved view to the filters', () => {
    const store = useFiltersStore()
    const { views, save, apply } = useSavedViews()
    save('Monthly growth', { range: '30d', teamId: 't2' })
    apply(views.value[0].id)
    expect(store.filters).toEqual({ range: '30d', teamId: 't2' })
  })

  it('keeps views between sessions and removes them', () => {
    const first = useSavedViews()
    first.save('Weekly core', { range: '7d', teamId: 't1' })
    const second = useSavedViews()
    expect(second.views.value).toHaveLength(1)
    second.remove(second.views.value[0].id)
    expect(useSavedViews().views.value).toHaveLength(0)
  })
})
