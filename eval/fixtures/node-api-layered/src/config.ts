export interface Config {
  port: number
  logLevel: string
  maxQuantity: number
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  return {
    port: Number(env.PORT ?? 3000),
    logLevel: env.LOG_LEVEL ?? 'info',
    maxQuantity: Number(env.MAX_QUANTITY ?? 20),
  }
}

export const config = loadConfig()
