import api from '../../api'

export default {
  namespaced: true,
  state: () => ({ list: [], loading: false }),
  getters: {
    activeUsers: (state) => state.list.filter((user) => user.active),
  },
  mutations: {
    setList(state, list) {
      state.list = list
    },
    setLoading(state, loading) {
      state.loading = loading
    },
  },
  actions: {
    fetchUsers({ commit }) {
      commit('setLoading', true)
      return api.get('/users').then((response) => {
        commit('setList', response.data)
        commit('setLoading', false)
      })
    },
    saveUser({ dispatch }, user) {
      return api.put(`/users/${user.id}`, user).then(() => dispatch('fetchUsers'))
    },
  },
}
