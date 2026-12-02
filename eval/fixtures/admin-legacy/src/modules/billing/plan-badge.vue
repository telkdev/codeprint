<template>
  <span class="plan-badge">{{ label }}</span>
</template>

<script>
export default {
  name: 'PlanBadge',
  props: {
    plan: { type: String, required: true },
  },
  computed: {
    label() {
      return this.plan.toUpperCase()
    },
  },
}
</script>
