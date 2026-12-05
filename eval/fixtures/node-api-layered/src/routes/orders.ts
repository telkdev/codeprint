import type { Route } from '../app.ts'
import { CreateOrder, IdParams } from '../schemas.ts'
import type { OrderService } from '../services/orders.ts'

export function orderRoutes(orders: OrderService): Route[] {
  return [
    {
      method: 'POST',
      path: '/orders',
      handler: async (request) => {
        const input = CreateOrder.parse(request.body)
        return { status: 201, body: await orders.create(input) }
      },
    },
    {
      method: 'GET',
      path: '/orders/:id',
      handler: async (request) => {
        const { id } = IdParams.parse(request.params)
        return { status: 200, body: await orders.get(id) }
      },
    },
  ]
}
