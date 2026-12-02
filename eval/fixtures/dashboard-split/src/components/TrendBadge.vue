<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  change: number
}

const props = defineProps<Props>()

const direction = computed(() => (props.change >= 0 ? 'up' : 'down'))
</script>

<template>
  <span class="trend" :class="direction">{{ change }}%</span>
</template>

<style scoped>
.up {
  color: var(--good);
}

.down {
  color: var(--bad);
}
</style>
