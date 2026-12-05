import type { Route } from '../app.ts'
import { CreateCustomer, IdParams } from '../schemas.ts'
import type { CustomerService } from '../services/customers.ts'

export function customerRoutes(customers: CustomerService): Route[] {
  return [
    {
      method: 'POST',
      path: '/customers',
      handler: async (request) => {
        const input = CreateCustomer.parse(request.body)
        return { status: 201, body: await customers.create(input) }
      },
    },
    {
      method: 'GET',
      path: '/customers/:id',
      handler: async (request) => {
        const { id } = IdParams.parse(request.params)
        return { status: 200, body: await customers.get(id) }
      },
    },
  ]
}
