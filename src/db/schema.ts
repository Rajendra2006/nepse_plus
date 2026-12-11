import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('USER'), // 'USER' | 'ADMIN'
  avatarUrl: text('avatar_url'),
  themePreference: text('theme_preference').notNull().default('light'), // 'light' | 'dark'
  timezonePreference: text('timezone_preference').notNull().default('Asia/Kathmandu'), // 'Asia/Kathmandu' | 'LOCAL'
  emailAlerts: boolean('email_alerts').notNull().default(true),
  priceAlerts: boolean('price_alerts').notNull().default(true),
  ipoAlerts: boolean('ipo_alerts').notNull().default(true),
  signalAlerts: boolean('signal_alerts').notNull().default(true),
  emailVerified: boolean('email_verified').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sectors = pgTable('sectors', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull().unique(),
  indexValue: doublePrecision('index_value').notNull(),
  indexChange: doublePrecision('index_change').notNull(),
  indexChangePct: doublePrecision('index_change_pct').notNull(),
  turnover: doublePrecision('turnover').notNull(),
  marketCap: doublePrecision('market_cap').notNull(),
});

export const companies = pgTable(
  'companies',
  {
    id: serial('id').primaryKey(),
    symbol: text('symbol').notNull().unique(),
    name: text('name').notNull(),
    sectorId: integer('sector_id')
      .references(() => sectors.id)
      .notNull(),
    ltp: doublePrecision('ltp').notNull(),
    previousClose: doublePrecision('previous_close').notNull(),
    openPrice: doublePrecision('open_price').notNull(),
    highPrice: doublePrecision('high_price').notNull(),
    lowPrice: doublePrecision('low_price').notNull(),
    change: doublePrecision('change').notNull(),
    changePct: doublePrecision('change_pct').notNull(),
    volume: integer('volume').notNull(),
    turnover: doublePrecision('turnover').notNull(),
    marketCap: doublePrecision('market_cap').notNull(),
    peRatio: doublePrecision('pe_ratio').notNull(),
    pbRatio: doublePrecision('pb_ratio').notNull(),
    eps: doublePrecision('eps').notNull(),
    roe: doublePrecision('roe').notNull(),
    roa: doublePrecision('roa').notNull(),
    debtToEquity: doublePrecision('debt_to_equity').notNull(),
    week52High: doublePrecision('week_52_high').notNull(),
    week52Low: doublePrecision('week_52_low').notNull(),
    paidUpCapital: doublePrecision('paid_up_capital').notNull(),
    vwap: doublePrecision('vwap').notNull().default(0),
    transactions: integer('transactions').notNull().default(0),
    dataSource: text('data_source').notNull().default('SIMULATED'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('companies_sector_idx').on(table.sectorId),
    index('companies_change_pct_idx').on(table.changePct),
  ]
);

export const dailyPrices = pgTable(
  'daily_prices',
  {
    id: serial('id').primaryKey(),
    companyId: integer('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    tradeDate: text('trade_date').notNull(), // YYYY-MM-DD
    open: doublePrecision('open').notNull(),
    high: doublePrecision('high').notNull(),
    low: doublePrecision('low').notNull(),
    close: doublePrecision('close').notNull(),
    volume: integer('volume').notNull(),
    turnover: doublePrecision('turnover').notNull(),
    dataSource: text('data_source').notNull().default('SIMULATED'),
  },
  (table) => [
    uniqueIndex('daily_prices_company_date_idx').on(table.companyId, table.tradeDate),
  ]
);

export const marketIndices = pgTable(
  'market_indices',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(), // 'NEPSE' | 'SENSITIVE' | 'FLOAT'
    tradeDate: text('trade_date').notNull(),
    value: doublePrecision('value').notNull(),
    change: doublePrecision('change').notNull(),
    changePct: doublePrecision('change_pct').notNull(),
    turnover: doublePrecision('turnover').notNull(),
    volume: integer('volume').notNull(),
    dataSource: text('data_source').notNull().default('SIMULATED'),
  },
  (table) => [
    uniqueIndex('market_indices_name_date_idx').on(table.name, table.tradeDate),
  ]
);

export const fundamentalReports = pgTable('fundamental_reports', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  fiscalYear: text('fiscal_year').notNull(),
  quarter: text('quarter').notNull(), // Q1, Q2, Q3, Q4, ANNUAL
  revenue: doublePrecision('revenue').notNull(),
  netProfit: doublePrecision('net_profit').notNull(),
  eps: doublePrecision('eps').notNull(),
  roe: doublePrecision('roe').notNull(),
  roa: doublePrecision('roa').notNull(),
  bookValue: doublePrecision('book_value').notNull(),
  debtToEquity: doublePrecision('debt_to_equity').notNull(),
});

export const corporateActions = pgTable('corporate_actions', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  fiscalYear: text('fiscal_year').notNull(),
  bonusSharePct: doublePrecision('bonus_share_pct').notNull(),
  cashDividendPct: doublePrecision('cash_dividend_pct').notNull(),
  totalDividendPct: doublePrecision('total_dividend_pct').notNull(),
  bookCloseDate: text('book_close_date').notNull(),
  agmDate: text('agm_date').notNull(),
});

export const brokers = pgTable('brokers', {
  id: serial('id').primaryKey(),
  brokerNo: integer('broker_no').notNull().unique(),
  name: text('name').notNull(),
  headquarters: text('headquarters').notNull(),
  phone: text('phone').notNull(),
  tmsUrl: text('tms_url').notNull(),
});

export const brokerSummaries = pgTable('broker_summaries', {
  id: serial('id').primaryKey(),
  brokerId: integer('broker_id')
    .references(() => brokers.id, { onDelete: 'cascade' })
    .notNull(),
  tradeDate: text('trade_date').notNull(),
  buyAmount: doublePrecision('buy_amount').notNull(),
  sellAmount: doublePrecision('sell_amount').notNull(),
  netAmount: doublePrecision('net_amount').notNull(),
  buyQuantity: integer('buy_quantity').notNull(),
  sellQuantity: integer('sell_quantity').notNull(),
  topStockSymbol: text('top_stock_symbol').notNull(),
});

export const ipoOfferings = pgTable('ipo_offerings', {
  id: serial('id').primaryKey(),
  symbol: text('symbol').notNull(),
  companyName: text('company_name').notNull(),
  sectorName: text('sector_name').notNull(),
  offeringType: text('offering_type').notNull(), // 'IPO' | 'FPO' | 'RIGHT_SHARE' | 'LOCAL_IPO'
  status: text('status').notNull(), // 'OPEN' | 'UPCOMING' | 'CLOSED' | 'ALLOTTED'
  issuePrice: doublePrecision('issue_price').notNull(),
  totalUnits: integer('total_units').notNull(),
  minUnits: integer('min_units').notNull(),
  maxUnits: integer('max_units').notNull(),
  openDate: text('open_date').notNull(),
  closeDate: text('close_date').notNull(),
  issueManager: text('issue_manager').notNull(),
  creditRating: text('credit_rating').notNull(),
  description: text('description').notNull(),
});

export const ipoAllotmentResults = pgTable(
  'ipo_allotment_results',
  {
    id: serial('id').primaryKey(),
    offeringId: integer('offering_id')
      .references(() => ipoOfferings.id, { onDelete: 'cascade' })
      .notNull(),
    boid: text('boid').notNull(),
    applicantName: text('applicant_name').notNull(),
    appliedUnits: integer('applied_units').notNull(),
    allottedUnits: integer('allotted_units').notNull(),
    status: text('status').notNull(), // 'ALLOTTED' | 'NOT_ALLOTTED'
  },
  (table) => [
    uniqueIndex('ipo_allotment_offering_boid_idx').on(table.offeringId, table.boid),
  ]
);

export const portfolioHoldings = pgTable('portfolio_holdings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  quantity: integer('quantity').notNull(),
  avgBuyPrice: doublePrecision('avg_buy_price').notNull(),
  realizedPnl: doublePrecision('realized_pnl').notNull().default(0),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const watchlists = pgTable('watchlists', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const watchlistItems = pgTable(
  'watchlist_items',
  {
    id: serial('id').primaryKey(),
    watchlistId: integer('watchlist_id')
      .references(() => watchlists.id, { onDelete: 'cascade' })
      .notNull(),
    companyId: integer('company_id')
      .references(() => companies.id, { onDelete: 'cascade' })
      .notNull(),
    targetHigh: doublePrecision('target_high'),
    targetLow: doublePrecision('target_low'),
    note: text('note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('watchlist_item_unique_idx').on(table.watchlistId, table.companyId),
  ]
);

export const savedScreenerFilters = pgTable('saved_screener_filters', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  filtersJson: text('filters_json').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tradingSignals = pgTable('trading_signals', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  action: text('action').notNull(), // 'BUY' | 'SELL' | 'HOLD' | 'ACCUMULATE'
  status: text('status').notNull().default('ACTIVE'), // 'ACTIVE' | 'TARGET_HIT' | 'STOPPED' | 'CLOSED'
  entryMin: doublePrecision('entry_min').notNull(),
  entryMax: doublePrecision('entry_max').notNull(),
  targetPrice: doublePrecision('target_price').notNull(),
  stopLoss: doublePrecision('stop_loss').notNull(),
  confidence: integer('confidence').notNull(),
  timeframe: text('timeframe').notNull(),
  rationale: text('rationale').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const newsArticles = pgTable('news_articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  category: text('category').notNull(), // 'MARKET' | 'BANKING' | 'HYDROPOWER' | 'IPO' | 'POLICY'
  relatedSymbols: text('related_symbols').notNull(),
  author: text('author').notNull(),
  imageUrl: text('image_url'),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  isFeatured: boolean('is_featured').notNull().default(false),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  category: text('category').notNull(), // 'PRICE_ALERT' | 'IPO' | 'SIGNAL' | 'SYSTEM'
  isRead: boolean('is_read').notNull().default(false),
  linkUrl: text('link_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const marketSyncState = pgTable('market_sync_state', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  dataSource: text('data_source').notNull().default('SIMULATED'),
  sourceProvider: text('source_provider').notNull().default('PostgreSQL Seed'),
  asOfDate: text('as_of_date').notNull(),
  asOfNptTime: text('as_of_npt_time').notNull(),
  totalTurnover: doublePrecision('total_turnover').notNull().default(0),
  totalVolume: integer('total_volume').notNull().default(0),
  totalTransactions: integer('total_transactions').notNull().default(0),
  totalScripsTraded: integer('total_scrips_traded').notNull().default(0),
  totalMarketCap: doublePrecision('total_market_cap').notNull().default(0),
  floatedMarketCap: doublePrecision('floated_market_cap').notNull().default(0),
  lastSyncedAt: timestamp('last_synced_at').defaultNow().notNull(),
});

// Relations
export const sectorsRelations = relations(sectors, ({ many }) => ({
  companies: many(companies),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  sector: one(sectors, {
    fields: [companies.sectorId],
    references: [sectors.id],
  }),
  dailyPrices: many(dailyPrices),
  fundamentalReports: many(fundamentalReports),
  corporateActions: many(corporateActions),
  tradingSignals: many(tradingSignals),
}));

export const dailyPricesRelations = relations(dailyPrices, ({ one }) => ({
  company: one(companies, {
    fields: [dailyPrices.companyId],
    references: [companies.id],
  }),
}));

export const fundamentalReportsRelations = relations(fundamentalReports, ({ one }) => ({
  company: one(companies, {
    fields: [fundamentalReports.companyId],
    references: [companies.id],
  }),
}));

export const corporateActionsRelations = relations(corporateActions, ({ one }) => ({
  company: one(companies, {
    fields: [corporateActions.companyId],
    references: [companies.id],
  }),
}));

export const brokersRelations = relations(brokers, ({ many }) => ({
  summaries: many(brokerSummaries),
}));

export const brokerSummariesRelations = relations(brokerSummaries, ({ one }) => ({
  broker: one(brokers, {
    fields: [brokerSummaries.brokerId],
    references: [brokers.id],
  }),
}));

export const ipoOfferingsRelations = relations(ipoOfferings, ({ many }) => ({
  allotmentResults: many(ipoAllotmentResults),
}));

export const ipoAllotmentResultsRelations = relations(ipoAllotmentResults, ({ one }) => ({
  offering: one(ipoOfferings, {
    fields: [ipoAllotmentResults.offeringId],
    references: [ipoOfferings.id],
  }),
}));

export const portfolioHoldingsRelations = relations(portfolioHoldings, ({ one }) => ({
  user: one(users, {
    fields: [portfolioHoldings.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [portfolioHoldings.companyId],
    references: [companies.id],
  }),
}));

export const watchlistsRelations = relations(watchlists, ({ one, many }) => ({
  user: one(users, {
    fields: [watchlists.userId],
    references: [users.id],
  }),
  items: many(watchlistItems),
}));

export const watchlistItemsRelations = relations(watchlistItems, ({ one }) => ({
  watchlist: one(watchlists, {
    fields: [watchlistItems.watchlistId],
    references: [watchlists.id],
  }),
  company: one(companies, {
    fields: [watchlistItems.companyId],
    references: [companies.id],
  }),
}));

export const tradingSignalsRelations = relations(tradingSignals, ({ one }) => ({
  company: one(companies, {
    fields: [tradingSignals.companyId],
    references: [companies.id],
  }),
}));
