<script setup lang="ts">
import type { PropType } from 'vue'
import type { Team } from '@/types'

const props = defineProps({
  teams: { type: Array as PropType<Team[]>, required: true },
  selected: { type: String, default: '' },
})

const emit = defineEmits<{
  select: [teamId: string]
}>()

function onSelect(teamId: string) {
  emit('select', teamId)
}
</script>

<template>
  <ul class="teams">
    <li v-for="team in teams" :key="team.id" :class="{ active: team.id === selected }" @click="onSelect(team.id)">
      {{ team.name }}
    </li>
  </ul>
</template>

<style scoped>
.active {
  font-weight: 600;
}
</style>
