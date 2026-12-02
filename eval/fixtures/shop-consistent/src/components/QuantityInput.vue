<script setup lang="ts">

interface Props {
  max?: number
}

const props = withDefaults(defineProps<Props>(), {
  max: 99,
})

const model = defineModel<number>({ required: true })
</script>

<template>
  <input v-model.number="model" type="number" min="1" :max="max" class="quantity" />
</template>

<style scoped>
.quantity {
  width: 4em;
}
</style>
