import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SavedViewsMenu from './SavedViewsMenu.vue'

const views = [
  { id: 'v1', name: 'Weekly core', filters: { range: '7d' as const, teamId: 't1' } },
  { id: 'v2', name: 'Monthly growth', filters: { range: '30d' as const, teamId: 't2' } },
]

describe('SavedViewsMenu', () => {
  it('lists every saved view', () => {
    const wrapper = mount(SavedViewsMenu, { props: { views, activeId: null } })
    const names = wrapper.findAll('option:not([disabled])').map((option) => option.text())
    expect(names).toEqual(['Weekly core', 'Monthly growth'])
  })

  it('emits select with the chosen view id', async () => {
    const wrapper = mount(SavedViewsMenu, { props: { views, activeId: 'v1' } })
    await wrapper.find('select').setValue('v2')
    expect(wrapper.emitted('select')).toEqual([['v2']])
  })
})
