<script setup lang="ts">
import type { PropType } from 'vue'
import type { SavedView } from '@/types'

const props = defineProps({
  views: { type: Array as PropType<SavedView[]>, required: true },
  activeId: { type: String as PropType<string | null>, default: null },
})

const emit = defineEmits<{
  select: [viewId: string]
}>()

function onChange(event: Event) {
  const viewId = (event.target as HTMLSelectElement).value
  if (viewId) emit('select', viewId)
}
</script>

<template>
  <select class="saved-views" :value="activeId ?? ''" @change="onChange">
    <option value="" disabled>Saved views</option>
    <option v-for="view in views" :key="view.id" :value="view.id">
      {{ view.name }}
    </option>
  </select>
</template>

<style scoped>
.saved-views {
  min-width: 160px;
}
</style>
