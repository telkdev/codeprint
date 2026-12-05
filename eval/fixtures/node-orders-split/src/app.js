const express = require('express')
const logger = require('./logger')
const customers = require('./routes/customers')
const orders = require('./routes/orders')
const payments = require('./routes/payments')
const refunds = require('./routes/refunds')

const app = express()
app.use(express.json())

app.use('/customers', customers)
app.use('/orders', orders)
app.use('/payments', payments)
app.use('/refunds', refunds)

app.use((err, req, res, next) => {
  const status = / not found$/.test(err.message) ? 404 : / already /.test(err.message) ? 409 : err.status || 500
  if (status >= 500) logger.error({ err: err.message, path: req.path }, 'request failed')
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message })
})

module.exports = app
