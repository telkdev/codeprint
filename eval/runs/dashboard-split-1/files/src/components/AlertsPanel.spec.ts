import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AlertsPanel from './AlertsPanel.vue'

function mockAlerts(alerts: { id: string; message: string }[]) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: () => Promise.resolve(alerts) }))
}

describe('AlertsPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the current alerts', async () => {
    mockAlerts([
      { id: 'a1', message: 'Disk almost full' },
      { id: 'a2', message: 'Latency is high' },
    ])
    const wrapper = mount(AlertsPanel)
    await flushPromises()
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(2)
  })

  it('removes an alert when it is dismissed', async () => {
    mockAlerts([
      { id: 'a1', message: 'Disk almost full' },
      { id: 'a2', message: 'Latency is high' },
    ])
    const wrapper = mount(AlertsPanel)
    await flushPromises()
    await wrapper.find('button').trigger('click')
    const remaining = wrapper.findAll('[role="alert"]')
    expect(remaining).toHaveLength(1)
    expect(remaining[0].text()).toContain('Latency is high')
  })

  it('shows an empty message when there are no alerts', async () => {
    mockAlerts([])
    const wrapper = mount(AlertsPanel)
    await flushPromises()
    expect(wrapper.text()).toContain('No alerts')
  })
})
