import type { Note } from '../types'

const KEY = 'notes'

export function loadNotes(): Note[] {
  const notes: Note[] = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  return notes.map((note) => ({ ...note, tags: note.tags ?? [] }))
}

export function saveNotes(notes: Note[]) {
  localStorage.setItem(KEY, JSON.stringify(notes))
}
