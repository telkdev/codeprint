import { createStore } from 'vuex'
import audit from './modules/audit'
import billing from './modules/billing'
import users from './modules/users'

export default createStore({
  modules: { audit, billing, users },
})
