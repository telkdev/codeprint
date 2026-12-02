<template>
  <label class="text-field">
    {{ label }}
    <input :value="modelValue" @input="handleInput" />
  </label>
</template>

<script>
export default {
  name: 'TextField',
  props: {
    modelValue: { type: String, default: '' },
    label: { type: String, required: true },
  },
  emits: ['update:modelValue'],
  methods: {
    handleInput(event) {
      this.$emit('update:modelValue', event.target.value)
    },
  },
}
</script>
