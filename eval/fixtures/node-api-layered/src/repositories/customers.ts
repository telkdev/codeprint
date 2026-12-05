import type { Db } from '../app.ts'

export interface Customer {
  id: string
  name: string
  email: string
}

export interface CustomerRepository {
  insert(customer: Customer): Promise<Customer>
  findById(id: string): Promise<Customer | undefined>
}

export function createCustomerRepository(db: Db): CustomerRepository {
  return {
    async insert(customer) {
      const [row] = await db.query('customers.insert', [customer])
      return row as unknown as Customer
    },
    async findById(id) {
      const [row] = await db.query('customers.byId', [id])
      return row as unknown as Customer | undefined
    },
  }
}
