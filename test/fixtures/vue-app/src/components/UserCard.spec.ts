import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UserCard from './UserCard.vue'

describe('UserCard', () => {
  it('emits select with the user id', async () => {
    const wrapper = mount(UserCard, { props: { user: { id: 'u1', name: 'Ada' } } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('select')).toEqual([['u1']])
  })
})
