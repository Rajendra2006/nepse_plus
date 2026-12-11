export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  avatarUrl: string | null;
  themePreference: 'light' | 'dark';
  timezonePreference?: 'Asia/Kathmandu' | 'LOCAL';
  emailAlerts: boolean;
  priceAlerts: boolean;
  ipoAlerts: boolean;
  signalAlerts: boolean;
  emailVerified: boolean;
}

export interface MarketSyncState {
  dataSource: 'OFFICIAL_NEPSE' | 'SIMULATED' | string;
  sourceProvider: string;
  asOfDate: string;
  asOfNptTime: string;
  totalTurnover: number;
  totalVolume: number;
  totalTransactions: number;
  totalScripsTraded: number;
  totalMarketCap: number;
  floatedMarketCap: number;
  lastSyncedAt: string;
}

export interface SectorItem {
  id: number;
  slug: string;
  name: string;
  indexValue: number;
  indexChange: number;
  indexChangePct: number;
  turnover: number;
  marketCap: number;
  companyCount?: number;
  advancing?: number;
  declining?: number;
  companies?: CompanyItem[];
}

export interface CompanyItem {
  id: number;
  symbol: string;
  name: string;
  sectorId: number;
  sectorName?: string;
  sectorSlug?: string;
  ltp: number;
  previousClose: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  change: number;
  changePct: number;
  volume: number;
  turnover: number;
  marketCap: number;
  peRatio: number;
  pbRatio: number;
  eps: number;
  roe: number;
  roa: number;
  debtToEquity: number;
  week52High: number;
  week52Low: number;
  paidUpCapital: number;
  vwap?: number;
  transactions?: number;
  dataSource: string;
}

export interface DailyPriceCandle {
  id: number;
  companyId: number;
  tradeDate: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number;
  dataSource: string;
}

export interface MarketIndexPoint {
  id: number;
  name: string;
  tradeDate: string;
  value: number;
  change: number;
  changePct: number;
  turnover: number;
  volume: number;
  dataSource: string;
}

export interface FundamentalReportItem {
  id: number;
  companyId: number;
  fiscalYear: string;
  quarter: string;
  revenue: number;
  netProfit: number;
  eps: number;
  roe: number;
  roa: number;
  bookValue: number;
  debtToEquity: number;
}

export interface CorporateActionItem {
  id: number;
  companyId: number;
  fiscalYear: string;
  bonusSharePct: number;
  cashDividendPct: number;
  totalDividendPct: number;
  bookCloseDate: string;
  agmDate: string;
}

export interface BrokerSummaryItem {
  id: number;
  brokerNo: number;
  name: string;
  headquarters: string;
  phone: string;
  tmsUrl: string;
  tradeDate: string;
  buyAmount: number;
  sellAmount: number;
  netAmount: number;
  buyQuantity: number;
  sellQuantity: number;
  topStockSymbol: string;
}

export interface IpoOfferingItem {
  id: number;
  symbol: string;
  companyName: string;
  sectorName: string;
  offeringType: 'IPO' | 'FPO' | 'RIGHT_SHARE' | 'LOCAL_IPO';
  status: 'OPEN' | 'UPCOMING' | 'CLOSED' | 'ALLOTTED';
  issuePrice: number;
  totalUnits: number;
  minUnits: number;
  maxUnits: number;
  openDate: string;
  closeDate: string;
  issueManager: string;
  creditRating: string;
  description: string;
}

export interface PortfolioHoldingItem {
  id: number;
  companyId: number;
  symbol: string;
  companyName: string;
  sectorName: string;
  quantity: number;
  avgBuyPrice: number;
  ltp: number;
  changePct: number;
  costValue: number;
  marketValue: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  realizedPnl: number;
  notes: string | null;
}

export interface WatchlistItemEntry {
  id: number;
  watchlistId: number;
  companyId: number;
  symbol: string;
  companyName: string;
  sectorName: string;
  ltp: number;
  changePct: number;
  volume: number;
  peRatio: number;
  targetHigh: number | null;
  targetLow: number | null;
  note: string | null;
}

export interface WatchlistGroup {
  id: number;
  userId: number;
  name: string;
  items: WatchlistItemEntry[];
}

export interface TradingSignalItem {
  id: number;
  symbol: string;
  companyName: string;
  sectorName: string;
  ltp: number;
  changePct: number;
  action: 'BUY' | 'SELL' | 'HOLD' | 'ACCUMULATE';
  status: 'ACTIVE' | 'TARGET_HIT' | 'STOPPED' | 'CLOSED';
  entryMin: number;
  entryMax: number;
  targetPrice: number;
  stopLoss: number;
  confidence: number;
  timeframe: string;
  rationale: string;
  createdAt: string;
}

export interface NewsArticleItem {
  id: number;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: 'MARKET' | 'BANKING' | 'HYDROPOWER' | 'IPO' | 'POLICY';
  relatedSymbols: string;
  author: string;
  imageUrl: string | null;
  publishedAt: string;
  isFeatured: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  linkUrl: string | null;
  createdAt: string;
}
