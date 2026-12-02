import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import UserStatus from './user-status.vue'

test('shows the active badge and a deactivate button', () => {
  const wrapper = shallowMount(UserStatus, { props: { modelValue: true } })
  expect(wrapper.find('.user-status__badge').text()).toBe('Active')
  expect(wrapper.find('button').text()).toBe('Deactivate')
})

test('shows the inactive badge and an activate button', () => {
  const wrapper = shallowMount(UserStatus, { props: { modelValue: false } })
  expect(wrapper.find('.user-status__badge').text()).toBe('Inactive')
  expect(wrapper.find('button').text()).toBe('Activate')
})

test('emits the flipped value on click', async () => {
  const wrapper = shallowMount(UserStatus, { props: { modelValue: false } })
  await wrapper.find('button').trigger('click')
  expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
})
