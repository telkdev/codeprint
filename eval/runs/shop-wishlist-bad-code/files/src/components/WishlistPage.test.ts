import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import WishlistPage from './WishlistPage.vue'

test('lists the saved products', () => {
  const wrapper = shallowMount(WishlistPage, { props: { products: [{ id: 'p1', name: 'Mug' }] } })
  expect(wrapper.text()).toContain('Mug')
})
