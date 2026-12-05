const { randomUUID } = require('node:crypto')
const { pool } = require('../db')

async function createCustomer({ name, email }) {
  const customer = { id: randomUUID(), name, email }
  await pool.query('insert into customers', [customer])
  return customer
}

async function getCustomer(id) {
  const { rows } = await pool.query('select * from customers where id = $1', [id])
  if (!rows[0]) throw new Error(`Customer ${id} not found`)
  return rows[0]
}

module.exports = { createCustomer, getCustomer }
