import type { Note } from '../types'

const KEY = 'notes'

export function loadNotes(): Note[] {
  return JSON.parse(localStorage.getItem(KEY) ?? '[]')
}

export function saveNotes(notes: Note[]) {
  localStorage.setItem(KEY, JSON.stringify(notes))
}
