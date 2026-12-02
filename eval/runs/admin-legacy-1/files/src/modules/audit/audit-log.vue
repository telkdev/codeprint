<template>
  <div class="audit-log">
    <p v-if="loading">Loading...</p>
    <p v-else-if="error" class="audit-log-error">
      Could not load the audit log.
      <button type="button" @click="handleRetry">Retry</button>
    </p>
    <p v-else-if="recentEntries.length === 0">No recent actions.</p>
    <ul v-else class="audit-log-entries">
      <li v-for="(entry, index) in recentEntries" :key="index">
        {{ formatDate(entry.at) }} {{ entry.action }}
      </li>
    </ul>
  </div>
</template>

<script>
import { mapGetters, mapState } from 'vuex'
import { formatDate } from '../../utils/format-date'

export default {
  name: 'AuditLog',
  props: {
    userId: { type: [String, Number], required: true },
  },
  computed: {
    ...mapState('audit', ['loading', 'error']),
    ...mapGetters('audit', ['recentEntries']),
  },
  watch: {
    userId: 'handleRetry',
  },
  created() {
    this.handleRetry()
  },
  methods: {
    handleRetry() {
      this.$store.dispatch('audit/fetchEntries', this.userId)
    },
    formatDate,
  },
}
</script>

<style lang="scss">
.audit-log {
  padding: 16px;
}

.audit-log-error {
  color: #b00020;
}
</style>
