import type { Note } from '../types'

export async function pushNotes(notes: Note[]) {
  const res = await fetch('/api/notes', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(notes),
  })
  if (!res.ok) throw new Error(`Sync failed: ${res.status}`)
}
