import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router, Request, Response, NextFunction } from 'express';
import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db, getDatabaseRuntimeInfo } from '../db/index.ts';
import {
  brokerSummaries,
  brokers,
  companies,
  corporateActions,
  dailyPrices,
  fundamentalReports,
  ipoAllotmentResults,
  ipoOfferings,
  marketIndices,
  marketSyncState,
  newsArticles,
  notifications,
  portfolioHoldings,
  savedScreenerFilters,
  sectors,
  tradingSignals,
  users,
  watchlistItems,
  watchlists,
} from '../db/schema.ts';
import { ensureDatabaseSeeded } from '../db/seedData.ts';
import {
  AuthRequest,
  optionalAuth,
  requireAdmin,
  requireAuth,
  sanitizeUser,
  signSessionToken,
} from '../middleware/auth.ts';
import { calculateMarketBreadth, calculatePortfolioSummary } from '../lib/marketMath.ts';
import { getNepseMarketSchedule } from '../lib/nepseTime.ts';
import { ensureInitialNepseSync, syncOfficialNepseData } from '../services/nepseSync.ts';
import {
  adminIpoSchema,
  adminNewsSchema,
  adminSignalSchema,
  boidCheckSchema,
  holdingCreateSchema,
  holdingUpdateSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
  screenerFilterSaveSchema,
  watchlistCreateSchema,
  watchlistItemCreateSchema,
  watchlistItemUpdateSchema,
} from '../validations/schemas.ts';

export const apiRouter = Router();

// Lazy seed & initial NEPSE live sync guard on API traffic (never at module load)
apiRouter.use(async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureDatabaseSeeded();
    await ensureInitialNepseSync();
    next();
  } catch (error) {
    console.error('Database seed initialization error:', error);
    res.status(503).json({
      error: 'Market database is initializing or temporarily unavailable.',
    });
  }
});

apiRouter.get('/health', async (_req, res) => {
  const [syncRow] = await db
    .select()
    .from(marketSyncState)
    .where(eq(marketSyncState.key, 'nepse_live'))
    .limit(1);
  const dbInfo = getDatabaseRuntimeInfo();
  res.json({
    ok: true,
    dbMode: dbInfo.mode,
    dataSource: syncRow?.dataSource || 'SIMULATED',
    schedule: getNepseMarketSchedule(),
  });
});

apiRouter.get('/market/schedule', async (_req: Request, res: Response) => {
  const [syncRow] = await db
    .select()
    .from(marketSyncState)
    .where(eq(marketSyncState.key, 'nepse_live'))
    .limit(1);
  return res.json({
    schedule: getNepseMarketSchedule(),
    syncState: syncRow
      ? {
          dataSource: syncRow.dataSource,
          sourceProvider: syncRow.sourceProvider,
          asOfDate: syncRow.asOfDate,
          asOfNptTime: syncRow.asOfNptTime,
          totalTurnover: syncRow.totalTurnover,
          totalVolume: syncRow.totalVolume,
          totalTransactions: syncRow.totalTransactions,
          totalScripsTraded: syncRow.totalScripsTraded,
          totalMarketCap: syncRow.totalMarketCap,
          floatedMarketCap: syncRow.floatedMarketCap,
          lastSyncedAt: syncRow.lastSyncedAt.toISOString(),
        }
      : null,
  });
});

apiRouter.post('/market/sync-official', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const isAdmin = req.authUser?.role === 'ADMIN';
    const result = await syncOfficialNepseData({ force: isAdmin });
    return res.json({
      ...result,
      schedule: getNepseMarketSchedule(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to sync live NEPSE feed right now.';
    return res.status(502).json({ error: msg });
  }
});

// ==================== AUTH ROUTES ====================
apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
  }
  const email = parsed.data.email.toLowerCase();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const safeUser = sanitizeUser(user);
  const token = signSessionToken({
    userId: safeUser.id,
    uid: safeUser.uid,
    email: safeUser.email,
    role: safeUser.role,
  });
  return res.json({ token, user: safeUser });
});

apiRouter.post('/auth/register', async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const uid = `local-${crypto.randomUUID()}`;
  const [created] = await db
    .insert(users)
    .values({
      uid,
      email,
      name: parsed.data.name.trim(),
      passwordHash,
      role: 'USER',
      avatarUrl: '/src/assets/images/investor_profile_avatar_1796562425702.jpg',
      emailVerified: true,
    })
    .returning();

  // Create default watchlist & welcome notification
  await db.insert(watchlists).values({ userId: created.id, name: 'My Watchlist' });
  await db.insert(notifications).values({
    userId: created.id,
    title: 'Welcome to NEPSE Pulse',
    message: 'Your investor account is active. Explore simulated NEPSE analytics, IPO checks, and portfolio tracking.',
    category: 'SYSTEM',
    linkUrl: '/portfolio',
  });

  const safeUser = sanitizeUser(created);
  const token = signSessionToken({
    userId: safeUser.id,
    uid: safeUser.uid,
    email: safeUser.email,
    role: safeUser.role,
  });
  return res.status(201).json({ token, user: safeUser });
});

apiRouter.post('/auth/reset-password', async (req: Request, res: Response) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email' });
  }
  return res.json({
    ok: true,
    message: `If an account exists for ${parsed.data.email}, a password reset link has been queued.`,
  });
});

apiRouter.post('/auth/firebase-sync', requireAuth, async (req: AuthRequest, res: Response) => {
  return res.json({ user: req.authUser });
});

apiRouter.get('/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  return res.json({ user: req.authUser });
});

// ==================== GLOBAL COMMAND SEARCH ====================
apiRouter.get('/search', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({ stocks: [], brokers: [], news: [], ipos: [] });
  }
  const pattern = `%${q}%`;
  const [matchedStocks, matchedBrokers, matchedNews, matchedIpos] = await Promise.all([
    db
      .select({
        symbol: companies.symbol,
        name: companies.name,
        ltp: companies.ltp,
        changePct: companies.changePct,
      })
      .from(companies)
      .where(or(ilike(companies.symbol, pattern), ilike(companies.name, pattern)))
      .limit(6),
    db
      .select({
        brokerNo: brokers.brokerNo,
        name: brokers.name,
        headquarters: brokers.headquarters,
      })
      .from(brokers)
      .where(
        or(
          ilike(brokers.name, pattern),
          sql`CAST(${brokers.brokerNo} AS TEXT) ILIKE ${pattern}`
        )
      )
      .limit(4),
    db
      .select({
        id: newsArticles.id,
        slug: newsArticles.slug,
        title: newsArticles.title,
        category: newsArticles.category,
      })
      .from(newsArticles)
      .where(or(ilike(newsArticles.title, pattern), ilike(newsArticles.relatedSymbols, pattern)))
      .limit(4),
    db
      .select({
        id: ipoOfferings.id,
        symbol: ipoOfferings.symbol,
        companyName: ipoOfferings.companyName,
        status: ipoOfferings.status,
      })
      .from(ipoOfferings)
      .where(or(ilike(ipoOfferings.symbol, pattern), ilike(ipoOfferings.companyName, pattern)))
      .limit(4),
  ]);

  return res.json({
    stocks: matchedStocks,
    brokers: matchedBrokers,
    news: matchedNews,
    ipos: matchedIpos,
  });
});

// ==================== MARKET OVERVIEW ====================
apiRouter.get('/market/overview', async (_req: Request, res: Response) => {
  const [allCompanies, allSectors, indexRows, syncRows] = await Promise.all([
    db
      .select({
        id: companies.id,
        symbol: companies.symbol,
        name: companies.name,
        sectorId: companies.sectorId,
        ltp: companies.ltp,
        previousClose: companies.previousClose,
        change: companies.change,
        changePct: companies.changePct,
        volume: companies.volume,
        turnover: companies.turnover,
        marketCap: companies.marketCap,
        peRatio: companies.peRatio,
        eps: companies.eps,
        roe: companies.roe,
        week52High: companies.week52High,
        week52Low: companies.week52Low,
        dataSource: companies.dataSource,
      })
      .from(companies),
    db.select().from(sectors).orderBy(desc(sectors.turnover)),
    db.select().from(marketIndices).orderBy(asc(marketIndices.tradeDate)),
    db.select().from(marketSyncState).where(eq(marketSyncState.key, 'nepse_live')).limit(1),
  ]);

  const syncRow = syncRows[0] || null;
  const sectorNameMap = new Map(allSectors.map((s) => [s.id, s.name]));
  const enriched = allCompanies.map((c) => ({
    ...c,
    sectorName: sectorNameMap.get(c.sectorId) || 'Other',
  }));

  const nepseHistory = indexRows.filter((r) => r.name === 'NEPSE');
  const sensitiveHistory = indexRows.filter((r) => r.name === 'SENSITIVE');
  const floatHistory = indexRows.filter((r) => r.name === 'FLOAT');

  const latestNepse = nepseHistory[nepseHistory.length - 1] || null;
  const latestSensitive = sensitiveHistory[sensitiveHistory.length - 1] || null;
  const latestFloat = floatHistory[floatHistory.length - 1] || null;

  const sumTurnover = enriched.reduce((sum, c) => sum + c.turnover, 0);
  const sumVolume = enriched.reduce((sum, c) => sum + c.volume, 0);
  const sumMarketCap = enriched.reduce((sum, c) => sum + c.marketCap, 0);
  const breadth = calculateMarketBreadth(enriched.map((c) => c.changePct));

  const useOfficialTotals = syncRow?.dataSource === 'OFFICIAL_NEPSE' && syncRow.totalTurnover > 0;

  const topGainers = [...enriched].sort((a, b) => b.changePct - a.changePct).slice(0, 7);
  const topLosers = [...enriched].sort((a, b) => a.changePct - b.changePct).slice(0, 7);
  const topTurnover = [...enriched].sort((a, b) => b.turnover - a.turnover).slice(0, 7);

  return res.json({
    dataSource: syncRow?.dataSource || 'SIMULATED',
    syncState: syncRow
      ? {
          dataSource: syncRow.dataSource,
          sourceProvider: syncRow.sourceProvider,
          asOfDate: syncRow.asOfDate,
          asOfNptTime: syncRow.asOfNptTime,
          totalTurnover: syncRow.totalTurnover,
          totalVolume: syncRow.totalVolume,
          totalTransactions: syncRow.totalTransactions,
          totalScripsTraded: syncRow.totalScripsTraded,
          totalMarketCap: syncRow.totalMarketCap,
          floatedMarketCap: syncRow.floatedMarketCap,
          lastSyncedAt: syncRow.lastSyncedAt.toISOString(),
        }
      : null,
    marketSchedule: getNepseMarketSchedule(),
    indices: {
      nepse: latestNepse,
      sensitive: latestSensitive,
      float: latestFloat,
    },
    nepseHistory,
    totals: {
      turnover: useOfficialTotals ? syncRow.totalTurnover : sumTurnover,
      volume: useOfficialTotals ? syncRow.totalVolume : sumVolume,
      marketCap: useOfficialTotals && syncRow.totalMarketCap > 0 ? syncRow.totalMarketCap : sumMarketCap,
      floatedMarketCap: syncRow?.floatedMarketCap ?? 0,
      totalTransactions: syncRow?.totalTransactions ?? 0,
      tradedCompanies: useOfficialTotals && syncRow.totalScripsTraded > 0 ? syncRow.totalScripsTraded : enriched.length,
    },
    breadth,
    topGainers,
    topLosers,
    topTurnover,
    sectors: allSectors,
  });
});

// ==================== STOCK SCREENER ====================
apiRouter.get('/stocks', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const sectorSlug = String(req.query.sector || '').trim();
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const minVolume = req.query.minVolume ? Number(req.query.minVolume) : null;
  const minMcap = req.query.minMcap ? Number(req.query.minMcap) : null;
  const maxPe = req.query.maxPe ? Number(req.query.maxPe) : null;
  const minEps = req.query.minEps ? Number(req.query.minEps) : null;
  const minRoe = req.query.minRoe ? Number(req.query.minRoe) : null;
  const sortBy = String(req.query.sortBy || 'turnover');
  const sortDir = String(req.query.sortDir || 'desc') === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(5, Number(req.query.limit || 15)));

  const [allCompanies, allSectors] = await Promise.all([
    db.select().from(companies),
    db.select().from(sectors),
  ]);

  const sectorById = new Map(allSectors.map((s) => [s.id, s]));

  let filtered = allCompanies.map((c) => {
    const sec = sectorById.get(c.sectorId);
    return {
      ...c,
      sectorName: sec?.name || 'Other',
      sectorSlug: sec?.slug || 'others',
    };
  });

  if (q) {
    filtered = filtered.filter(
      (c) => c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
  }
  if (sectorSlug && sectorSlug !== 'all') {
    filtered = filtered.filter((c) => c.sectorSlug === sectorSlug);
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    filtered = filtered.filter((c) => c.ltp >= minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    filtered = filtered.filter((c) => c.ltp <= maxPrice);
  }
  if (minVolume !== null && !Number.isNaN(minVolume)) {
    filtered = filtered.filter((c) => c.volume >= minVolume);
  }
  if (minMcap !== null && !Number.isNaN(minMcap)) {
    // minMcap passed in Arba (billions)
    filtered = filtered.filter((c) => c.marketCap >= minMcap * 1_000_000_000);
  }
  if (maxPe !== null && !Number.isNaN(maxPe)) {
    filtered = filtered.filter((c) => c.peRatio <= maxPe);
  }
  if (minEps !== null && !Number.isNaN(minEps)) {
    filtered = filtered.filter((c) => c.eps >= minEps);
  }
  if (minRoe !== null && !Number.isNaN(minRoe)) {
    filtered = filtered.filter((c) => c.roe >= minRoe);
  }

  const numericKeys = new Set([
    'ltp',
    'changePct',
    'volume',
    'turnover',
    'marketCap',
    'peRatio',
    'eps',
    'roe',
  ]);

  filtered.sort((a, b) => {
    if (sortBy === 'symbol') {
      return sortDir === 'asc'
        ? a.symbol.localeCompare(b.symbol)
        : b.symbol.localeCompare(a.symbol);
    }
    const key = numericKeys.has(sortBy) ? (sortBy as keyof typeof a) : 'turnover';
    const av = Number(a[key] ?? 0);
    const bv = Number(b[key] ?? 0);
    return sortDir === 'asc' ? av - bv : bv - av;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = filtered.slice(start, start + limit);

  return res.json({
    items,
    sectors: allSectors,
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
    },
  });
});

// ==================== STOCK DETAIL ====================
apiRouter.get('/stocks/:symbol', async (req: Request, res: Response) => {
  const symbol = String(req.params.symbol || '').toUpperCase();
  const rows = await db
    .select()
    .from(companies)
    .where(eq(companies.symbol, symbol))
    .limit(1);

  if (!rows[0]) {
    return res.status(404).json({ error: `Stock symbol ${symbol} not found` });
  }
  const company = rows[0];
  const [sectorRows, prices, reports, actions, signals] = await Promise.all([
    db.select().from(sectors).where(eq(sectors.id, company.sectorId)).limit(1),
    db
      .select()
      .from(dailyPrices)
      .where(eq(dailyPrices.companyId, company.id))
      .orderBy(asc(dailyPrices.tradeDate)),
    db
      .select()
      .from(fundamentalReports)
      .where(eq(fundamentalReports.companyId, company.id)),
    db
      .select()
      .from(corporateActions)
      .where(eq(corporateActions.companyId, company.id)),
    db
      .select()
      .from(tradingSignals)
      .where(eq(tradingSignals.companyId, company.id))
      .orderBy(desc(tradingSignals.createdAt)),
  ]);

  return res.json({
    company: {
      ...company,
      sectorName: sectorRows[0]?.name || 'Other',
      sectorSlug: sectorRows[0]?.slug || 'others',
    },
    prices,
    fundamentalReports: reports,
    corporateActions: actions,
    signals,
  });
});

// ==================== HEATMAP & SECTORS ====================
apiRouter.get('/heatmap', async (_req: Request, res: Response) => {
  const [allSectors, allCompanies] = await Promise.all([
    db.select().from(sectors),
    db.select().from(companies),
  ]);
  const grouped = allSectors.map((sec) => {
    const items = allCompanies
      .filter((c) => c.sectorId === sec.id)
      .sort((a, b) => b.marketCap - a.marketCap);
    return {
      ...sec,
      companies: items,
    };
  });
  return res.json({ sectors: grouped });
});

apiRouter.get('/sectors', async (_req: Request, res: Response) => {
  const [allSectors, allCompanies] = await Promise.all([
    db.select().from(sectors).orderBy(desc(sectors.turnover)),
    db.select().from(companies),
  ]);

  const data = allSectors.map((sec) => {
    const members = allCompanies
      .filter((c) => c.sectorId === sec.id)
      .sort((a, b) => b.turnover - a.turnover);
    return {
      ...sec,
      companyCount: members.length,
      advancing: members.filter((m) => m.changePct > 0).length,
      declining: members.filter((m) => m.changePct < 0).length,
      companies: members,
    };
  });
  return res.json({ sectors: data });
});

// ==================== BROKERS ====================
apiRouter.get('/brokers', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const sortBy = String(req.query.sortBy || 'buyAmount');

  const rows = await db
    .select({
      id: brokers.id,
      brokerNo: brokers.brokerNo,
      name: brokers.name,
      headquarters: brokers.headquarters,
      phone: brokers.phone,
      tmsUrl: brokers.tmsUrl,
      tradeDate: brokerSummaries.tradeDate,
      buyAmount: brokerSummaries.buyAmount,
      sellAmount: brokerSummaries.sellAmount,
      netAmount: brokerSummaries.netAmount,
      buyQuantity: brokerSummaries.buyQuantity,
      sellQuantity: brokerSummaries.sellQuantity,
      topStockSymbol: brokerSummaries.topStockSymbol,
    })
    .from(brokers)
    .innerJoin(brokerSummaries, eq(brokers.id, brokerSummaries.brokerId));

  let filtered = rows;
  if (q) {
    filtered = rows.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        String(b.brokerNo).includes(q) ||
        b.topStockSymbol.toLowerCase().includes(q)
    );
  }

  filtered.sort((a, b) => {
    if (sortBy === 'netAmount') return b.netAmount - a.netAmount;
    if (sortBy === 'sellAmount') return b.sellAmount - a.sellAmount;
    if (sortBy === 'totalTurnover') {
      return b.buyAmount + b.sellAmount - (a.buyAmount + a.sellAmount);
    }
    return b.buyAmount - a.buyAmount;
  });

  return res.json({ brokers: filtered });
});

// ==================== IPO / FPO & BOID CHECKER ====================
apiRouter.get('/ipo', async (req: Request, res: Response) => {
  const status = String(req.query.status || '').toUpperCase();
  const rows = status && status !== 'ALL'
    ? await db.select().from(ipoOfferings).where(eq(ipoOfferings.status, status))
    : await db.select().from(ipoOfferings);

  return res.json({ offerings: rows });
});

apiRouter.post('/ipo/check-boid', async (req: Request, res: Response) => {
  const parsed = boidCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid BOID' });
  }
  const { offeringId, boid } = parsed.data;
  const [offering] = await db
    .select()
    .from(ipoOfferings)
    .where(eq(ipoOfferings.id, offeringId))
    .limit(1);

  if (!offering) {
    return res.status(404).json({ error: 'Selected offering not found' });
  }
  if (offering.status !== 'ALLOTTED') {
    return res.status(400).json({ error: 'Allotment results are not yet published for this issue' });
  }

  const results = await db
    .select()
    .from(ipoAllotmentResults)
    .where(
      and(
        eq(ipoAllotmentResults.offeringId, offeringId),
        eq(ipoAllotmentResults.boid, boid)
      )
    )
    .limit(1);

  if (!results[0]) {
    return res.json({
      found: false,
      offering: { symbol: offering.symbol, companyName: offering.companyName },
      boid,
      status: 'NOT_ALLOTTED',
      allottedUnits: 0,
      message: 'Sorry, no allotment record found for this 16-digit BOID in the published result.',
    });
  }

  return res.json({
    found: true,
    offering: { symbol: offering.symbol, companyName: offering.companyName },
    ...results[0],
    message:
      results[0].status === 'ALLOTTED'
        ? `Congratulations! ${results[0].allottedUnits} units allotted.`
        : 'Sorry, not allotted in this lottery draw.',
  });
});

// ==================== TRADING SIGNALS & NEWS ====================
apiRouter.get('/signals', async (req: Request, res: Response) => {
  const action = String(req.query.action || '').toUpperCase();
  const status = String(req.query.status || '').toUpperCase();

  const rows = await db
    .select({
      id: tradingSignals.id,
      action: tradingSignals.action,
      status: tradingSignals.status,
      entryMin: tradingSignals.entryMin,
      entryMax: tradingSignals.entryMax,
      targetPrice: tradingSignals.targetPrice,
      stopLoss: tradingSignals.stopLoss,
      confidence: tradingSignals.confidence,
      timeframe: tradingSignals.timeframe,
      rationale: tradingSignals.rationale,
      createdAt: tradingSignals.createdAt,
      symbol: companies.symbol,
      companyName: companies.name,
      ltp: companies.ltp,
      changePct: companies.changePct,
      sectorName: sectors.name,
    })
    .from(tradingSignals)
    .innerJoin(companies, eq(tradingSignals.companyId, companies.id))
    .innerJoin(sectors, eq(companies.sectorId, sectors.id))
    .orderBy(desc(tradingSignals.createdAt));

  const filtered = rows.filter((r) => {
    if (action && action !== 'ALL' && r.action !== action) return false;
    if (status && status !== 'ALL' && r.status !== status) return false;
    return true;
  });

  return res.json({ signals: filtered });
});

apiRouter.get('/news', async (req: Request, res: Response) => {
  const category = String(req.query.category || '').toUpperCase();
  const q = String(req.query.q || '').trim().toLowerCase();

  const rows = await db
    .select()
    .from(newsArticles)
    .orderBy(desc(newsArticles.isFeatured), desc(newsArticles.publishedAt));

  const filtered = rows.filter((n) => {
    if (category && category !== 'ALL' && n.category !== category) return false;
    if (
      q &&
      !n.title.toLowerCase().includes(q) &&
      !n.summary.toLowerCase().includes(q) &&
      !n.relatedSymbols.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return res.json({ articles: filtered });
});

// ==================== PORTFOLIO (PROTECTED USER) ====================
apiRouter.get('/portfolio', requireAuth, async (req: AuthRequest, res: Response) => {
  const rows = await db
    .select({
      id: portfolioHoldings.id,
      companyId: portfolioHoldings.companyId,
      quantity: portfolioHoldings.quantity,
      avgBuyPrice: portfolioHoldings.avgBuyPrice,
      realizedPnl: portfolioHoldings.realizedPnl,
      notes: portfolioHoldings.notes,
      updatedAt: portfolioHoldings.updatedAt,
      symbol: companies.symbol,
      companyName: companies.name,
      ltp: companies.ltp,
      changePct: companies.changePct,
      sectorName: sectors.name,
    })
    .from(portfolioHoldings)
    .innerJoin(companies, eq(portfolioHoldings.companyId, companies.id))
    .innerJoin(sectors, eq(companies.sectorId, sectors.id))
    .where(eq(portfolioHoldings.userId, req.authUser!.id))
    .orderBy(desc(portfolioHoldings.updatedAt));

  const holdings = rows.map((r) => {
    const costValue = r.quantity * r.avgBuyPrice;
    const marketValue = r.quantity * r.ltp;
    const unrealizedPnl = marketValue - costValue;
    const unrealizedPnlPct = costValue > 0 ? (unrealizedPnl / costValue) * 100 : 0;
    return {
      ...r,
      costValue: Number(costValue.toFixed(2)),
      marketValue: Number(marketValue.toFixed(2)),
      unrealizedPnl: Number(unrealizedPnl.toFixed(2)),
      unrealizedPnlPct: Number(unrealizedPnlPct.toFixed(2)),
    };
  });

  const summary = calculatePortfolioSummary(
    holdings.map((h) => ({
      quantity: h.quantity,
      avgBuyPrice: h.avgBuyPrice,
      currentPrice: h.ltp,
      realizedPnl: h.realizedPnl,
      sectorName: h.sectorName,
    }))
  );

  return res.json({ holdings, summary });
});

apiRouter.post('/portfolio', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = holdingCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid holding' });
  }
  const symbol = parsed.data.symbol.toUpperCase();
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.symbol, symbol))
    .limit(1);
  if (!company) {
    return res.status(404).json({ error: `Stock symbol ${symbol} not found` });
  }

  const [created] = await db
    .insert(portfolioHoldings)
    .values({
      userId: req.authUser!.id,
      companyId: company.id,
      quantity: parsed.data.quantity,
      avgBuyPrice: parsed.data.avgBuyPrice,
      notes: parsed.data.notes || null,
    })
    .returning();

  return res.status(201).json({ holding: created });
});

apiRouter.patch('/portfolio/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid holding ID' });
  const parsed = holdingUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update' });
  }

  // Ownership check (IDOR protection)
  const [existing] = await db
    .select()
    .from(portfolioHoldings)
    .where(eq(portfolioHoldings.id, id))
    .limit(1);
  if (!existing) return res.status(404).json({ error: 'Holding not found' });
  if (existing.userId !== req.authUser!.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const [updated] = await db
    .update(portfolioHoldings)
    .set({
      quantity: parsed.data.quantity,
      avgBuyPrice: parsed.data.avgBuyPrice,
      realizedPnl: parsed.data.realizedPnl ?? existing.realizedPnl,
      notes: parsed.data.notes ?? existing.notes,
      updatedAt: new Date(),
    })
    .where(eq(portfolioHoldings.id, id))
    .returning();

  return res.json({ holding: updated });
});

apiRouter.delete('/portfolio/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid holding ID' });

  const [existing] = await db
    .select()
    .from(portfolioHoldings)
    .where(eq(portfolioHoldings.id, id))
    .limit(1);
  if (!existing) return res.status(404).json({ error: 'Holding not found' });
  if (existing.userId !== req.authUser!.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  await db.delete(portfolioHoldings).where(eq(portfolioHoldings.id, id));
  return res.json({ deleted: true });
});

// ==================== WATCHLISTS (PROTECTED USER) ====================
apiRouter.get('/watchlists', requireAuth, async (req: AuthRequest, res: Response) => {
  const userWatchlists = await db
    .select()
    .from(watchlists)
    .where(eq(watchlists.userId, req.authUser!.id))
    .orderBy(asc(watchlists.createdAt));

  const enriched = await Promise.all(
    userWatchlists.map(async (wl) => {
      const items = await db
        .select({
          id: watchlistItems.id,
          watchlistId: watchlistItems.watchlistId,
          companyId: watchlistItems.companyId,
          targetHigh: watchlistItems.targetHigh,
          targetLow: watchlistItems.targetLow,
          note: watchlistItems.note,
          symbol: companies.symbol,
          companyName: companies.name,
          ltp: companies.ltp,
          changePct: companies.changePct,
          volume: companies.volume,
          peRatio: companies.peRatio,
          sectorName: sectors.name,
        })
        .from(watchlistItems)
        .innerJoin(companies, eq(watchlistItems.companyId, companies.id))
        .innerJoin(sectors, eq(companies.sectorId, sectors.id))
        .where(eq(watchlistItems.watchlistId, wl.id));

      return { ...wl, items };
    })
  );

  return res.json({ watchlists: enriched });
});

apiRouter.post('/watchlists', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = watchlistCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid watchlist name' });
  }
  const [created] = await db
    .insert(watchlists)
    .values({ userId: req.authUser!.id, name: parsed.data.name.trim() })
    .returning();
  return res.status(201).json({ watchlist: { ...created, items: [] } });
});

apiRouter.delete('/watchlists/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const [existing] = await db.select().from(watchlists).where(eq(watchlists.id, id)).limit(1);
  if (!existing) return res.status(404).json({ error: 'Watchlist not found' });
  if (existing.userId !== req.authUser!.id) return res.status(403).json({ error: 'Access denied' });
  await db.delete(watchlists).where(eq(watchlists.id, id));
  return res.json({ deleted: true });
});

apiRouter.post('/watchlist-items', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = watchlistItemCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid watchlist item' });
  }
  const [wl] = await db
    .select()
    .from(watchlists)
    .where(eq(watchlists.id, parsed.data.watchlistId))
    .limit(1);
  if (!wl || wl.userId !== req.authUser!.id) {
    return res.status(403).json({ error: 'Watchlist not accessible' });
  }

  const symbol = parsed.data.symbol.toUpperCase();
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.symbol, symbol))
    .limit(1);
  if (!company) return res.status(404).json({ error: 'Company not found' });

  const [item] = await db
    .insert(watchlistItems)
    .values({
      watchlistId: wl.id,
      companyId: company.id,
      targetHigh: parsed.data.targetHigh ?? null,
      targetLow: parsed.data.targetLow ?? null,
      note: parsed.data.note ?? null,
    })
    .onConflictDoUpdate({
      target: [watchlistItems.watchlistId, watchlistItems.companyId],
      set: {
        targetHigh: parsed.data.targetHigh ?? null,
        targetLow: parsed.data.targetLow ?? null,
        note: parsed.data.note ?? null,
      },
    })
    .returning();

  return res.status(201).json({ item });
});

apiRouter.patch('/watchlist-items/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const parsed = watchlistItemUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update' });
  }
  const rows = await db
    .select({ item: watchlistItems, ownerId: watchlists.userId })
    .from(watchlistItems)
    .innerJoin(watchlists, eq(watchlistItems.watchlistId, watchlists.id))
    .where(eq(watchlistItems.id, id))
    .limit(1);
  if (!rows[0]) return res.status(404).json({ error: 'Item not found' });
  if (rows[0].ownerId !== req.authUser!.id) return res.status(403).json({ error: 'Access denied' });

  const [updated] = await db
    .update(watchlistItems)
    .set({
      targetHigh: parsed.data.targetHigh !== undefined ? parsed.data.targetHigh : rows[0].item.targetHigh,
      targetLow: parsed.data.targetLow !== undefined ? parsed.data.targetLow : rows[0].item.targetLow,
      note: parsed.data.note !== undefined ? parsed.data.note : rows[0].item.note,
    })
    .where(eq(watchlistItems.id, id))
    .returning();

  return res.json({ item: updated });
});

apiRouter.delete('/watchlist-items/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const rows = await db
    .select({ ownerId: watchlists.userId })
    .from(watchlistItems)
    .innerJoin(watchlists, eq(watchlistItems.watchlistId, watchlists.id))
    .where(eq(watchlistItems.id, id))
    .limit(1);
  if (!rows[0]) return res.status(404).json({ error: 'Item not found' });
  if (rows[0].ownerId !== req.authUser!.id) return res.status(403).json({ error: 'Access denied' });

  await db.delete(watchlistItems).where(eq(watchlistItems.id, id));
  return res.json({ deleted: true });
});

// ==================== SAVED SCREENER FILTERS ====================
apiRouter.get('/screener/filters', requireAuth, async (req: AuthRequest, res: Response) => {
  const rows = await db
    .select()
    .from(savedScreenerFilters)
    .where(eq(savedScreenerFilters.userId, req.authUser!.id))
    .orderBy(desc(savedScreenerFilters.createdAt));
  return res.json({ filters: rows });
});

apiRouter.post('/screener/filters', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = screenerFilterSaveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid filter preset' });
  }
  const [created] = await db
    .insert(savedScreenerFilters)
    .values({
      userId: req.authUser!.id,
      name: parsed.data.name,
      filtersJson: JSON.stringify(parsed.data.filters),
    })
    .returning();
  return res.status(201).json({ filter: created });
});

apiRouter.delete('/screener/filters/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const [existing] = await db
    .select()
    .from(savedScreenerFilters)
    .where(eq(savedScreenerFilters.id, id))
    .limit(1);
  if (!existing) return res.status(404).json({ error: 'Preset not found' });
  if (existing.userId !== req.authUser!.id) return res.status(403).json({ error: 'Access denied' });
  await db.delete(savedScreenerFilters).where(eq(savedScreenerFilters.id, id));
  return res.json({ deleted: true });
});

// ==================== NOTIFICATIONS & USER SETTINGS ====================
apiRouter.get('/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, req.authUser!.id))
    .orderBy(desc(notifications.createdAt))
    .limit(20);
  return res.json({ notifications: rows });
});

apiRouter.patch('/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const [existing] = await db.select().from(notifications).where(eq(notifications.id, id)).limit(1);
  if (!existing) return res.status(404).json({ error: 'Notification not found' });
  if (existing.userId !== req.authUser!.id) return res.status(403).json({ error: 'Access denied' });

  const [updated] = await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.id, id))
    .returning();
  return res.json({ notification: updated });
});

apiRouter.post('/notifications/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.userId, req.authUser!.id));
  return res.json({ ok: true });
});

apiRouter.patch('/user/settings', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile settings' });
  }
  const [updated] = await db
    .update(users)
    .set({
      name: parsed.data.name,
      themePreference: parsed.data.themePreference,
      timezonePreference: parsed.data.timezonePreference ?? 'Asia/Kathmandu',
      emailAlerts: parsed.data.emailAlerts,
      priceAlerts: parsed.data.priceAlerts,
      ipoAlerts: parsed.data.ipoAlerts,
      signalAlerts: parsed.data.signalAlerts,
    })
    .where(eq(users.id, req.authUser!.id))
    .returning();

  return res.json({ user: sanitizeUser(updated) });
});

// ==================== ADMIN ROUTES (PROTECTED ADMIN) ====================
apiRouter.get('/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  const [allUsers, allCompanies, allSignals, allOfferings, allNews] = await Promise.all([
    db.select().from(users).orderBy(asc(users.id)),
    db.select().from(companies),
    db.select().from(tradingSignals),
    db.select().from(ipoOfferings),
    db.select().from(newsArticles),
  ]);

  return res.json({
    kpis: {
      totalUsers: allUsers.length,
      totalCompanies: allCompanies.length,
      activeSignals: allSignals.filter((s) => s.status === 'ACTIVE').length,
      openIpos: allOfferings.filter((o) => o.status === 'OPEN').length,
      totalNews: allNews.length,
    },
    users: allUsers.map(sanitizeUser),
  });
});

apiRouter.patch('/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const role = req.body?.role === 'ADMIN' ? 'ADMIN' : 'USER';
  const [updated] = await db
    .update(users)
    .set({ role })
    .where(eq(users.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: 'User not found' });
  return res.json({ user: sanitizeUser(updated) });
});

apiRouter.post('/admin/signals', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminSignalSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid signal' });
  }
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.symbol, parsed.data.symbol.toUpperCase()))
    .limit(1);
  if (!company) return res.status(404).json({ error: 'Symbol not found' });

  const [created] = await db
    .insert(tradingSignals)
    .values({
      companyId: company.id,
      action: parsed.data.action,
      status: parsed.data.status,
      entryMin: parsed.data.entryMin,
      entryMax: parsed.data.entryMax,
      targetPrice: parsed.data.targetPrice,
      stopLoss: parsed.data.stopLoss,
      confidence: parsed.data.confidence,
      timeframe: parsed.data.timeframe,
      rationale: parsed.data.rationale,
    })
    .returning();
  return res.status(201).json({ signal: created });
});

apiRouter.delete('/admin/signals/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  await db.delete(tradingSignals).where(eq(tradingSignals.id, id));
  return res.json({ deleted: true });
});

apiRouter.post('/admin/ipo', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminIpoSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid IPO offering' });
  }
  const [created] = await db
    .insert(ipoOfferings)
    .values({
      ...parsed.data,
      symbol: parsed.data.symbol.toUpperCase(),
    })
    .returning();
  return res.status(201).json({ offering: created });
});

apiRouter.delete('/admin/ipo/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  await db.delete(ipoOfferings).where(eq(ipoOfferings.id, id));
  return res.json({ deleted: true });
});

apiRouter.post('/admin/news', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = adminNewsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid article' });
  }
  const slug =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString(36);
  const [created] = await db
    .insert(newsArticles)
    .values({
      ...parsed.data,
      slug,
      imageUrl: null,
    })
    .returning();
  return res.status(201).json({ article: created });
});

apiRouter.delete('/admin/news/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  await db.delete(newsArticles).where(eq(newsArticles.id, id));
  return res.json({ deleted: true });
});

apiRouter.post('/admin/simulate-tick', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  const allCompanies = await db.select().from(companies);
  let totalChangePct = 0;

  for (const c of allCompanies) {
    const deltaPct = (Math.random() - 0.48) * 1.6; // -0.77% to +0.83%
    const nextLtp = Number(Math.max(80, c.ltp * (1 + deltaPct / 100)).toFixed(2));
    const change = Number((nextLtp - c.previousClose).toFixed(2));
    const changePct = Number(((change / c.previousClose) * 100).toFixed(2));
    const addVol = Math.round(1200 + Math.random() * 14000);
    const nextVol = c.volume + addVol;
    const nextTurn = Math.round(c.turnover + addVol * nextLtp);

    totalChangePct += deltaPct;

    await db
      .update(companies)
      .set({
        ltp: nextLtp,
        highPrice: Math.max(c.highPrice, nextLtp),
        lowPrice: Math.min(c.lowPrice, nextLtp),
        change,
        changePct,
        volume: nextVol,
        turnover: nextTurn,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, c.id));
  }

  // Also nudge latest NEPSE index row slightly
  const nepseRows = await db
    .select()
    .from(marketIndices)
    .where(eq(marketIndices.name, 'NEPSE'))
    .orderBy(desc(marketIndices.tradeDate))
    .limit(1);

  if (nepseRows[0]) {
    const avgPct = totalChangePct / (allCompanies.length || 1);
    const nextVal = Number((nepseRows[0].value * (1 + avgPct / 100)).toFixed(2));
    const nextChg = Number((nepseRows[0].change + (nextVal - nepseRows[0].value)).toFixed(2));
    await db
      .update(marketIndices)
      .set({
        value: nextVal,
        change: nextChg,
        changePct: Number(((nextChg / (nextVal - nextChg)) * 100).toFixed(2)),
      })
      .where(eq(marketIndices.id, nepseRows[0].id));
  }

  return res.json({
    ok: true,
    updatedCompanies: allCompanies.length,
    timestamp: new Date().toISOString(),
  });
});
