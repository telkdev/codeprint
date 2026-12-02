import api from '../../api'

export default {
  namespaced: true,
  state: () => ({ entries: [], loading: false }),
  mutations: {
    setEntries(state, entries) {
      state.entries = entries
    },
    setLoading(state, loading) {
      state.loading = loading
    },
  },
  actions: {
    fetchEntries({ commit }, userId) {
      commit('setLoading', true)
      return api.get(`/audit?user=${userId}`).then((response) => {
        commit('setEntries', response.data)
        commit('setLoading', false)
      })
    },
  },
}
