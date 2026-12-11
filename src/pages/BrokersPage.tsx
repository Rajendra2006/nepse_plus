import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Scale, Search } from 'lucide-react';
import { BrokerSummaryItem } from '../types/market';
import { formatCompactNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';

export function BrokersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [brokers, setBrokers] = useState<BrokerSummaryItem[]>([]);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<'buyAmount' | 'sellAmount' | 'netAmount' | 'totalTurnover'>('buyAmount');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    params.set('sortBy', sortBy);
    fetch(`/api/v1/brokers?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setBrokers(d.brokers || []));
  }, [query, sortBy]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedBrokers = brokers.filter((b) => selectedIds.includes(b.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Broker Floorsheet Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            NEPSE member broker buy/sell rankings, net accumulation, and side-by-side comparison
          </p>
        </div>

        <button
          type="button"
          disabled={comparedBrokers.length < 2}
          onClick={() => setCompareOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-40 dark:bg-[#3B82F6]"
        >
          <Scale className="h-3.5 w-3.5" />
          Compare Selected ({comparedBrokers.length}/3)
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchParams(e.target.value ? { q: e.target.value } : {});
            }}
            placeholder="Search broker #, name, or top symbol..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'buyAmount', label: 'Top Buyers' },
              { id: 'sellAmount', label: 'Top Sellers' },
              { id: 'netAmount', label: 'Net Accumulation' },
              { id: 'totalTurnover', label: 'Total Volume' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSortBy(tab.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                sortBy === tab.id
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brokers Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Compare</th>
                <th className="px-4 py-3 font-medium">Broker #</th>
                <th className="px-4 py-3 font-medium">Broker Name</th>
                <th className="px-4 py-3 text-right font-medium">Buy Amount</th>
                <th className="px-4 py-3 text-right font-medium">Sell Amount</th>
                <th className="px-4 py-3 text-right font-medium">Net Flow</th>
                <th className="px-4 py-3 text-right font-medium">Top Symbol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {brokers.map((b) => {
                const netPos = b.netAmount >= 0;
                const checked = selectedIds.includes(b.id);
                return (
                  <tr
                    key={b.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(b.id)}
                        aria-label={`Select broker #${b.brokerNo} for comparison`}
                        className="h-4 w-4 accent-[#2563EB]"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">#{b.brokerNo}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {b.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{b.headquarters}</div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCompactNPR(b.buyAmount)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCompactNPR(b.sellAmount)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right tabular-nums font-semibold ${
                        netPos
                          ? 'text-[#16A34A] dark:text-[#22C55E]'
                          : 'text-[#DC2626] dark:text-[#EF4444]'
                      }`}
                    >
                      {netPos ? '+' : ''}
                      {formatCompactNPR(b.netAmount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/stocks/${b.topStockSymbol}`}
                        className="font-mono font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                      >
                        {b.topStockSymbol}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compare Brokers Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Side-by-Side Broker Comparison"
        subtitle="Comparing daily floorsheet accumulation and turnover"
        maxWidthClass="max-w-2xl"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {comparedBrokers.map((b) => {
            const netPos = b.netAmount >= 0;
            return (
              <div
                key={b.id}
                className="rounded-lg border border-[#E2E8F0] p-4 space-y-3 dark:border-[#1E293B]"
              >
                <div>
                  <div className="font-mono text-sm font-bold">Broker #{b.brokerNo}</div>
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {b.name}
                  </div>
                </div>
                <div className="space-y-1.5 border-t border-[#E2E8F0] pt-2 text-xs dark:border-[#1E293B]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Buy</span>
                    <span className="tabular-nums font-medium">{formatCompactNPR(b.buyAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sell</span>
                    <span className="tabular-nums font-medium">{formatCompactNPR(b.sellAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Net Flow</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        netPos ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {netPos ? '+' : ''}
                      {formatCompactNPR(b.netAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Buy Units</span>
                    <span className="tabular-nums">{b.buyQuantity.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Top Stock</span>
                    <span className="font-mono font-semibold">{b.topStockSymbol}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
