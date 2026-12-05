export function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys(value[key])]))
}

export function tidy(text, { indent = 2, sort = false } = {}) {
  const value = JSON.parse(text)
  return JSON.stringify(sort ? sortKeys(value) : value, null, indent)
}
