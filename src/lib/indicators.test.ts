import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSMA,
  calculateEMA,
  calculateBollingerBands,
  calculateRSI,
  calculateMACD,
} from './indicators';
import {
  calculatePortfolioSummary,
  calculateMarketBreadth,
  validateBoid,
  formatCompactNPR,
} from './marketMath';
import {
  formatTimestampInTimezone,
  getNepseMarketSchedule,
  getNptDateParts,
} from './nepseTime';
import { boidCheckSchema, holdingCreateSchema } from '../validations/schemas';

test('calculateSMA computes rolling averages accurately', () => {
  const sma = calculateSMA([10, 20, 30, 40, 50], 3);
  assert.deepEqual(sma, [null, null, 20, 30, 40]);
});

test('calculateEMA seeds with SMA and updates exponentially', () => {
  const ema = calculateEMA([10, 20, 30, 40, 50], 3);
  assert.equal(ema[0], null);
  assert.equal(ema[1], null);
  assert.equal(ema[2], 20);
  assert.equal(ema[3], 30); // (40 * 0.5) + (20 * 0.5) = 30
  assert.equal(ema[4], 40); // (50 * 0.5) + (30 * 0.5) = 40
});

test('calculateBollingerBands sets upper > middle > lower when volatile', () => {
  const bands = calculateBollingerBands([100, 105, 95, 110, 90], 3, 2);
  assert.equal(bands.middle[0], null);
  assert.ok(bands.upper[4]! > bands.middle[4]!);
  assert.ok(bands.lower[4]! < bands.middle[4]!);
});

test('calculateRSI stays bounded between 0 and 100', () => {
  const series = [100, 102, 101, 104, 106, 105, 108, 110, 109, 112, 115, 114, 117, 120, 122, 121];
  const rsi = calculateRSI(series, 14);
  assert.equal(rsi[13], null);
  assert.ok(rsi[14]! > 70 && rsi[14]! <= 100);
});

test('calculateMACD produces macd, signal, and histogram arrays of equal length', () => {
  const series = Array.from({ length: 40 }, (_, i) => 500 + i * 2 + (i % 3));
  const res = calculateMACD(series);
  assert.equal(res.macd.length, 40);
  assert.equal(res.signal.length, 40);
  assert.equal(res.histogram.length, 40);
  assert.ok(res.histogram[39] !== null);
});

test('calculatePortfolioSummary computes cost, market value, PnL, and sector weights', () => {
  const summary = calculatePortfolioSummary([
    { quantity: 100, avgBuyPrice: 500, currentPrice: 550, realizedPnl: 1500, sectorName: 'Commercial Banks' },
    { quantity: 200, avgBuyPrice: 200, currentPrice: 175, realizedPnl: 0, sectorName: 'Hydropower' },
  ]);
  assert.equal(summary.totalInvestment, 90000);
  assert.equal(summary.currentValue, 90000);
  assert.equal(summary.unrealizedPnl, 0);
  assert.equal(summary.realizedPnl, 1500);
  assert.equal(summary.sectorAllocation.length, 2);
  assert.equal(summary.sectorAllocation[0].sector, 'Commercial Banks');
});

test('calculateMarketBreadth tallies advancing, declining, and unchanged counts', () => {
  const breadth = calculateMarketBreadth([1.2, -0.4, 0, 2.5, -1.1]);
  assert.equal(breadth.advancing, 2);
  assert.equal(breadth.declining, 2);
  assert.equal(breadth.unchanged, 1);
  assert.equal(breadth.advancePct, 40);
});

test('validateBoid accepts only 16-digit numeric strings', () => {
  assert.equal(validateBoid('1301010000000001'), true);
  assert.equal(validateBoid('130101000000001'), false);
  assert.equal(validateBoid('130101000000000A'), false);
});

test('formatCompactNPR formats Arba, Cr, and L cleanly', () => {
  assert.equal(formatCompactNPR(4_500_000_000), 'NPR 4.50 Arba');
  assert.equal(formatCompactNPR(25_000_000), 'NPR 2.50 Cr');
  assert.equal(formatCompactNPR(250_000), 'NPR 2.50 L');
});

test('Zod validation enforces BOID and holding constraints', () => {
  assert.equal(boidCheckSchema.safeParse({ offeringId: 1, boid: '1301010000000001' }).success, true);
  assert.equal(boidCheckSchema.safeParse({ offeringId: 1, boid: '1234' }).success, false);
  assert.equal(holdingCreateSchema.safeParse({ symbol: 'NABIL', quantity: 0, avgBuyPrice: 500 }).success, false);
});

test('getNptDateParts converts UTC to Nepal Standard Time (UTC+05:45)', () => {
  // 05:15:00 UTC on Fri 2026-12-11 == 11:00:00 NPT
  const utc = new Date('2026-12-11T05:15:00Z');
  const npt = getNptDateParts(utc);
  assert.equal(npt.dateStr, '2026-12-11');
  assert.equal(npt.timeStr, '11:00:00');
  assert.equal(npt.dayName, 'Fri');
});

test('getNepseMarketSchedule accurately classifies Pre-Open, Open, Post-Close, and Weekend', () => {
  // Friday 10:35 NPT (04:50 UTC) -> PRE_OPEN
  const preOpen = getNepseMarketSchedule(new Date('2026-12-11T04:50:00Z'));
  assert.equal(preOpen.status, 'PRE_OPEN');
  assert.equal(preOpen.shortLabel, 'PRE-OPEN');

  // Friday 10:50 NPT (05:05 UTC) -> PRE_OPEN_MATCH
  const preMatch = getNepseMarketSchedule(new Date('2026-12-11T05:05:00Z'));
  assert.equal(preMatch.status, 'PRE_OPEN_MATCH');

  // Friday 12:30 NPT (06:45 UTC) -> OPEN
  const open = getNepseMarketSchedule(new Date('2026-12-11T06:45:00Z'));
  assert.equal(open.status, 'OPEN');
  assert.equal(open.shortLabel, 'OPEN');

  // Friday 15:00 NPT (09:15 UTC) -> CLOSED until Mon 10:30 NPT
  const closedFri = getNepseMarketSchedule(new Date('2026-12-11T09:15:00Z'));
  assert.equal(closedFri.status, 'CLOSED');
  assert.ok(closedFri.nextEventLabel.includes('Mon'));

  // Saturday 12:00 NPT (06:15 UTC) -> CLOSED Weekend
  const weekend = getNepseMarketSchedule(new Date('2026-12-12T06:15:00Z'));
  assert.equal(weekend.status, 'CLOSED');
  assert.equal(weekend.isTradingDay, false);
});

test('formatTimestampInTimezone formats dates in Asia/Kathmandu NPT', () => {
  const formatted = formatTimestampInTimezone('2026-12-11T09:15:00Z', 'Asia/Kathmandu');
  assert.ok(formatted.includes('15:00:00'));
  assert.ok(formatted.includes('NPT'));
});
