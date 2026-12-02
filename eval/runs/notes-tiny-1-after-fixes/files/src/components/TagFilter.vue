<script setup lang="ts">
defineProps<{ tags: string[] }>()
const selected = defineModel<string | null>({ required: true })

function onSelect(tag: string | null) {
  selected.value = tag
}
</script>

<template>
  <div class="tag-filter">
    <button type="button" :class="{ active: selected === null }" @click="onSelect(null)">All</button>
    <button
      v-for="tag in tags"
      :key="tag"
      type="button"
      :class="{ active: selected === tag }"
      @click="onSelect(tag)"
    >
      #{{ tag }}
    </button>
  </div>
</template>

<style scoped>
.tag-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.active {
  font-weight: bold;
}
</style>
