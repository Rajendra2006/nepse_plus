import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CompanyItem, DailyPriceCandle } from '../types/market';
import { CandlestickChart } from '../components/charts/CandlestickChart';
import { calculateMACD, calculateRSI } from '../lib/indicators';
import { formatNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';

export function TechnicalAnalysisPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSymbol = (searchParams.get('symbol') || 'NABIL').toUpperCase();

  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [company, setCompany] = useState<CompanyItem | null>(null);
  const [prices, setPrices] = useState<DailyPriceCandle[]>([]);
  const [timeframe, setTimeframe] = useState<'1M' | '3M' | '6M' | '1Y' | 'ALL'>('3M');

  const [showSma20, setShowSma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showBollinger, setShowBollinger] = useState(false);
  const [showRsi, setShowRsi] = useState(true);
  const [showMacd, setShowMacd] = useState(false);
  const [indicatorsModalOpen, setIndicatorsModalOpen] = useState(false);

  useEffect(() => {
    fetch('/api/v1/stocks?limit=100')
      .then((r) => r.json())
      .then((d) => setCompanies(d.items || []));
  }, []);

  useEffect(() => {
    fetch(`/api/v1/stocks/${encodeURIComponent(activeSymbol)}`)
      .then((r) => r.json())
      .then((d) => {
        setCompany(d.company || null);
        setPrices(d.prices || []);
      });
  }, [activeSymbol]);

  const slicedCandles = useMemo(() => {
    if (timeframe === '1M') return prices.slice(-30);
    if (timeframe === '3M') return prices.slice(-65);
    return prices;
  }, [prices, timeframe]);

  const rsiData = useMemo(() => {
    const closes = slicedCandles.map((c) => c.close);
    const rsiVals = calculateRSI(closes, 14);
    return slicedCandles.map((c, idx) => ({
      date: c.tradeDate.slice(5),
      rsi: rsiVals[idx],
    }));
  }, [slicedCandles]);

  const macdData = useMemo(() => {
    const closes = slicedCandles.map((c) => c.close);
    const m = calculateMACD(closes);
    return slicedCandles.map((c, idx) => ({
      date: c.tradeDate.slice(5),
      macd: m.macd[idx],
      signal: m.signal[idx],
      histogram: m.histogram[idx],
    }));
  }, [slicedCandles]);

  const latestRsi = rsiData[rsiData.length - 1]?.rsi;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Technical Analysis Workbench
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Interactive OHLCV candlesticks, overlays, and momentum oscillators
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="ta-symbol" className="sr-only">
            Select Stock Symbol
          </label>
          <select
            id="ta-symbol"
            value={activeSymbol}
            onChange={(e) => setSearchParams({ symbol: e.target.value })}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-xs font-semibold outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#111827]"
          >
            {companies.map((c) => (
              <option key={c.symbol} value={c.symbol}>
                {c.symbol} — {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setIndicatorsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Indicators
          </button>
        </div>
      </div>

      {/* Toolbar & Price Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-lg font-bold">{activeSymbol}</span>
          {company && (
            <>
              <span className="tabular-nums text-lg font-semibold">
                {formatNPR(company.ltp)}
              </span>
              <span
                className={`tabular-nums text-xs font-semibold ${
                  company.changePct >= 0
                    ? 'text-[#16A34A] dark:text-[#22C55E]'
                    : 'text-[#DC2626] dark:text-[#EF4444]'
                }`}
              >
                {company.changePct >= 0 ? '+' : ''}
                {company.changePct.toFixed(2)}%
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['1M', '3M', '6M', '1Y', 'ALL'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  timeframe === tf
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { label: 'SMA 20', active: showSma20, toggle: () => setShowSma20((v) => !v) },
              { label: 'EMA 50', active: showEma50, toggle: () => setShowEma50((v) => !v) },
              { label: 'BB', active: showBollinger, toggle: () => setShowBollinger((v) => !v) },
              { label: 'RSI', active: showRsi, toggle: () => setShowRsi((v) => !v) },
              { label: 'MACD', active: showMacd, toggle: () => setShowMacd((v) => !v) },
            ].map((ind) => (
              <button
                key={ind.label}
                type="button"
                onClick={ind.toggle}
                className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                  ind.active
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:border-[#3B82F6] dark:bg-blue-950/40 dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] text-slate-600 dark:border-[#1E293B] dark:text-slate-400'
                }`}
              >
                {ind.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Candlestick Viewport */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <CandlestickChart
          candles={slicedCandles}
          showSma20={showSma20}
          showEma50={showEma50}
          showBollinger={showBollinger}
          height={430}
        />
      </div>

      {/* RSI Panel */}
      {showRsi && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold">RSI (14) Momentum</span>
            <span className="tabular-nums text-slate-500 dark:text-slate-400">
              Latest RSI: {latestRsi !== null && latestRsi !== undefined ? latestRsi.toFixed(2) : '—'}
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rsiData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={20} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} width={36} />
                <Tooltip />
                <ReferenceLine y={70} stroke="#DC2626" strokeDasharray="3 3" />
                <ReferenceLine y={30} stroke="#16A34A" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="rsi"
                  stroke="#2563EB"
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* MACD Panel */}
      {showMacd && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold">MACD (12, 26, 9)</span>
            <span className="text-slate-500 dark:text-slate-400">
              Histogram & Signal Line
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={macdData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={20} />
                <YAxis tick={{ fontSize: 11 }} width={36} />
                <Tooltip />
                <ReferenceLine y={0} stroke="#64748B" />
                <Bar dataKey="histogram" fill="#2563EB" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Indicators Selector Modal */}
      <Modal
        open={indicatorsModalOpen}
        onClose={() => setIndicatorsModalOpen(false)}
        title="Configure Technical Indicators"
        subtitle="Toggle price overlays and oscillator panes"
      >
        <div className="space-y-3 text-sm">
          {[
            { label: 'SMA 20 (20-day Simple Moving Average)', checked: showSma20, onChange: setShowSma20 },
            { label: 'EMA 50 (50-day Exponential Moving Average)', checked: showEma50, onChange: setShowEma50 },
            { label: 'Bollinger Bands (20, 2)', checked: showBollinger, onChange: setShowBollinger },
            { label: 'RSI (14-period Relative Strength Index)', checked: showRsi, onChange: setShowRsi },
            { label: 'MACD (12, 26, 9 Convergence Divergence)', checked: showMacd, onChange: setShowMacd },
          ].map((item) => (
            <label
              key={item.label}
              className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E8F0] px-4 py-3 dark:border-[#1E293B]"
            >
              <span className="text-xs font-medium">{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.onChange(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </label>
          ))}
        </div>
      </Modal>
    </div>
  );
}
