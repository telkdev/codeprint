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

test('finds products by name', async () => {
  for (const name of ['Blue mug', 'Red mug', 'Teapot']) {
    await fetch(`${base}/products`, { method: 'POST', body: JSON.stringify({ name, price: 12 }) })
  }
  const res = await fetch(`${base}/products?search=mug`)
  assert.deepEqual((await res.json()).map((p: { name: string }) => p.name), ['Blue mug', 'Red mug'])
})

test('answers 404 for a product that does not exist', async () => {
  const res = await fetch(`${base}/products/nope`)
  assert.equal(res.status, 404)
})
