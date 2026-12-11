import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TradingSignalItem } from '../types/market';
import { formatNPR } from '../lib/marketMath';

export function SignalsPage() {
  const [signals, setSignals] = useState<TradingSignalItem[]>([]);
  const [actionFilter, setActionFilter] = useState<'ALL' | 'BUY' | 'ACCUMULATE' | 'HOLD' | 'SELL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'TARGET_HIT' | 'CLOSED'>('ALL');

  useEffect(() => {
    const params = new URLSearchParams();
    if (actionFilter !== 'ALL') params.set('action', actionFilter);
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    fetch(`/api/v1/signals?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setSignals(d.signals || []));
  }, [actionFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Trading Signals
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Structured simulated setup ideas with entry zones, targets, stop-loss levels, and confidence scores
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(['ALL', 'BUY', 'ACCUMULATE', 'HOLD', 'SELL'] as const).map((act) => (
            <button
              key={act}
              type="button"
              onClick={() => setActionFilter(act)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                actionFilter === act
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {act}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(['ALL', 'ACTIVE', 'TARGET_HIT', 'CLOSED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Signal Cards */}
      {signals.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-slate-500 dark:border-[#1E293B] dark:bg-[#111827]">
          No trading signals match the active filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {signals.map((sig) => {
            const actionColor =
              sig.action === 'BUY' || sig.action === 'ACCUMULATE'
                ? 'text-[#16A34A] dark:text-[#22C55E]'
                : sig.action === 'SELL'
                ? 'text-[#DC2626] dark:text-[#EF4444]'
                : 'text-amber-600 dark:text-amber-400';

            return (
              <div
                key={sig.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Link
                        to={`/stocks/${sig.symbol}`}
                        className="font-mono text-base font-bold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                      >
                        {sig.symbol}
                      </Link>
                      <span>·</span>
                      <span>{sig.sectorName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`font-bold ${actionColor}`}>{sig.action}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {sig.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>{sig.companyName}</span>
                    <span className="tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      LTP {formatNPR(sig.ltp)}
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {sig.rationale}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-3 text-xs sm:grid-cols-4 dark:border-[#1E293B]">
                    <div>
                      <div className="text-slate-500">Entry Range</div>
                      <div className="tabular-nums font-semibold">
                        {sig.entryMin}–{sig.entryMax}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Target</div>
                      <div className="tabular-nums font-semibold text-[#16A34A] dark:text-[#22C55E]">
                        {formatNPR(sig.targetPrice)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Stop Loss</div>
                      <div className="tabular-nums font-semibold text-[#DC2626] dark:text-[#EF4444]">
                        {formatNPR(sig.stopLoss)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Confidence</div>
                      <div className="tabular-nums font-semibold">{sig.confidence}%</div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-[11px] text-slate-500 dark:border-[#1E293B]">
                  <span>Horizon: {sig.timeframe}</span>
                  <Link
                    to={`/technical-analysis?symbol=${sig.symbol}`}
                    className="font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                  >
                    Inspect Chart
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
