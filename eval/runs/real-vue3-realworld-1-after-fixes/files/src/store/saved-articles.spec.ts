import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { savedArticlesStorage, useSavedArticlesStore } from './saved-articles'

describe('# Saved articles store', () => {
  beforeEach(() => {
    savedArticlesStorage.remove()
    setActivePinia(createPinia())
  })

  it('should start empty when nothing is saved in the browser', () => {
    const store = useSavedArticlesStore()

    expect(store.slugs).toEqual([])
    expect(store.count).toBe(0)
  })

  it('should restore saved slugs from the browser', () => {
    savedArticlesStorage.set(['foo', 'bar'])
    const store = useSavedArticlesStore()

    expect(store.count).toBe(2)
    expect(store.isSaved('foo')).toBe(true)
  })

  it('should save and unsave an article and keep it in the browser', () => {
    const store = useSavedArticlesStore()

    store.toggleSaved('foo')

    expect(store.isSaved('foo')).toBe(true)
    expect(savedArticlesStorage.get()).toEqual(['foo'])

    store.toggleSaved('foo')

    expect(store.isSaved('foo')).toBe(false)
    expect(savedArticlesStorage.get()).toEqual([])
  })
})
