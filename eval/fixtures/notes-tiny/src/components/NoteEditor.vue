<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{ add: [text: string] }>()
const draft = ref('')

function onSubmit() {
  if (draft.value.trim() === '') return
  emit('add', draft.value.trim())
  draft.value = ''
}
</script>

<template>
  <form class="editor" @submit.prevent="onSubmit">
    <textarea v-model="draft" placeholder="Write a note" />
    <button type="submit">Add</button>
  </form>
</template>

<style scoped>
.editor {
  display: grid;
  gap: 8px;
}
</style>
