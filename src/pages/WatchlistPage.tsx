import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, FileText, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CompanyItem, WatchlistGroup, WatchlistItemEntry } from '../types/market';
import { formatNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';

export function WatchlistPage() {
  const { apiFetch } = useAuth();
  const [watchlists, setWatchlists] = useState<WatchlistGroup[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [createWlOpen, setCreateWlOpen] = useState(false);
  const [wlName, setWlName] = useState('');

  const [addItemOpen, setAddItemOpen] = useState(false);
  const [addSymbol, setAddSymbol] = useState('NABIL');

  const [alertItem, setAlertItem] = useState<WatchlistItemEntry | null>(null);
  const [targetHigh, setTargetHigh] = useState('');
  const [targetLow, setTargetLow] = useState('');

  const [noteItem, setNoteItem] = useState<WatchlistItemEntry | null>(null);
  const [noteText, setNoteText] = useState('');

  const loadWatchlists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ watchlists: WatchlistGroup[] }>('/api/v1/watchlists');
      const list = res.watchlists || [];
      setWatchlists(list);
      setActiveId((prev) =>
        prev && list.some((w) => w.id === prev) ? prev : list[0]?.id ?? null
      );
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWatchlists();
    fetch('/api/v1/stocks?limit=100')
      .then((r) => r.json())
      .then((d) => setCompanies(d.items || []));
  }, [loadWatchlists]);

  const activeWatchlist = watchlists.find((w) => w.id === activeId) || null;

  const handleCreateWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wlName.trim()) return;
    const res = await apiFetch<{ watchlist: WatchlistGroup }>('/api/v1/watchlists', {
      method: 'POST',
      body: JSON.stringify({ name: wlName.trim() }),
    });
    setWlName('');
    setCreateWlOpen(false);
    await loadWatchlists();
    setActiveId(res.watchlist.id);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWatchlist) return;
    await apiFetch('/api/v1/watchlist-items', {
      method: 'POST',
      body: JSON.stringify({
        watchlistId: activeWatchlist.id,
        symbol: addSymbol,
      }),
    });
    setAddItemOpen(false);
    await loadWatchlists();
  };

  const handleSaveAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertItem) return;
    await apiFetch(`/api/v1/watchlist-items/${alertItem.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        targetHigh: targetHigh ? Number(targetHigh) : null,
        targetLow: targetLow ? Number(targetLow) : null,
      }),
    });
    setAlertItem(null);
    await loadWatchlists();
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteItem) return;
    await apiFetch(`/api/v1/watchlist-items/${noteItem.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ note: noteText.trim() }),
    });
    setNoteItem(null);
    await loadWatchlists();
  };

  const handleRemoveItem = async (id: number) => {
    await apiFetch(`/api/v1/watchlist-items/${id}`, { method: 'DELETE' });
    await loadWatchlists();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Watchlists & Price Alerts
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize target stocks, price trigger levels, and personal equity research notes
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateWlOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:bg-slate-800"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Watchlist
          </button>
          {activeWatchlist && (
            <button
              type="button"
              onClick={() => setAddItemOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-[#3B82F6]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Stock
            </button>
          )}
        </div>
      </div>

      {/* Watchlist Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {watchlists.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => setActiveId(w.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeWatchlist?.id === w.id
                ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {w.name} ({w.items.length})
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
        {loading ? (
          <div className="p-6 text-xs text-slate-500">Loading watchlists...</div>
        ) : !activeWatchlist || activeWatchlist.items.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">
              No symbols tracked in this watchlist yet.
            </p>
            {activeWatchlist && (
              <button
                type="button"
                onClick={() => setAddItemOpen(true)}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
              >
                Add First Stock
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A]">
                  <th className="px-4 py-3 font-medium">Symbol</th>
                  <th className="px-4 py-3 text-right font-medium">LTP</th>
                  <th className="px-4 py-3 text-right font-medium">Change %</th>
                  <th className="px-4 py-3 text-right font-medium">Alert Range</th>
                  <th className="px-4 py-3 font-medium">Research Note</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {activeWatchlist.items.map((item) => {
                  const up = item.changePct >= 0;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <Link
                          to={`/stocks/${item.symbol}`}
                          className="font-mono font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                        >
                          {item.symbol}
                        </Link>
                        <div className="text-[11px] text-slate-500">{item.sectorName}</div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">
                        {formatNPR(item.ltp)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right tabular-nums font-semibold ${
                          up
                            ? 'text-[#16A34A] dark:text-[#22C55E]'
                            : 'text-[#DC2626] dark:text-[#EF4444]'
                        }`}
                      >
                        {up ? '+' : ''}
                        {item.changePct.toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {item.targetLow || item.targetHigh
                          ? `${item.targetLow ?? '—'} / ${item.targetHigh ?? '—'}`
                          : 'Not set'}
                      </td>
                      <td className="max-w-[240px] truncate px-4 py-3 text-slate-600 dark:text-slate-300">
                        {item.note || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAlertItem(item);
                              setTargetHigh(item.targetHigh ? String(item.targetHigh) : '');
                              setTargetLow(item.targetLow ? String(item.targetLow) : '');
                            }}
                            aria-label={`Set price alert for ${item.symbol}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#2563EB] dark:hover:bg-slate-800"
                          >
                            <BellRing className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNoteItem(item);
                              setNoteText(item.note || '');
                            }}
                            aria-label={`Edit note for ${item.symbol}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] dark:hover:bg-slate-800"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            aria-label={`Remove ${item.symbol} from watchlist`}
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

      {/* Create Watchlist Modal */}
      <Modal
        open={createWlOpen}
        onClose={() => setCreateWlOpen(false)}
        title="Create Watchlist"
      >
        <form onSubmit={handleCreateWatchlist} className="space-y-4">
          <div>
            <label htmlFor="wl-name" className="mb-1 block text-xs font-medium">
              Watchlist Name
            </label>
            <input
              id="wl-name"
              type="text"
              required
              value={wlName}
              onChange={(e) => setWlName(e.target.value)}
              placeholder="e.g. Dividend Growth 2082"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateWlOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Stock Modal */}
      <Modal
        open={addItemOpen}
        onClose={() => setAddItemOpen(false)}
        title="Add Stock to Watchlist"
      >
        <form onSubmit={handleAddItem} className="space-y-4">
          <div>
            <label htmlFor="wl-add-sym" className="mb-1 block text-xs font-medium">
              Company
            </label>
            <select
              id="wl-add-sym"
              value={addSymbol}
              onChange={(e) => setAddSymbol(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              {companies.map((c) => (
                <option key={c.symbol} value={c.symbol}>
                  {c.symbol} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddItemOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Add Stock
            </button>
          </div>
        </form>
      </Modal>

      {/* Price Alert Modal */}
      <Modal
        open={Boolean(alertItem)}
        onClose={() => setAlertItem(null)}
        title={alertItem ? `Price Alerts — ${alertItem.symbol}` : ''}
      >
        <form onSubmit={handleSaveAlert} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pa-low" className="mb-1 block text-xs font-medium">
                Target Low (NPR)
              </label>
              <input
                id="pa-low"
                type="number"
                step="0.01"
                value={targetLow}
                onChange={(e) => setTargetLow(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
            <div>
              <label htmlFor="pa-high" className="mb-1 block text-xs font-medium">
                Target High (NPR)
              </label>
              <input
                id="pa-high"
                type="number"
                step="0.01"
                value={targetHigh}
                onChange={(e) => setTargetHigh(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAlertItem(null)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Save Alerts
            </button>
          </div>
        </form>
      </Modal>

      {/* Research Note Modal */}
      <Modal
        open={Boolean(noteItem)}
        onClose={() => setNoteItem(null)}
        title={noteItem ? `Research Note — ${noteItem.symbol}` : ''}
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          <div>
            <label htmlFor="rn-text" className="mb-1 block text-xs font-medium">
              Personal Thesis / Notes
            </label>
            <textarea
              id="rn-text"
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write valuation targets, support levels, or AGM triggers..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteItem(null)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white"
            >
              Save Note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
