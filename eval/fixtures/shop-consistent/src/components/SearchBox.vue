<script setup lang="ts">

interface Props {
  placeholder?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: 'Search products',
})

const model = defineModel<string>({ required: true })
</script>

<template>
  <input v-model.trim="model" type="search" :placeholder="placeholder" />
</template>
