const { after, before, test } = require('node:test')
const assert = require('node:assert/strict')

process.env.LOG_SILENT = '1'
const app = require('../src/app')

let server
let base

before(() => new Promise((resolve) => {
  server = app.listen(0, () => {
    base = `http://localhost:${server.address().port}`
    resolve()
  })
}))
after(() => server.close())

const post = (path, body) => fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

test('creates an order for a known customer', async () => {
  const customer = await (await post('/customers', { name: 'Ada', email: 'ada@example.test' })).json()
  const res = await post('/orders', { customerId: customer.id, items: [{ sku: 'TEA-1', quantity: 2 }] })
  assert.equal(res.status, 201)
  const order = await res.json()
  assert.equal((await (await fetch(`${base}/orders/${order.id}`)).json()).status, 'open')
})

test('answers 404 for an unknown customer and 400 for an order with no items', async () => {
  assert.equal((await post('/orders', { customerId: 'nobody', items: [{ sku: 'TEA-1', quantity: 1 }] })).status, 404)
  assert.equal((await post('/orders', { customerId: 'nobody', items: [] })).status, 400)
})
