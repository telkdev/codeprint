<script setup lang="ts">
import { ref } from 'vue'
import type { Team } from '@/types'

interface Props {
  team: Team
  memberCount: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  rename: [name: string]
}>()

const isEditing = ref(false)
const draftName = ref('')

function onStartRename() {
  draftName.value = props.team.name
  isEditing.value = true
}

function onSave() {
  const name = draftName.value.trim()
  if (!name) return
  emit('rename', name)
  isEditing.value = false
}

function onCancel() {
  isEditing.value = false
}
</script>

<template>
  <section class="team">
    <form v-if="isEditing" @submit.prevent="onSave">
      <label>Team name <input v-model="draftName" type="text" /></label>
      <button type="submit" :disabled="!draftName.trim()">Save</button>
      <button type="button" @click="onCancel">Cancel</button>
    </form>
    <template v-else>
      <h3>{{ team.name }}</h3>
      <button type="button" @click="onStartRename">Rename</button>
    </template>
    <span class="members">{{ memberCount }} {{ memberCount === 1 ? 'member' : 'members' }}</span>
  </section>
</template>

<style scoped>
.team {
  padding: 16px;
}
</style>
