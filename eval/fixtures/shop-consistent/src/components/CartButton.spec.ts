import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CartButton from './CartButton.vue'

describe('CartButton', () => {
  it('hides the count when the cart is empty', async () => {
    const wrapper = mount(CartButton, { props: { count: 0 } })
    expect(wrapper.find('.count').exists()).toBe(false)
  })
})
