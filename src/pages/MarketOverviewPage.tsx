import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Clock, Eye, Globe2, RefreshCw } from 'lucide-react';
import { CompanyItem, MarketIndexPoint, MarketSyncState, SectorItem } from '../types/market';
import { formatCompactNPR, formatNPR } from '../lib/marketMath';
import { useTimezone } from '../context/TimezoneContext';
import { useAuth } from '../context/AuthContext';
import { StockQuickViewDrawer } from '../components/market/StockQuickViewDrawer';

interface OverviewPayload {
  dataSource?: string;
  syncState?: MarketSyncState | null;
  indices: {
    nepse: MarketIndexPoint | null;
    sensitive: MarketIndexPoint | null;
    float: MarketIndexPoint | null;
  };
  nepseHistory: MarketIndexPoint[];
  totals: {
    turnover: number;
    volume: number;
    marketCap: number;
    floatedMarketCap?: number;
    totalTransactions?: number;
    tradedCompanies: number;
  };
  breadth: {
    advancing: number;
    declining: number;
    unchanged: number;
    total: number;
    advancePct: number;
    declinePct: number;
    unchangedPct: number;
  };
  topGainers: CompanyItem[];
  topLosers: CompanyItem[];
  topTurnover: CompanyItem[];
  sectors: SectorItem[];
}

export function MarketOverviewPage() {
  const { token } = useAuth();
  const {
    timezonePreference,
    toggleTimezone,
    now,
    schedule,
    syncState,
    syncing,
    triggerMarketSync,
    formatTimestamp,
  } = useTimezone();

  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<'1M' | '3M' | 'ALL'>('3M');
  const [moverTab, setMoverTab] = useState<'gainers' | 'losers' | 'turnover'>('gainers');
  const [quickSymbol, setQuickSymbol] = useState<string | null>(null);

  const loadOverview = React.useCallback(() => {
    fetch('/api/v1/market/overview')
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to load NEPSE overview');
        return r.json();
      })
      .then((d) => setData(d))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSyncLive = async () => {
    await triggerMarketSync(token);
    loadOverview();
  };

  const chartSeries = useMemo(() => {
    if (!data?.nepseHistory) return [];
    if (range === '1M') return data.nepseHistory.slice(-30);
    if (range === '3M') return data.nepseHistory.slice(-90);
    return data.nepseHistory;
  }, [data, range]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {error || 'Unable to load market data.'}
      </div>
    );
  }

  const activeRows =
    moverTab === 'gainers'
      ? data.topGainers
      : moverTab === 'losers'
      ? data.topLosers
      : data.topTurnover;

  const nepseUp = (data.indices.nepse?.change ?? 0) >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            NEPSE Market Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {data.dataSource === 'OFFICIAL_NEPSE'
              ? `Live NEPSE session as of ${data.syncState?.asOfDate || schedule.nptDate} across ${data.totals.tradedCompanies} traded scrips`
              : `Benchmark indices, market breadth, and session leaders across ${data.totals.tradedCompanies} listed equities`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50 whitespace-nowrap disabled:opacity-50 dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Feed...' : 'Sync NEPSE Data'}
          </button>
          <Link
            to="/screener"
            className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-slate-800"
          >
            Open Screener
          </Link>
          <Link
            to="/technical-analysis"
            className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap dark:bg-[#3B82F6]"
          >
            Technical Charts
          </Link>
        </div>
      </div>

      {/* NEPSE Timezone & Trading Hours Card Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>NEPSE Market Status</span>
            <span className="font-mono tabular-nums font-medium">{schedule.countdownText}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                schedule.status === 'OPEN'
                  ? 'bg-[#16A34A]'
                  : schedule.status === 'PRE_OPEN' || schedule.status === 'PRE_OPEN_MATCH'
                  ? 'bg-amber-500'
                  : 'bg-slate-400'
              }`}
            />
            <span>{schedule.label}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {schedule.nextEventLabel}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {timezonePreference === 'Asia/Kathmandu' ? 'Nepal Time (UTC+05:45)' : 'Local Clock'}
            </span>
            <button
              type="button"
              onClick={toggleTimezone}
              className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
            >
              <Globe2 className="h-3 w-3" />
              Switch TZ
            </button>
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {formatTimestamp(now)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pre-Open 10:30–10:45 · Open 11:00–15:00 NPT (Mon–Fri)
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Market Feed Provenance</span>
            <span className="font-mono text-[11px] font-medium">
              {syncState?.dataSource === 'OFFICIAL_NEPSE' ? 'OFFICIAL_NEPSE' : 'SIMULATED'}
            </span>
          </div>
          <div className="mt-1.5 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {syncState?.dataSource === 'OFFICIAL_NEPSE'
              ? `Live Session (${syncState.asOfDate})`
              : 'Simulated Seed Snapshot'}
          </div>
          <div className="mt-1 tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {data.totals.totalTransactions
              ? `${data.totals.totalTransactions.toLocaleString()} transactions · ${data.totals.tradedCompanies} scrips`
              : `${data.totals.tradedCompanies} listed equities tracked`}
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'NEPSE Index',
            value: data.indices.nepse?.value.toFixed(2) ?? '0.00',
            change: data.indices.nepse?.change ?? 0,
            changePct: data.indices.nepse?.changePct ?? 0,
            sub: `Vol ${(data.totals.volume / 1_000_000).toFixed(2)}M shares`,
          },
          {
            label: 'Sensitive Index',
            value: data.indices.sensitive?.value.toFixed(2) ?? '0.00',
            change: data.indices.sensitive?.change ?? 0,
            changePct: data.indices.sensitive?.changePct ?? 0,
            sub: 'Class-A Blue Chips',
          },
          {
            label: 'Float Index',
            value: data.indices.float?.value.toFixed(2) ?? '0.00',
            change: data.indices.float?.change ?? 0,
            changePct: data.indices.float?.changePct ?? 0,
            sub: 'Public Float Weighted',
          },
        ].map((kpi) => {
          const up = kpi.change >= 0;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {kpi.label}
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="tabular-nums text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {kpi.value}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 tabular-nums text-xs font-semibold ${
                    up
                      ? 'text-[#16A34A] dark:text-[#22C55E]'
                      : 'text-[#DC2626] dark:text-[#EF4444]'
                  }`}
                >
                  {up ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {up ? '+' : ''}
                  {kpi.change.toFixed(2)} ({up ? '+' : ''}
                  {kpi.changePct.toFixed(2)}%)
                </span>
              </div>
              <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {kpi.sub}
              </div>
            </div>
          );
        })}

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Session Turnover
          </div>
          <div className="mt-2 tabular-nums text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {formatCompactNPR(data.totals.turnover)}
          </div>
          <div className="mt-1.5 tabular-nums text-xs text-slate-500 dark:text-slate-400">
            Market Cap {formatCompactNPR(data.totals.marketCap)}
          </div>
        </div>
      </div>

      {/* Market Breadth Bar */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Market Breadth
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
            <span className="font-medium text-[#16A34A] dark:text-[#22C55E]">
              Advancing: {data.breadth.advancing} ({data.breadth.advancePct}%)
            </span>
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Unchanged: {data.breadth.unchanged} ({data.breadth.unchangedPct}%)
            </span>
            <span className="font-medium text-[#DC2626] dark:text-[#EF4444]">
              Declining: {data.breadth.declining} ({data.breadth.declinePct}%)
            </span>
          </div>
        </div>
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="bg-[#16A34A] dark:bg-[#22C55E]"
            style={{ width: `${data.breadth.advancePct}%` }}
          />
          <div
            className="bg-slate-400"
            style={{ width: `${data.breadth.unchangedPct}%` }}
          />
          <div
            className="bg-[#DC2626] dark:bg-[#EF4444]"
            style={{ width: `${data.breadth.declinePct}%` }}
          />
        </div>
      </div>

      {/* Benchmark Chart & Movers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-7 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                NEPSE Benchmark Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily closing index trajectory
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['1M', '3M', 'ALL'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setRange(tf)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    range === tf
                      ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries}>
                <defs>
                  <linearGradient id="nepseArea" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={nepseUp ? '#16A34A' : '#DC2626'}
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="95%"
                      stopColor={nepseUp ? '#16A34A' : '#DC2626'}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis
                  dataKey="tradeDate"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => String(v).slice(5)}
                  minTickGap={24}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11 }}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  formatter={(v: unknown) => [Number(v).toFixed(2), 'NEPSE']}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={nepseUp ? '#16A34A' : '#DC2626'}
                  strokeWidth={2}
                  fill="url(#nepseArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Gainers / Losers / Turnover */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Market Movers
            </h2>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { id: 'gainers', label: 'Gainers' },
                  { id: 'losers', label: 'Losers' },
                  { id: 'turnover', label: 'Turnover' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMoverTab(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    moverTab === tab.id
                      ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-slate-500 dark:border-[#1E293B] dark:text-slate-400">
                  <th className="pb-2 font-medium">Symbol</th>
                  <th className="pb-2 text-right font-medium">LTP</th>
                  <th className="pb-2 text-right font-medium">
                    {moverTab === 'turnover' ? 'Turnover' : 'Change'}
                  </th>
                  <th className="pb-2 text-right font-medium">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {activeRows.map((row) => {
                  const up = row.changePct >= 0;
                  return (
                    <tr
                      key={row.symbol}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5">
                        <Link
                          to={`/stocks/${row.symbol}`}
                          className="font-mono font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                        >
                          {row.symbol}
                        </Link>
                        <div className="max-w-[140px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {row.sectorName}
                        </div>
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-medium">
                        {formatNPR(row.ltp)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-semibold">
                        {moverTab === 'turnover' ? (
                          <span>{formatCompactNPR(row.turnover)}</span>
                        ) : (
                          <span
                            className={
                              up
                                ? 'text-[#16A34A] dark:text-[#22C55E]'
                                : 'text-[#DC2626] dark:text-[#EF4444]'
                            }
                          >
                            {up ? '+' : ''}
                            {row.changePct.toFixed(2)}%
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setQuickSymbol(row.symbol)}
                          aria-label={`Quick view ${row.symbol}`}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Sector Sub-Indices Grid */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Sector Sub-Indices
          </h2>
          <Link
            to="/sectors"
            className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
          >
            View All Sectors
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.sectors.slice(0, 6).map((sec) => {
            const up = sec.indexChangePct >= 0;
            return (
              <Link
                key={sec.slug}
                to={`/screener?sector=${sec.slug}`}
                className="flex items-center justify-between rounded-lg border border-[#E2E8F0] p-3.5 transition-colors hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800/40"
              >
                <div>
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {sec.name}
                  </div>
                  <div className="mt-0.5 tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                    Turnover {formatCompactNPR(sec.turnover)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="tabular-nums text-sm font-semibold">
                    {sec.indexValue.toFixed(2)}
                  </div>
                  <div
                    className={`tabular-nums text-xs font-medium ${
                      up
                        ? 'text-[#16A34A] dark:text-[#22C55E]'
                        : 'text-[#DC2626] dark:text-[#EF4444]'
                    }`}
                  >
                    {up ? '+' : ''}
                    {sec.indexChangePct.toFixed(2)}%
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <StockQuickViewDrawer
        symbol={quickSymbol}
        onClose={() => setQuickSymbol(null)}
      />
    </div>
  );
}
