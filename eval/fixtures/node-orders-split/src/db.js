// An in-memory stand-in for a pg Pool: query(text, params) resolves to { rows }.
// It understands only the statements this app sends.
const POOL_SIZE = Number(process.env.DB_POOL_SIZE || 10)

const tables = { customers: new Map(), orders: new Map(), payments: new Map() }

const pool = {
  size: POOL_SIZE,
  async query(text, params = []) {
    let m = text.match(/^insert into (\w+)$/)
    if (m) {
      tables[m[1]].set(params[0].id, params[0])
      return { rows: [params[0]] }
    }
    m = text.match(/^select \* from (\w+) where id = \$1$/)
    if (m) {
      const row = tables[m[1]].get(params[0])
      return { rows: row ? [row] : [] }
    }
    m = text.match(/^update (\w+) set status = \$2 where id = \$1$/)
    if (m) {
      const row = tables[m[1]].get(params[0])
      if (row) row.status = params[1]
      return { rows: row ? [row] : [] }
    }
    return { rows: [] }
  },
}

function reset() {
  for (const table of Object.values(tables)) table.clear()
}

module.exports = { pool, reset }
