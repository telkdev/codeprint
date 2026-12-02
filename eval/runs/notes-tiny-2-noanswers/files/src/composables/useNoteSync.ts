import { ref } from 'vue'
import type { Note } from '../types'
import { pushNotes } from '../utils/sync'

export type SyncStatus = 'idle' | 'syncing' | 'saved' | 'failed'

export function useNoteSync() {
  const status = ref<SyncStatus>('idle')
  const error = ref<Error | null>(null)

  async function sync(notes: Note[]) {
    status.value = 'syncing'
    error.value = null
    try {
      await pushNotes(notes)
      status.value = 'saved'
    } catch (e) {
      error.value = e instanceof Error ? e : new Error(String(e))
      status.value = 'failed'
    }
  }

  return { status, error, sync }
}
