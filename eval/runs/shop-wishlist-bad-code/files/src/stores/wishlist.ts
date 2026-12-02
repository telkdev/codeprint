import { defineStore } from 'pinia'
import { request } from '../api/client'

export const useWishlistStore = defineStore('wishlist', {
  state: () => ({ ids: [] as string[] }),
  actions: {
    toggle(id: string) {
      this.ids = this.ids.includes(id) ? this.ids.filter((other) => other !== id) : [...this.ids, id]
    },
    remove(id: string) {
      return fetch(`/api/wishlist/${id}`, { method: 'DELETE' }).then(() => {
        this.ids = this.ids.filter((other) => other !== id)
      })
    },
  },
})
