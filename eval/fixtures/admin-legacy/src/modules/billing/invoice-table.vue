<template>
  <table class="invoice-table">
    <tr v-for="(invoice, index) in invoices" :key="index">
      <td>{{ invoice.number }}</td>
      <td>{{ formatDate(invoice.dueAt) }}</td>
      <td><button type="button" @click="handlePay(invoice.id)">Pay</button></td>
    </tr>
  </table>
</template>

<script>
import { mapState } from 'vuex'
import { formatDate } from '../../utils/format-date'

export default {
  name: 'InvoiceTable',
  computed: {
    ...mapState('billing', ['invoices']),
  },
  methods: {
    handlePay(id) {
      this.$store.dispatch('billing/payInvoice', id)
    },
    formatDate,
  },
}
</script>

<style lang="scss">
.invoice-table {
  width: 100%;
}
</style>
