export interface HoldingInput {
  quantity: number;
  avgBuyPrice: number;
  currentPrice: number;
  realizedPnl?: number;
  sectorName: string;
}

export interface PortfolioSummaryResult {
  totalInvestment: number;
  currentValue: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  realizedPnl: number;
  sectorAllocation: {
    sector: string;
    value: number;
    percentage: number;
  }[];
}

export function calculatePortfolioSummary(
  holdings: HoldingInput[]
): PortfolioSummaryResult {
  let totalInvestment = 0;
  let currentValue = 0;
  let realizedPnl = 0;
  const sectorTotals = new Map<string, number>();

  for (const h of holdings) {
    const cost = h.quantity * h.avgBuyPrice;
    const marketVal = h.quantity * h.currentPrice;
    totalInvestment += cost;
    currentValue += marketVal;
    realizedPnl += h.realizedPnl ?? 0;
    sectorTotals.set(h.sectorName, (sectorTotals.get(h.sectorName) ?? 0) + marketVal);
  }

  const unrealizedPnl = currentValue - totalInvestment;
  const unrealizedPnlPct =
    totalInvestment > 0 ? (unrealizedPnl / totalInvestment) * 100 : 0;

  const sectorAllocation = Array.from(sectorTotals.entries())
    .map(([sector, value]) => ({
      sector,
      value: Number(value.toFixed(2)),
      percentage:
        currentValue > 0 ? Number(((value / currentValue) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  return {
    totalInvestment: Number(totalInvestment.toFixed(2)),
    currentValue: Number(currentValue.toFixed(2)),
    unrealizedPnl: Number(unrealizedPnl.toFixed(2)),
    unrealizedPnlPct: Number(unrealizedPnlPct.toFixed(2)),
    realizedPnl: Number(realizedPnl.toFixed(2)),
    sectorAllocation,
  };
}

export function calculateMarketBreadth(changes: number[]) {
  let advancing = 0;
  let declining = 0;
  let unchanged = 0;

  for (const c of changes) {
    if (c > 0) advancing++;
    else if (c < 0) declining++;
    else unchanged++;
  }

  const total = changes.length || 1;
  return {
    advancing,
    declining,
    unchanged,
    total: changes.length,
    advancePct: Number(((advancing / total) * 100).toFixed(1)),
    declinePct: Number(((declining / total) * 100).toFixed(1)),
    unchangedPct: Number(((unchanged / total) * 100).toFixed(1)),
  };
}

export function validateBoid(boid: string): boolean {
  return /^\d{16}$/.test(boid.trim());
}

export function formatNPR(value: number, decimals = 2): string {
  return `NPR ${value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatCompactNPR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}NPR ${(abs / 1_000_000_000).toFixed(2)} Arba`;
  }
  if (abs >= 10_000_000) {
    return `${sign}NPR ${(abs / 10_000_000).toFixed(2)} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}NPR ${(abs / 100_000).toFixed(2)} L`;
  }
  return `${sign}NPR ${abs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}
