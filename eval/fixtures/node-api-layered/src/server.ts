import { createApp, createMemoryDb } from './app.ts'
import { config } from './config.ts'
import { logger } from './logger.ts'

const server = createApp({ db: createMemoryDb(), logger })

server.listen(config.port, () => {
  logger.info({ port: config.port }, 'listening')
})
