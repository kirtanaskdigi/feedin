import { Pool, neonConfig } from '@neondatabase/serverless'

neonConfig.poolQueryViaFetch = true

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Check your .env.local or environment variables.',
  )
}

const globalForDb = globalThis as unknown as {
  __neonPool?: Pool
}

export const pool =
  globalForDb.__neonPool ??
  new Pool({
    connectionString,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__neonPool = pool
}
