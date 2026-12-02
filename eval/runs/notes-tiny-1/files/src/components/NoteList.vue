<script setup lang="ts">
import type { Note } from '../types'
import { formatTime } from '../utils/format'

defineProps<{ notes: Note[] }>()
const emit = defineEmits<{ remove: [id: string] }>()

function onRemove(id: string) {
  emit('remove', id)
}
</script>

<template>
  <ul class="notes">
    <li v-for="note in notes" :key="note.id">
      <p>{{ note.text }}</p>
      <span v-for="tag in note.tags" :key="tag" class="tag">#{{ tag }}</span>
      <time>{{ formatTime(note.updatedAt) }}</time>
      <button type="button" @click="onRemove(note.id)">Delete</button>
    </li>
  </ul>
</template>

<style scoped>
.notes {
  padding: 0;
  list-style: none;
}
.tag {
  margin-right: 6px;
  font-size: 0.85em;
}
</style>
