<script setup lang="ts">
import ProductGrid from './ProductGrid.vue'
import EmptyState from './EmptyState.vue'
import { useWishlist } from '@/composables/useWishlist'

const emit = defineEmits<{
  select: [id: string]
}>()

const { items, isEmpty } = useWishlist()

function onSelect(id: string) {
  emit('select', id)
}
</script>

<template>
  <section class="wishlist">
    <h2>Wishlist</h2>
    <EmptyState v-if="isEmpty" title="Nothing saved yet" />
    <ProductGrid v-else :products="items" @select="onSelect" />
  </section>
</template>

<style scoped>
.wishlist {
  padding: 16px;
}
</style>
