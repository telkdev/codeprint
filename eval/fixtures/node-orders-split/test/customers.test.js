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

test('creates a customer with a lower-case email', async () => {
  const res = await post('/customers', { name: 'Ada', email: 'Ada@Example.test' })
  assert.equal(res.status, 201)
  assert.equal((await res.json()).email, 'ada@example.test')
})

test('answers 400 without a name', async () => {
  const res = await post('/customers', { email: 'ada@example.test' })
  assert.equal(res.status, 400)
})
