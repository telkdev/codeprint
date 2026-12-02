<script setup lang="ts">
import type { CartLine as Line } from '@/types'
import PriceTag from './PriceTag.vue'
import QuantityInput from './QuantityInput.vue'
import { useCartStore } from '@/stores/cart'

interface Props {
  line: Line
}

const props = defineProps<Props>()

const emit = defineEmits<{
  remove: [productId: string]
}>()

function onRemove() {
  emit('remove', props.line.productId)
}

function onQuantityChange(quantity: number) {
  useCartStore().setQuantity(props.line.productId, quantity)
}
</script>

<template>
  <div class="line">
    <span>{{ line.name }}</span>
    <QuantityInput :model-value="line.quantity" @update:model-value="onQuantityChange" />
    <PriceTag :amount="line.price * line.quantity" />
    <button type="button" @click="onRemove">Remove</button>
  </div>
</template>

<style scoped>
.line {
  display: flex;
  gap: 12px;
  align-items: center;
}
</style>
