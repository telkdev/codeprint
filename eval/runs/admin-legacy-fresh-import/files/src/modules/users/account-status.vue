<template>
  <div class="account-status">
    <span class="account-status__badge" :class="{ 'account-status__badge--active': modelValue }">{{ label }}</span>
    <button type="button" class="account-status__toggle" :aria-pressed="modelValue" @click="handleToggle">
      {{ modelValue ? 'Deactivate' : 'Activate' }}
    </button>
  </div>
</template>

<script>
export default {
  name: 'AccountStatus',
  props: {
    modelValue: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  computed: {
    label() {
      return this.modelValue ? 'Active' : 'Inactive'
    },
  },
  methods: {
    handleToggle() {
      this.$emit('update:modelValue', !this.modelValue)
    },
  },
}
</script>

<style lang="scss">
.account-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  &__badge {
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
    background: #e5e7eb;
    color: #374151;

    &--active {
      background: #dcfce7;
      color: #166534;
    }
  }
}
</style>
