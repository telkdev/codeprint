<template>
  <button type="button" class="toggle-switch" :aria-pressed="modelValue" @click="handleToggle" />
</template>

<script>
export default {
  name: 'ToggleSwitch',
  props: {
    modelValue: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  methods: {
    handleToggle() {
      this.$emit('update:modelValue', !this.modelValue)
    },
  },
}
</script>
