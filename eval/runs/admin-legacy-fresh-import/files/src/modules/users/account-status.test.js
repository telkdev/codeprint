import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import AccountStatus from './account-status.vue'

test('shows Active when the account is active', () => {
  const wrapper = shallowMount(AccountStatus, { props: { modelValue: true } })
  expect(wrapper.find('.account-status__badge').text()).toBe('Active')
})

test('shows Inactive when the account is inactive', () => {
  const wrapper = shallowMount(AccountStatus, { props: { modelValue: false } })
  expect(wrapper.find('.account-status__badge').text()).toBe('Inactive')
})

test('emits the flipped value when the button is clicked', async () => {
  const wrapper = shallowMount(AccountStatus, { props: { modelValue: true } })
  await wrapper.find('button').trigger('click')
  expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
})
