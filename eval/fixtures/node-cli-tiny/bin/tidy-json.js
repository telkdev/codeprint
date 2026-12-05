#!/usr/bin/env node
import { tidy } from '../src/format.js'
import { parseOptions } from '../src/options.js'
import { readInput } from '../src/read-input.js'

const options = parseOptions(process.argv.slice(2))
if (options.help) {
  console.log('Usage: tidy-json [--indent <n>] [--sort] [file]')
  process.exit(0)
}

const text = await readInput(options.file)
console.log(tidy(text, options))
