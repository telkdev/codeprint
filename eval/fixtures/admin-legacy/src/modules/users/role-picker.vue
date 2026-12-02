<template>
  <select :value="modelValue" @change="handleChange">
    <option v-for="(role, index) in roles" :key="index" :value="role">{{ role }}</option>
  </select>
</template>

<script>
export default {
  name: 'RolePicker',
  props: {
    modelValue: { type: String, default: 'member' },
    roles: { type: Array, default: () => ['member', 'admin'] },
  },
  emits: ['update:modelValue'],
  methods: {
    handleChange(event) {
      this.$emit('update:modelValue', event.target.value)
    },
  },
}
</script>
