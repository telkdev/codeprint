const express = require('express')
const customersService = require('../services/customers')

const router = express.Router()

router.post('/', async (req, res) => {
  const { name, email } = req.body
  if (typeof name !== 'string' || name.trim() === '') return res.status(400).json({ error: 'name is required' })
  if (typeof email !== 'string' || !email.includes('@')) return res.status(400).json({ error: 'email is not valid' })
  try {
    const customer = await customersService.createCustomer({ name: name.trim(), email: email.toLowerCase() })
    res.status(201).json(customer)
  } catch (err) {
    console.error('creating a customer failed:', err.message)
    res.status(500).json({ error: 'Could not create the customer' })
  }
})

router.get('/:id', async (req, res) => {
  try {
    res.json(await customersService.getCustomer(req.params.id))
  } catch (err) {
    res.status(404).json({ error: err.message })
  }
})

module.exports = router
