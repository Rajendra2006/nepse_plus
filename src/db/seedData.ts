import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { db, ensureDatabaseReady } from './index.ts';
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
  newsArticles,
  notifications,
  portfolioHoldings,
  savedScreenerFilters,
  sectors,
  tradingSignals,
  users,
  watchlistItems,
  watchlists,
} from './schema.ts';

interface SeedSector {
  slug: string;
  name: string;
  indexValue: number;
  indexChange: number;
  indexChangePct: number;
}

interface SeedCompany {
  symbol: string;
  name: string;
  sectorSlug: string;
  basePrice: number;
  pe: number;
  pb: number;
  eps: number;
  roe: number;
  roa: number;
  de: number;
  paidUpCr: number;
  bonusPct: number;
  cashPct: number;
}

const SECTORS_SEED: SeedSector[] = [
  { slug: 'commercial-banks', name: 'Commercial Banks', indexValue: 1412.64, indexChange: 18.42, indexChangePct: 1.32 },
  { slug: 'hydropower', name: 'Hydropower', indexValue: 3284.18, indexChange: 44.15, indexChangePct: 1.36 },
  { slug: 'life-insurance', name: 'Life Insurance', indexValue: 12940.5, indexChange: -82.3, indexChangePct: -0.63 },
  { slug: 'non-life-insurance', name: 'Non-Life Insurance', indexValue: 11420.1, indexChange: 65.8, indexChangePct: 0.58 },
  { slug: 'microfinance', name: 'Microfinance', indexValue: 4615.4, indexChange: -34.2, indexChangePct: -0.74 },
  { slug: 'manufacturing', name: 'Manufacturing', indexValue: 6890.75, indexChange: 112.4, indexChangePct: 1.66 },
  { slug: 'investment', name: 'Investment', indexValue: 108.45, indexChange: 2.18, indexChangePct: 2.05 },
  { slug: 'development-banks', name: 'Development Banks', indexValue: 4892.3, indexChange: 29.1, indexChangePct: 0.6 },
  { slug: 'others', name: 'Others', indexValue: 2145.9, indexChange: -11.4, indexChangePct: -0.53 },
];

const COMPANIES_SEED: SeedCompany[] = [
  // Commercial Banks
  { symbol: 'NABIL', name: 'Nabil Bank Limited', sectorSlug: 'commercial-banks', basePrice: 548, pe: 18.4, pb: 2.35, eps: 29.78, roe: 14.2, roa: 1.48, de: 8.4, paidUpCr: 2705.7, bonusPct: 10, cashPct: 11 },
  { symbol: 'NICA', name: 'NIC Asia Bank Limited', sectorSlug: 'commercial-banks', basePrice: 432, pe: 16.9, pb: 1.95, eps: 25.56, roe: 13.8, roa: 1.31, de: 9.1, paidUpCr: 1491.8, bonusPct: 14, cashPct: 0.74 },
  { symbol: 'SCB', name: 'Standard Chartered Bank Nepal', sectorSlug: 'commercial-banks', basePrice: 615, pe: 17.6, pb: 2.8, eps: 34.94, roe: 16.4, roa: 2.05, de: 6.8, paidUpCr: 942.9, bonusPct: 6.5, cashPct: 19 },
  { symbol: 'EBL', name: 'Everest Bank Limited', sectorSlug: 'commercial-banks', basePrice: 604, pe: 17.1, pb: 2.42, eps: 35.32, roe: 14.9, roa: 1.54, de: 8.2, paidUpCr: 1176.8, bonusPct: 10, cashPct: 5.53 },
  { symbol: 'GBIME', name: 'Global IME Bank Limited', sectorSlug: 'commercial-banks', basePrice: 238, pe: 14.8, pb: 1.38, eps: 16.08, roe: 10.9, roa: 1.12, de: 9.4, paidUpCr: 3612.9, bonusPct: 5.5, cashPct: 3.5 },
  { symbol: 'PCBL', name: 'Prime Commercial Bank', sectorSlug: 'commercial-banks', basePrice: 256, pe: 13.9, pb: 1.52, eps: 18.42, roe: 11.7, roa: 1.24, de: 8.9, paidUpCr: 1940.2, bonusPct: 5, cashPct: 3 },
  { symbol: 'SANIMA', name: 'Sanima Bank Limited', sectorSlug: 'commercial-banks', basePrice: 312, pe: 15.8, pb: 1.68, eps: 19.75, roe: 12.1, roa: 1.29, de: 8.7, paidUpCr: 1358.1, bonusPct: 5.26, cashPct: 4.5 },
  { symbol: 'PRVU', name: 'Prabhu Bank Limited', sectorSlug: 'commercial-banks', basePrice: 224, pe: 14.2, pb: 1.29, eps: 15.77, roe: 10.4, roa: 1.05, de: 9.5, paidUpCr: 2354.2, bonusPct: 6, cashPct: 2.1 },
  { symbol: 'SBI', name: 'Nepal SBI Bank Limited', sectorSlug: 'commercial-banks', basePrice: 398, pe: 18.8, pb: 2.02, eps: 21.17, roe: 11.9, roa: 1.22, de: 8.6, paidUpCr: 1050.0, bonusPct: 3.8, cashPct: 6.85 },

  // Hydropower
  { symbol: 'UPPER', name: 'Upper Tamakoshi Hydropower Ltd', sectorSlug: 'hydropower', basePrice: 218, pe: 42.5, pb: 2.64, eps: 5.13, roe: 6.4, roa: 2.1, de: 2.9, paidUpCr: 2118.0, bonusPct: 0, cashPct: 0 },
  { symbol: 'CHCL', name: 'Chilime Hydropower Company', sectorSlug: 'hydropower', basePrice: 542, pe: 34.8, pb: 3.12, eps: 15.57, roe: 11.2, roa: 6.4, de: 0.8, paidUpCr: 798.4, bonusPct: 10, cashPct: 5 },
  { symbol: 'API', name: 'Api Power Company Limited', sectorSlug: 'hydropower', basePrice: 274, pe: 28.4, pb: 2.15, eps: 9.65, roe: 8.9, roa: 3.9, de: 1.4, paidUpCr: 578.6, bonusPct: 5, cashPct: 0.26 },
  { symbol: 'SHPC', name: 'Sanima Mai Hydropower Ltd', sectorSlug: 'hydropower', basePrice: 468, pe: 27.6, pb: 2.9, eps: 16.96, roe: 12.6, roa: 7.2, de: 0.6, paidUpCr: 339.8, bonusPct: 10, cashPct: 5.26 },
  { symbol: 'AKPL', name: 'Arun Kabeli Power Limited', sectorSlug: 'hydropower', basePrice: 262, pe: 31.2, pb: 2.28, eps: 8.4, roe: 8.2, roa: 3.4, de: 1.7, paidUpCr: 389.6, bonusPct: 8, cashPct: 0.42 },
  { symbol: 'BPCL', name: 'Butwal Power Company Limited', sectorSlug: 'hydropower', basePrice: 385, pe: 33.4, pb: 1.84, eps: 11.53, roe: 7.5, roa: 4.1, de: 0.9, paidUpCr: 340.9, bonusPct: 5, cashPct: 7.5 },
  { symbol: 'RADHI', name: 'Radhi Bidyut Company Ltd', sectorSlug: 'hydropower', basePrice: 412, pe: 26.8, pb: 2.75, eps: 15.37, roe: 11.8, roa: 5.6, de: 1.1, paidUpCr: 183.9, bonusPct: 4.75, cashPct: 0.25 },
  { symbol: 'SJCL', name: 'Sanjen Jalavidhyut Company', sectorSlug: 'hydropower', basePrice: 318, pe: 39.2, pb: 2.84, eps: 8.11, roe: 7.1, roa: 2.8, de: 1.9, paidUpCr: 365.0, bonusPct: 0, cashPct: 0 },

  // Investment
  { symbol: 'HIDCL', name: 'Hydroelectricity Investment & Dev.', sectorSlug: 'investment', basePrice: 244, pe: 34.2, pb: 1.98, eps: 7.13, roe: 6.8, roa: 4.9, de: 0.2, paidUpCr: 2277.6, bonusPct: 5, cashPct: 0.26 },
  { symbol: 'CIT', name: 'Citizen Investment Trust', sectorSlug: 'investment', basePrice: 2180, pe: 38.6, pb: 4.9, eps: 56.48, roe: 16.5, roa: 8.4, de: 0.1, paidUpCr: 531.3, bonusPct: 14, cashPct: 0.74 },
  { symbol: 'NIFRA', name: 'Nepal Infrastructure Bank', sectorSlug: 'investment', basePrice: 246, pe: 32.1, pb: 1.72, eps: 7.66, roe: 6.2, roa: 3.1, de: 0.4, paidUpCr: 2160.0, bonusPct: 0, cashPct: 4.21 },
  { symbol: 'NRN', name: 'NRN Infrastructure & Dev.', sectorSlug: 'investment', basePrice: 910, pe: 46.5, pb: 5.4, eps: 19.57, roe: 13.4, roa: 7.9, de: 0.3, paidUpCr: 122.3, bonusPct: 5, cashPct: 0.26 },

  // Life Insurance
  { symbol: 'NLIC', name: 'Nepal Life Insurance Co. Ltd.', sectorSlug: 'life-insurance', basePrice: 742, pe: 36.4, pb: 4.2, eps: 20.38, roe: 14.1, roa: 1.9, de: 0.4, paidUpCr: 820.7, bonusPct: 15.79, cashPct: 0 },
  { symbol: 'LICN', name: 'Life Insurance Corporation Nepal', sectorSlug: 'life-insurance', basePrice: 1390, pe: 44.2, pb: 5.1, eps: 31.45, roe: 15.2, roa: 2.1, de: 0.3, paidUpCr: 265.3, bonusPct: 10, cashPct: 0.53 },
  { symbol: 'ALICL', name: 'Asian Life Insurance Co. Ltd.', sectorSlug: 'life-insurance', basePrice: 684, pe: 33.8, pb: 3.6, eps: 20.24, roe: 12.8, roa: 1.7, de: 0.5, paidUpCr: 339.9, bonusPct: 7.75, cashPct: 0.41 },
  { symbol: 'SJLIC', name: 'SuryaJyoti Life Insurance Co.', sectorSlug: 'life-insurance', basePrice: 518, pe: 29.4, pb: 2.95, eps: 17.62, roe: 11.4, roa: 1.6, de: 0.4, paidUpCr: 501.1, bonusPct: 10.26, cashPct: 24.74 },

  // Non-Life Insurance
  { symbol: 'SICL', name: 'Shikhar Insurance Co. Ltd.', sectorSlug: 'non-life-insurance', basePrice: 845, pe: 31.2, pb: 3.8, eps: 27.08, roe: 15.4, roa: 4.2, de: 0.2, paidUpCr: 265.4, bonusPct: 10, cashPct: 0.53 },
  { symbol: 'NICL', name: 'Nepal Insurance Co. Ltd.', sectorSlug: 'non-life-insurance', basePrice: 710, pe: 28.6, pb: 3.2, eps: 24.83, roe: 13.7, roa: 3.8, de: 0.3, paidUpCr: 164.4, bonusPct: 15, cashPct: 0.79 },
  { symbol: 'PRIN', name: 'Prabhu Insurance Limited', sectorSlug: 'non-life-insurance', basePrice: 790, pe: 30.1, pb: 3.4, eps: 26.25, roe: 14.2, roa: 3.9, de: 0.2, paidUpCr: 144.1, bonusPct: 8.7, cashPct: 0.46 },
  { symbol: 'HEI', name: 'Himalayan Everest Insurance', sectorSlug: 'non-life-insurance', basePrice: 625, pe: 27.4, pb: 2.85, eps: 22.81, roe: 12.1, roa: 3.3, de: 0.3, paidUpCr: 250.0, bonusPct: 8.75, cashPct: 0 },

  // Microfinance
  { symbol: 'CBBL', name: 'Chhimek Laghubitta Bittiya', sectorSlug: 'microfinance', basePrice: 1085, pe: 24.8, pb: 4.1, eps: 43.75, roe: 19.6, roa: 2.8, de: 6.4, paidUpCr: 297.7, bonusPct: 8, cashPct: 7 },
  { symbol: 'DDBL', name: 'Deprosc Laghubitta Bittiya', sectorSlug: 'microfinance', basePrice: 912, pe: 26.2, pb: 3.7, eps: 34.81, roe: 17.1, roa: 2.4, de: 6.8, paidUpCr: 170.6, bonusPct: 9.5, cashPct: 0.5 },
  { symbol: 'FOWAD', name: 'Forward Microfinance Laghubitta', sectorSlug: 'microfinance', basePrice: 1340, pe: 29.8, pb: 4.6, eps: 44.97, roe: 20.4, roa: 3.1, de: 6.2, paidUpCr: 119.5, bonusPct: 13.3, cashPct: 0.7 },
  { symbol: 'NUBL', name: 'Nirdhan Utthan Laghubitta', sectorSlug: 'microfinance', basePrice: 860, pe: 25.4, pb: 3.4, eps: 33.86, roe: 16.2, roa: 2.3, de: 6.5, paidUpCr: 261.2, bonusPct: 10, cashPct: 0.53 },

  // Manufacturing
  { symbol: 'SHIVM', name: 'Shivam Cements Limited', sectorSlug: 'manufacturing', basePrice: 598, pe: 29.4, pb: 2.8, eps: 20.34, roe: 11.4, roa: 5.9, de: 0.7, paidUpCr: 502.7, bonusPct: 8.55, cashPct: 0.45 },
  { symbol: 'HDL', name: 'Himalayan Distillery Limited', sectorSlug: 'manufacturing', basePrice: 1420, pe: 34.6, pb: 6.2, eps: 41.04, roe: 24.5, roa: 16.8, de: 0.1, paidUpCr: 267.3, bonusPct: 15, cashPct: 5 },
  { symbol: 'UNL', name: 'Unilever Nepal Limited', sectorSlug: 'manufacturing', basePrice: 44200, pe: 23.8, pb: 9.4, eps: 1857.14, roe: 42.1, roa: 24.6, de: 0.05, paidUpCr: 9.21, bonusPct: 0, cashPct: 1714 },
  { symbol: 'BNT', name: 'Bottlers Nepal (Terai) Ltd', sectorSlug: 'manufacturing', basePrice: 14800, pe: 26.2, pb: 4.8, eps: 564.89, roe: 21.8, roa: 11.2, de: 0.3, paidUpCr: 12.1, bonusPct: 0, cashPct: 50 },

  // Development Banks
  { symbol: 'MNBBL', name: 'Muktinath Bikas Bank Ltd', sectorSlug: 'development-banks', basePrice: 422, pe: 18.6, pb: 2.1, eps: 22.69, roe: 13.8, roa: 1.35, de: 8.1, paidUpCr: 704.7, bonusPct: 13.5, cashPct: 0.71 },
  { symbol: 'GBBL', name: 'Garima Bikas Bank Limited', sectorSlug: 'development-banks', basePrice: 415, pe: 17.9, pb: 2.05, eps: 23.18, roe: 14.1, roa: 1.42, de: 7.9, paidUpCr: 568.1, bonusPct: 9.5, cashPct: 0.5 },
  { symbol: 'JBBL', name: 'Jyoti Bikas Bank Limited', sectorSlug: 'development-banks', basePrice: 368, pe: 19.4, pb: 1.88, eps: 18.97, roe: 11.2, roa: 1.15, de: 8.4, paidUpCr: 439.5, bonusPct: 3, cashPct: 3.8 },
  { symbol: 'KSBBL', name: 'Kamana Sewa Bikas Bank', sectorSlug: 'development-banks', basePrice: 448, pe: 18.2, pb: 2.24, eps: 24.62, roe: 14.6, roa: 1.48, de: 8.0, paidUpCr: 328.1, bonusPct: 7, cashPct: 5 },

  // Others
  { symbol: 'NRIC', name: 'Nepal Reinsurance Company Ltd', sectorSlug: 'others', basePrice: 945, pe: 48.2, pb: 5.1, eps: 19.61, roe: 11.4, roa: 4.8, de: 0.1, paidUpCr: 1345.0, bonusPct: 4.75, cashPct: 0.25 },
  { symbol: 'NTC', name: 'Nepal Doorsanchar Company (NTC)', sectorSlug: 'others', basePrice: 912, pe: 22.4, pb: 1.78, eps: 40.71, roe: 10.6, roa: 6.2, de: 0.08, paidUpCr: 1800.0, bonusPct: 0, cashPct: 40 },
];

const BROKERS_SEED = [
  { brokerNo: 58, name: 'Naasa Securities Co. Ltd.', headquarters: 'Lal Durbar, Kathmandu', phone: '01-5970058', tmsUrl: 'https://tms58.nepsetms.com.np' },
  { brokerNo: 49, name: 'Online Securities Pvt. Ltd.', headquarters: 'Putalisadak, Kathmandu', phone: '01-4168249', tmsUrl: 'https://tms49.nepsetms.com.np' },
  { brokerNo: 45, name: 'Imperial Securities Co. Ltd.', headquarters: 'Anamnagar, Kathmandu', phone: '01-5705145', tmsUrl: 'https://tms45.nepsetms.com.np' },
  { brokerNo: 34, name: 'Vision Securities Pvt. Ltd.', headquarters: 'Anamnagar, Kathmandu', phone: '01-4770434', tmsUrl: 'https://tms34.nepsetms.com.np' },
  { brokerNo: 42, name: 'Sani Securities Company Ltd.', headquarters: 'Jamal, Kathmandu', phone: '01-4219142', tmsUrl: 'https://tms42.nepsetms.com.np' },
  { brokerNo: 44, name: 'Dynamic Money Managers Sec.', headquarters: 'Kamalpokhari, Kathmandu', phone: '01-4414544', tmsUrl: 'https://tms44.nepsetms.com.np' },
  { brokerNo: 17, name: 'ABC Securities Pvt. Ltd.', headquarters: 'Indrachowk, Kathmandu', phone: '01-4230717', tmsUrl: 'https://tms17.nepsetms.com.np' },
  { brokerNo: 28, name: 'Shree Krishna Securities Ltd.', headquarters: 'Dillibazar, Kathmandu', phone: '01-4441228', tmsUrl: 'https://tms28.nepsetms.com.np' },
  { brokerNo: 32, name: 'Premier Securities Co. Ltd.', headquarters: 'Putalisadak, Kathmandu', phone: '01-4231332', tmsUrl: 'https://tms32.nepsetms.com.np' },
  { brokerNo: 52, name: 'Sundhara Securities Limited', headquarters: 'Sundhara, Kathmandu', phone: '01-4265552', tmsUrl: 'https://tms52.nepsetms.com.np' },
  { brokerNo: 56, name: 'Sri Hari Securities Pvt. Ltd.', headquarters: 'Kamaladi, Kathmandu', phone: '01-4168556', tmsUrl: 'https://tms56.nepsetms.com.np' },
  { brokerNo: 57, name: 'Arya Tara Investment & Sec.', headquarters: 'Anamnagar, Kathmandu', phone: '01-5706257', tmsUrl: 'https://tms57.nepsetms.com.np' },
  { brokerNo: 59, name: 'Divya Securities & Stock House', headquarters: 'Putalisadak, Kathmandu', phone: '01-4010759', tmsUrl: 'https://tms59.nepsetms.com.np' },
  { brokerNo: 14, name: 'Nepal Stock House Pvt. Ltd.', headquarters: 'Kalikasthan, Kathmandu', phone: '01-4439014', tmsUrl: 'https://tms14.nepsetms.com.np' },
  { brokerNo: 20, name: 'Sipla Securities Pvt. Ltd.', headquarters: 'New Road, Kathmandu', phone: '01-4255720', tmsUrl: 'https://tms20.nepsetms.com.np' },
  { brokerNo: 38, name: 'Dipshikha Dhitopatra Karobar', headquarters: 'Anamnagar, Kathmandu', phone: '01-4102538', tmsUrl: 'https://tms38.nepsetms.com.np' },
];

// Deterministic pseudo-random generator for reproducible 90-day simulated prices
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = runSeedIfNeeded().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function runSeedIfNeeded(): Promise<void> {
  await ensureDatabaseReady();
  const existing = await db.select({ total: count() }).from(sectors);
  if ((existing[0]?.total ?? 0) > 0) {
    return;
  }

  // 1. Insert Sectors
  const insertedSectors = await db
    .insert(sectors)
    .values(
      SECTORS_SEED.map((s, idx) => ({
        slug: s.slug,
        name: s.name,
        indexValue: s.indexValue,
        indexChange: s.indexChange,
        indexChangePct: s.indexChangePct,
        turnover: 420_000_000 + idx * 145_000_000,
        marketCap: 210_000_000_000 + idx * 45_000_000_000,
      }))
    )
    .returning();

  const sectorMap = new Map(insertedSectors.map((s) => [s.slug, s.id]));

  // 2. Generate 90 trading dates ending around 2026-12-06
  const dates: string[] = [];
  const endDate = new Date('2026-12-06T00:00:00Z');
  for (let d = 89; d >= 0; d--) {
    const dt = new Date(endDate);
    dt.setUTCDate(endDate.getUTCDate() - d);
    dates.push(dt.toISOString().slice(0, 10));
  }

  // 3. Seed Market Indices (NEPSE, SENSITIVE, FLOAT)
  const indexRows: {
    name: string;
    tradeDate: string;
    value: number;
    change: number;
    changePct: number;
    turnover: number;
    volume: number;
    dataSource: string;
  }[] = [];

  const indexConfigs = [
    { name: 'NEPSE', base: 2640, drift: 0.9 },
    { name: 'SENSITIVE', base: 472, drift: 0.18 },
    { name: 'FLOAT', base: 184, drift: 0.08 },
  ];

  for (const cfg of indexConfigs) {
    let prev = cfg.base;
    dates.forEach((tradeDate, i) => {
      const n = seededNoise(i + cfg.base) - 0.47;
      const pct = n * 1.9;
      const next = Number((prev * (1 + pct / 100) + cfg.drift * 0.2).toFixed(2));
      const chg = Number((next - prev).toFixed(2));
      const chgPct = Number(((chg / prev) * 100).toFixed(2));
      indexRows.push({
        name: cfg.name,
        tradeDate,
        value: next,
        change: chg,
        changePct: chgPct,
        turnover: Math.round(4_200_000_000 + seededNoise(i * 3) * 3_400_000_000),
        volume: Math.round(11_500_000 + seededNoise(i * 7) * 6_500_000),
        dataSource: 'SIMULATED',
      });
      prev = next;
    });
  }
  await db.insert(marketIndices).values(indexRows);

  // 4. Insert Companies + 90-day OHLCV + Fundamentals + Corporate Actions
  const insertedCompanies: { id: number; symbol: string; sectorId: number; ltp: number }[] = [];

  for (let cIdx = 0; cIdx < COMPANIES_SEED.length; cIdx++) {
    const c = COMPANIES_SEED[cIdx];
    const sectorId = sectorMap.get(c.sectorSlug)!;

    // Generate 90 candles ending near c.basePrice
    let price = c.basePrice * 0.89;
    const candles: {
      tradeDate: string;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
      turnover: number;
    }[] = [];

    let high52 = c.basePrice;
    let low52 = c.basePrice;

    for (let dIdx = 0; dIdx < dates.length; dIdx++) {
      const n1 = seededNoise(cIdx * 100 + dIdx + 1);
      const n2 = seededNoise(cIdx * 100 + dIdx + 37);
      const open = Number(price.toFixed(2));
      const pctMove = (n1 - 0.46) * 0.048; // realistic daily move ~ -2.2% to +2.6%
      const close = Number(Math.max(100, open * (1 + pctMove)).toFixed(2));
      const high = Number((Math.max(open, close) * (1 + n2 * 0.018)).toFixed(2));
      const low = Number((Math.min(open, close) * (1 - (1 - n2) * 0.018)).toFixed(2));
      const volume = Math.round(25_000 + n1 * 185_000 + (cIdx < 12 ? 95_000 : 12_000));
      const turnover = Math.round(volume * close);
      candles.push({
        tradeDate: dates[dIdx],
        open,
        high,
        low,
        close,
        volume,
        turnover,
      });
      high52 = Math.max(high52, high);
      low52 = Math.min(low52, low);
      price = close;
    }

    const latest = candles[candles.length - 1];
    const prevCandle = candles[candles.length - 2];
    const change = Number((latest.close - prevCandle.close).toFixed(2));
    const changePct = Number(((change / prevCandle.close) * 100).toFixed(2));
    const sharesCount = Math.round((c.paidUpCr * 10_000_000) / 100);
    const marketCap = Math.round(sharesCount * latest.close);

    const [insertedCompany] = await db
      .insert(companies)
      .values({
        symbol: c.symbol,
        name: c.name,
        sectorId,
        ltp: latest.close,
        previousClose: prevCandle.close,
        openPrice: latest.open,
        highPrice: latest.high,
        lowPrice: latest.low,
        change,
        changePct,
        volume: latest.volume,
        turnover: latest.turnover,
        marketCap,
        peRatio: c.pe,
        pbRatio: c.pb,
        eps: c.eps,
        roe: c.roe,
        roa: c.roa,
        debtToEquity: c.de,
        week52High: Number((high52 * 1.06).toFixed(2)),
        week52Low: Number((low52 * 0.92).toFixed(2)),
        paidUpCapital: c.paidUpCr * 10_000_000,
        dataSource: 'SIMULATED',
      })
      .returning();

    insertedCompanies.push({
      id: insertedCompany.id,
      symbol: insertedCompany.symbol,
      sectorId,
      ltp: insertedCompany.ltp,
    });

    await db.insert(dailyPrices).values(
      candles.map((candle) => ({
        companyId: insertedCompany.id,
        ...candle,
        dataSource: 'SIMULATED',
      }))
    );

    const quarters = [
      { fy: '2081/82', q: 'Q1', mult: 0.24 },
      { fy: '2081/82', q: 'Q2', mult: 0.51 },
      { fy: '2081/82', q: 'Q3', mult: 0.78 },
      { fy: '2080/81', q: 'ANNUAL', mult: 1.0 },
    ];
    await db.insert(fundamentalReports).values(
      quarters.map((qr) => ({
        companyId: insertedCompany.id,
        fiscalYear: qr.fy,
        quarter: qr.q,
        revenue: Math.round(c.paidUpCr * 4_800_000 * qr.mult),
        netProfit: Math.round(c.paidUpCr * 1_150_000 * qr.mult),
        eps: Number((c.eps * qr.mult).toFixed(2)),
        roe: c.roe,
        roa: c.roa,
        bookValue: Number((latest.close / c.pb).toFixed(2)),
        debtToEquity: c.de,
      }))
    );

    await db.insert(corporateActions).values([
      {
        companyId: insertedCompany.id,
        fiscalYear: '2080/81',
        bonusSharePct: c.bonusPct,
        cashDividendPct: c.cashPct,
        totalDividendPct: Number((c.bonusPct + c.cashPct).toFixed(2)),
        bookCloseDate: '2025-12-18',
        agmDate: '2026-01-09',
      },
      {
        companyId: insertedCompany.id,
        fiscalYear: '2079/80',
        bonusSharePct: Number((c.bonusPct * 0.85).toFixed(2)),
        cashDividendPct: Number((c.cashPct * 1.1).toFixed(2)),
        totalDividendPct: Number((c.bonusPct * 0.85 + c.cashPct * 1.1).toFixed(2)),
        bookCloseDate: '2024-12-22',
        agmDate: '2025-01-12',
      },
    ]);
  }

  // Recompute sector turnover and marketCap from companies
  for (const s of insertedSectors) {
    const sectorComps = await db
      .select()
      .from(companies)
      .where(eq(companies.sectorId, s.id));
    const totalTurn = sectorComps.reduce((sum, c) => sum + c.turnover, 0);
    const totalMcap = sectorComps.reduce((sum, c) => sum + c.marketCap, 0);
    await db
      .update(sectors)
      .set({
        turnover: totalTurn,
        marketCap: totalMcap,
      })
      .where(eq(sectors.id, s.id));
  }

  // 5. Brokers & Broker Summaries
  const topSymbols = ['NABIL', 'UPPER', 'SHIVM', 'NICA', 'HIDCL', 'NRIC', 'CHCL', 'NTC'];
  for (let i = 0; i < BROKERS_SEED.length; i++) {
    const b = BROKERS_SEED[i];
    const [brokerRow] = await db.insert(brokers).values(b).returning();
    const buyAmt = Math.round(480_000_000 - i * 24_000_000 + seededNoise(i + 5) * 90_000_000);
    const sellAmt = Math.round(430_000_000 - i * 21_000_000 + seededNoise(i + 15) * 110_000_000);
    await db.insert(brokerSummaries).values({
      brokerId: brokerRow.id,
      tradeDate: dates[dates.length - 1],
      buyAmount: buyAmt,
      sellAmount: sellAmt,
      netAmount: buyAmt - sellAmt,
      buyQuantity: Math.round(buyAmt / 420),
      sellQuantity: Math.round(sellAmt / 425),
      topStockSymbol: topSymbols[i % topSymbols.length],
    });
  }

  // 6. IPO / FPO / Right Share Offerings + BOID Allotments
  const insertedOfferings = await db
    .insert(ipoOfferings)
    .values([
      {
        symbol: 'HIMALHYDRO',
        companyName: 'Himalayan Glacier Hydropower Ltd',
        sectorName: 'Hydropower',
        offeringType: 'IPO',
        status: 'OPEN',
        issuePrice: 100,
        totalUnits: 3_600_000,
        minUnits: 10,
        maxUnits: 1000,
        openDate: '2026-12-03',
        closeDate: '2026-12-08',
        issueManager: 'Nabil Investment Banking Ltd.',
        creditRating: 'CARE-NP BB+ (Is)',
        description: 'Public issuance of 36,00,000 ordinary shares at NPR 100 par value for the 48 MW Glacier Run-of-River project in Lamjung.',
      },
      {
        symbol: 'SUNRISEFPO',
        companyName: 'Sunrise Commercial Finance Ltd',
        sectorName: 'Development Banks',
        offeringType: 'FPO',
        status: 'OPEN',
        issuePrice: 145,
        totalUnits: 1_250_000,
        minUnits: 10,
        maxUnits: 5000,
        openDate: '2026-12-01',
        closeDate: '2026-12-10',
        issueManager: 'NIC Asia Capital Limited',
        creditRating: 'ICRANP-IR BBB-',
        description: 'Further Public Offering at NPR 145 per share (NPR 45 premium) to meet promoter-public shareholding ratio directives.',
      },
      {
        symbol: 'KATHCABLE',
        companyName: 'Kathmandu Valley Cable Car Ltd',
        sectorName: 'Others',
        offeringType: 'LOCAL_IPO',
        status: 'UPCOMING',
        issuePrice: 100,
        totalUnits: 1_800_000,
        minUnits: 10,
        maxUnits: 2000,
        openDate: '2026-12-16',
        closeDate: '2026-12-30',
        issueManager: 'Global IME Capital Limited',
        creditRating: 'CARE-NP BBB-',
        description: 'Project-affected local residents IPO allocation for Kathmandu and Makwanpur corridor municipalities.',
      },
      {
        symbol: 'EVERESTRIGHT',
        companyName: 'Everest Industrial Packaging Ltd',
        sectorName: 'Manufacturing',
        offeringType: 'RIGHT_SHARE',
        status: 'UPCOMING',
        issuePrice: 100,
        totalUnits: 4_500_000,
        minUnits: 10,
        maxUnits: 10000,
        openDate: '2026-12-20',
        closeDate: '2027-01-10',
        issueManager: 'Prabhu Capital Limited',
        creditRating: 'ICRANP-IR BB+',
        description: '1:0.50 Rights Share offering to existing shareholders for capacity expansion in Birgunj Industrial Corridor.',
      },
      {
        symbol: 'MANAKAMANA',
        companyName: 'Manakamana Smart Laghubitta Ltd',
        sectorName: 'Microfinance',
        offeringType: 'IPO',
        status: 'CLOSED',
        issuePrice: 100,
        totalUnits: 850_000,
        minUnits: 10,
        maxUnits: 1000,
        openDate: '2026-11-18',
        closeDate: '2026-11-24',
        issueManager: 'NMB Capital Limited',
        creditRating: 'ICRANP-IR BB',
        description: 'Subscription closed with 21.4x oversubscription; allotment verification in final CDSC review.',
      },
      {
        symbol: 'SAILUNGHYDRO',
        companyName: 'Sailung Khola Hydropower Co. Ltd.',
        sectorName: 'Hydropower',
        offeringType: 'IPO',
        status: 'ALLOTTED',
        issuePrice: 100,
        totalUnits: 2_400_000,
        minUnits: 10,
        maxUnits: 1000,
        openDate: '2026-10-28',
        closeDate: '2026-11-04',
        issueManager: 'Laxmi Sunrise Capital Ltd.',
        creditRating: 'CARE-NP BB+',
        description: 'Allotment finalized via lottery system; 240,000 lucky applicants allotted 10 units each.',
      },
      {
        symbol: 'TRISHULIFPO',
        companyName: 'Trishuli Valley Cement & Infra',
        sectorName: 'Manufacturing',
        offeringType: 'FPO',
        status: 'ALLOTTED',
        issuePrice: 185,
        totalUnits: 1_900_000,
        minUnits: 10,
        maxUnits: 5000,
        openDate: '2026-10-05',
        closeDate: '2026-10-12',
        issueManager: 'Siddhartha Capital Limited',
        creditRating: 'ICRANP-IR BBB',
        description: 'FPO allotment concluded cleanly with pro-rata allocation above 20 units.',
      },
    ])
    .returning();

  const allottedSailung = insertedOfferings.find((o) => o.symbol === 'SAILUNGHYDRO')!;
  const allottedTrishuli = insertedOfferings.find((o) => o.symbol === 'TRISHULIFPO')!;

  await db.insert(ipoAllotmentResults).values([
    {
      offeringId: allottedSailung.id,
      boid: '1301010000000001',
      applicantName: 'Aarav Shrestha',
      appliedUnits: 10,
      allottedUnits: 10,
      status: 'ALLOTTED',
    },
    {
      offeringId: allottedSailung.id,
      boid: '1301010000000002',
      applicantName: 'Prakash Adhikari',
      appliedUnits: 20,
      allottedUnits: 0,
      status: 'NOT_ALLOTTED',
    },
    {
      offeringId: allottedSailung.id,
      boid: '1301010000000003',
      applicantName: 'Sita Gurung',
      appliedUnits: 10,
      allottedUnits: 10,
      status: 'ALLOTTED',
    },
    {
      offeringId: allottedTrishuli.id,
      boid: '1301010000000001',
      applicantName: 'Aarav Shrestha',
      appliedUnits: 50,
      allottedUnits: 20,
      status: 'ALLOTTED',
    },
    {
      offeringId: allottedTrishuli.id,
      boid: '1301010000000004',
      applicantName: 'Binod Karki',
      appliedUnits: 10,
      allottedUnits: 0,
      status: 'NOT_ALLOTTED',
    },
  ]);

  // 7. News Articles
  await db.insert(newsArticles).values([
    {
      slug: 'nepse-benchmark-rallies-banking-hydropower-turnover',
      title: 'NEPSE Benchmark Extends Recovery as Commercial Banks and Hydropower Drive Turnover',
      summary: 'Institutional accumulation across NABIL, UPPER, and SHIVM pushed simulated session turnover past NPR 6.2 Arba with broad market participation.',
      content: 'Domestic equity desks reported steady bid depth across tier-one commercial banks and mid-cap hydropower producers during the afternoon session. Banking sub-index volume rose 18% above its 20-day rolling average as quarterly liquidity metrics stabilized across Kathmandu clearing banks.\n\nAnalysts point to improved credit-to-deposit (CD) ratios and declining interbank rates as constructive catalysts for interest-sensitive sectors heading into the third quarter.',
      category: 'MARKET',
      relatedSymbols: 'NABIL,UPPER,SHIVM',
      author: 'Ramesh Pokharel',
      imageUrl: '/src/assets/images/nepse_news_hero_1796562426259.jpg',
      isFeatured: true,
    },
    {
      slug: 'hydropower-transmission-corridor-milestone',
      title: '220kV Marsyangdi Corridor Commissioning Boosts Merchant Hydropower Outlook',
      summary: 'Improved evacuation capacity reduces dry-season curtailment risk for listed Himalayan run-of-river developers.',
      content: 'Energy ministry engineers confirmed successful synchronization of the 220kV transmission substation segment, unlocking full dispatch capacity for multiple listed hydropower IPPs.\n\nMarket participants noted renewed interest in UPPER, CHCL, and SHPC following lower transmission loss projections for upcoming quarters.',
      category: 'HYDROPOWER',
      relatedSymbols: 'UPPER,CHCL,SHPC,HIDCL',
      author: 'Sunita Rana',
      imageUrl: '/src/assets/images/nepal_hydropower_dam_1796562426458.jpg',
      isFeatured: false,
    },
    {
      slug: 'nrb-quarterly-monetary-review-banking-margins',
      title: 'Commercial Banks Strengthen Capital Adequacy Ahead of Q3 Regulatory Review',
      summary: 'Leading class-A banks report resilient net interest income and moderating non-performing loan provisioning.',
      content: 'Nepal Rastra Bank quarterly data highlights steady deposit growth and improved provisioning coverage among large-cap lenders including NABIL, SCB, and EBL.\n\nTreasury managers expect gradual credit expansion in infrastructure and manufacturing working-capital lines.',
      category: 'BANKING',
      relatedSymbols: 'NABIL,NICA,SCB,EBL',
      author: 'Kiran Bajracharya',
      imageUrl: '/src/assets/images/kathmandu_banking_facade_1796562428244.jpg',
      isFeatured: false,
    },
    {
      slug: 'himalayan-glacier-ipo-opens-public-subscription',
      title: 'Himalayan Glacier Hydropower Opens 3.6 Million Unit Public IPO via Meroshare',
      summary: 'Retail applicants can subscribe for minimum 10 units at NPR 100 face value through ASBA-approved member banks.',
      content: 'Nabil Investment Banking confirmed smooth first-day C-ASBA processing for the Himalayan Glacier Hydropower public issue. Applicants should verify their 16-digit BOID and bank balance prior to close.',
      category: 'IPO',
      relatedSymbols: 'HIMALHYDRO,HIDCL',
      author: 'Anjali Thapa',
      imageUrl: null,
      isFeatured: false,
    },
    {
      slug: 'sebon-digital-kyc-tms-settlement-modernization',
      title: 'SEBON Evaluates T+1 Settlement Readiness and Unified Digital KYC Standards',
      summary: 'Capital market regulator outlines roadmap for faster clearing cycles and streamlined broker TMS onboarding.',
      content: 'Securities Board of Nepal working groups met with CDSC and NEPSE clearing members to assess settlement liquidity buffers for faster trade settlement workflows.',
      category: 'POLICY',
      relatedSymbols: 'NRIC,CIT,NIFRA',
      author: 'Dipendra Oli',
      imageUrl: null,
      isFeatured: false,
    },
    {
      slug: 'cement-dispatch-recovery-supports-shivm-margins',
      title: 'Post-Monsoon Infrastructure Spending Lifts Domestic Cement Dispatch Volumes',
      summary: 'Shivam Cements and regional clinker producers record stronger capacity utilization in central corridor projects.',
      content: 'Construction material distributors reported higher clinker movement across Mugling-Pokhara and Terai highway packages, supporting quarterly revenue visibility for listed manufacturers.',
      category: 'MARKET',
      relatedSymbols: 'SHIVM,HDL',
      author: 'Bikash Bhattarai',
      imageUrl: null,
      isFeatured: false,
    },
    {
      slug: 'life-insurance-solvency-guidelines-update',
      title: 'Insurance Authority Issues Updated Solvency Margin Reporting Framework',
      summary: 'Merged life and non-life insurers adapt investment portfolios toward long-duration debentures and blue-chip equities.',
      content: 'Life insurers including NLIC, LICN, and SJLIC continue expanding renewal premium collections while rebalancing fixed-income duration exposure.',
      category: 'POLICY',
      relatedSymbols: 'NLIC,LICN,SICL,NRIC',
      author: 'Meena Gurung',
      imageUrl: null,
      isFeatured: false,
    },
    {
      slug: 'microfinance-interest-spread-stabilization',
      title: 'Microfinance Institutions See Gradual Recovery in Rural Loan Repayment Rates',
      summary: 'Tier-one microfinance lenders focus on asset quality cleanup and cost-of-funds optimization.',
      content: 'CBBL, DDBL, and FOWAD quarterly filings point to stabilizing portfolio-at-risk metrics following disciplined credit underwriting.',
      category: 'BANKING',
      relatedSymbols: 'CBBL,DDBL,FOWAD',
      author: 'Suman Neupane',
      imageUrl: null,
      isFeatured: false,
    },
    {
      slug: 'ntc-fiber-broadband-subscriber-growth',
      title: 'Nepal Telecom Expands FTTH Fiber Footprint Across 72 Districts',
      summary: 'High-margin data and fiber broadband subscriptions offset legacy voice revenue moderation.',
      content: 'NTC continues upgrading core 4G and fiber-to-the-home infrastructure while maintaining one of the strongest net-cash balance sheets on NEPSE.',
      category: 'MARKET',
      relatedSymbols: 'NTC',
      author: 'Prashant Lama',
      imageUrl: null,
      isFeatured: false,
    },
    {
      slug: 'sailung-hydro-ipo-allotment-finalized',
      title: 'Sailung Khola Hydropower Finalizes Lottery Allotment for 240,000 Applicants',
      summary: 'Investors can verify 10-unit allotment status immediately using their 16-digit BOID in the IPO Portal.',
      content: 'Laxmi Sunrise Capital completed the Sailung Khola Hydropower public allotment module in coordination with CDSC. Unallotted application funds are released automatically.',
      category: 'IPO',
      relatedSymbols: 'SAILUNGHYDRO',
      author: 'Anjali Thapa',
      imageUrl: null,
      isFeatured: false,
    },
  ]);

  // 8. Trading Signals
  const compMap = new Map(insertedCompanies.map((c) => [c.symbol, c]));
  const signalsSeed = [
    {
      symbol: 'NABIL',
      action: 'BUY',
      status: 'ACTIVE',
      entryMin: 530,
      entryMax: 552,
      targetPrice: 610,
      stopLoss: 512,
      confidence: 86,
      timeframe: 'SWING (4-8W)',
      rationale: 'Reclaiming 50-day EMA with rising banking sector turnover and attractive 18.4x P/E multiple.',
    },
    {
      symbol: 'UPPER',
      action: 'ACCUMULATE',
      status: 'ACTIVE',
      entryMin: 205,
      entryMax: 222,
      targetPrice: 258,
      stopLoss: 194,
      confidence: 78,
      timeframe: 'POSITIONAL (2-3M)',
      rationale: 'Base breakout above 20-day SMA backed by transmission evacuation catalyst.',
    },
    {
      symbol: 'SHIVM',
      action: 'BUY',
      status: 'ACTIVE',
      entryMin: 580,
      entryMax: 605,
      targetPrice: 675,
      stopLoss: 555,
      confidence: 82,
      timeframe: 'SWING (3-6W)',
      rationale: 'Manufacturing index leader breaking above Bollinger upper band on strong volume.',
    },
    {
      symbol: 'NICA',
      action: 'HOLD',
      status: 'ACTIVE',
      entryMin: 418,
      entryMax: 438,
      targetPrice: 475,
      stopLoss: 398,
      confidence: 71,
      timeframe: 'MEDIUM TERM',
      rationale: 'Consolidating near support; await quarterly credit cost confirmation before adding.',
    },
    {
      symbol: 'NRIC',
      action: 'ACCUMULATE',
      status: 'ACTIVE',
      entryMin: 910,
      entryMax: 950,
      targetPrice: 1060,
      stopLoss: 870,
      confidence: 80,
      timeframe: 'POSITIONAL (3M)',
      rationale: 'Institutional floorsheet net buying from top brokers (#58 and #49).',
    },
    {
      symbol: 'HIDCL',
      action: 'BUY',
      status: 'TARGET_HIT',
      entryMin: 215,
      entryMax: 226,
      targetPrice: 242,
      stopLoss: 204,
      confidence: 84,
      timeframe: 'SWING (4W)',
      rationale: 'Reached primary resistance target after hydropower sub-index momentum surge.',
    },
    {
      symbol: 'CBBL',
      action: 'SELL',
      status: 'ACTIVE',
      entryMin: 1080,
      entryMax: 1110,
      targetPrice: 990,
      stopLoss: 1145,
      confidence: 68,
      timeframe: 'SHORT TERM (2-3W)',
      rationale: 'RSI overbought divergence near psychological resistance with softening microfinance breadth.',
    },
    {
      symbol: 'CHCL',
      action: 'BUY',
      status: 'CLOSED',
      entryMin: 495,
      entryMax: 510,
      targetPrice: 545,
      stopLoss: 478,
      confidence: 88,
      timeframe: 'SWING (5W)',
      rationale: 'Closed profitably near target zone ahead of book close dividend adjustment.',
    },
  ];

  await db.insert(tradingSignals).values(
    signalsSeed.map((s) => ({
      companyId: compMap.get(s.symbol)!.id,
      action: s.action,
      status: s.status,
      entryMin: s.entryMin,
      entryMax: s.entryMax,
      targetPrice: s.targetPrice,
      stopLoss: s.stopLoss,
      confidence: s.confidence,
      timeframe: s.timeframe,
      rationale: s.rationale,
    }))
  );

  // 9. Demo & Admin User Accounts
  const demoPasswordHash = await bcrypt.hash('Demo@12345', 10);
  const adminPasswordHash = await bcrypt.hash('Admin@12345', 10);

  const [demoUser] = await db
    .insert(users)
    .values({
      uid: 'local-demo-investor',
      email: 'demo@nepse-pulse.local',
      name: 'Aarav Shrestha',
      passwordHash: demoPasswordHash,
      role: 'USER',
      avatarUrl: '/src/assets/images/investor_profile_avatar_1796562425702.jpg',
      themePreference: 'light',
      emailVerified: true,
    })
    .returning();

  await db.insert(users).values({
    uid: 'local-platform-admin',
    email: 'admin@nepse-pulse.local',
    name: 'NEPSE Pulse Admin',
    passwordHash: adminPasswordHash,
    role: 'ADMIN',
    avatarUrl: '/src/assets/images/investor_profile_avatar_1796562425702.jpg',
    themePreference: 'light',
    emailVerified: true,
  });

  // 10. Pre-populate Demo Portfolio Holdings
  await db.insert(portfolioHoldings).values([
    {
      userId: demoUser.id,
      companyId: compMap.get('NABIL')!.id,
      quantity: 250,
      avgBuyPrice: 495,
      realizedPnl: 12400,
      notes: 'Core banking dividend compounder',
    },
    {
      userId: demoUser.id,
      companyId: compMap.get('UPPER')!.id,
      quantity: 600,
      avgBuyPrice: 192,
      realizedPnl: 0,
      notes: 'Long-term hydropower capacity play',
    },
    {
      userId: demoUser.id,
      companyId: compMap.get('SHIVM')!.id,
      quantity: 180,
      avgBuyPrice: 540,
      realizedPnl: 6800,
      notes: 'Manufacturing infrastructure cycle',
    },
    {
      userId: demoUser.id,
      companyId: compMap.get('NTC')!.id,
      quantity: 120,
      avgBuyPrice: 880,
      realizedPnl: 4800,
      notes: 'Defensive telecom cash yield',
    },
    {
      userId: demoUser.id,
      companyId: compMap.get('CIT')!.id,
      quantity: 45,
      avgBuyPrice: 2050,
      realizedPnl: 0,
      notes: 'Long-horizon institutional trust',
    },
  ]);

  // 11. Pre-populate Demo Watchlists & Items
  const [wl1, wl2] = await db
    .insert(watchlists)
    .values([
      { userId: demoUser.id, name: 'Core Blue Chips' },
      { userId: demoUser.id, name: 'Hydro & Infra Watch' },
    ])
    .returning();

  await db.insert(watchlistItems).values([
    {
      watchlistId: wl1.id,
      companyId: compMap.get('NABIL')!.id,
      targetHigh: 590,
      targetLow: 510,
      note: 'Watch Q3 NPL ratio and dividend announcement.',
    },
    {
      watchlistId: wl1.id,
      companyId: compMap.get('NICA')!.id,
      targetHigh: 470,
      targetLow: 405,
      note: 'Accumulate on pullback near 410 support.',
    },
    {
      watchlistId: wl1.id,
      companyId: compMap.get('SCB')!.id,
      targetHigh: 660,
      targetLow: 580,
      note: 'Strongest ROE among commercial banks.',
    },
    {
      watchlistId: wl2.id,
      companyId: compMap.get('UPPER')!.id,
      targetHigh: 250,
      targetLow: 195,
      note: 'Dry season generation recovery monitor.',
    },
    {
      watchlistId: wl2.id,
      companyId: compMap.get('HIDCL')!.id,
      targetHigh: 270,
      targetLow: 220,
      note: 'Track power sector investment pipeline.',
    },
    {
      watchlistId: wl2.id,
      companyId: compMap.get('NRIC')!.id,
      targetHigh: 1020,
      targetLow: 890,
      note: 'Broker #58 steady net buy trend.',
    },
  ]);

  // 12. Pre-populate Saved Screener Filters
  await db.insert(savedScreenerFilters).values([
    {
      userId: demoUser.id,
      name: 'Value Banking (P/E < 20)',
      filtersJson: JSON.stringify({ sector: 'commercial-banks', maxPe: '20', sortBy: 'peRatio', sortDir: 'asc' }),
    },
    {
      userId: demoUser.id,
      name: 'High ROE Leaders (> 15%)',
      filtersJson: JSON.stringify({ minRoe: '15', sortBy: 'roe', sortDir: 'desc' }),
    },
  ]);

  // 13. Pre-populate Notifications
  await db.insert(notifications).values([
    {
      userId: demoUser.id,
      title: 'HIDCL Signal Target Hit',
      message: 'HIDCL crossed NPR 242.00 target zone from the active swing signal.',
      category: 'SIGNAL',
      isRead: false,
      linkUrl: '/signals',
    },
    {
      userId: demoUser.id,
      title: 'Himalayan Glacier IPO Open',
      message: 'Public subscription for HIMALHYDRO (3.6M units @ NPR 100) is open until 2026-12-08.',
      category: 'IPO',
      isRead: false,
      linkUrl: '/ipo-fpo',
    },
    {
      userId: demoUser.id,
      title: 'NABIL Watchlist Alert Approaching',
      message: 'NABIL is trading within 7% of your NPR 590.00 upper alert threshold.',
      category: 'PRICE_ALERT',
      isRead: false,
      linkUrl: '/stocks/NABIL',
    },
    {
      userId: demoUser.id,
      title: 'Simulated Market Data Notice',
      message: 'NEPSE Pulse is running on simulated PostgreSQL market ticks for analytics preview.',
      category: 'SYSTEM',
      isRead: true,
      linkUrl: '/',
    },
  ]);
}
