const express = require('express')
const Joi = require('joi')
const asyncHandler = require('../middleware/async-handler')
const logger = require('../logger')
const paymentsService = require('../services/payments')

const router = express.Router()

const captureSchema = Joi.object({
  orderId: Joi.string().required(),
  amount: Joi.number().positive().required(),
})

router.post('/', asyncHandler(async (req, res) => {
  const { error, value } = captureSchema.validate(req.body)
  if (error) return res.status(400).json({ error: error.message })
  const payment = await paymentsService.capturePayment(value.orderId, value.amount)
  logger.info(`payment ${payment.id} captured for order ${value.orderId}`)
  res.status(201).json(payment)
}))

router.get('/:id', asyncHandler(async (req, res) => {
  res.json(await paymentsService.getPayment(req.params.id))
}))

module.exports = router
