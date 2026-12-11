import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, CandlestickChart, Star } from 'lucide-react';
import {
  CompanyItem,
  CorporateActionItem,
  DailyPriceCandle,
  FundamentalReportItem,
  WatchlistGroup,
} from '../types/market';
import { formatCompactNPR, formatNPR } from '../lib/marketMath';
import { CandlestickChart as OhlcvChart } from '../components/charts/CandlestickChart';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/ui/Modal';

interface StockDetailPayload {
  company: CompanyItem;
  prices: DailyPriceCandle[];
  fundamentalReports: FundamentalReportItem[];
  corporateActions: CorporateActionItem[];
}

export function StockDetailPage() {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { user, apiFetch } = useAuth();

  const [data, setData] = useState<StockDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [qty, setQty] = useState('50');
  const [buyPrice, setBuyPrice] = useState('');

  const [watchModalOpen, setWatchModalOpen] = useState(false);
  const [watchlists, setWatchlists] = useState<WatchlistGroup[]>([]);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState('');
  const [targetHigh, setTargetHigh] = useState('');
  const [targetLow, setTargetLow] = useState('');

  useEffect(() => {
    if (!symbol) return;
    setLoading(true);
    setError(null);
    fetch(`/api/v1/stocks/${encodeURIComponent(symbol)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(`Stock ${symbol} not found`);
        return r.json();
      })
      .then((d: StockDetailPayload) => {
        setData(d);
        setBuyPrice(String(d.company.ltp));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [symbol]);

  const openWatchModal = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await apiFetch<{ watchlists: WatchlistGroup[] }>('/api/v1/watchlists');
    setWatchlists(res.watchlists);
    if (res.watchlists[0]) setSelectedWatchlistId(String(res.watchlists[0].id));
    setWatchModalOpen(true);
  };

  const handleAddHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    await apiFetch('/api/v1/portfolio', {
      method: 'POST',
      body: JSON.stringify({
        symbol: data.company.symbol,
        quantity: Number(qty),
        avgBuyPrice: Number(buyPrice),
      }),
    });
    setBuyModalOpen(false);
    setFeedback(`Added ${qty} units of ${data.company.symbol} to Portfolio`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleAddWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !selectedWatchlistId) return;
    await apiFetch('/api/v1/watchlist-items', {
      method: 'POST',
      body: JSON.stringify({
        watchlistId: Number(selectedWatchlistId),
        symbol: data.company.symbol,
        targetHigh: targetHigh ? Number(targetHigh) : null,
        targetLow: targetLow ? Number(targetLow) : null,
      }),
    });
    setWatchModalOpen(false);
    setFeedback(`Saved ${data.company.symbol} to Watchlist`);
    setTimeout(() => setFeedback(null), 3500);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]" />
        <div className="h-96 animate-pulse rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {error || 'Company not found.'}{' '}
        <Link to="/screener" className="underline">
          Back to Screener
        </Link>
      </div>
    );
  }

  const c = data.company;
  const isUp = c.changePct >= 0;
  const rangePct =
    c.week52High > c.week52Low
      ? Math.min(100, Math.max(0, ((c.ltp - c.week52Low) / (c.week52High - c.week52Low)) * 100))
      : 50;

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Header */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {c.symbol}
              </span>
              <span aria-hidden="true">·</span>
              <span>{c.sectorName}</span>
              <span aria-hidden="true">·</span>
              <span>NEPSE Listed Equity</span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {c.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openWatchModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800"
            >
              <Star className="h-3.5 w-3.5" />
              Watchlist
            </button>
            <button
              type="button"
              onClick={() => (user ? setBuyModalOpen(true) : navigate('/login'))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-[#3B82F6]"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Add to Portfolio
            </button>
            <Link
              to={`/technical-analysis?symbol=${c.symbol}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800"
            >
              <CandlestickChart className="h-3.5 w-3.5" />
              Full Chart
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-5 lg:grid-cols-12 dark:border-[#1E293B]">
          <div className="lg:col-span-5">
            <div className="flex items-baseline gap-3">
              <span className="tabular-nums text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {formatNPR(c.ltp)}
              </span>
              <span
                className={`tabular-nums text-sm font-semibold ${
                  isUp
                    ? 'text-[#16A34A] dark:text-[#22C55E]'
                    : 'text-[#DC2626] dark:text-[#EF4444]'
                }`}
              >
                {isUp ? '+' : ''}
                {c.change.toFixed(2)} ({isUp ? '+' : ''}
                {c.changePct.toFixed(2)}%)
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <span>Open: {c.openPrice.toFixed(2)}</span>
              <span>High: {c.highPrice.toFixed(2)}</span>
              <span>Low: {c.lowPrice.toFixed(2)}</span>
              <span>Prev: {c.previousClose.toFixed(2)}</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
              <span>52W Low: {formatNPR(c.week52Low)}</span>
              <span>Current: {formatNPR(c.ltp)}</span>
              <span>52W High: {formatNPR(c.week52High)}</span>
            </div>
            <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-2.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
                style={{ width: `${rangePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Candlestick Chart + Key Ratios */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-8 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">90-Day Price & Volume Action</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Simulated Daily OHLCV
            </span>
          </div>
          <OhlcvChart candles={data.prices} showSma20 height={360} />
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-4 text-sm font-semibold">Valuation & Fundamentals</h2>
          <div className="divide-y divide-[#E2E8F0] text-xs dark:divide-[#1E293B]">
            {[
              { label: 'Market Capitalization', value: formatCompactNPR(c.marketCap) },
              { label: 'Paid-Up Capital', value: formatCompactNPR(c.paidUpCapital) },
              { label: 'Session Turnover', value: formatCompactNPR(c.turnover) },
              { label: 'Session Volume', value: `${c.volume.toLocaleString()} shares` },
              { label: 'P/E Ratio', value: `${c.peRatio.toFixed(2)}x` },
              { label: 'P/B Ratio', value: `${c.pbRatio.toFixed(2)}x` },
              { label: 'EPS (Annualized)', value: `NPR ${c.eps.toFixed(2)}` },
              { label: 'Return on Equity (ROE)', value: `${c.roe.toFixed(2)}%` },
              { label: 'Return on Assets (ROA)', value: `${c.roa.toFixed(2)}%` },
              { label: 'Debt to Equity', value: `${c.debtToEquity.toFixed(2)}x` },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2.5">
                <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
                <span className="tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reports & Corporate Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-sm font-semibold">Financial Statements Summary</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-slate-500 dark:border-[#1E293B]">
                  <th className="py-2 font-medium">Period</th>
                  <th className="py-2 text-right font-medium">Revenue</th>
                  <th className="py-2 text-right font-medium">Net Profit</th>
                  <th className="py-2 text-right font-medium">EPS</th>
                  <th className="py-2 text-right font-medium">Book Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {data.fundamentalReports.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 font-medium">
                      {r.fiscalYear} · {r.quarter}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatCompactNPR(r.revenue)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatCompactNPR(r.netProfit)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{r.eps.toFixed(2)}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.bookValue.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-sm font-semibold">Corporate Actions & Dividend History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-slate-500 dark:border-[#1E293B]">
                  <th className="py-2 font-medium">Fiscal Year</th>
                  <th className="py-2 text-right font-medium">Bonus %</th>
                  <th className="py-2 text-right font-medium">Cash %</th>
                  <th className="py-2 text-right font-medium">Total %</th>
                  <th className="py-2 text-right font-medium">Book Close</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {data.corporateActions.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 font-medium">{a.fiscalYear}</td>
                    <td className="py-2.5 text-right tabular-nums">{a.bonusSharePct.toFixed(2)}%</td>
                    <td className="py-2.5 text-right tabular-nums">{a.cashDividendPct.toFixed(2)}%</td>
                    <td className="py-2.5 text-right tabular-nums font-semibold">
                      {a.totalDividendPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 text-right font-mono">{a.bookCloseDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add to Portfolio Modal */}
      <Modal
        open={buyModalOpen}
        onClose={() => setBuyModalOpen(false)}
        title={`Add ${c.symbol} to Portfolio`}
      >
        <form onSubmit={handleAddHolding} className="space-y-4">
          <div>
            <label htmlFor="detail-qty" className="mb-1 block text-xs font-medium">
              Quantity (Shares)
            </label>
            <input
              id="detail-qty"
              type="number"
              min="1"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="detail-price" className="mb-1 block text-xs font-medium">
              Average Buy Price (NPR)
            </label>
            <input
              id="detail-price"
              type="number"
              step="0.01"
              min="1"
              required
              value={buyPrice}
              onChange={(e) => setBuyPrice(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBuyModalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Save Holding
            </button>
          </div>
        </form>
      </Modal>

      {/* Add to Watchlist Modal */}
      <Modal
        open={watchModalOpen}
        onClose={() => setWatchModalOpen(false)}
        title={`Watch ${c.symbol}`}
      >
        <form onSubmit={handleAddWatchlist} className="space-y-4">
          <div>
            <label htmlFor="wl-select" className="mb-1 block text-xs font-medium">
              Watchlist
            </label>
            <select
              id="wl-select"
              value={selectedWatchlistId}
              onChange={(e) => setSelectedWatchlistId(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              {watchlists.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wl-high" className="mb-1 block text-xs font-medium">
                Target High Alert (NPR)
              </label>
              <input
                id="wl-high"
                type="number"
                step="0.01"
                value={targetHigh}
                onChange={(e) => setTargetHigh(e.target.value)}
                placeholder={String(Math.round(c.ltp * 1.1))}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
            <div>
              <label htmlFor="wl-low" className="mb-1 block text-xs font-medium">
                Target Low Alert (NPR)
              </label>
              <input
                id="wl-low"
                type="number"
                step="0.01"
                value={targetLow}
                onChange={(e) => setTargetLow(e.target.value)}
                placeholder={String(Math.round(c.ltp * 0.9))}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setWatchModalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Save to Watchlist
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
