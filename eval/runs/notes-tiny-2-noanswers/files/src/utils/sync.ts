import type { Note } from '../types'

const SYNC_URL = import.meta.env.VITE_SYNC_URL ?? '/api/notes'

export async function pushNotes(notes: Note[]) {
  const res = await fetch(SYNC_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(notes),
  })
  if (!res.ok) throw new Error(`Sync failed: ${res.status}`)
}
