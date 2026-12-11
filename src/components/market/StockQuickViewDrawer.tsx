import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, LineChart, X } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, Tooltip, YAxis } from 'recharts';
import { CompanyItem, DailyPriceCandle } from '../../types/market';
import { formatCompactNPR, formatNPR } from '../../lib/marketMath';

interface StockQuickViewDrawerProps {
  symbol: string | null;
  onClose: () => void;
}

export function StockQuickViewDrawer({ symbol, onClose }: StockQuickViewDrawerProps) {
  const [company, setCompany] = useState<CompanyItem | null>(null);
  const [prices, setPrices] = useState<DailyPriceCandle[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!symbol) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [symbol, onClose]);

  useEffect(() => {
    if (!symbol) return;
    let active = true;
    setLoading(true);
    fetch(`/api/v1/stocks/${encodeURIComponent(symbol)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setCompany(data.company || null);
        setPrices((data.prices || []).slice(-30));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [symbol]);

  if (!symbol) return null;

  const isUp = (company?.changePct ?? 0) >= 0;
  const rangePct =
    company && company.week52High > company.week52Low
      ? Math.min(
          100,
          Math.max(
            0,
            ((company.ltp - company.week52Low) /
              (company.week52High - company.week52Low)) *
              100
          )
        )
      : 50;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view for ${symbol}`}
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-2xl dark:border-[#1E293B] dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4 dark:border-[#1E293B]">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {symbol}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                · {company?.sectorName || 'NEPSE'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {company?.name || 'Loading company profile...'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${symbol} quick view`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading || !company ? (
            <div className="space-y-4">
              <div className="h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-44 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-32 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="tabular-nums text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {formatNPR(company.ltp)}
                  </span>
                  <span
                    className={`tabular-nums text-sm font-semibold ${
                      isUp
                        ? 'text-[#16A34A] dark:text-[#22C55E]'
                        : 'text-[#DC2626] dark:text-[#EF4444]'
                    }`}
                  >
                    {isUp ? '+' : ''}
                    {company.change.toFixed(2)} ({isUp ? '+' : ''}
                    {company.changePct.toFixed(2)}%)
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Prev Close {formatNPR(company.previousClose)} · Volume{' '}
                  <span className="tabular-nums">{company.volume.toLocaleString()}</span>
                </p>
              </div>

              <div className="h-44 rounded-lg border border-[#E2E8F0] p-3 dark:border-[#1E293B]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={prices}>
                    <defs>
                      <linearGradient id="qvGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={isUp ? '#16A34A' : '#DC2626'}
                          stopOpacity={0.22}
                        />
                        <stop
                          offset="95%"
                          stopColor={isUp ? '#16A34A' : '#DC2626'}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <YAxis domain={['auto', 'auto']} hide />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [formatNPR(Number(val)), 'Close']}
                    />
                    <Area
                      type="monotone"
                      dataKey="close"
                      stroke={isUp ? '#16A34A' : '#DC2626'}
                      strokeWidth={2}
                      fill="url(#qvGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>52W Low: {formatNPR(company.week52Low)}</span>
                  <span>52W High: {formatNPR(company.week52High)}</span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-2 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
                    style={{ width: `${rangePct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-4 dark:border-[#1E293B]">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Market Cap</div>
                  <div className="mt-0.5 tabular-nums text-sm font-semibold">
                    {formatCompactNPR(company.marketCap)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">P/E Ratio</div>
                  <div className="mt-0.5 tabular-nums text-sm font-semibold">
                    {company.peRatio.toFixed(2)}x
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">EPS</div>
                  <div className="mt-0.5 tabular-nums text-sm font-semibold">
                    NPR {company.eps.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">ROE</div>
                  <div className="mt-0.5 tabular-nums text-sm font-semibold">
                    {company.roe.toFixed(2)}%
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-[#E2E8F0] px-6 py-4 dark:border-[#1E293B]">
          <Link
            to={`/stocks/${symbol}`}
            onClick={onClose}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:bg-[#3B82F6]"
          >
            Full Stock Hub
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to={`/technical-analysis?symbol=${symbol}`}
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-[#1E293B] dark:text-[#F8FAFC] dark:hover:bg-slate-800"
          >
            <LineChart className="h-3.5 w-3.5" />
            Chart
          </Link>
        </div>
      </aside>
    </div>
  );
}
