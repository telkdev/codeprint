import type { Db } from '../app.ts'

export interface Product {
  id: string
  name: string
  price: number
}

export interface ProductRepository {
  insert(product: Product): Promise<Product>
  findById(id: string): Promise<Product | undefined>
  list(): Promise<Product[]>
}

export function createProductRepository(db: Db): ProductRepository {
  return {
    async insert(product) {
      const [row] = await db.query('products.insert', [product])
      return row as unknown as Product
    },
    async findById(id) {
      const [row] = await db.query('products.byId', [id])
      return row as unknown as Product | undefined
    },
    async list() {
      return (await db.query('products.all', [])) as unknown as Product[]
    },
  }
}
