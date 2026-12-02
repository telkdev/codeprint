import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TeamCard from './TeamCard.vue'

describe('TeamCard', () => {
  it('emits rename with the new name when saved', async () => {
    const wrapper = mount(TeamCard, { props: { team: { id: 't1', name: 'Core' }, memberCount: 4 } })
    await wrapper.find('button').trigger('click')
    await wrapper.find('input').setValue('Platform')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('rename')).toEqual([['Platform']])
  })
})
