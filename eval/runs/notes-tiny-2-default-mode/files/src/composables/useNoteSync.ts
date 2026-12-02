import { ref } from 'vue'
import type { Note, SyncStatus } from '../types'
import { pushNotes } from '../utils/sync'

export function useNoteSync() {
  const status = ref<SyncStatus>('idle')
  const lastAttempt = ref<number | null>(null)

  async function sync(notes: Note[]) {
    status.value = 'saving'
    lastAttempt.value = Date.now()
    try {
      await pushNotes(notes)
      status.value = 'saved'
    } catch {
      status.value = 'error'
    }
  }

  return { status, lastAttempt, sync }
}
