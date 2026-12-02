import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TeamFilter from './TeamFilter.vue'

describe('TeamFilter', () => {
  it('highlights the selected team', async () => {
    const teams = [{ id: 't1', name: 'Core' }, { id: 't2', name: 'Growth' }]
    const wrapper = mount(TeamFilter, { props: { teams, selected: 't2' } })
    expect(wrapper.find('.active').text()).toBe('Growth')
  })
})
