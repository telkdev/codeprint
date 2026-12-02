import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TeamCard from './TeamCard.vue'

describe('TeamCard', () => {
  it('shows the team name and member count', () => {
    const wrapper = mount(TeamCard, { props: { name: 'Core', memberCount: 4 } })
    expect(wrapper.find('h3').text()).toBe('Core')
    expect(wrapper.find('p').text()).toBe('4 members')
  })

  it('emits rename with the new name when saved', async () => {
    const wrapper = mount(TeamCard, { props: { name: 'Core', memberCount: 4 } })
    await wrapper.find('button').trigger('click')
    await wrapper.find('input').setValue('  Platform ')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('rename')).toEqual([['Platform']])
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('closes the form without emitting on cancel', async () => {
    const wrapper = mount(TeamCard, { props: { name: 'Core', memberCount: 1 } })
    await wrapper.find('button').trigger('click')
    await wrapper.find('input').setValue('Platform')
    await wrapper.find('button[type="button"]').trigger('click')
    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(wrapper.find('h3').text()).toBe('Core')
  })
})
