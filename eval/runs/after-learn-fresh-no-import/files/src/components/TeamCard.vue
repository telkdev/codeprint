<script setup lang="ts">
import { reactive } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  memberCount: { type: Number, required: true },
})

const emit = defineEmits<{
  rename: [name: string]
}>()

const form = reactive({
  isEditing: false,
  name: '',
})

function handleRename() {
  form.name = props.name
  form.isEditing = true
}

function handleCancel() {
  form.isEditing = false
}

function handleSave() {
  const name = form.name.trim()
  if (!name) return
  emit('rename', name)
  form.isEditing = false
}
</script>

<template>
  <section class="team">
    <form v-if="form.isEditing" @submit.prevent="handleSave">
      <label>
        Team name
        <input v-model="form.name" type="text" required />
      </label>
      <button type="submit" :disabled="!form.name.trim()">Save</button>
      <button type="button" @click="handleCancel">Cancel</button>
    </form>
    <template v-else>
      <h3>{{ name }}</h3>
      <button type="button" @click="handleRename">Rename</button>
    </template>
    <p>{{ memberCount }} {{ memberCount === 1 ? 'member' : 'members' }}</p>
  </section>
</template>

<style scoped>
.team {
  padding: 16px;
}
</style>
