const { randomUUID } = require('node:crypto')
const { pool } = require('../db')
const logger = require('../logger')

const PROVIDER = process.env.PAYMENT_PROVIDER || 'sandbox'

async function capturePayment(orderId, amount) {
  const { rows: [order] } = await pool.query('select * from orders where id = $1', [orderId])
  if (!order) throw new Error(`Order ${orderId} not found`)
  if (order.status === 'paid') throw new Error(`Order ${orderId} is already paid`)
  const payment = { id: randomUUID(), orderId, amount, provider: PROVIDER, status: 'captured' }
  await pool.query('insert into payments', [payment])
  await pool.query('update orders set status = $2 where id = $1', [orderId, 'paid'])
  return payment
}

async function getPayment(id) {
  const { rows } = await pool.query('select * from payments where id = $1', [id])
  if (!rows[0]) throw new Error(`Payment ${id} not found`)
  return rows[0]
}

async function refundPayment(paymentId, reason) {
  const payment = await getPayment(paymentId)
  if (payment.status === 'refunded') throw new Error(`Payment ${paymentId} is already refunded`)
  await pool.query('update payments set status = $2 where id = $1', [paymentId, 'refunded'])
  logger.warn(`payment ${paymentId} refunded: ${reason}`)
  return { id: randomUUID(), paymentId, amount: payment.amount, reason }
}

module.exports = { capturePayment, getPayment, refundPayment }
