import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import ToggleSwitch from './toggle-switch.vue'

test('flips the value on click', () => {
  const wrapper = shallowMount(ToggleSwitch, { props: { modelValue: false } })
  wrapper.trigger('click')
  expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
})
