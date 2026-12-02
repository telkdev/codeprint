<template>
  <form @submit.prevent="handleSave">
    <text-field v-model="draft.name" label="Name" />
    <text-field v-model="draft.email" label="Email" />
    <button type="submit" :disabled="saving">Save</button>
  </form>
</template>

<script>
import TextField from '../shared/text-field.vue'

export default {
  name: 'UserForm',
  props: {
    user: { type: Object, required: true },
  },
  data() {
    return {
      draft: { ...this.user },
      saving: false,
    }
  },
  methods: {
    handleSave() {
      this.saving = true
      this.$store.dispatch('users/saveUser', this.draft).then(() => {
        this.saving = false
      })
    },
  },
}
</script>
