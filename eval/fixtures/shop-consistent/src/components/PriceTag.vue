<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  amount: number
  currency?: string
}

const props = withDefaults(defineProps<Props>(), {
  currency: 'EUR',
})

const label = computed(() => new Intl.NumberFormat('en', { style: 'currency', currency: props.currency }).format(props.amount))
</script>

<template>
  <span class="price">{{ label }}</span>
</template>

<style scoped>
.price {
  font-variant-numeric: tabular-nums;
}
</style>
