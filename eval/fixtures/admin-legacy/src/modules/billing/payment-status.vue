<template>
  <p class="payment-status">{{ overdue }} overdue</p>
</template>

<script>
import { mapState } from 'vuex'

export default {
  name: 'PaymentStatus',
  computed: {
    ...mapState('billing', ['invoices']),
    overdue() {
      return this.invoices.filter((invoice) => invoice.overdue).length
    },
  },
}
</script>
