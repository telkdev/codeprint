<template>
  <div class="user-list">
    <button type="button" @click="handleRefresh">Refresh</button>
    <user-row v-for="(user, index) in activeUsers" :key="index" :user="user" />
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import UserRow from './user-row.vue'

export default {
  name: 'UserList',
  data() {
    return {
      query: '',
    }
  },
  computed: {
    ...mapGetters('users', ['activeUsers']),
  },
  methods: {
    handleRefresh() {
      this.$store.dispatch('users/fetchUsers')
    },
  },
}
</script>

<style lang="scss">
.user-list {
  padding: 16px;
}
</style>
