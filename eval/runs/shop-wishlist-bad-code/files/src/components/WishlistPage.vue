<template>
  <ul>
    <li v-for="(product, index) in products" :key="index">
      {{ product.name }}
      <button type="button" @click="handleRemove(product.id)">Remove</button>
    </li>
  </ul>
</template>

<script setup>
import { reactive } from 'vue'
import { useWishlistStore } from '../stores/wishlist'

const props = defineProps({
  products: { type: Array, required: true },
})

const emit = defineEmits(['remove'])
const state = reactive({ removing: false })

function handleRemove(id) {
  state.removing = true
  useWishlistStore()
    .remove(id)
    .then(() => {
      state.removing = false
      emit('remove', id)
    })
}
</script>
