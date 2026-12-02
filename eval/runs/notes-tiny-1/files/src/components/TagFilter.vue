<script setup lang="ts">
const model = defineModel<string | null>({ required: true })
defineProps<{ tags: string[] }>()
</script>

<template>
  <label class="filter">
    Filter by tag
    <select v-model="model">
      <option :value="null">All</option>
      <option v-for="tag in tags" :key="tag" :value="tag">{{ tag }}</option>
    </select>
  </label>
</template>

<style scoped>
.filter {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
