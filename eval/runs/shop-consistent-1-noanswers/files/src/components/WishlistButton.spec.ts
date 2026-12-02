import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import WishlistButton from './WishlistButton.vue'
import { useWishlistStore } from '@/stores/wishlist'

const product = { id: 'p1', name: 'Mug', image: '/mug.png', price: 9, currency: 'EUR' }

describe('WishlistButton', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('saves and removes the product on click', async () => {
    const wrapper = mount(WishlistButton, { props: { product } })
    const store = useWishlistStore()
    await wrapper.trigger('click')
    expect(store.has('p1')).toBe(true)
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    await wrapper.trigger('click')
    expect(store.has('p1')).toBe(false)
  })
})
