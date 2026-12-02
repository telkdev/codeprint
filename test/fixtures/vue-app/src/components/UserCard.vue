<script setup lang="ts">
import type { User } from '@/types'

const props = defineProps<{ user: User }>()
const emit = defineEmits<{ select: [id: string] }>()

function onSelect() {
  emit('select', props.user.id)
}
</script>

<template>
  <button class="card" @click="onSelect">{{ user.name }}</button>
</template>

<style scoped>
.card {
  padding: 8px;
}
</style>
