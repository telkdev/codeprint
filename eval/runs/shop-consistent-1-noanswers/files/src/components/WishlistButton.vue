<script setup lang="ts">
import type { Product } from '@/types'
import { useWishlist } from '@/composables/useWishlist'

interface Props {
  product: Product
}

const props = defineProps<Props>()

const { has, toggle } = useWishlist()

function onToggle() {
  toggle(props.product)
}
</script>

<template>
  <button
    type="button"
    class="heart"
    :class="{ saved: has(product.id) }"
    :aria-pressed="has(product.id)"
    :aria-label="has(product.id) ? 'Remove from wishlist' : 'Add to wishlist'"
    @click.stop="onToggle"
  >
    {{ has(product.id) ? '♥' : '♡' }}
  </button>
</template>

<style scoped>
.heart {
  border: 0;
  background: none;
  font-size: 20px;
  cursor: pointer;
  color: var(--muted);
}

.saved {
  color: crimson;
}
</style>
