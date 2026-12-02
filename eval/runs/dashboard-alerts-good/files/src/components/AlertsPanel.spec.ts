import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AlertsPanel from './AlertsPanel.vue'

describe('AlertsPanel', () => {
  it('shows no more alerts than the limit', () => {
    const alerts = [1, 2, 3].map((n) => ({ id: `a${n}`, message: `Alert ${n}` }))
    const wrapper = mount(AlertsPanel, { props: { alerts, limit: 2 } })
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(2)
  })
})
