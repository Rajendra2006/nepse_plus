import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePg, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { Pool, PoolConfig } from 'pg';
import { ensureDatabaseSchema } from './bootstrap.ts';
import * as schema from './schema.ts';

// Load .env and .env.local immediately before any DB config reads process.env
dotenv.config({ path: path.resolve(process.cwd(), '.env'), quiet: true });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), override: true, quiet: true });

export type ActiveDb = NodePgDatabase<typeof schema>;

export interface DatabaseRuntimeInfo {
  mode: 'postgres' | 'pglite';
  target: string;
}

declare global {
  var _postgresPool: Pool | undefined;
  var _pgliteClient: PGlite | undefined;
  var _activeDb: ActiveDb | undefined;
  var _dbInitPromise: Promise<ActiveDb> | undefined;
  var _dbRuntimeInfo: DatabaseRuntimeInfo | undefined;
}

function buildPgPoolConfig(): PoolConfig | null {
  if (process.env.USE_LOCAL_DB === 'true') {
    return null;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const sslEnabled =
      process.env.SQL_SSL === 'true' ||
      databaseUrl.includes('sslmode=require') ||
      databaseUrl.includes('neon.tech') ||
      databaseUrl.includes('supabase.co');
    return {
      connectionString: databaseUrl,
      ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
      max: 10,
      connectionTimeoutMillis: 8000,
    };
  }

  const host = process.env.SQL_HOST?.trim();
  const database = process.env.SQL_DB_NAME?.trim();
  const user = (process.env.SQL_USER || process.env.SQL_ADMIN_USER)?.trim();
  const password = process.env.SQL_PASSWORD ?? process.env.SQL_ADMIN_PASSWORD;

  if (!host || !database || !user) {
    return null;
  }

  return {
    host,
    port: Number(process.env.SQL_PORT || 5432),
    user,
    password,
    database,
    ssl: process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    max: 10,
    connectionTimeoutMillis: 8000,
  };
}

async function initEmbeddedPglite(): Promise<ActiveDb> {
  const dataDir =
    process.env.LOCAL_DB_PATH?.trim() ||
    path.resolve(process.cwd(), '.data', 'nepse-pgdata');
  fs.mkdirSync(dataDir, { recursive: true });

  const client = new PGlite(dataDir);
  await client.waitReady;

  await ensureDatabaseSchema(async (sqlStmt) => {
    await client.exec(sqlStmt);
  });

  global._pgliteClient = client;
  global._dbRuntimeInfo = {
    mode: 'pglite',
    target: dataDir,
  };

  console.log(`[DB] Connected to embedded local PostgreSQL (PGlite) at ${dataDir}`);
  return drizzlePglite(client, { schema }) as unknown as ActiveDb;
}

async function initializeDatabase(): Promise<ActiveDb> {
  if (global._activeDb) {
    return global._activeDb;
  }

  const pgConfig = buildPgPoolConfig();
  const isStrictExternalEnv =
    Boolean(process.env.K_SERVICE) || process.env.REQUIRE_EXTERNAL_DB === 'true';

  if (pgConfig) {
    const pool = new Pool(pgConfig);
    pool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });

    try {
      const checkRes = await pool.query<{ tbl: string | null }>(
        "SELECT to_regclass('public.sectors') AS tbl"
      );
      if (!checkRes.rows[0]?.tbl) {
        await ensureDatabaseSchema(async (sqlStmt) => {
          await pool.query(sqlStmt);
        });
      }

      global._postgresPool = pool;
      global._dbRuntimeInfo = {
        mode: 'postgres',
        target: pgConfig.connectionString
          ? 'DATABASE_URL'
          : `${pgConfig.host}:${pgConfig.port ?? 5432}/${pgConfig.database}`,
      };
      global._activeDb = drizzlePg(pool, { schema });
      console.log(`[DB] Connected to PostgreSQL (${global._dbRuntimeInfo.target})`);
      return global._activeDb;
    } catch (err) {
      await pool.end().catch(() => {});
      if (isStrictExternalEnv) {
        throw err;
      }
      const reason = err instanceof Error ? err.message : String(err);
      console.warn(
        `[DB] External PostgreSQL unreachable (${reason}). Switching to embedded local PostgreSQL (PGlite) so the app can run locally.`
      );
    }
  }

  const localDb = await initEmbeddedPglite();
  global._activeDb = localDb;
  return localDb;
}

export async function ensureDatabaseReady(): Promise<ActiveDb> {
  if (global._activeDb) {
    return global._activeDb;
  }
  if (!global._dbInitPromise) {
    global._dbInitPromise = initializeDatabase().catch((err) => {
      global._dbInitPromise = undefined;
      throw err;
    });
  }
  return global._dbInitPromise;
}

export function getDatabaseRuntimeInfo(): DatabaseRuntimeInfo {
  return (
    global._dbRuntimeInfo || {
      mode: buildPgPoolConfig() ? 'postgres' : 'pglite',
      target: 'initializing',
    }
  );
}

export async function closeDatabase(): Promise<void> {
  if (global._postgresPool) {
    await global._postgresPool.end().catch(() => {});
    global._postgresPool = undefined;
  }
  if (global._pgliteClient) {
    await global._pgliteClient.close().catch(() => {});
    global._pgliteClient = undefined;
  }
  global._activeDb = undefined;
  global._dbInitPromise = undefined;
  global._dbRuntimeInfo = undefined;
}

export const db: ActiveDb = new Proxy({} as ActiveDb, {
  get(_target, prop) {
    if (!global._activeDb) {
      throw new Error(
        'Database accessed before initialization. Call ensureDatabaseReady() first.'
      );
    }
    const value = Reflect.get(global._activeDb as object, prop);
    return typeof value === 'function' ? value.bind(global._activeDb) : value;
  },
});
