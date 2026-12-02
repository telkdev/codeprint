export function parseTags(input: string): string[] {
  const tags = input
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag !== '')
  return [...new Set(tags)]
}

export function collectTags(notes: { tags: string[] }[]): string[] {
  return [...new Set(notes.flatMap((note) => note.tags))].sort()
}
