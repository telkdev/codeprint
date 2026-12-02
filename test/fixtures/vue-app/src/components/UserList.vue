<script setup lang="ts">
import type { User } from '@/types'
import UserCard from './UserCard.vue'

defineProps<{ users: User[] }>()

function onSelect(id: string) {
  console.log(id)
}
</script>

<template>
  <ul>
    <li v-for="user in users" :key="user.id">
      <UserCard :user="user" @select="onSelect" />
    </li>
  </ul>
</template>

<style scoped>
ul {
  margin: 0;
}
</style>
