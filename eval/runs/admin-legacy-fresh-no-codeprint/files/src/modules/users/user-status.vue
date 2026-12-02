<template>
  <div class="user-status">
    <span class="user-status__badge" :class="{ 'user-status__badge--active': modelValue }">{{ label }}</span>
    <button type="button" class="user-status__toggle" :aria-pressed="modelValue" @click="handleToggle">
      {{ actionLabel }}
    </button>
  </div>
</template>

<script>
export default {
  name: 'UserStatus',
  props: {
    modelValue: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  computed: {
    label() {
      return this.modelValue ? 'Active' : 'Inactive'
    },
    actionLabel() {
      return this.modelValue ? 'Deactivate' : 'Activate'
    },
  },
  methods: {
    handleToggle() {
      this.$emit('update:modelValue', !this.modelValue)
    },
  },
}
</script>
