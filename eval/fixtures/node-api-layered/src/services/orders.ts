import { randomUUID } from 'node:crypto'
import { NotFoundError, ValidationError } from '../errors.ts'
import type { Logger } from '../logger.ts'
import type { CustomerRepository } from '../repositories/customers.ts'
import type { Order, OrderRepository } from '../repositories/orders.ts'
import type { ProductRepository } from '../repositories/products.ts'

export interface NewOrder {
  customerId: string
  productId: string
  quantity: number
}

export interface OrderService {
  create(input: NewOrder): Promise<Order>
  get(id: string): Promise<Order>
}

interface Dependencies {
  orders: OrderRepository
  customers: CustomerRepository
  products: ProductRepository
  logger: Logger
  maxQuantity: number
}

export function createOrderService({ orders, customers, products, logger, maxQuantity }: Dependencies): OrderService {
  return {
    async create(input) {
      const customer = await customers.findById(input.customerId)
      if (!customer) throw new NotFoundError(`Customer ${input.customerId}`)
      const product = await products.findById(input.productId)
      if (!product) throw new NotFoundError(`Product ${input.productId}`)
      if (input.quantity > maxQuantity) throw new ValidationError(`At most ${maxQuantity} of one product in an order`)
      const order = await orders.insert({ id: randomUUID(), ...input, total: product.price * input.quantity })
      logger.info({ orderId: order.id, customerId: customer.id, total: order.total }, 'order created')
      return order
    },
    async get(id) {
      const order = await orders.findById(id)
      if (!order) throw new NotFoundError(`Order ${id}`)
      return order
    },
  }
}
