import { randomUUID } from 'node:crypto'
import { NotFoundError } from '../errors.ts'
import type { Logger } from '../logger.ts'
import type { Customer, CustomerRepository } from '../repositories/customers.ts'

export interface CustomerService {
  create(input: { name: string; email: string }): Promise<Customer>
  get(id: string): Promise<Customer>
}

export function createCustomerService({ customers, logger }: { customers: CustomerRepository; logger: Logger }): CustomerService {
  return {
    async create(input) {
      const customer = await customers.insert({ id: randomUUID(), ...input })
      logger.info({ customerId: customer.id }, 'customer created')
      return customer
    },
    async get(id) {
      const customer = await customers.findById(id)
      if (!customer) throw new NotFoundError(`Customer ${id}`)
      return customer
    },
  }
}
