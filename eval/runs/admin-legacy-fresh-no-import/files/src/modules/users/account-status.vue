<template>
  <div class="account-status">
    <span class="account-status__badge" :class="{ 'account-status__badge--active': modelValue }">
      {{ label }}
    </span>
    <toggle-switch
      :model-value="modelValue"
      :aria-label="modelValue ? 'Deactivate account' : 'Activate account'"
      @update:model-value="handleToggle"
    />
  </div>
</template>

<script>
import ToggleSwitch from '../shared/toggle-switch.vue'

export default {
  name: 'AccountStatus',
  components: { ToggleSwitch },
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
    handleToggle(value) {
      this.$emit('update:modelValue', value)
    },
  },
}
</script>

<style lang="scss">
.account-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.account-status__badge {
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
</style>
