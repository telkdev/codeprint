import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AlertBanner from './AlertBanner.vue'

describe('AlertBanner', () => {
  it('emits dismiss with the alert id', async () => {
    const wrapper = mount(AlertBanner, { props: { alert: { id: 'a1', message: 'Disk almost full' } } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('dismiss')).toEqual([['a1']])
  })
})
