import { ValidationError } from './errors.ts'

export interface Schema<T> {
  parse(input: unknown): T
}

function object<T>(name: string, read: (value: Record<string, unknown>) => T): Schema<T> {
  return {
    parse(input) {
      if (typeof input !== 'object' || input === null) throw new ValidationError(`${name} must be an object`)
      return read(input as Record<string, unknown>)
    },
  }
}

function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new ValidationError(`${field} must be a non-empty string`)
  return value.trim()
}

function count(value: unknown, field: string): number {
  if (!Number.isInteger(value) || (value as number) < 1) throw new ValidationError(`${field} must be a whole number above 0`)
  return value as number
}

function price(value: unknown, field: string): number {
  if (typeof value !== 'number' || !(value >= 0)) throw new ValidationError(`${field} must be a price`)
  return value
}

export const IdParams = object('params', (v) => ({ id: text(v.id, 'id') }))
export const CreateCustomer = object('customer', (v) => ({ name: text(v.name, 'name'), email: text(v.email, 'email').toLowerCase() }))
export const CreateProduct = object('product', (v) => ({ name: text(v.name, 'name'), price: price(v.price, 'price') }))
export const ProductQuery = object('query', (v) => ({ search: v.search === undefined ? undefined : text(v.search, 'search') }))
export const CreateOrder = object('order', (v) => ({
  customerId: text(v.customerId, 'customerId'),
  productId: text(v.productId, 'productId'),
  quantity: count(v.quantity, 'quantity'),
}))
