import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AuthUser,
  IpoOfferingItem,
  NewsArticleItem,
  TradingSignalItem,
} from '../types/market';
import { Modal } from '../components/ui/Modal';

interface AdminOverview {
  kpis: {
    totalUsers: number;
    totalCompanies: number;
    activeSignals: number;
    openIpos: number;
    totalNews: number;
  };
  users: AuthUser[];
}

export function AdminPage() {
  const { apiFetch } = useAuth();
  const [tab, setTab] = useState<'users' | 'signals' | 'ipo' | 'news'>('users');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [signals, setSignals] = useState<TradingSignalItem[]>([]);
  const [offerings, setOfferings] = useState<IpoOfferingItem[]>([]);
  const [articles, setArticles] = useState<NewsArticleItem[]>([]);
  const [tickMsg, setTickMsg] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [syncingOfficial, setSyncingOfficial] = useState(false);

  // Create Modals
  const [signalOpen, setSignalOpen] = useState(false);
  const [sigForm, setSigForm] = useState({
    symbol: 'NABIL',
    action: 'BUY',
    status: 'ACTIVE',
    entryMin: '535',
    entryMax: '550',
    targetPrice: '615',
    stopLoss: '510',
    confidence: '84',
    timeframe: 'SWING (4W)',
    rationale: 'Breaking resistance on expanding banking turnover.',
  });

  const [ipoOpen, setIpoOpen] = useState(false);
  const [ipoForm, setIpoForm] = useState({
    symbol: 'KALIGANDAKI',
    companyName: 'Kaligandaki Power Development Ltd',
    sectorName: 'Hydropower',
    offeringType: 'IPO',
    status: 'OPEN',
    issuePrice: '100',
    totalUnits: '2000000',
    minUnits: '10',
    maxUnits: '1000',
    openDate: '2026-12-06',
    closeDate: '2026-12-11',
    issueManager: 'Nabil Investment Banking Ltd.',
    creditRating: 'CARE-NP BB+',
    description: 'Public equity offering for 32 MW run-of-river hydroelectric project.',
  });

  const [newsOpen, setNewsOpen] = useState(false);
  const [newsForm, setNewsForm] = useState({
    title: 'NEPSE Midday Liquidity Update Shows Institutional Banking Inflows',
    summary: 'Class-A commercial banks led turnover in simulated trading activity.',
    content: 'Institutional trading desks increased exposure to commercial banks and cement producers following steady interbank liquidity conditions.',
    category: 'MARKET',
    relatedSymbols: 'NABIL,SHIVM',
    author: 'NEPSE Pulse Desk',
    isFeatured: false,
  });

  const loadAll = useCallback(async () => {
    const [ov, sig, ipo, nw] = await Promise.all([
      apiFetch<AdminOverview>('/api/v1/admin/overview'),
      fetch('/api/v1/signals').then((r) => r.json()),
      fetch('/api/v1/ipo').then((r) => r.json()),
      fetch('/api/v1/news').then((r) => r.json()),
    ]);
    setOverview(ov);
    setSignals(sig.signals || []);
    setOfferings(ipo.offerings || []);
    setArticles(nw.articles || []);
  }, [apiFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSyncOfficial = async () => {
    setSyncingOfficial(true);
    setTickMsg(null);
    try {
      const res = await apiFetch<{ message: string; asOfDate: string }>(
        '/api/v1/market/sync-official',
        { method: 'POST' }
      );
      setTickMsg(res.message || `Synced official NEPSE market data (${res.asOfDate}).`);
      await loadAll();
    } finally {
      setSyncingOfficial(false);
    }
  };

  const handleSimulateTick = async () => {
    setSimulating(true);
    setTickMsg(null);
    try {
      const res = await apiFetch<{ updatedCompanies: number; timestamp: string }>(
        '/api/v1/admin/simulate-tick',
        { method: 'POST' }
      );
      setTickMsg(
        `Simulated market tick applied across ${res.updatedCompanies} NEPSE equities.`
      );
      await loadAll();
    } finally {
      setSimulating(false);
    }
  };

  const handleToggleRole = async (u: AuthUser) => {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    await apiFetch(`/api/v1/admin/users/${u.id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: nextRole }),
    });
    await loadAll();
  };

  const handleCreateSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/admin/signals', {
      method: 'POST',
      body: JSON.stringify(sigForm),
    });
    setSignalOpen(false);
    await loadAll();
  };

  const handleCreateIpo = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/admin/ipo', {
      method: 'POST',
      body: JSON.stringify(ipoForm),
    });
    setIpoOpen(false);
    await loadAll();
  };

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/admin/news', {
      method: 'POST',
      body: JSON.stringify(newsForm),
    });
    setNewsOpen(false);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage platform roles, trading signals, IPO offerings, newsroom items, live NEPSE sync, and tick simulation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingOfficial}
            onClick={handleSyncOfficial}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-50 dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#F8FAFC]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingOfficial ? 'animate-spin' : ''}`} />
            {syncingOfficial ? 'Syncing Live NEPSE...' : 'Sync Original NEPSE Feed'}
          </button>

          <button
            type="button"
            disabled={simulating}
            onClick={handleSimulateTick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-[#3B82F6]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${simulating ? 'animate-spin' : ''}`} />
            {simulating ? 'Simulating Tick...' : 'Run Market Tick Simulator'}
          </button>
        </div>
      </div>

      {tickMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <Activity className="h-4 w-4 text-[#16A34A]" />
          {tickMsg}
        </div>
      )}

      {/* Admin KPIs */}
      {overview && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            { label: 'Registered Users', val: overview.kpis.totalUsers },
            { label: 'Listed Companies', val: overview.kpis.totalCompanies },
            { label: 'Active Signals', val: overview.kpis.activeSignals },
            { label: 'Open IPOs', val: overview.kpis.openIpos },
            { label: 'News Articles', val: overview.kpis.totalNews },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-xl border border-[#E2E8F0] bg-white p-4 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div className="text-xs text-slate-500">{k.label}</div>
              <div className="mt-1.5 tabular-nums text-2xl font-bold">{k.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Management Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'users', label: 'Users & Roles' },
              { id: 'signals', label: 'Trading Signals' },
              { id: 'ipo', label: 'IPO / FPO' },
              { id: 'news', label: 'Market News' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'signals' && (
          <button
            type="button"
            onClick={() => setSignalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New Signal
          </button>
        )}
        {tab === 'ipo' && (
          <button
            type="button"
            onClick={() => setIpoOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New IPO Offering
          </button>
        )}
        {tab === 'news' && (
          <button
            type="button"
            onClick={() => setNewsOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Publish News
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
        {tab === 'users' && overview && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A]">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {overview.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{u.email}</td>
                    <td className="px-4 py-3 font-semibold">{u.role}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleRole(u)}
                        className="rounded border border-[#E2E8F0] px-2.5 py-1 text-xs hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800"
                      >
                        Switch to {u.role === 'ADMIN' ? 'USER' : 'ADMIN'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'signals' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A]">
                  <th className="px-4 py-3 font-medium">Symbol</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Target / Stop</th>
                  <th className="px-4 py-3 text-right font-medium">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {signals.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono font-semibold">{s.symbol}</td>
                    <td className="px-4 py-3 font-semibold">{s.action}</td>
                    <td className="px-4 py-3">{s.status}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {s.targetPrice} / {s.stopLoss}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/v1/admin/signals/${s.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        aria-label={`Delete signal ${s.symbol}`}
                        className="rounded p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'ipo' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A]">
                  <th className="px-4 py-3 font-medium">Symbol</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Type · Status</th>
                  <th className="px-4 py-3 text-right font-medium">Units</th>
                  <th className="px-4 py-3 text-right font-medium">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {offerings.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-semibold">{o.symbol}</td>
                    <td className="px-4 py-3">{o.companyName}</td>
                    <td className="px-4 py-3">
                      {o.offeringType} · {o.status}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {o.totalUnits.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/v1/admin/ipo/${o.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        aria-label={`Delete offering ${o.symbol}`}
                        className="rounded p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'news' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-slate-50 text-slate-500 dark:border-[#1E293B] dark:bg-[#0F172A]">
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Author</th>
                  <th className="px-4 py-3 text-right font-medium">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {articles.map((a) => (
                  <tr key={a.id}>
                    <td className="max-w-md truncate px-4 py-3 font-medium">{a.title}</td>
                    <td className="px-4 py-3">{a.category}</td>
                    <td className="px-4 py-3 text-slate-500">{a.author}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/v1/admin/news/${a.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        aria-label={`Delete article ${a.title}`}
                        className="rounded p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Signal Modal */}
      <Modal open={signalOpen} onClose={() => setSignalOpen(false)} title="Publish Trading Signal">
        <form onSubmit={handleCreateSignal} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block font-medium">Symbol</label>
              <input
                value={sigForm.symbol}
                onChange={(e) => setSigForm({ ...sigForm, symbol: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 font-mono dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Action</label>
              <select
                value={sigForm.action}
                onChange={(e) => setSigForm({ ...sigForm, action: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
              >
                <option value="BUY">BUY</option>
                <option value="ACCUMULATE">ACCUMULATE</option>
                <option value="HOLD">HOLD</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Confidence %</label>
              <input
                type="number"
                value={sigForm.confidence}
                onChange={(e) => setSigForm({ ...sigForm, confidence: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <input
              placeholder="Entry Min"
              value={sigForm.entryMin}
              onChange={(e) => setSigForm({ ...sigForm, entryMin: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
            <input
              placeholder="Entry Max"
              value={sigForm.entryMax}
              onChange={(e) => setSigForm({ ...sigForm, entryMax: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
            <input
              placeholder="Target"
              value={sigForm.targetPrice}
              onChange={(e) => setSigForm({ ...sigForm, targetPrice: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
            <input
              placeholder="Stop Loss"
              value={sigForm.stopLoss}
              onChange={(e) => setSigForm({ ...sigForm, stopLoss: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <textarea
            rows={3}
            value={sigForm.rationale}
            onChange={(e) => setSigForm({ ...sigForm, rationale: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSignalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#2563EB] px-4 py-2 text-white">
              Publish
            </button>
          </div>
        </form>
      </Modal>

      {/* Create IPO Modal */}
      <Modal open={ipoOpen} onClose={() => setIpoOpen(false)} title="Create IPO / FPO Offering">
        <form onSubmit={handleCreateIpo} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Symbol"
              value={ipoForm.symbol}
              onChange={(e) => setIpoForm({ ...ipoForm, symbol: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 font-mono dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
            <input
              placeholder="Company Name"
              value={ipoForm.companyName}
              onChange={(e) => setIpoForm({ ...ipoForm, companyName: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={ipoForm.offeringType}
              onChange={(e) => setIpoForm({ ...ipoForm, offeringType: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              <option value="IPO">IPO</option>
              <option value="FPO">FPO</option>
              <option value="RIGHT_SHARE">RIGHT_SHARE</option>
              <option value="LOCAL_IPO">LOCAL_IPO</option>
            </select>
            <select
              value={ipoForm.status}
              onChange={(e) => setIpoForm({ ...ipoForm, status: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              <option value="OPEN">OPEN</option>
              <option value="UPCOMING">UPCOMING</option>
              <option value="CLOSED">CLOSED</option>
              <option value="ALLOTTED">ALLOTTED</option>
            </select>
            <input
              type="number"
              placeholder="Issue Price"
              value={ipoForm.issuePrice}
              onChange={(e) => setIpoForm({ ...ipoForm, issuePrice: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <textarea
            rows={3}
            value={ipoForm.description}
            onChange={(e) => setIpoForm({ ...ipoForm, description: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIpoOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#2563EB] px-4 py-2 text-white">
              Create Offering
            </button>
          </div>
        </form>
      </Modal>

      {/* Create News Modal */}
      <Modal open={newsOpen} onClose={() => setNewsOpen(false)} title="Publish Market News">
        <form onSubmit={handleCreateNews} className="space-y-3 text-xs">
          <input
            placeholder="Article Title"
            value={newsForm.title}
            onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newsForm.category}
              onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              <option value="MARKET">MARKET</option>
              <option value="BANKING">BANKING</option>
              <option value="HYDROPOWER">HYDROPOWER</option>
              <option value="IPO">IPO</option>
              <option value="POLICY">POLICY</option>
            </select>
            <input
              placeholder="Related Symbols (e.g. NABIL,UPPER)"
              value={newsForm.relatedSymbols}
              onChange={(e) => setNewsForm({ ...newsForm, relatedSymbols: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <input
            placeholder="Summary"
            value={newsForm.summary}
            onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
          />
          <textarea
            rows={4}
            value={newsForm.content}
            onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewsOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 dark:border-[#1E293B]"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#2563EB] px-4 py-2 text-white">
              Publish Article
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
