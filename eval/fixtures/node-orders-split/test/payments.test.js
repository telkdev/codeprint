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

test('captures a payment once, then refunds it once', async () => {
  const customer = await (await post('/customers', { name: 'Ada', email: 'ada@example.test' })).json()
  const order = await (await post('/orders', { customerId: customer.id, items: [{ sku: 'TEA-1', quantity: 1 }] })).json()
  const payment = await post('/payments', { orderId: order.id, amount: 30 })
  assert.equal(payment.status, 201)
  assert.equal((await post('/payments', { orderId: order.id, amount: 30 })).status, 409)
  const { id } = await payment.json()
  assert.equal((await post('/refunds', { paymentId: id })).status, 201)
  assert.equal((await post('/refunds', { paymentId: id })).status, 409)
})
