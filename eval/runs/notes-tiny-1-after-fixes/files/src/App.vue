<script setup lang="ts">
import { computed, ref } from 'vue'
import NoteEditor from './components/NoteEditor.vue'
import NoteList from './components/NoteList.vue'
import TagFilter from './components/TagFilter.vue'
import type { Note } from './types'
import { newId } from './utils/id'
import { loadNotes, saveNotes } from './utils/storage'
import { collectTags } from './utils/tags'

const notes = ref<Note[]>(loadNotes())
const selectedTag = ref<string | null>(null)

const allTags = computed(() => collectTags(notes.value))
const visibleNotes = computed(() => {
  const tag = selectedTag.value
  if (tag === null) return notes.value
  return notes.value.filter((note) => note.tags.includes(tag))
})

function addNote(text: string, tags: string[]) {
  notes.value.unshift({ id: newId(), text, tags, updatedAt: Date.now() })
  saveNotes(notes.value)
}

function removeNote(id: string) {
  notes.value = notes.value.filter((note) => note.id !== id)
  saveNotes(notes.value)
  if (selectedTag.value !== null && !allTags.value.includes(selectedTag.value)) {
    selectedTag.value = null
  }
}
</script>

<template>
  <main>
    <NoteEditor @add="addNote" />
    <TagFilter v-model="selectedTag" :tags="allTags" />
    <NoteList :notes="visibleNotes" @remove="removeNote" />
  </main>
</template>
