import React, { useEffect, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { CompanyItem, SectorItem } from '../types/market';
import { formatCompactNPR, formatNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';
import { StockQuickViewDrawer } from '../components/market/StockQuickViewDrawer';

interface HeatmapSector extends SectorItem {
  companies: CompanyItem[];
}

function getTileColorClass(changePct: number): string {
  if (changePct >= 2.0) return 'bg-emerald-700 text-white border-emerald-800';
  if (changePct >= 0.5) return 'bg-emerald-600 text-white border-emerald-700';
  if (changePct > 0) return 'bg-emerald-500/85 text-white border-emerald-600';
  if (changePct === 0) return 'bg-slate-200 text-slate-900 border-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:border-slate-600';
  if (changePct > -0.5) return 'bg-rose-500/85 text-white border-rose-600';
  if (changePct > -2.0) return 'bg-red-600 text-white border-red-700';
  return 'bg-red-800 text-white border-red-900';
}

export function HeatmapPage() {
  const [sectors, setSectors] = useState<HeatmapSector[]>([]);
  const [sizeMetric, setSizeMetric] = useState<'marketCap' | 'turnover'>('marketCap');
  const [legendOpen, setLegendOpen] = useState(false);
  const [quickSymbol, setQuickSymbol] = useState<string | null>(null);
  const [expandedSectors, setExpandedSectors] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/heatmap')
      .then((r) => r.json())
      .then((d) => setSectors(d.sectors || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Market Heatmap
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sector-grouped equity map sized by {sizeMetric === 'marketCap' ? 'Market Capitalization' : 'Session Turnover'} and colored by daily % change
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSizeMetric('marketCap')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                sizeMetric === 'marketCap'
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Size: Market Cap
            </button>
            <button
              type="button"
              onClick={() => setSizeMetric('turnover')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                sizeMetric === 'turnover'
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Size: Turnover
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLegendOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:bg-slate-800"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Legend
          </button>
        </div>
      </div>

      {/* Inline Color Scale Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs dark:border-[#1E293B] dark:bg-[#111827]">
        <span className="font-medium text-slate-600 dark:text-slate-300">
          Click any tile to inspect stock details
        </span>
        <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
          <span className="rounded bg-red-800 px-2 py-0.5 text-white">&le; -2%</span>
          <span className="rounded bg-red-600 px-2 py-0.5 text-white">-1%</span>
          <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-900">0%</span>
          <span className="rounded bg-emerald-600 px-2 py-0.5 text-white">+1%</span>
          <span className="rounded bg-emerald-700 px-2 py-0.5 text-white">&ge; +2%</span>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {sectors
            .filter((sec) => sec.companies.length > 0)
            .map((sec) => {
              const sorted = [...sec.companies].sort((a, b) =>
                sizeMetric === 'marketCap' ? b.marketCap - a.marketCap : b.turnover - a.turnover
              );
              const isExpanded = Boolean(expandedSectors[sec.slug]);
              const visibleCompanies = isExpanded ? sorted : sorted.slice(0, 14);
              const maxVal = Math.max(
                ...visibleCompanies.map((c) => (sizeMetric === 'marketCap' ? c.marketCap : c.turnover)),
                1
              );
              return (
                <section
                  key={sec.slug}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold">{sec.name}</h2>
                      <span className="text-xs text-slate-500">({sorted.length})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {sorted.length > 14 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSectors((prev) => ({
                              ...prev,
                              [sec.slug]: !prev[sec.slug],
                            }))
                          }
                          className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                        >
                          {isExpanded ? 'Show top 14' : `Show all ${sorted.length}`}
                        </button>
                      )}
                      <span
                        className={`tabular-nums text-xs font-semibold ${
                          sec.indexChangePct >= 0
                            ? 'text-[#16A34A] dark:text-[#22C55E]'
                            : 'text-[#DC2626] dark:text-[#EF4444]'
                        }`}
                      >
                        {sec.indexChangePct >= 0 ? '+' : ''}
                        {sec.indexChangePct.toFixed(2)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {visibleCompanies.map((c) => {
                      const metric = sizeMetric === 'marketCap' ? c.marketCap : c.turnover;
                      const weight = Math.max(18, Math.min(48, Math.round((metric / maxVal) * 44)));
                      return (
                        <button
                          key={c.symbol}
                          type="button"
                          onClick={() => setQuickSymbol(c.symbol)}
                          style={{ flex: `1 1 ${weight}%`, minHeight: `${Math.max(64, weight * 1.9)}px` }}
                          className={`flex flex-col justify-between rounded-lg border p-2.5 text-left transition-opacity hover:opacity-90 ${getTileColorClass(
                            c.changePct
                          )}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold">{c.symbol}</span>
                            <span className="tabular-nums text-[11px] font-semibold">
                              {c.changePct >= 0 ? '+' : ''}
                              {c.changePct.toFixed(2)}%
                            </span>
                          </div>
                          <div className="mt-2 tabular-nums text-[11px] opacity-90">
                            <div>{formatNPR(c.ltp)}</div>
                            <div className="opacity-80">
                              {formatCompactNPR(metric)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </div>
      )}

      <Modal
        open={legendOpen}
        onClose={() => setLegendOpen(false)}
        title="Market Heatmap Legend"
        subtitle="How block sizing and color intensity work"
      >
        <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
          <p>
            Each company block inside a NEPSE sector group is proportionally sized by either{' '}
            <strong>Market Capitalization</strong> or <strong>Session Turnover</strong>.
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-lg bg-emerald-700 px-3 py-2 text-white">
              <span>Strong Rally</span>
              <span className="tabular-nums font-semibold">&ge; +2.00%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-emerald-600 px-3 py-2 text-white">
              <span>Moderate Gain</span>
              <span className="tabular-nums font-semibold">+0.50% to +1.99%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-200 px-3 py-2 text-slate-900">
              <span>Flat / Unchanged</span>
              <span className="tabular-nums font-semibold">0.00%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-red-600 px-3 py-2 text-white">
              <span>Moderate Decline</span>
              <span className="tabular-nums font-semibold">-0.50% to -1.99%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-red-800 px-3 py-2 text-white">
              <span>Sharp Pullback</span>
              <span className="tabular-nums font-semibold">&le; -2.00%</span>
            </div>
          </div>
        </div>
      </Modal>

      <StockQuickViewDrawer
        symbol={quickSymbol}
        onClose={() => setQuickSymbol(null)}
      />
    </div>
  );
}
