<script setup lang="ts">

interface Props {
  title: string
}

const props = defineProps<Props>()
</script>

<template>
  <p class="empty">{{ title }}</p>
</template>

<style scoped>
.empty {
  color: var(--muted);
  text-align: center;
}
</style>
