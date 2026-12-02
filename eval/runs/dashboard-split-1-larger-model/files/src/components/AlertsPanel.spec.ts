import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AlertsPanel from './AlertsPanel.vue'

const alerts = [
  { id: 'a1', message: 'Disk almost full' },
  { id: 'a2', message: 'Export failed' },
]

function stubFetch(pages: unknown[][]) {
  const fetchMock = vi.fn()
  for (const page of pages) {
    fetchMock.mockResolvedValueOnce({ json: async () => page })
  }
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('AlertsPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the current alerts', async () => {
    stubFetch([alerts])
    const wrapper = mount(AlertsPanel)
    await flushPromises()
    expect(wrapper.findAll('[role="alert"]').map((alert) => alert.text())).toEqual([
      'Disk almost full Dismiss',
      'Export failed Dismiss',
    ])
  })

  it('removes an alert when it is dismissed', async () => {
    stubFetch([alerts])
    const wrapper = mount(AlertsPanel)
    await flushPromises()
    await wrapper.find('[role="alert"] button').trigger('click')
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('Disk almost full')
  })

  it('shows an empty state when there are no alerts', async () => {
    stubFetch([[]])
    const wrapper = mount(AlertsPanel)
    await flushPromises()
    expect(wrapper.find('.empty').text()).toBe('No current alerts.')
  })
})
