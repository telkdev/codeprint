const express = require('express')
const asyncHandler = require('../middleware/async-handler')
const paymentsService = require('../services/payments')

const router = express.Router()

router.post('/', asyncHandler(async (req, res) => {
  const { paymentId, reason } = req.body
  if (typeof paymentId !== 'string' || paymentId === '') return res.status(400).json({ error: 'paymentId is required' })
  const refund = await paymentsService.refundPayment(paymentId, reason || 'requested by the customer')
  console.log('refund issued', refund.id)
  res.status(201).json(refund)
}))

module.exports = router
