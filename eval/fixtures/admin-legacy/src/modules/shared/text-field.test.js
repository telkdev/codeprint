import { shallowMount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import TextField from './text-field.vue'

test('emits the typed value', () => {
  const wrapper = shallowMount(TextField, { props: { label: 'Name' } })
  wrapper.find('input').setValue('Ada')
  expect(wrapper.emitted('update:modelValue')).toEqual([['Ada']])
})
