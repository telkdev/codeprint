const { randomUUID } = require('node:crypto')
const { pool } = require('../db')
const logger = require('../logger')

async function createOrder({ customerId, items }) {
  const { rows: [customer] } = await pool.query('select * from customers where id = $1', [customerId])
  if (!customer) throw new Error(`Customer ${customerId} not found`)
  const order = { id: randomUUID(), customerId, items, status: 'open' }
  await pool.query('insert into orders', [order])
  logger.info({ orderId: order.id, customerId, items: items.length }, 'order created')
  return order
}

async function getOrder(id) {
  const { rows } = await pool.query('select * from orders where id = $1', [id])
  if (!rows[0]) throw new Error(`Order ${id} not found`)
  return rows[0]
}

module.exports = { createOrder, getOrder }
