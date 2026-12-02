<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Address } from '@/types'
import { useCartStore } from '@/stores/cart'
import { submitOrder } from '@/api/client'

const emit = defineEmits<{
  done: [orderId: string]
}>()

const form = ref({
  name: '',
  street: '',
  city: '',
})

const isSubmitting = ref(false)

const errors = computed(() => Object.entries(form.value).filter(([, value]) => value.trim() === '').map(([field]) => ({ field, message: `${field} is required` })))

async function onSubmit() {
  if (errors.value.length > 0) return
  isSubmitting.value = true
  try {
    const order = await submitOrder(useCartStore().lines, form.value as Address)
    emit('done', order.id)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <form class="checkout" @submit.prevent="onSubmit">
    <input v-model="form.name" placeholder="Full name" />
    <input v-model="form.street" placeholder="Street" />
    <input v-model="form.city" placeholder="City" />
    <ul class="errors">
      <li v-for="error in errors" :key="error.field">{{ error.message }}</li>
    </ul>
    <button type="submit" :disabled="isSubmitting">Place order</button>
  </form>
</template>

<style scoped>
.checkout {
  display: grid;
  gap: 8px;
}

.errors {
  color: var(--danger);
}
</style>
