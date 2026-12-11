import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CompanyItem, PortfolioHoldingItem } from '../types/market';
import { formatNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';

interface PortfolioSummary {
  totalInvestment: number;
  currentValue: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  realizedPnl: number;
  sectorAllocation: { sector: string; value: number; percentage: number }[];
}

const CHART_COLORS = ['#2563EB', '#16A34A', '#D97706', '#0EA5E9', '#64748B', '#DC2626'];

export function PortfolioPage() {
  const { apiFetch } = useAuth();
  const [holdings, setHoldings] = useState<PortfolioHoldingItem[]>([]);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit / Delete modals
  const [addOpen, setAddOpen] = useState(false);
  const [newSymbol, setNewSymbol] = useState('NABIL');
  const [newQty, setNewQty] = useState('100');
  const [newPrice, setNewPrice] = useState('520');
  const [newNotes, setNewNotes] = useState('');

  const [editing, setEditing] = useState<PortfolioHoldingItem | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editRealized, setEditRealized] = useState('0');
  const [editNotes, setEditNotes] = useState('');

  const [deleting, setDeleting] = useState<PortfolioHoldingItem | null>(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ holdings: PortfolioHoldingItem[]; summary: PortfolioSummary }>(
        '/api/v1/portfolio'
      );
      setHoldings(data.holdings || []);
      setSummary(data.summary || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadPortfolio();
    fetch('/api/v1/stocks?limit=100')
      .then((r) => r.json())
      .then((d) => setCompanies(d.items || []));
  }, [loadPortfolio]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/v1/portfolio', {
        method: 'POST',
        body: JSON.stringify({
          symbol: newSymbol,
          quantity: Number(newQty),
          avgBuyPrice: Number(newPrice),
          notes: newNotes.trim() || undefined,
        }),
      });
      setAddOpen(false);
      setNewNotes('');
      await loadPortfolio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add holding');
    }
  };

  const openEdit = (h: PortfolioHoldingItem) => {
    setEditing(h);
    setEditQty(String(h.quantity));
    setEditPrice(String(h.avgBuyPrice));
    setEditRealized(String(h.realizedPnl));
    setEditNotes(h.notes || '');
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/api/v1/portfolio/${editing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        quantity: Number(editQty),
        avgBuyPrice: Number(editPrice),
        realizedPnl: Number(editRealized),
        notes: editNotes.trim() || undefined,
      }),
    });
    setEditing(null);
    await loadPortfolio();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await apiFetch(`/api/v1/portfolio/${deleting.id}`, { method: 'DELETE' });
    setDeleting(null);
    await loadPortfolio();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Portfolio Manager
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time valuation, unrealized/realized P&L, and sector exposure persisted in PostgreSQL
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-[#3B82F6]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Holding
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Current Net Worth
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold">
              {formatNPR(summary.currentValue)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {holdings.length} active positions
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Cost Basis
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold">
              {formatNPR(summary.totalInvestment)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Weighted WACC</div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Unrealized P&L
            </div>
            <div
              className={`mt-2 tabular-nums text-2xl font-bold ${
                summary.unrealizedPnl >= 0
                  ? 'text-[#16A34A] dark:text-[#22C55E]'
                  : 'text-[#DC2626] dark:text-[#EF4444]'
              }`}
            >
              {summary.unrealizedPnl >= 0 ? '+' : ''}
              {formatNPR(summary.unrealizedPnl)}
            </div>
            <div
              className={`mt-1 tabular-nums text-xs font-medium ${
                summary.unrealizedPnl >= 0
                  ? 'text-[#16A34A] dark:text-[#22C55E]'
                  : 'text-[#DC2626] dark:text-[#EF4444]'
              }`}
            >
              {summary.unrealizedPnlPct >= 0 ? '+' : ''}
              {summary.unrealizedPnlPct.toFixed(2)}% overall return
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Realized P&L
            </div>
            <div className="mt-2 tabular-nums text-2xl font-bold text-[#16A34A] dark:text-[#22C55E]">
              {summary.realizedPnl >= 0 ? '+' : ''}
              {formatNPR(summary.realizedPnl)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Booked gains</div>
          </div>
        </div>
      )}

      {/* Holdings Table & Sector Allocation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white lg:col-span-8 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="border-b border-[#E2E8F0] px-5 py-4 dark:border-[#1E293B]">
            <h2 className="text-sm font-semibold">Holdings Ledger</h2>
          </div>

          {loading ? (
            <div className="p-6 text-xs text-slate-500">Loading holdings...</div>
          ) : holdings.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">Your portfolio has no holdings yet.</p>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
              >
                Add First Holding
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A]">
                    <th className="px-4 py-3 font-medium">Symbol</th>
                    <th className="px-4 py-3 text-right font-medium">Qty</th>
                    <th className="px-4 py-3 text-right font-medium">Avg Buy</th>
                    <th className="px-4 py-3 text-right font-medium">LTP</th>
                    <th className="px-4 py-3 text-right font-medium">Market Value</th>
                    <th className="px-4 py-3 text-right font-medium">Unrealized P&L</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {holdings.map((h) => {
                    const up = h.unrealizedPnl >= 0;
                    return (
                      <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <Link
                            to={`/stocks/${h.symbol}`}
                            className="font-mono font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                          >
                            {h.symbol}
                          </Link>
                          <div className="text-[11px] text-slate-500">{h.sectorName}</div>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{h.quantity}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {h.avgBuyPrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium">
                          {h.ltp.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold">
                          {formatNPR(h.marketValue)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right tabular-nums font-semibold ${
                            up
                              ? 'text-[#16A34A] dark:text-[#22C55E]'
                              : 'text-[#DC2626] dark:text-[#EF4444]'
                          }`}
                        >
                          {up ? '+' : ''}
                          {formatNPR(h.unrealizedPnl)} ({up ? '+' : ''}
                          {h.unrealizedPnlPct.toFixed(2)}%)
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(h)}
                              aria-label={`Edit ${h.symbol}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(h)}
                              aria-label={`Delete ${h.symbol}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-sm font-semibold">Sector Allocation</h2>
          {!summary || summary.sectorAllocation.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Add holdings to view sector weights.
            </p>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.sectorAllocation}
                      dataKey="value"
                      nameKey="sector"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {summary.sectorAllocation.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: unknown) => formatNPR(Number(val))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2 border-t border-[#E2E8F0] pt-3 text-xs dark:border-[#1E293B]">
                {summary.sectorAllocation.map((s, idx) => (
                  <div key={s.sector} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span>{s.sector}</span>
                    </span>
                    <span className="tabular-nums font-semibold">{s.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Holding Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Portfolio Holding">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label htmlFor="add-symbol" className="mb-1 block text-xs font-medium">
              Stock Symbol
            </label>
            <select
              id="add-symbol"
              value={newSymbol}
              onChange={(e) => {
                setNewSymbol(e.target.value);
                const found = companies.find((c) => c.symbol === e.target.value);
                if (found) setNewPrice(String(found.ltp));
              }}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              {companies.map((c) => (
                <option key={c.symbol} value={c.symbol}>
                  {c.symbol} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-qty" className="mb-1 block text-xs font-medium">
                Quantity
              </label>
              <input
                id="add-qty"
                type="number"
                min="1"
                required
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
            <div>
              <label htmlFor="add-price" className="mb-1 block text-xs font-medium">
                Buy Price (NPR)
              </label>
              <input
                id="add-price"
                type="number"
                step="0.01"
                min="1"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="add-notes" className="mb-1 block text-xs font-medium">
              Notes (Optional)
            </label>
            <input
              id="add-notes"
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="e.g. Dividend accumulation lot"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Add Holding
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Holding Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.symbol} Holding` : ''}
      >
        <form onSubmit={handleEdit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-qty" className="mb-1 block text-xs font-medium">
                Quantity
              </label>
              <input
                id="edit-qty"
                type="number"
                min="1"
                required
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
            <div>
              <label htmlFor="edit-price" className="mb-1 block text-xs font-medium">
                Avg Buy Price (NPR)
              </label>
              <input
                id="edit-price"
                type="number"
                step="0.01"
                min="1"
                required
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="edit-realized" className="mb-1 block text-xs font-medium">
              Realized P&L (NPR)
            </label>
            <input
              id="edit-realized"
              type="number"
              step="0.01"
              value={editRealized}
              onChange={(e) => setEditRealized(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="edit-notes" className="mb-1 block text-xs font-medium">
              Notes
            </label>
            <input
              id="edit-notes"
              type="text"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Update Holding
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Holding Confirmation Modal */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Remove Portfolio Holding"
      >
        {deleting && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              Remove <strong>{deleting.quantity} units</strong> of{' '}
              <strong className="font-mono">{deleting.symbol}</strong> from your portfolio?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white"
              >
                Delete Holding
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
