import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TeamCard from './TeamCard.vue'

const team = { id: 't1', name: 'Core' }

describe('TeamCard', () => {
  it('shows the team name and member count', () => {
    const wrapper = mount(TeamCard, { props: { team, memberCount: 3 } })
    expect(wrapper.find('.name').text()).toBe('Core')
    expect(wrapper.find('.members').text()).toBe('3 members')
  })

  it('emits the new name when saved', async () => {
    const wrapper = mount(TeamCard, { props: { team, memberCount: 3 } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.find('input').element.value).toBe('Core')
    await wrapper.find('input').setValue('  Platform ')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('rename')).toEqual([['Platform']])
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('closes the form without emitting on cancel', async () => {
    const wrapper = mount(TeamCard, { props: { team, memberCount: 1 } })
    await wrapper.find('button').trigger('click')
    await wrapper.find('input').setValue('Other')
    await wrapper.findAll('button').find((b) => b.text() === 'Cancel')!.trigger('click')
    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(wrapper.find('.name').text()).toBe('Core')
  })

  it('shows an error next to the field when the name is empty', async () => {
    const wrapper = mount(TeamCard, { props: { team, memberCount: 1 } })
    await wrapper.find('button').trigger('click')
    await wrapper.find('input').setValue('   ')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('rename')).toBeUndefined()
    expect(wrapper.find('.error').text()).toBe('Name cannot be empty.')
  })
})
