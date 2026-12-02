<template>
  <header class="page-header">
    <h1>{{ title }}</h1>
    <slot />
  </header>
</template>

<script>
export default {
  name: 'PageHeader',
  props: {
    title: { type: String, required: true },
  },
}
</script>

<style lang="scss">
.page-header {
  display: flex;
  justify-content: space-between;
}
</style>
