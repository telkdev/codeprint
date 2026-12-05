// A small JSON logger: logger.info({ some: 'fields' }, 'message') or logger.info('message').
function write(level, args) {
  if (process.env.LOG_SILENT) return
  const [first, ...rest] = args
  const entry = typeof first === 'object' && first !== null ? { ...first, msg: rest.join(' ') } : { msg: args.join(' ') }
  process.stdout.write(`${JSON.stringify({ level, time: new Date().toISOString(), ...entry })}\n`)
}

const logger = {
  info: (...args) => write('info', args),
  warn: (...args) => write('warn', args),
  error: (...args) => write('error', args),
}

module.exports = logger
