import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CompanyItem, SectorItem } from '../types/market';
import { formatCompactNPR, formatNPR } from '../lib/marketMath';
import { Modal } from '../components/ui/Modal';

export function SectorsPage() {
  const [sectors, setSectors] = useState<SectorItem[]>([]);
  const [selectedSector, setSelectedSector] = useState<SectorItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/sectors')
      .then((r) => r.json())
      .then((d) => setSectors(d.sectors || []))
      .finally(() => setLoading(false));
  }, []);

  const chartData = sectors.map((s) => ({
    name: s.name.replace(' Insurance', ' Ins.').replace('Development ', 'Dev. '),
    turnoverCr: Number((s.turnover / 10_000_000).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          NEPSE Sector Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Sub-index performance, sector turnover comparison, and constituent stock breakdown
        </p>
      </div>

      {/* Turnover Comparison Bar Chart */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]">
        <h2 className="mb-3 text-sm font-semibold">Sector Turnover Comparison (NPR Crore)</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-12} height={45} />
              <YAxis tick={{ fontSize: 11 }} width={48} />
              <Tooltip />
              <Bar dataKey="turnoverCr" name="Turnover (Cr)" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 9 Sector Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sectors.map((sec) => {
            const up = sec.indexChangePct >= 0;
            return (
              <div
                key={sec.slug}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">{sec.name}</h3>
                    <span
                      className={`tabular-nums text-xs font-semibold ${
                        up
                          ? 'text-[#16A34A] dark:text-[#22C55E]'
                          : 'text-[#DC2626] dark:text-[#EF4444]'
                      }`}
                    >
                      {up ? '+' : ''}
                      {sec.indexChangePct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="mt-2 tabular-nums text-2xl font-bold">
                    {sec.indexValue.toFixed(2)}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span>Turnover: {formatCompactNPR(sec.turnover)}</span>
                    <span>·</span>
                    <span>{sec.companyCount ?? 0} companies</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs dark:border-[#1E293B]">
                  <span className="tabular-nums text-slate-500">
                    {sec.advancing ?? 0} Up / {sec.declining ?? 0} Down
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSector(sec)}
                    className="font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                  >
                    Inspect Stocks
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sector Constituent Breakdown Modal */}
      <Modal
        open={Boolean(selectedSector)}
        onClose={() => setSelectedSector(null)}
        title={selectedSector ? `${selectedSector.name} Constituents` : ''}
        subtitle={
          selectedSector
            ? `Sub-Index ${selectedSector.indexValue.toFixed(2)} · Turnover ${formatCompactNPR(
                selectedSector.turnover
              )}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedSector && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-slate-500 dark:border-[#1E293B]">
                  <th className="py-2 font-medium">Symbol</th>
                  <th className="py-2 text-right font-medium">LTP</th>
                  <th className="py-2 text-right font-medium">Change %</th>
                  <th className="py-2 text-right font-medium">Turnover</th>
                  <th className="py-2 text-right font-medium">P/E</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {(selectedSector.companies || []).map((c: CompanyItem) => {
                  const up = c.changePct >= 0;
                  return (
                    <tr key={c.symbol}>
                      <td className="py-2.5">
                        <Link
                          to={`/stocks/${c.symbol}`}
                          onClick={() => setSelectedSector(null)}
                          className="font-mono font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                        >
                          {c.symbol}
                        </Link>
                        <div className="text-[11px] text-slate-500">{c.name}</div>
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-medium">
                        {formatNPR(c.ltp)}
                      </td>
                      <td
                        className={`py-2.5 text-right tabular-nums font-semibold ${
                          up
                            ? 'text-[#16A34A] dark:text-[#22C55E]'
                            : 'text-[#DC2626] dark:text-[#EF4444]'
                        }`}
                      >
                        {up ? '+' : ''}
                        {c.changePct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatCompactNPR(c.turnover)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {c.peRatio.toFixed(1)}x
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
