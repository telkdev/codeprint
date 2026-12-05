import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { createApp, createMemoryDb } from '../src/app.ts'

const quiet = { debug() {}, info() {}, warn() {}, error() {} }
const server = createApp({ db: createMemoryDb(), logger: quiet })
let base = ''

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve))
  base = `http://localhost:${(server.address() as AddressInfo).port}`
})
after(() => server.close())

test('creates a customer and reads it back', async () => {
  const created = await fetch(`${base}/customers`, { method: 'POST', body: JSON.stringify({ name: 'Ada', email: 'Ada@Example.test' }) })
  assert.equal(created.status, 201)
  const customer = await created.json()
  assert.equal(customer.email, 'ada@example.test')
  const read = await fetch(`${base}/customers/${customer.id}`)
  assert.deepEqual(await read.json(), customer)
})

test('answers 400 when the name is missing', async () => {
  const res = await fetch(`${base}/customers`, { method: 'POST', body: JSON.stringify({ email: 'x@example.test' }) })
  assert.equal(res.status, 400)
  assert.equal((await res.json()).error, 'invalid')
})
