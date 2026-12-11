import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { CompanyItem, SectorItem } from '../types/market';
import { formatCompactNPR, formatNPR } from '../lib/marketMath';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/ui/Modal';
import { StockQuickViewDrawer } from '../components/market/StockQuickViewDrawer';

interface SavedFilterItem {
  id: number;
  name: string;
  filtersJson: string;
}

export function ScreenerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, apiFetch } = useAuth();

  const [items, setItems] = useState<CompanyItem[]>([]);
  const [sectors, setSectors] = useState<SectorItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [savedFilters, setSavedFilters] = useState<SavedFilterItem[]>([]);
  const [presetName, setPresetName] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [quickSymbol, setQuickSymbol] = useState<string | null>(null);

  const q = searchParams.get('q') || '';
  const sector = searchParams.get('sector') || 'all';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minVolume = searchParams.get('minVolume') || '';
  const minMcap = searchParams.get('minMcap') || '';
  const maxPe = searchParams.get('maxPe') || '';
  const minEps = searchParams.get('minEps') || '';
  const minRoe = searchParams.get('minRoe') || '';
  const sortBy = searchParams.get('sortBy') || 'turnover';
  const sortDir = searchParams.get('sortDir') || 'desc';
  const page = Number(searchParams.get('page') || 1);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const toggleSort = (column: string) => {
    const next = new URLSearchParams(searchParams);
    if (sortBy === column) {
      next.set('sortDir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sortBy', column);
      next.set('sortDir', column === 'symbol' ? 'asc' : 'desc');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  useEffect(() => {
    setLoading(true);
    const qs = searchParams.toString();
    fetch(`/api/v1/stocks${qs ? `?${qs}` : ''}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items || []);
        setSectors(d.sectors || []);
        setTotal(d.pagination?.total || 0);
        setTotalPages(d.pagination?.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    if (!user || !savedModalOpen) return;
    apiFetch<{ filters: SavedFilterItem[] }>('/api/v1/screener/filters')
      .then((d) => setSavedFilters(d.filters || []))
      .catch(() => {});
  }, [user, savedModalOpen, apiFetch]);

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    const filtersObj: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      if (key !== 'page') filtersObj[key] = val;
    });
    const res = await apiFetch<{ filter: SavedFilterItem }>('/api/v1/screener/filters', {
      method: 'POST',
      body: JSON.stringify({ name: presetName.trim(), filters: filtersObj }),
    });
    setSavedFilters((prev) => [res.filter, ...prev]);
    setPresetName('');
    setToastMsg(`Saved filter preset "${res.filter.name}"`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const applyPreset = (jsonStr: string) => {
    try {
      const obj = JSON.parse(jsonStr) as Record<string, string>;
      const next = new URLSearchParams();
      Object.entries(obj).forEach(([k, v]) => {
        if (v) next.set(k, String(v));
      });
      setSearchParams(next);
      setSavedModalOpen(false);
    } catch {
      // ignore
    }
  };

  const deletePreset = async (id: number) => {
    await apiFetch(`/api/v1/screener/filters/${id}`, { method: 'DELETE' });
    setSavedFilters((prev) => prev.filter((f) => f.id !== id));
  };

  const renderSortHeader = (label: string, col: string, alignRight = true) => (
    <th className={`px-3 py-3 font-medium ${alignRight ? 'text-right' : 'text-left'}`}>
      <button
        type="button"
        onClick={() => toggleSort(col)}
        className={`inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-[#F8FAFC] ${
          alignRight ? 'justify-end' : ''
        }`}
      >
        <span>{label}</span>
        {sortBy === col &&
          (sortDir === 'asc' ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          ))}
      </button>
    </th>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            NEPSE Stock Screener
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            URL-synced fundamental and liquidity screening across {total} matching equities
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setSavedModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-[#3B82F6]"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved Filters
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {toastMsg}
        </div>
      )}

      {/* Filter Controls Card */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
          <div className="relative xl:col-span-2">
            <label htmlFor="screener-search" className="mb-1 block text-xs font-medium text-slate-500">
              Symbol / Company
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                id="screener-search"
                type="text"
                value={q}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder="e.g. NABIL, Hydro..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="screener-sector" className="mb-1 block text-xs font-medium text-slate-500">
              Sector
            </label>
            <select
              id="screener-sector"
              value={sector}
              onChange={(e) => updateParam('sector', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              <option value="all">All Sectors</option>
              {sectors.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="screener-min-price" className="mb-1 block text-xs font-medium text-slate-500">
              Min Price (NPR)
            </label>
            <input
              id="screener-min-price"
              type="number"
              value={minPrice}
              onChange={(e) => updateParam('minPrice', e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <div>
            <label htmlFor="screener-max-price" className="mb-1 block text-xs font-medium text-slate-500">
              Max Price (NPR)
            </label>
            <input
              id="screener-max-price"
              type="number"
              value={maxPrice}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
              placeholder="50000"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <div>
            <label htmlFor="screener-max-pe" className="mb-1 block text-xs font-medium text-slate-500">
              Max P/E
            </label>
            <input
              id="screener-max-pe"
              type="number"
              value={maxPe}
              onChange={(e) => updateParam('maxPe', e.target.value)}
              placeholder="e.g. 25"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <div>
            <label htmlFor="screener-min-eps" className="mb-1 block text-xs font-medium text-slate-500">
              Min EPS
            </label>
            <input
              id="screener-min-eps"
              type="number"
              value={minEps}
              onChange={(e) => updateParam('minEps', e.target.value)}
              placeholder="e.g. 15"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <div>
            <label htmlFor="screener-min-roe" className="mb-1 block text-xs font-medium text-slate-500">
              Min ROE (%)
            </label>
            <input
              id="screener-min-roe"
              type="number"
              value={minRoe}
              onChange={(e) => updateParam('minRoe', e.target.value)}
              placeholder="e.g. 12"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-3 sm:grid-cols-3 dark:border-[#1E293B]">
          <div>
            <label htmlFor="screener-min-vol" className="mb-1 block text-xs font-medium text-slate-500">
              Min Daily Volume (Shares)
            </label>
            <input
              id="screener-min-vol"
              type="number"
              value={minVolume}
              onChange={(e) => updateParam('minVolume', e.target.value)}
              placeholder="e.g. 50000"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="screener-min-mcap" className="mb-1 block text-xs font-medium text-slate-500">
              Min Market Cap (NPR Arba)
            </label>
            <input
              id="screener-min-mcap"
              type="number"
              value={minMcap}
              onChange={(e) => updateParam('minMcap', e.target.value)}
              placeholder="e.g. 20"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs tabular-nums outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex items-end gap-2 overflow-x-auto pb-0.5">
            {['commercial-banks', 'hydropower', 'manufacturing'].map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => updateParam('sector', sector === slug ? 'all' : slug)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  sector === slug
                    ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {slug === 'commercial-banks'
                  ? 'Banking'
                  : slug === 'hydropower'
                  ? 'Hydropower'
                  : 'Manufacturing'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-slate-400">
                {renderSortHeader('Symbol', 'symbol', false)}
                <th className="px-3 py-3 font-medium">Sector</th>
                {renderSortHeader('LTP', 'ltp')}
                {renderSortHeader('Change %', 'changePct')}
                {renderSortHeader('Volume', 'volume')}
                {renderSortHeader('Turnover', 'turnover')}
                {renderSortHeader('Market Cap', 'marketCap')}
                {renderSortHeader('P/E', 'peRatio')}
                {renderSortHeader('EPS', 'eps')}
                {renderSortHeader('ROE %', 'roe')}
                <th className="px-3 py-3 text-right font-medium">Quick</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {loading ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={11} className="px-4 py-3">
                      <div className="h-5 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-slate-500">
                    No stocks match the active screening criteria.
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const up = row.changePct >= 0;
                  return (
                    <tr
                      key={row.symbol}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-3">
                        <Link
                          to={`/stocks/${row.symbol}`}
                          className="font-mono font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                        >
                          {row.symbol}
                        </Link>
                        <div className="max-w-[180px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {row.name}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap dark:text-slate-300">
                        {row.sectorName}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold">
                        {formatNPR(row.ltp)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right tabular-nums font-semibold ${
                          up
                            ? 'text-[#16A34A] dark:text-[#22C55E]'
                            : 'text-[#DC2626] dark:text-[#EF4444]'
                        }`}
                      >
                        {up ? '+' : ''}
                        {row.changePct.toFixed(2)}%
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {row.volume.toLocaleString()}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatCompactNPR(row.turnover)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatCompactNPR(row.marketCap)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {row.peRatio.toFixed(1)}x
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {row.eps.toFixed(2)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {row.roe.toFixed(1)}%
                      </td>
                      <td className="px-3 py-3 text-right">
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
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs dark:border-[#1E293B]">
          <span className="text-slate-500 dark:text-slate-400">
            Page <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{page}</strong> of{' '}
            {totalPages} ({total} stocks)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => updateParam('page', String(page - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 font-medium disabled:opacity-40 dark:border-[#1E293B]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => updateParam('page', String(page + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 font-medium disabled:opacity-40 dark:border-[#1E293B]"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Saved Filters Modal */}
      <Modal
        open={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        title="Saved Screener Presets"
        subtitle="Save current screening criteria or apply a saved preset"
      >
        {!user ? (
          <div className="space-y-3 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              Sign in to save and sync your custom NEPSE screener presets across sessions.
            </p>
            <Link
              to="/login"
              className="inline-block rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <form onSubmit={handleSavePreset} className="flex gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name (e.g. Low P/E Banks)"
                required
                className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save Current
              </button>
            </form>

            <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
              {savedFilters.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-500">
                  No saved presets yet.
                </p>
              ) : (
                savedFilters.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between px-3 py-2.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => applyPreset(f.filtersJson)}
                      className="font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                    >
                      {f.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePreset(f.id)}
                      aria-label={`Delete preset ${f.name}`}
                      className="rounded p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      <StockQuickViewDrawer
        symbol={quickSymbol}
        onClose={() => setQuickSymbol(null)}
      />
    </div>
  );
}
