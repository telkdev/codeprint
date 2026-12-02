import { createStore } from 'vuex'
import billing from './modules/billing'
import users from './modules/users'

export default createStore({
  modules: { billing, users },
})
