import type { Db } from '../app.ts'

export interface Order {
  id: string
  customerId: string
  productId: string
  quantity: number
  total: number
}

export interface OrderRepository {
  insert(order: Order): Promise<Order>
  findById(id: string): Promise<Order | undefined>
}

export function createOrderRepository(db: Db): OrderRepository {
  return {
    async insert(order) {
      const [row] = await db.query('orders.insert', [order])
      return row as unknown as Order
    },
    async findById(id) {
      const [row] = await db.query('orders.byId', [id])
      return row as unknown as Order | undefined
    },
  }
}
