<script setup lang="ts">
import type { Product } from '@/types'
import PriceTag from './PriceTag.vue'
import WishlistButton from './WishlistButton.vue'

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
    <WishlistButton class="wishlist" :product="product" />
    <img :src="product.image" :alt="product.name" />
    <h3>{{ product.name }}</h3>
    <PriceTag :amount="product.price" :currency="product.currency" />
  </article>
</template>

<style scoped>
.card {
  position: relative;
  padding: 12px;
  border: 1px solid var(--line);
}

.wishlist {
  position: absolute;
  top: 8px;
  right: 8px;
}

.compact {
  padding: 6px;
}
</style>
