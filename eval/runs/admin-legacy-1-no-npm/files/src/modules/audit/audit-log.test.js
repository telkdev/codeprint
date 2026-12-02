import { shallowMount } from '@vue/test-utils'
import { expect, test, vi } from 'vitest'
import AuditLog from './audit-log.vue'

function mountLog(state) {
  const dispatch = vi.fn()
  const wrapper = shallowMount(AuditLog, {
    props: { userId: 7 },
    global: {
      mocks: {
        $store: { state: { audit: state }, dispatch },
      },
    },
  })
  return { wrapper, dispatch }
}

test('loads the entries of the given user', () => {
  const { dispatch } = mountLog({ entries: [], loading: false })
  expect(dispatch).toHaveBeenCalledWith('audit/fetchEntries', 7)
})

test('lists the actions of the user', () => {
  const { wrapper } = mountLog({
    entries: [{ id: 1, action: 'Changed role', createdAt: '2026-01-02' }],
    loading: false,
  })
  expect(wrapper.text()).toContain('Changed role')
})

test('says so when there are no actions', () => {
  const { wrapper } = mountLog({ entries: [], loading: false })
  expect(wrapper.text()).toContain('No recent actions')
})
