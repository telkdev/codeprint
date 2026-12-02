import { ref } from 'vue'

export function useTeamRename(currentName: () => string) {
  const isEditing = ref(false)
  const draftName = ref('')
  const error = ref('')

  function start() {
    draftName.value = currentName()
    error.value = ''
    isEditing.value = true
  }

  function cancel() {
    isEditing.value = false
    error.value = ''
  }

  // Returns the new name when it is valid, or null (with the error kept in state).
  function submit(): string | null {
    const name = draftName.value.trim()
    if (!name) {
      error.value = 'Name cannot be empty.'
      return null
    }
    isEditing.value = false
    error.value = ''
    return name
  }

  return { isEditing, draftName, error, start, cancel, submit }
}
