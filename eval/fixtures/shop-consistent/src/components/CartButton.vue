<script setup lang="ts">

interface Props {
  count: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  open: []
}>()

function onOpen() {
  emit('open')
}
</script>

<template>
  <button type="button" class="cart-button" @click="onOpen">
    Cart <span v-if="count > 0" class="count">{{ count }}</span>
  </button>
</template>

<style scoped>
.count {
  margin-left: 4px;
  font-weight: 600;
}
</style>
