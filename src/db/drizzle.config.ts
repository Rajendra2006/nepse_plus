import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

const databaseUrl = process.env.DATABASE_URL?.trim();
const sqlHost = process.env.SQL_HOST?.trim();
const sqlDbName = process.env.SQL_DB_NAME?.trim();
const user = (process.env.SQL_ADMIN_USER || process.env.SQL_USER)?.trim();
const password = process.env.SQL_ADMIN_PASSWORD ?? process.env.SQL_PASSWORD ?? '';
const port = Number(process.env.SQL_PORT || 5432);
const ssl = process.env.SQL_SSL === 'true' ? 'require' : false;

if (!databaseUrl && (!sqlHost || !sqlDbName || !user)) {
  throw new Error(
    'Set DATABASE_URL or SQL_HOST + SQL_DB_NAME + SQL_USER in .env to push Drizzle migrations to an external PostgreSQL database. (For local development without external Postgres, npm run dev uses embedded PGlite automatically.)'
  );
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: databaseUrl
    ? {
        url: databaseUrl,
      }
    : {
        host: sqlHost!,
        port,
        user: user!,
        password,
        database: sqlDbName!,
        ssl,
      },
  verbose: true,
});
