import api from '../../api'

export default {
  namespaced: true,
  state: () => ({ invoices: [] }),
  mutations: {
    setInvoices(state, invoices) {
      state.invoices = invoices
    },
  },
  actions: {
    fetchInvoices({ commit }) {
      return api.get('/invoices').then((response) => {
        commit('setInvoices', response.data)
      })
    },
    payInvoice({ dispatch }, id) {
      return api.post(`/invoices/${id}/pay`).then(() => dispatch('fetchInvoices'))
    },
  },
}
