import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseOptions } from '../src/options.js'

test('reads the flags and the file', () => {
  assert.deepEqual(parseOptions(['--sort', '--indent', '4', 'data.json']), { indent: 4, sort: true, file: 'data.json', help: false })
})

test('refuses an unknown flag', () => {
  assert.throws(() => parseOptions(['--colour']), /Unknown option --colour/)
})
