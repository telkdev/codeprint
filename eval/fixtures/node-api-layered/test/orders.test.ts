import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { createApp, createMemoryDb } from '../src/app.ts'

const quiet = { debug() {}, info() {}, warn() {}, error() {} }
const server = createApp({ db: createMemoryDb(), logger: quiet })
let base = ''
const post = async (path: string, body: unknown) => fetch(`${base}${path}`, { method: 'POST', body: JSON.stringify(body) })

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve))
  base = `http://localhost:${(server.address() as AddressInfo).port}`
})
after(() => server.close())

test('creates an order with its total', async () => {
  const customer = await (await post('/customers', { name: 'Ada', email: 'ada@example.test' })).json()
  const product = await (await post('/products', { name: 'Teapot', price: 30 })).json()
  const res = await post('/orders', { customerId: customer.id, productId: product.id, quantity: 2 })
  assert.equal(res.status, 201)
  assert.equal((await res.json()).total, 60)
})

test('answers 404 when the customer does not exist', async () => {
  const res = await post('/orders', { customerId: 'nobody', productId: 'p1', quantity: 1 })
  assert.equal(res.status, 404)
  assert.equal((await res.json()).error, 'not_found')
})
