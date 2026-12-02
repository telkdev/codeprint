<script setup lang="ts">
import { ref } from 'vue'

const form = ref({
  compact: false,
  theme: 'system',
})
</script>

<template>
  <fieldset>
    <label><input v-model="form.compact" type="checkbox" /> Compact rows</label>
    <select v-model="form.theme">
      <option value="system">System</option>
      <option value="dark">Dark</option>
    </select>
  </fieldset>
</template>
