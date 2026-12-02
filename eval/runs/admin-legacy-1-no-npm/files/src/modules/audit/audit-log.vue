<template>
  <div class="audit-log">
    <button type="button" @click="handleRefresh">Refresh</button>
    <p v-if="loading">Loading…</p>
    <p v-else-if="entries.length === 0" class="audit-log__empty">No recent actions</p>
    <table v-else class="audit-log__table">
      <tr v-for="(entry, index) in entries" :key="index">
        <td>{{ formatDate(entry.createdAt) }}</td>
        <td>{{ entry.action }}</td>
      </tr>
    </table>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import { formatDate } from '../../utils/format-date'

export default {
  name: 'AuditLog',
  props: {
    userId: {
      type: [String, Number],
      required: true,
    },
  },
  computed: {
    ...mapState('audit', ['entries', 'loading']),
  },
  watch: {
    userId: {
      immediate: true,
      handler() {
        this.handleRefresh()
      },
    },
  },
  methods: {
    handleRefresh() {
      this.$store.dispatch('audit/fetchEntries', this.userId)
    },
    formatDate,
  },
}
</script>

<style lang="scss">
.audit-log {
  padding: 16px;

  &__table {
    width: 100%;
  }
}
</style>
