import type { Route } from '../app.ts'
import { CreateProduct, IdParams, ProductQuery } from '../schemas.ts'
import type { ProductService } from '../services/products.ts'

export function productRoutes(products: ProductService): Route[] {
  return [
    {
      method: 'GET',
      path: '/products',
      handler: async (request) => {
        const { search } = ProductQuery.parse(request.query)
        return { status: 200, body: await products.search(search) }
      },
    },
    {
      method: 'POST',
      path: '/products',
      handler: async (request) => {
        const input = CreateProduct.parse(request.body)
        return { status: 201, body: await products.create(input) }
      },
    },
    {
      method: 'GET',
      path: '/products/:id',
      handler: async (request) => {
        const { id } = IdParams.parse(request.params)
        return { status: 200, body: await products.get(id) }
      },
    },
  ]
}
