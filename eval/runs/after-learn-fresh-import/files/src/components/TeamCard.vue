<script setup lang="ts">
import type { PropType } from 'vue'
import type { Team } from '@/types'
import { useTeamRename } from '@/composables/useTeamRename'

const props = defineProps({
  team: { type: Object as PropType<Team>, required: true },
  memberCount: { type: Number, required: true },
})

const emit = defineEmits<{
  rename: [name: string]
}>()

const { isEditing, draftName, error, start, cancel, submit } = useTeamRename(() => props.team.name)

function handleRenameClick() {
  start()
}

function handleCancel() {
  cancel()
}

function handleSave() {
  const name = submit()
  if (name !== null) {
    emit('rename', name)
  }
}
</script>

<template>
  <div class="team-card">
    <template v-if="!isEditing">
      <span class="name">{{ team.name }}</span>
      <span class="members">{{ memberCount }} {{ memberCount === 1 ? 'member' : 'members' }}</span>
      <button type="button" @click="handleRenameClick">Rename</button>
    </template>
    <form v-else class="rename-form" @submit.prevent="handleSave">
      <label>
        Name
        <input v-model="draftName" type="text" :aria-invalid="!!error" />
      </label>
      <button type="submit">Save</button>
      <button type="button" @click="handleCancel">Cancel</button>
      <span v-if="error" class="error" role="alert">{{ error }}</span>
    </form>
  </div>
</template>

<style scoped>
.team-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
}

.name {
  font-weight: 600;
}

.rename-form {
  display: flex;
  align-items: center;
  gap: 8px;
}

.error {
  color: #b42318;
}
</style>
