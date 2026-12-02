import { shallowMount } from '@vue/test-utils'
import { createStore } from 'vuex'
import { expect, test, vi } from 'vitest'
import AuditLog from './audit-log.vue'

function mountWith(state) {
  const fetchEntries = vi.fn()
  const store = createStore({
    modules: {
      audit: {
        namespaced: true,
        state: () => ({ entries: [], loading: false, error: null, ...state }),
        getters: { recentEntries: (s) => s.entries },
        actions: { fetchEntries },
      },
    },
  })
  const wrapper = shallowMount(AuditLog, {
    props: { userId: 7 },
    global: { plugins: [store] },
  })
  return { wrapper, fetchEntries }
}

test('loads the entries for the given user', () => {
  const { fetchEntries } = mountWith({})
  expect(fetchEntries).toHaveBeenCalledWith(expect.anything(), 7)
})

test('lists the entries', () => {
  const { wrapper } = mountWith({ entries: [{ at: '2026-01-02', action: 'Signed in' }] })
  expect(wrapper.text()).toContain('Signed in')
})

test('shows a message and a retry button when loading fails', () => {
  const { wrapper } = mountWith({ error: new Error('boom') })
  expect(wrapper.text()).toContain('Could not load the audit log.')
  expect(wrapper.find('button').exists()).toBe(true)
})
