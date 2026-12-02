import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import AccountStatus from './account-status.vue'
import ToggleSwitch from '../shared/toggle-switch.vue'

test('shows Active when the account is active', () => {
  const wrapper = shallowMount(AccountStatus, { props: { modelValue: true } })
  expect(wrapper.find('.account-status__badge').text()).toBe('Active')
})

test('shows Inactive when the account is not active', () => {
  const wrapper = shallowMount(AccountStatus, { props: { modelValue: false } })
  expect(wrapper.find('.account-status__badge').text()).toBe('Inactive')
})

test('tells the parent the new value when the switch is clicked', () => {
  const wrapper = shallowMount(AccountStatus, { props: { modelValue: false } })
  wrapper.findComponent(ToggleSwitch).vm.$emit('update:modelValue', true)
  expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
})
