const express = require('express')
const Joi = require('joi')
const logger = require('../logger')
const ordersService = require('../services/orders')

const router = express.Router()

const createOrderSchema = Joi.object({
  customerId: Joi.string().required(),
  items: Joi.array().items(Joi.object({ sku: Joi.string().required(), quantity: Joi.number().integer().min(1).required() })).min(1).required(),
})

router.post('/', async (req, res) => {
  const { error, value } = createOrderSchema.validate(req.body)
  if (error) return res.status(400).json({ error: error.message })
  try {
    const order = await ordersService.createOrder(value)
    res.status(201).json(order)
  } catch (err) {
    logger.error({ err: err.message, customerId: value.customerId }, 'creating an order failed')
    res.status(err.message.endsWith('not found') ? 404 : 500).json({ error: err.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    res.json(await ordersService.getOrder(req.params.id))
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

module.exports = router
