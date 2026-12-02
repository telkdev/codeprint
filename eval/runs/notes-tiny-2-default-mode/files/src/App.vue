<script setup lang="ts">
import { ref } from 'vue'
import NoteEditor from './components/NoteEditor.vue'
import NoteList from './components/NoteList.vue'
import SyncStatus from './components/SyncStatus.vue'
import { useNoteSync } from './composables/useNoteSync'
import type { Note } from './types'
import { newId } from './utils/id'
import { loadNotes, saveNotes } from './utils/storage'

const notes = ref<Note[]>(loadNotes())
const { status, lastAttempt, sync } = useNoteSync()

function addNote(text: string) {
  notes.value.unshift({ id: newId(), text, updatedAt: Date.now() })
  saveNotes(notes.value)
  sync(notes.value)
}

function removeNote(id: string) {
  notes.value = notes.value.filter((note) => note.id !== id)
  saveNotes(notes.value)
  sync(notes.value)
}
</script>

<template>
  <main>
    <SyncStatus :status="status" :last-attempt="lastAttempt" />
    <NoteEditor @add="addNote" />
    <NoteList :notes="notes" @remove="removeNote" />
  </main>
</template>
