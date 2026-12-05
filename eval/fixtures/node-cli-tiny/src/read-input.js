import { readFile } from 'node:fs/promises'

export async function readInput(file) {
  if (file) return readFile(file, 'utf8')
  const chunks = []
  for await (const chunk of process.stdin) chunks.push(chunk)
  return chunks.join('')
}
