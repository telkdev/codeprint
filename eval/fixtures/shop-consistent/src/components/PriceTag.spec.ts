import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PriceTag from './PriceTag.vue'

describe('PriceTag', () => {
  it('formats the amount in the given currency', async () => {
    const wrapper = mount(PriceTag, { props: { amount: 12.5, currency: 'EUR' } })
    expect(wrapper.text()).toBe('€12.50')
  })
})
