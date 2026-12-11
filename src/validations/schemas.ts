import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required').max(80),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export const holdingCreateSchema = z.object({
  symbol: z.string().min(2, 'Select a stock symbol').max(16),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(10000000),
  avgBuyPrice: z.coerce.number().positive('Buy price must be positive').max(1000000),
  notes: z.string().max(300).optional(),
});

export const holdingUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(10000000),
  avgBuyPrice: z.coerce.number().positive('Buy price must be positive').max(1000000),
  realizedPnl: z.coerce.number().optional(),
  notes: z.string().max(300).optional(),
});

export const watchlistCreateSchema = z.object({
  name: z.string().min(2, 'Watchlist name is required').max(40),
});

export const watchlistItemCreateSchema = z.object({
  watchlistId: z.coerce.number().int().positive(),
  symbol: z.string().min(2).max(16),
  targetHigh: z.coerce.number().positive().nullable().optional(),
  targetLow: z.coerce.number().positive().nullable().optional(),
  note: z.string().max(300).optional(),
});

export const watchlistItemUpdateSchema = z.object({
  targetHigh: z.coerce.number().positive().nullable().optional(),
  targetLow: z.coerce.number().positive().nullable().optional(),
  note: z.string().max(300).optional(),
});

export const screenerFilterSaveSchema = z.object({
  name: z.string().min(2, 'Preset name is required').max(40),
  filters: z.record(z.string(), z.unknown()),
});

export const boidCheckSchema = z.object({
  offeringId: z.coerce.number().int().positive(),
  boid: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'BOID must be exactly 16 digits (e.g. 1301010000000001)'),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(2).max(80),
  themePreference: z.enum(['light', 'dark']),
  timezonePreference: z.enum(['Asia/Kathmandu', 'LOCAL']).optional(),
  emailAlerts: z.boolean(),
  priceAlerts: z.boolean(),
  ipoAlerts: z.boolean(),
  signalAlerts: z.boolean(),
});

export const adminSignalSchema = z.object({
  symbol: z.string().min(2).max(16),
  action: z.enum(['BUY', 'SELL', 'HOLD', 'ACCUMULATE']),
  status: z.enum(['ACTIVE', 'TARGET_HIT', 'STOPPED', 'CLOSED']),
  entryMin: z.coerce.number().positive(),
  entryMax: z.coerce.number().positive(),
  targetPrice: z.coerce.number().positive(),
  stopLoss: z.coerce.number().positive(),
  confidence: z.coerce.number().int().min(1).max(100),
  timeframe: z.string().min(2).max(32),
  rationale: z.string().min(5).max(500),
});

export const adminIpoSchema = z.object({
  symbol: z.string().min(2).max(16),
  companyName: z.string().min(2).max(120),
  sectorName: z.string().min(2).max(60),
  offeringType: z.enum(['IPO', 'FPO', 'RIGHT_SHARE', 'LOCAL_IPO']),
  status: z.enum(['OPEN', 'UPCOMING', 'CLOSED', 'ALLOTTED']),
  issuePrice: z.coerce.number().positive(),
  totalUnits: z.coerce.number().int().positive(),
  minUnits: z.coerce.number().int().positive(),
  maxUnits: z.coerce.number().int().positive(),
  openDate: z.string().min(4),
  closeDate: z.string().min(4),
  issueManager: z.string().min(2).max(120),
  creditRating: z.string().min(2).max(40),
  description: z.string().min(10).max(1000),
});

export const adminNewsSchema = z.object({
  title: z.string().min(5).max(180),
  summary: z.string().min(10).max(400),
  content: z.string().min(20),
  category: z.enum(['MARKET', 'BANKING', 'HYDROPOWER', 'IPO', 'POLICY']),
  relatedSymbols: z.string().max(100),
  author: z.string().min(2).max(80),
  isFeatured: z.boolean().default(false),
});
