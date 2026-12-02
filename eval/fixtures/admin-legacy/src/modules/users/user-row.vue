<template>
  <div class="user-row" @click="handleEdit">
    <span>{{ user.name }}</span>
    <span>{{ joined }}</span>
  </div>
</template>

<script>
import { formatDate } from '../../utils/format-date'

export default {
  name: 'UserRow',
  props: {
    user: { type: Object, required: true },
  },
  computed: {
    joined() {
      return formatDate(this.user.createdAt)
    },
  },
  methods: {
    handleEdit() {
      this.$router.push(`/users/${this.user.id}`)
    },
  },
}
</script>
