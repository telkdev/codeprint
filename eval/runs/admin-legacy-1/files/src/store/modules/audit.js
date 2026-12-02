import api from '../../api'

export default {
  namespaced: true,
  state: () => ({ entries: [], loading: false, error: null }),
  getters: {
    recentEntries: (state) =>
      [...state.entries].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 20),
  },
  mutations: {
    setEntries(state, entries) {
      state.entries = entries
    },
    setLoading(state, loading) {
      state.loading = loading
    },
    setError(state, error) {
      state.error = error
    },
  },
  actions: {
    fetchEntries({ commit }, userId) {
      commit('setLoading', true)
      commit('setError', null)
      return api
        .get(`/audit?user=${userId}`)
        .then((response) => commit('setEntries', response.data))
        .catch((error) => commit('setError', error))
        .then(() => commit('setLoading', false))
    },
  },
}
