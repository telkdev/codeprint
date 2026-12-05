import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { config } from './config.ts'
import { AppError, ValidationError } from './errors.ts'
import type { Logger } from './logger.ts'
import { createCustomerRepository } from './repositories/customers.ts'
import { createOrderRepository } from './repositories/orders.ts'
import { createProductRepository } from './repositories/products.ts'
import { customerRoutes } from './routes/customers.ts'
import { orderRoutes } from './routes/orders.ts'
import { productRoutes } from './routes/products.ts'
import { createCustomerService } from './services/customers.ts'
import { createOrderService } from './services/orders.ts'
import { createProductService } from './services/products.ts'

export interface Request {
  params: Record<string, string>
  query: Record<string, string>
  body: unknown
}

export interface Response {
  status: number
  body: unknown
}

export interface Route {
  method: string
  path: string
  handler: (request: Request) => Promise<Response>
}

export type Row = Record<string, unknown>

export interface Db {
  query(statement: string, params: unknown[]): Promise<Row[]>
}

/** A database kept in memory. Statements are "<table>.insert", "<table>.byId" and "<table>.all". */
export function createMemoryDb(): Db {
  const tables = new Map<string, Map<string, Row>>()
  const table = (name: string) => {
    if (!tables.has(name)) tables.set(name, new Map())
    return tables.get(name) as Map<string, Row>
  }
  return {
    async query(statement, params) {
      const [name, action] = statement.split('.')
      const rows = table(name)
      if (action === 'insert') {
        const row = params[0] as Row
        rows.set(String(row.id), row)
        return [row]
      }
      if (action === 'byId') return rows.has(String(params[0])) ? [rows.get(String(params[0])) as Row] : []
      if (action === 'all') return [...rows.values()]
      throw new AppError(500, 'bad_statement', `Unknown statement ${statement}`)
    },
  }
}

function match(route: Route, method: string, path: string): Record<string, string> | null {
  if (route.method !== method) return null
  const want = route.path.split('/')
  const got = path.split('/')
  if (want.length !== got.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < want.length; i += 1) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = decodeURIComponent(got[i])
    else if (want[i] !== got[i]) return null
  }
  return params
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const text = Buffer.concat(chunks).toString('utf8')
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    throw new ValidationError('The body must be JSON')
  }
}

function send(res: ServerResponse, { status, body }: Response): void {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

export function createApp({ db, logger }: { db: Db; logger: Logger }): Server {
  const customers = createCustomerRepository(db)
  const products = createProductRepository(db)
  const orders = createOrderRepository(db)
  const routes = [
    ...customerRoutes(createCustomerService({ customers, logger })),
    ...productRoutes(createProductService({ products, logger })),
    ...orderRoutes(createOrderService({ orders, customers, products, logger, maxQuantity: config.maxQuantity })),
  ]

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    try {
      for (const route of routes) {
        const params = match(route, req.method ?? 'GET', url.pathname)
        if (!params) continue
        const body = await readBody(req)
        return send(res, await route.handler({ params, query: Object.fromEntries(url.searchParams), body }))
      }
      send(res, { status: 404, body: { error: 'not_found', message: `No route for ${url.pathname}` } })
    } catch (error) {
      // The one error handler: every handler's failures end here.
      if (error instanceof AppError) return send(res, { status: error.status, body: { error: error.code, message: error.message } })
      logger.error({ err: error, path: url.pathname }, 'request failed')
      send(res, { status: 500, body: { error: 'internal', message: 'Something went wrong' } })
    }
  })
}
