import { Connector, IpAddressTypes } from '@google-cloud/cloud-sql-connector'
import { Pool, types } from 'pg'
import { writeFileSync, unlinkSync } from 'fs'

// Parse NUMERIC/DECIMAL as float (default is string)
types.setTypeParser(1700, (val) => parseFloat(val))
// Parse INT8/BIGINT as int (default is string)
types.setTypeParser(20, (val) => parseInt(val, 10))

const g = globalThis as { _pgPool?: Promise<Pool>; _pgConnector?: Connector }

async function initPool(): Promise<Pool> {
  const credentials = JSON.parse(
    Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_BASE64!, 'base64').toString()
  )
  const tmpPath = `/tmp/gcp-ozellar-${Date.now()}.json`
  writeFileSync(tmpPath, JSON.stringify(credentials), { mode: 0o600 })
  process.env.GOOGLE_APPLICATION_CREDENTIALS = tmpPath

  const connector = new Connector()
  g._pgConnector = connector

  const clientOpts = await connector.getOptions({
    instanceConnectionName: process.env.CLOUD_SQL_INSTANCE_CONNECTION_NAME!,
    ipType: IpAddressTypes.PUBLIC,
  })

  try { unlinkSync(tmpPath) } catch (_) {}

  return new Pool({
    ...clientOpts,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
    max: 10,
  })
}

export function getPool(): Promise<Pool> {
  if (!g._pgPool) g._pgPool = initPool()
  return g._pgPool
}

export async function query<T = Record<string, unknown>>(
  sql: string, params?: unknown[]
): Promise<T[]> {
  const pool = await getPool()
  return (await pool.query(sql, params)).rows as T[]
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string, params?: unknown[]
): Promise<T | null> {
  const pool = await getPool()
  return ((await pool.query(sql, params)).rows[0] as T) ?? null
}
