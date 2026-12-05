import { randomUUID } from 'node:crypto'
import { NotFoundError } from '../errors.ts'
import type { Logger } from '../logger.ts'
import type { Product, ProductRepository } from '../repositories/products.ts'

export interface ProductService {
  create(input: { name: string; price: number }): Promise<Product>
  get(id: string): Promise<Product>
  search(text?: string): Promise<Product[]>
}

export function createProductService({ products, logger }: { products: ProductRepository; logger: Logger }): ProductService {
  return {
    async create(input) {
      const product = await products.insert({ id: randomUUID(), ...input })
      logger.info({ productId: product.id, price: product.price }, 'product created')
      return product
    },
    async get(id) {
      const product = await products.findById(id)
      if (!product) throw new NotFoundError(`Product ${id}`)
      return product
    },
    async search(text) {
      const all = await products.list()
      return text ? all.filter((p) => p.name.toLowerCase().includes(text.toLowerCase())) : all
    },
  }
}
