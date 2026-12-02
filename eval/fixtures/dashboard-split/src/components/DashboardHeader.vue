<script setup lang="ts">
import { computed } from 'vue'
import { useSessionStore } from '@/stores/session'

const greeting = computed(() => `Hello, ${useSessionStore().name}`)
</script>

<template>
  <header class="header">{{ greeting }}</header>
</template>

<style scoped>
.header {
  padding: 16px 0;
}
</style>
