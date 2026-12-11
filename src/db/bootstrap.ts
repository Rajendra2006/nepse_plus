/**
 * Idempotent PostgreSQL DDL bootstrap matching src/db/schema.ts.
 * Ensures a fresh local PostgreSQL database or embedded PGlite database
 * automatically has all required tables, columns, and indexes on startup.
 */
const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" serial PRIMARY KEY NOT NULL,
    "uid" text NOT NULL UNIQUE,
    "email" text NOT NULL UNIQUE,
    "name" text NOT NULL,
    "password_hash" text,
    "role" text DEFAULT 'USER' NOT NULL,
    "avatar_url" text,
    "theme_preference" text DEFAULT 'light' NOT NULL,
    "timezone_preference" text DEFAULT 'Asia/Kathmandu' NOT NULL,
    "email_alerts" boolean DEFAULT true NOT NULL,
    "price_alerts" boolean DEFAULT true NOT NULL,
    "ipo_alerts" boolean DEFAULT true NOT NULL,
    "signal_alerts" boolean DEFAULT true NOT NULL,
    "email_verified" boolean DEFAULT true NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  );`,
  `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "timezone_preference" text DEFAULT 'Asia/Kathmandu' NOT NULL;`,

  `CREATE TABLE IF NOT EXISTS "sectors" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" text NOT NULL UNIQUE,
    "name" text NOT NULL UNIQUE,
    "index_value" double precision NOT NULL,
    "index_change" double precision NOT NULL,
    "index_change_pct" double precision NOT NULL,
    "turnover" double precision NOT NULL,
    "market_cap" double precision NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "companies" (
    "id" serial PRIMARY KEY NOT NULL,
    "symbol" text NOT NULL UNIQUE,
    "name" text NOT NULL,
    "sector_id" integer NOT NULL REFERENCES "sectors"("id"),
    "ltp" double precision NOT NULL,
    "previous_close" double precision NOT NULL,
    "open_price" double precision NOT NULL,
    "high_price" double precision NOT NULL,
    "low_price" double precision NOT NULL,
    "change" double precision NOT NULL,
    "change_pct" double precision NOT NULL,
    "volume" integer NOT NULL,
    "turnover" double precision NOT NULL,
    "market_cap" double precision NOT NULL,
    "pe_ratio" double precision NOT NULL,
    "pb_ratio" double precision NOT NULL,
    "eps" double precision NOT NULL,
    "roe" double precision NOT NULL,
    "roa" double precision NOT NULL,
    "debt_to_equity" double precision NOT NULL,
    "week_52_high" double precision NOT NULL,
    "week_52_low" double precision NOT NULL,
    "paid_up_capital" double precision NOT NULL,
    "vwap" double precision DEFAULT 0 NOT NULL,
    "transactions" integer DEFAULT 0 NOT NULL,
    "data_source" text DEFAULT 'SIMULATED' NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  );`,
  `ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "vwap" double precision DEFAULT 0 NOT NULL;`,
  `ALTER TABLE "companies" ADD COLUMN IF NOT EXISTS "transactions" integer DEFAULT 0 NOT NULL;`,
  `CREATE INDEX IF NOT EXISTS "companies_sector_idx" ON "companies" ("sector_id");`,
  `CREATE INDEX IF NOT EXISTS "companies_change_pct_idx" ON "companies" ("change_pct");`,

  `CREATE TABLE IF NOT EXISTS "daily_prices" (
    "id" serial PRIMARY KEY NOT NULL,
    "company_id" integer NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
    "trade_date" text NOT NULL,
    "open" double precision NOT NULL,
    "high" double precision NOT NULL,
    "low" double precision NOT NULL,
    "close" double precision NOT NULL,
    "volume" integer NOT NULL,
    "turnover" double precision NOT NULL,
    "data_source" text DEFAULT 'SIMULATED' NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "daily_prices_company_date_idx" ON "daily_prices" ("company_id", "trade_date");`,

  `CREATE TABLE IF NOT EXISTS "market_indices" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "trade_date" text NOT NULL,
    "value" double precision NOT NULL,
    "change" double precision NOT NULL,
    "change_pct" double precision NOT NULL,
    "turnover" double precision NOT NULL,
    "volume" integer NOT NULL,
    "data_source" text DEFAULT 'SIMULATED' NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "market_indices_name_date_idx" ON "market_indices" ("name", "trade_date");`,

  `CREATE TABLE IF NOT EXISTS "fundamental_reports" (
    "id" serial PRIMARY KEY NOT NULL,
    "company_id" integer NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
    "fiscal_year" text NOT NULL,
    "quarter" text NOT NULL,
    "revenue" double precision NOT NULL,
    "net_profit" double precision NOT NULL,
    "eps" double precision NOT NULL,
    "roe" double precision NOT NULL,
    "roa" double precision NOT NULL,
    "book_value" double precision NOT NULL,
    "debt_to_equity" double precision NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "corporate_actions" (
    "id" serial PRIMARY KEY NOT NULL,
    "company_id" integer NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
    "fiscal_year" text NOT NULL,
    "bonus_share_pct" double precision NOT NULL,
    "cash_dividend_pct" double precision NOT NULL,
    "total_dividend_pct" double precision NOT NULL,
    "book_close_date" text NOT NULL,
    "agm_date" text NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "brokers" (
    "id" serial PRIMARY KEY NOT NULL,
    "broker_no" integer NOT NULL UNIQUE,
    "name" text NOT NULL,
    "headquarters" text NOT NULL,
    "phone" text NOT NULL,
    "tms_url" text NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "broker_summaries" (
    "id" serial PRIMARY KEY NOT NULL,
    "broker_id" integer NOT NULL REFERENCES "brokers"("id") ON DELETE CASCADE,
    "trade_date" text NOT NULL,
    "buy_amount" double precision NOT NULL,
    "sell_amount" double precision NOT NULL,
    "net_amount" double precision NOT NULL,
    "buy_quantity" integer NOT NULL,
    "sell_quantity" integer NOT NULL,
    "top_stock_symbol" text NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "ipo_offerings" (
    "id" serial PRIMARY KEY NOT NULL,
    "symbol" text NOT NULL,
    "company_name" text NOT NULL,
    "sector_name" text NOT NULL,
    "offering_type" text NOT NULL,
    "status" text NOT NULL,
    "issue_price" double precision NOT NULL,
    "total_units" integer NOT NULL,
    "min_units" integer NOT NULL,
    "max_units" integer NOT NULL,
    "open_date" text NOT NULL,
    "close_date" text NOT NULL,
    "issue_manager" text NOT NULL,
    "credit_rating" text NOT NULL,
    "description" text NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "ipo_allotment_results" (
    "id" serial PRIMARY KEY NOT NULL,
    "offering_id" integer NOT NULL REFERENCES "ipo_offerings"("id") ON DELETE CASCADE,
    "boid" text NOT NULL,
    "applicant_name" text NOT NULL,
    "applied_units" integer NOT NULL,
    "allotted_units" integer NOT NULL,
    "status" text NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ipo_allotment_offering_boid_idx" ON "ipo_allotment_results" ("offering_id", "boid");`,

  `CREATE TABLE IF NOT EXISTS "portfolio_holdings" (
    "id" serial PRIMARY KEY NOT NULL,
    "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "company_id" integer NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
    "quantity" integer NOT NULL,
    "avg_buy_price" double precision NOT NULL,
    "realized_pnl" double precision DEFAULT 0 NOT NULL,
    "notes" text,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "watchlists" (
    "id" serial PRIMARY KEY NOT NULL,
    "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "watchlist_items" (
    "id" serial PRIMARY KEY NOT NULL,
    "watchlist_id" integer NOT NULL REFERENCES "watchlists"("id") ON DELETE CASCADE,
    "company_id" integer NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
    "target_high" double precision,
    "target_low" double precision,
    "note" text,
    "created_at" timestamp DEFAULT now() NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "watchlist_item_unique_idx" ON "watchlist_items" ("watchlist_id", "company_id");`,

  `CREATE TABLE IF NOT EXISTS "saved_screener_filters" (
    "id" serial PRIMARY KEY NOT NULL,
    "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "filters_json" text NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "trading_signals" (
    "id" serial PRIMARY KEY NOT NULL,
    "company_id" integer NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
    "action" text NOT NULL,
    "status" text DEFAULT 'ACTIVE' NOT NULL,
    "entry_min" double precision NOT NULL,
    "entry_max" double precision NOT NULL,
    "target_price" double precision NOT NULL,
    "stop_loss" double precision NOT NULL,
    "confidence" integer NOT NULL,
    "timeframe" text NOT NULL,
    "rationale" text NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "news_articles" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" text NOT NULL UNIQUE,
    "title" text NOT NULL,
    "summary" text NOT NULL,
    "content" text NOT NULL,
    "category" text NOT NULL,
    "related_symbols" text NOT NULL,
    "author" text NOT NULL,
    "image_url" text,
    "published_at" timestamp DEFAULT now() NOT NULL,
    "is_featured" boolean DEFAULT false NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "notifications" (
    "id" serial PRIMARY KEY NOT NULL,
    "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "title" text NOT NULL,
    "message" text NOT NULL,
    "category" text NOT NULL,
    "is_read" boolean DEFAULT false NOT NULL,
    "link_url" text,
    "created_at" timestamp DEFAULT now() NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS "market_sync_state" (
    "id" serial PRIMARY KEY NOT NULL,
    "key" text NOT NULL UNIQUE,
    "data_source" text DEFAULT 'SIMULATED' NOT NULL,
    "source_provider" text DEFAULT 'PostgreSQL Seed' NOT NULL,
    "as_of_date" text NOT NULL,
    "as_of_npt_time" text NOT NULL,
    "total_turnover" double precision DEFAULT 0 NOT NULL,
    "total_volume" integer DEFAULT 0 NOT NULL,
    "total_transactions" integer DEFAULT 0 NOT NULL,
    "total_scrips_traded" integer DEFAULT 0 NOT NULL,
    "total_market_cap" double precision DEFAULT 0 NOT NULL,
    "floated_market_cap" double precision DEFAULT 0 NOT NULL,
    "last_synced_at" timestamp DEFAULT now() NOT NULL
  );`,
];

export async function ensureDatabaseSchema(
  executeSql: (statement: string) => Promise<unknown>
): Promise<void> {
  for (const stmt of SCHEMA_STATEMENTS) {
    await executeSql(stmt);
  }
}
