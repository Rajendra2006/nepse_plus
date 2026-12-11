import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, SearchCheck, XCircle } from 'lucide-react';
import { IpoOfferingItem } from '../types/market';
import { formatNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';

interface BoidResult {
  found: boolean;
  offering: { symbol: string; companyName: string };
  boid: string;
  applicantName?: string;
  appliedUnits?: number;
  allottedUnits: number;
  status: 'ALLOTTED' | 'NOT_ALLOTTED';
  message: string;
}

export function IpoFpoPage() {
  const [offerings, setOfferings] = useState<IpoOfferingItem[]>([]);
  const [statusTab, setStatusTab] = useState<'ALL' | 'OPEN' | 'UPCOMING' | 'CLOSED' | 'ALLOTTED'>('ALL');
  const [selectedOffering, setSelectedOffering] = useState<IpoOfferingItem | null>(null);

  // BOID Checker state
  const [boidOfferingId, setBoidOfferingId] = useState<string>('');
  const [boidInput, setBoidInput] = useState('');
  const [boidError, setBoidError] = useState<string | null>(null);
  const [boidResult, setBoidResult] = useState<BoidResult | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetch('/api/v1/ipo')
      .then((r) => r.json())
      .then((d) => {
        const list: IpoOfferingItem[] = d.offerings || [];
        setOfferings(list);
        const firstAllotted = list.find((o) => o.status === 'ALLOTTED');
        if (firstAllotted) setBoidOfferingId(String(firstAllotted.id));
      });
  }, []);

  const allottedOfferings = offerings.filter((o) => o.status === 'ALLOTTED');
  const visibleOfferings =
    statusTab === 'ALL'
      ? offerings
      : offerings.filter((o) => o.status === statusTab);

  const handleCheckBoid = async (e: React.FormEvent) => {
    e.preventDefault();
    setBoidError(null);
    setBoidResult(null);
    if (!/^\d{16}$/.test(boidInput.trim())) {
      setBoidError('BOID must be exactly 16 digits (e.g. 1301010000000001).');
      return;
    }
    setChecking(true);
    try {
      const res = await fetch('/api/v1/ipo/check-boid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringId: Number(boidOfferingId),
          boid: boidInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to verify BOID');
      setBoidResult(data);
    } catch (err) {
      setBoidError(err instanceof Error ? err.message : 'Check failed');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          IPO / FPO & BOID Allotment Portal
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track open public issues, local/rights offerings, and verify 16-digit CDSC BOID allotment results
        </p>
      </div>

      {/* 16-Digit BOID Result Checker */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              16-Digit BOID Allotment Checker
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Select a published offering and enter your 16-digit Demat BOID
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Sample BOIDs:</span>
            <button
              type="button"
              onClick={() => setBoidInput('1301010000000001')}
              className="rounded border border-[#E2E8F0] px-2 py-1 font-mono hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800"
            >
              1301010000000001
            </button>
            <button
              type="button"
              onClick={() => setBoidInput('1301010000000002')}
              className="rounded border border-[#E2E8F0] px-2 py-1 font-mono hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800"
            >
              1301010000000002
            </button>
          </div>
        </div>

        <form
          onSubmit={handleCheckBoid}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label htmlFor="boid-company" className="mb-1 block text-xs font-medium">
              Allotted Company
            </label>
            <select
              id="boid-company"
              value={boidOfferingId}
              onChange={(e) => setBoidOfferingId(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              {allottedOfferings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.symbol} — {o.companyName} ({o.offeringType})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="boid-number" className="mb-1 block text-xs font-medium">
              16-Digit BOID Number
            </label>
            <input
              id="boid-number"
              type="text"
              maxLength={16}
              value={boidInput}
              onChange={(e) => setBoidInput(e.target.value.replace(/\D/g, ''))}
              placeholder="1301010000000001"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={checking || !boidOfferingId}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 dark:bg-[#3B82F6]"
            >
              <SearchCheck className="h-3.5 w-3.5" />
              {checking ? 'Checking...' : 'Check Result'}
            </button>
          </div>
        </form>

        {boidError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {boidError}
          </div>
        )}

        {boidResult && (
          <div
            className={`mt-4 flex items-start gap-3 rounded-lg border p-4 text-xs ${
              boidResult.status === 'ALLOTTED'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
            }`}
          >
            {boidResult.status === 'ALLOTTED' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            )}
            <div>
              <div className="font-semibold">
                {boidResult.offering.symbol} · {boidResult.status === 'ALLOTTED' ? `Allotted ${boidResult.allottedUnits} Units` : 'Not Allotted'}
              </div>
              <p className="mt-0.5">
                {boidResult.message} (BOID: <span className="font-mono">{boidResult.boid}</span>
                {boidResult.applicantName ? ` · ${boidResult.applicantName}` : ''})
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(['ALL', 'OPEN', 'UPCOMING', 'CLOSED', 'ALLOTTED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusTab === tab
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Showing {visibleOfferings.length} offerings
        </span>
      </div>

      {/* Offerings Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleOfferings.map((o) => (
          <div
            key={o.id}
            className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {o.symbol}
                </span>
                <span>
                  {o.offeringType.replace('_', ' ')} ·{' '}
                  <strong
                    className={
                      o.status === 'OPEN'
                        ? 'text-[#16A34A] dark:text-[#22C55E]'
                        : o.status === 'UPCOMING'
                        ? 'text-[#2563EB] dark:text-[#3B82F6]'
                        : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    {o.status}
                  </strong>
                </span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {o.companyName}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {o.sectorName} · Issue Manager: {o.issueManager}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-3 text-xs dark:border-[#1E293B]">
                <div>
                  <div className="text-slate-500">Issue Price</div>
                  <div className="tabular-nums font-semibold">{formatNPR(o.issuePrice)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Total Units</div>
                  <div className="tabular-nums font-semibold">{o.totalUnits.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-500">Opens</div>
                  <div className="font-mono">{o.openDate}</div>
                </div>
                <div>
                  <div className="text-slate-500">Closes</div>
                  <div className="font-mono">{o.closeDate}</div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
              <span className="text-[11px] text-slate-500">{o.creditRating}</span>
              <button
                type="button"
                onClick={() => setSelectedOffering(o)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
              >
                <Info className="h-3.5 w-3.5" />
                Offering Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Offering Details Modal */}
      <Modal
        open={Boolean(selectedOffering)}
        onClose={() => setSelectedOffering(null)}
        title={selectedOffering ? `${selectedOffering.symbol} — ${selectedOffering.offeringType.replace('_', ' ')} Prospectus Summary` : ''}
        subtitle={selectedOffering?.companyName}
      >
        {selectedOffering && (
          <div className="space-y-4 text-xs">
            <p className="leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedOffering.description}
            </p>
            <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
              {[
                { label: 'Sector', value: selectedOffering.sectorName },
                { label: 'Status', value: selectedOffering.status },
                { label: 'Issue Price', value: formatNPR(selectedOffering.issuePrice) },
                { label: 'Total Issue Size', value: `${selectedOffering.totalUnits.toLocaleString()} units` },
                { label: 'Min / Max Application', value: `${selectedOffering.minUnits} – ${selectedOffering.maxUnits} units` },
                { label: 'Subscription Window', value: `${selectedOffering.openDate} to ${selectedOffering.closeDate}` },
                { label: 'Issue Manager', value: selectedOffering.issueManager },
                { label: 'Credit Rating', value: selectedOffering.creditRating },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between px-3 py-2.5">
                  <span className="text-slate-500">{row.label}</span>
                  <span className="tabular-nums font-semibold">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
