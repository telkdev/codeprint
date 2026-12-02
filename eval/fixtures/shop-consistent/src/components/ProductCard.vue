<script setup lang="ts">
import type { Product } from '@/types'
import PriceTag from './PriceTag.vue'

interface Props {
  product: Product
  compact?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  compact: false,
})

const emit = defineEmits<{
  select: [id: string]
}>()

function onSelect() {
  emit('select', props.product.id)
}
</script>

<template>
  <article class="card" :class="{ compact }" @click="onSelect">
    <img :src="product.image" :alt="product.name" />
    <h3>{{ product.name }}</h3>
    <PriceTag :amount="product.price" :currency="product.currency" />
  </article>
</template>

<style scoped>
.card {
  padding: 12px;
  border: 1px solid var(--line);
}

.compact {
  padding: 6px;
}
</style>
