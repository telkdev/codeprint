<script setup lang="ts">
import { ref } from 'vue'
import { parseTags } from '../utils/tags'

const emit = defineEmits<{ add: [text: string, tags: string[]] }>()
const draft = ref('')
const tagsDraft = ref('')

function onSubmit() {
  if (draft.value.trim() === '') return
  emit('add', draft.value.trim(), parseTags(tagsDraft.value))
  draft.value = ''
  tagsDraft.value = ''
}
</script>

<template>
  <form class="editor" @submit.prevent="onSubmit">
    <textarea v-model="draft" placeholder="Write a note" />
    <input v-model="tagsDraft" placeholder="Tags, separated by commas" />
    <button type="submit">Add</button>
  </form>
</template>

<style scoped>
.editor {
  display: grid;
  gap: 8px;
}
</style>
