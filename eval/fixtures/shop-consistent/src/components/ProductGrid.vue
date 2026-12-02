<script setup lang="ts">
import type { Product } from '@/types'
import ProductCard from './ProductCard.vue'
import EmptyState from './EmptyState.vue'

interface Props {
  products: Product[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  select: [id: string]
}>()

function onSelect(id: string) {
  emit('select', id)
}
</script>

<template>
  <EmptyState v-if="products.length === 0" title="No products match" />
  <ul v-else class="grid">
    <li v-for="product in products" :key="product.id">
      <ProductCard :product="product" @select="onSelect" />
    </li>
  </ul>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}
</style>
