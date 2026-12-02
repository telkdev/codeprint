<template>
  <button type="button" class="wishlist-button" @click="handleToggle">
    {{ saved ? 'Saved' : 'Save' }}
  </button>
</template>

<script>
import { useWishlistStore } from '../stores/wishlist'

export default {
  name: 'WishlistButton',
  props: {
    productId: { type: String, required: true },
  },
  computed: {
    saved() {
      return useWishlistStore().ids.includes(this.productId)
    },
  },
  methods: {
    handleToggle() {
      useWishlistStore().toggle(this.productId)
    },
  },
}
</script>

<style>
.wishlist-button {
  border: 0;
}
</style>
