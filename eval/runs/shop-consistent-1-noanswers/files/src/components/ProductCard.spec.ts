import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import ProductCard from './ProductCard.vue'

describe('ProductCard', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('emits select with the product id', async () => {
    const product = { id: 'p1', name: 'Mug', image: '/mug.png', price: 9, currency: 'EUR' }
    const wrapper = mount(ProductCard, { props: { product } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('select')).toEqual([['p1']])
  })
})
