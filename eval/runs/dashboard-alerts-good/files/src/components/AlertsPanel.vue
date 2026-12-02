<script setup lang="ts">
import { computed } from 'vue'
import type { Alert } from '@/types'
import AlertBanner from './AlertBanner.vue'

interface Props {
  alerts: Alert[]
  limit?: number
}

const props = withDefaults(defineProps<Props>(), {
  limit: 5,
})

const emit = defineEmits<{
  dismiss: [id: string]
}>()

const visible = computed(() => props.alerts.slice(0, props.limit))

function onDismiss(id: string) {
  emit('dismiss', id)
}
</script>

<template>
  <section class="alerts">
    <AlertBanner
      v-for="alert in visible"
      :key="alert.id"
      :alert="alert"
      @dismiss="onDismiss"
    />
  </section>
</template>

<style scoped>
.alerts {
  display: grid;
  gap: 8px;
}
</style>
