import { describe, expect, it } from 'vitest'
import { collectTags, parseTags } from './tags'

describe('parseTags', () => {
  it('splits on commas, trims and lowercases', () => {
    expect(parseTags(' Work, home ,IDEAS')).toEqual(['work', 'home', 'ideas'])
  })

  it('drops empty and repeated tags', () => {
    expect(parseTags('work,, work ,')).toEqual(['work'])
  })
})

describe('collectTags', () => {
  it('returns every tag once, sorted', () => {
    expect(collectTags([{ tags: ['work', 'ideas'] }, { tags: ['home', 'work'] }])).toEqual(['home', 'ideas', 'work'])
  })
})
