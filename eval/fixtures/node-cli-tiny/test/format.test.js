import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tidy } from '../src/format.js'

test('indents and sorts keys at every level', () => {
  assert.equal(tidy('{"b":1,"a":{"d":2,"c":3}}', { indent: 1, sort: true }), '{\n "a": {\n  "c": 3,\n  "d": 2\n },\n "b": 1\n}')
})
