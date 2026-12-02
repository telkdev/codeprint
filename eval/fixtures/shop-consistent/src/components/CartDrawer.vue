<script setup lang="ts">
import type { CartLine as Line } from '@/types'
import CartLine from './CartLine.vue'
import EmptyState from './EmptyState.vue'

interface Props {
  lines: Line[]
  open?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
})

const emit = defineEmits<{
  close: []
  remove: [productId: string]
}>()

function onClose() {
  emit('close')
}

function onRemove(productId: string) {
  emit('remove', productId)
}
</script>

<template>
  <aside v-if="open" class="drawer">
    <button type="button" @click="onClose">Close</button>
    <EmptyState v-if="lines.length === 0" title="Your cart is empty" />
    <ul v-else>
      <li v-for="line in lines" :key="line.productId">
        <CartLine :line="line" @remove="onRemove" />
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.drawer {
  position: fixed;
  inset: 0 0 0 auto;
  width: 360px;
}
</style>
