<script setup lang="ts">
const props = defineProps({
  label: { type: String, required: true },
})

function handleClick() {
  console.log(props.label)
}
</script>

<template>
  <span class="badge" @click="handleClick">{{ label }}</span>
</template>

<style scoped>
.badge {
  font-size: 12px;
}
</style>
