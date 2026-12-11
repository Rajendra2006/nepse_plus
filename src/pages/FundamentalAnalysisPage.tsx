import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CompanyItem,
  CorporateActionItem,
  FundamentalReportItem,
} from '../types/market';
import { formatCompactNPR, formatNPR } from '../lib/marketMath';

export function FundamentalAnalysisPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSymbol = (searchParams.get('symbol') || 'NABIL').toUpperCase();

  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [company, setCompany] = useState<CompanyItem | null>(null);
  const [reports, setReports] = useState<FundamentalReportItem[]>([]);
  const [actions, setActions] = useState<CorporateActionItem[]>([]);
  const [periodTab, setPeriodTab] = useState<'ALL' | 'QUARTERLY' | 'ANNUAL'>('ALL');

  useEffect(() => {
    fetch('/api/v1/stocks?limit=100')
      .then((r) => r.json())
      .then((d) => setCompanies(d.items || []));
  }, []);

  useEffect(() => {
    fetch(`/api/v1/stocks/${encodeURIComponent(activeSymbol)}`)
      .then((r) => r.json())
      .then((d) => {
        setCompany(d.company || null);
        setReports(d.fundamentalReports || []);
        setActions(d.corporateActions || []);
      });
  }, [activeSymbol]);

  const filteredReports = reports.filter((r) => {
    if (periodTab === 'QUARTERLY') return r.quarter !== 'ANNUAL';
    if (periodTab === 'ANNUAL') return r.quarter === 'ANNUAL';
    return true;
  });

  const chartData = filteredReports.map((r) => ({
    period: `${r.fiscalYear} ${r.quarter}`,
    revenueCr: Number((r.revenue / 10_000_000).toFixed(2)),
    profitCr: Number((r.netProfit / 10_000_000).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Fundamental Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Quarterly & annual financials, profitability ratios, and dividend track record
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="fa-symbol" className="sr-only">
            Select Company
          </label>
          <select
            id="fa-symbol"
            value={activeSymbol}
            onChange={(e) => setSearchParams({ symbol: e.target.value })}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-xs font-semibold outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#111827]"
          >
            {companies.map((c) => (
              <option key={c.symbol} value={c.symbol}>
                {c.symbol} — {c.name}
              </option>
            ))}
          </select>
          <Link
            to={`/stocks/${activeSymbol}`}
            className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827] dark:hover:bg-slate-800"
          >
            Stock Hub
          </Link>
        </div>
      </div>

      {company && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Return on Equity (ROE)', value: `${company.roe.toFixed(2)}%`, sub: `ROA ${company.roa.toFixed(2)}%` },
            { label: 'Valuation Multiples', value: `${company.peRatio.toFixed(2)}x P/E`, sub: `P/B ${company.pbRatio.toFixed(2)}x` },
            { label: 'Earnings Per Share', value: `NPR ${company.eps.toFixed(2)}`, sub: `LTP ${formatNPR(company.ltp)}` },
            { label: 'Debt to Equity', value: `${company.debtToEquity.toFixed(2)}x`, sub: `Paid-up ${formatCompactNPR(company.paidUpCapital)}` },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {card.label}
              </div>
              <div className="mt-2 tabular-nums text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {card.value}
              </div>
              <div className="mt-1 tabular-nums text-xs text-slate-500 dark:text-slate-400">
                {card.sub}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Revenue vs Net Profit Chart */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Revenue vs. Net Profit (NPR Crore)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reported statement trajectory for {activeSymbol}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['ALL', 'QUARTERLY', 'ANNUAL'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPeriodTab(tab)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  periodTab === tab
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} width={52} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="revenueCr" name="Revenue (Cr)" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="profitCr" name="Net Profit (Cr)" fill="#16A34A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-sm font-semibold">Financial Statements</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-slate-500 dark:border-[#1E293B]">
                  <th className="py-2 font-medium">Fiscal Period</th>
                  <th className="py-2 text-right font-medium">Revenue</th>
                  <th className="py-2 text-right font-medium">Net Profit</th>
                  <th className="py-2 text-right font-medium">EPS</th>
                  <th className="py-2 text-right font-medium">Book Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {filteredReports.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 font-medium">
                      {r.fiscalYear} · {r.quarter}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{formatCompactNPR(r.revenue)}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatCompactNPR(r.netProfit)}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.eps.toFixed(2)}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.bookValue.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <h2 className="mb-3 text-sm font-semibold">Dividend & Bonus History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-slate-500 dark:border-[#1E293B]">
                  <th className="py-2 font-medium">Fiscal Year</th>
                  <th className="py-2 text-right font-medium">Bonus %</th>
                  <th className="py-2 text-right font-medium">Cash %</th>
                  <th className="py-2 text-right font-medium">Total %</th>
                  <th className="py-2 text-right font-medium">AGM Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {actions.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 font-medium">{a.fiscalYear}</td>
                    <td className="py-2.5 text-right tabular-nums">{a.bonusSharePct.toFixed(2)}%</td>
                    <td className="py-2.5 text-right tabular-nums">{a.cashDividendPct.toFixed(2)}%</td>
                    <td className="py-2.5 text-right tabular-nums font-semibold">
                      {a.totalDividendPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 text-right font-mono">{a.agmDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
