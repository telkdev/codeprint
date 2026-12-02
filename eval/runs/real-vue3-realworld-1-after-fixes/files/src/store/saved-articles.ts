import { defineStore } from 'pinia'
import Storage from 'src/utils/storage'

export const savedArticlesStorage = new Storage<string[]>('saved-articles')

export const useSavedArticlesStore = defineStore('saved-articles', {
  state: () => ({
    slugs: savedArticlesStorage.get() ?? [] as string[],
  }),
  getters: {
    count: state => state.slugs.length,
    isSaved: state => (slug: string): boolean => state.slugs.includes(slug),
  },
  actions: {
    toggleSaved(slug: string) {
      this.slugs = this.isSaved(slug)
        ? this.slugs.filter(s => s !== slug)
        : [...this.slugs, slug]
      savedArticlesStorage.set(this.slugs)
    },
  },
})
