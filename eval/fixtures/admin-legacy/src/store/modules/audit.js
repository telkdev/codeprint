import api from '../../api'

export default {
  namespaced: true,
  state: () => ({ entries: [] }),
  mutations: {
    setEntries(state, entries) {
      state.entries = entries
    },
  },
  actions: {
    fetchEntries({ commit }, userId) {
      return api.get(`/audit?user=${userId}`).then((response) => {
        commit('setEntries', response.data)
      })
    },
  },
}
