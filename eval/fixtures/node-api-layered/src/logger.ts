import { config } from './config.ts'

export type Fields = Record<string, unknown>

export interface Logger {
  debug(fields: Fields, message: string): void
  info(fields: Fields, message: string): void
  warn(fields: Fields, message: string): void
  error(fields: Fields, message: string): void
}

const LEVELS = ['debug', 'info', 'warn', 'error']

function write(level: string, fields: Fields, message: string): void {
  if (LEVELS.indexOf(level) < LEVELS.indexOf(config.logLevel)) return
  process.stdout.write(`${JSON.stringify({ level, time: new Date().toISOString(), ...fields, msg: message })}\n`)
}

export const logger: Logger = {
  debug: (fields, message) => write('debug', fields, message),
  info: (fields, message) => write('info', fields, message),
  warn: (fields, message) => write('warn', fields, message),
  error: (fields, message) => write('error', fields, message),
}
