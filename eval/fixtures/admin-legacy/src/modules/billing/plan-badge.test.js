import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import PlanBadge from './plan-badge.vue'

test('shows the plan in capitals', () => {
  const wrapper = shallowMount(PlanBadge, { props: { plan: 'pro' } })
  expect(wrapper.text()).toBe('PRO')
})
