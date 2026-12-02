<script setup lang="ts">
import type { Alert } from '@/types'

interface Props {
  alert: Alert
}

const props = defineProps<Props>()

const emit = defineEmits<{
  dismiss: [id: string]
}>()

function onDismiss() {
  emit('dismiss', props.alert.id)
}
</script>

<template>
  <div class="alert" role="alert">
    {{ alert.message }}
    <button type="button" @click="onDismiss">Dismiss</button>
  </div>
</template>

<style scoped>
.alert {
  padding: 8px 12px;
}
</style>
