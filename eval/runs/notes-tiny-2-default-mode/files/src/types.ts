export interface Note {
  id: string
  text: string
  updatedAt: number
}

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error'
