import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TrendBadge from './TrendBadge.vue'

describe('TrendBadge', () => {
  it('marks a negative change as down', async () => {
    const wrapper = mount(TrendBadge, { props: { change: -3 } })
    expect(wrapper.classes()).toContain('down')
  })
})
