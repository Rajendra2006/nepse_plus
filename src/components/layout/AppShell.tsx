import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CandlestickChart,
  Clock,
  Compass,
  Filter,
  Globe2,
  Grid2X2,
  Landmark,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTimezone } from '../../context/TimezoneContext';
import { NotificationItem } from '../../types/market';
import { Modal } from '../ui/Modal';

interface SearchResults {
  stocks: { symbol: string; name: string; ltp: number; changePct: number }[];
  brokers: { brokerNo: number; name: string; headquarters: string }[];
  news: { id: number; slug: string; title: string; category: string }[];
  ipos: { id: number; symbol: string; companyName: string; status: string }[];
}

const NAV_GROUPS = [
  {
    label: 'Markets',
    items: [
      { to: '/', label: 'Market Overview', icon: Activity },
      { to: '/screener', label: 'Stock Screener', icon: Filter },
      { to: '/heatmap', label: 'Market Heatmap', icon: Grid2X2 },
      { to: '/sectors', label: 'Sector Analysis', icon: Compass },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { to: '/technical-analysis', label: 'Technical Charts', icon: CandlestickChart },
      { to: '/fundamental-analysis', label: 'Fundamentals', icon: BarChart3 },
      { to: '/brokers', label: 'Broker Floorsheet', icon: Building2 },
      { to: '/signals', label: 'Trading Signals', icon: Sparkles },
    ],
  },
  {
    label: 'Investor Hub',
    items: [
      { to: '/ipo-fpo', label: 'IPO & BOID Portal', icon: Landmark },
      { to: '/news', label: 'Market News', icon: Newspaper },
      { to: '/portfolio', label: 'My Portfolio', icon: Briefcase },
      { to: '/watchlist', label: 'Watchlists', icon: Star },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, token, logout, apiFetch } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    timezonePreference,
    setTimezonePreference,
    localTimezoneName,
    now,
    schedule,
    syncState,
    syncing,
    syncError,
    triggerMarketSync,
    formatTimestamp,
  } = useTimezone();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults>({
    stocks: [],
    brokers: [],
    news: [],
    ipos: [],
  });
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  // Ctrl+K / Cmd+K global shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close drawers on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Global search fetch
  useEffect(() => {
    if (!searchOpen) return;
    if (!searchQuery.trim()) {
      setSearchResults({ stocks: [], brokers: [], news: [], ipos: [] });
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/v1/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then((r) => r.json())
        .then((data) => setSearchResults(data))
        .catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  // Load notifications when logged in
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    apiFetch<{ notifications: NotificationItem[] }>('/api/v1/notifications')
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, [user, apiFetch]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markNotificationRead = async (id: number, linkUrl: string | null) => {
    try {
      await apiFetch(`/api/v1/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      if (linkUrl) {
        setNotificationsOpen(false);
        navigate(linkUrl);
      }
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await apiFetch('/api/v1/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const renderSidebarLinks = () => (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            <nav className="space-y-0.5" aria-label={group.label}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-[#3B82F6]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-[#F8FAFC]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        ))}

        <div>
          <div className="px-3 pb-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
            Account
          </div>
          <nav className="space-y-0.5" aria-label="Account">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-[#3B82F6]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-[#F8FAFC]'
                }`
              }
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>Profile & Settings</span>
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-[#3B82F6]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-[#F8FAFC]'
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Admin Console</span>
              </NavLink>
            )}
          </nav>
        </div>
      </div>

      <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-xs text-slate-500 dark:border-[#1E293B] dark:text-slate-400">
        <div className="px-3 font-medium text-slate-700 dark:text-slate-300">
          {syncState?.dataSource === 'OFFICIAL_NEPSE' ? 'NEPSE Live Feed' : 'Demo / Simulated Feed'}
        </div>
        <p className="mt-1 px-3 leading-relaxed">
          {syncState?.dataSource === 'OFFICIAL_NEPSE'
            ? `Synced ${syncState.totalScripsTraded} equities as of ${syncState.asOfDate} (${schedule.nptTime} NPT).`
            : 'Simulated NEPSE prices & candles stored in Cloud SQL PostgreSQL.'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#E2E8F0] bg-white xl:flex dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex h-16 items-center border-b border-[#E2E8F0] px-6 dark:border-[#1E293B]">
          <Link
            to="/"
            className="text-lg font-bold text-[#0F172A] whitespace-nowrap shrink-0 dark:text-[#F8FAFC]"
          >
            NEPSE Pulse
          </Link>
        </div>
        {renderSidebarLinks()}
      </aside>

      {/* Mobile/Tablet Slide-out Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/50 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col border-r border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-14 items-center justify-between border-b border-[#E2E8F0] px-4 dark:border-[#1E293B]">
              <Link
                to="/"
                className="text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
              >
                NEPSE Pulse
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarLinks()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur sm:px-6 xl:h-16 dark:border-[#1E293B] dark:bg-[#111827]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 xl:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link
              to="/"
              className="truncate text-base font-bold text-[#0F172A] xl:hidden dark:text-[#F8FAFC]"
            >
              NEPSE Pulse
            </Link>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="hidden items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-slate-300 sm:flex sm:w-72 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-slate-400 dark:hover:border-slate-700"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="flex-1 truncate text-left">
                Search stocks, brokers, news...
              </span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              aria-label="Open NEPSE market timing and timezone"
              className="hidden sm:flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-[#1E293B] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  schedule.status === 'OPEN'
                    ? 'bg-[#16A34A] dark:bg-[#22C55E]'
                    : schedule.status === 'PRE_OPEN' || schedule.status === 'PRE_OPEN_MATCH'
                    ? 'bg-amber-500'
                    : 'bg-slate-400 dark:bg-slate-500'
                }`}
              />
              <span className="font-semibold">{schedule.shortLabel}</span>
              <span className="hidden font-mono tabular-nums text-slate-500 md:inline dark:text-slate-400">
                {formatTimestamp(now, false)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 sm:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-[#1E293B] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                aria-label="Open notifications"
                className="relative rounded-lg border border-[#E2E8F0] p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-[#1E293B] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-label="User profile menu"
                  className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-slate-100 dark:border-[#1E293B] dark:hover:bg-slate-800"
                >
                  <img
                    src={
                      user.avatarUrl ||
                      '/src/assets/images/investor_profile_avatar_1796562425702.jpg'
                    }
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {user.name}
                  </span>
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg dark:border-[#1E293B] dark:bg-[#111827]">
                    <div className="border-b border-[#E2E8F0] px-3 py-2 dark:border-[#1E293B]">
                      <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {user.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {user.email} · {user.role}
                      </div>
                    </div>
                    <Link
                      to="/portfolio"
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Briefcase className="h-3.5 w-3.5" />
                      My Portfolio
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Profile & Settings
                    </Link>
                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Admin Console
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#DC2626] hover:bg-red-50 dark:text-[#EF4444] dark:hover:bg-red-950/30"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 dark:bg-[#3B82F6]"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        {/* Market Timing & Data Provenance Toolbar */}
        <div className="border-b border-[#E2E8F0] bg-slate-50 px-4 py-1.5 text-xs text-slate-600 sm:px-6 dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-slate-400">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 truncate">
              <strong className="font-medium text-slate-800 dark:text-slate-200">
                {syncState?.dataSource === 'OFFICIAL_NEPSE'
                  ? `NEPSE Live Data · ${syncState.asOfDate}`
                  : 'Demo / Simulated Market Data'}
              </strong>
              <span className="hidden sm:inline text-slate-400">·</span>
              <span className="hidden sm:inline truncate">
                {schedule.nextEventLabel} ({schedule.countdownText})
              </span>
              <span className="hidden lg:inline text-slate-400">·</span>
              <span className="hidden lg:inline whitespace-nowrap">
                Hours: 11:00–15:00 NPT (Mon–Fri)
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setScheduleOpen(true)}
                className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#2563EB] whitespace-nowrap dark:text-slate-300 dark:hover:text-[#3B82F6]"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full sm:hidden ${
                    schedule.status === 'OPEN'
                      ? 'bg-[#16A34A] dark:bg-[#22C55E]'
                      : schedule.status === 'PRE_OPEN' || schedule.status === 'PRE_OPEN_MATCH'
                      ? 'bg-amber-500'
                      : 'bg-slate-400 dark:bg-slate-500'
                  }`}
                />
                <span className="sm:hidden">{schedule.shortLabel} · TZ</span>
                <span className="hidden sm:inline">TZ & Hours</span>
              </button>
              <Link
                to="/ipo-fpo"
                className="font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0 dark:text-[#3B82F6]"
              >
                Check IPO BOID
              </Link>
            </div>
          </div>
        </div>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>

      {/* Global Command Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Command Search"
        subtitle="Jump to any NEPSE company, broker, IPO offering, or market news"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type symbol (NABIL, UPPER), broker #58, or keyword..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
            />
          </div>

          {!searchQuery.trim() ? (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {['NABIL', 'UPPER', 'NICA', 'SHIVM', 'NRIC', 'HIDCL'].map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/stocks/${sym}`);
                  }}
                  className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-left hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800/60"
                >
                  <span className="font-mono font-semibold">{sym}</span>
                  <span className="text-slate-500">View Stock</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              {searchResults.stocks.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-500">Stocks</div>
                  <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
                    {searchResults.stocks.map((s) => (
                      <button
                        key={s.symbol}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/stocks/${s.symbol}`);
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <div>
                          <span className="font-mono font-semibold">{s.symbol}</span>
                          <span className="ml-2 text-xs text-slate-500">{s.name}</span>
                        </div>
                        <span className="tabular-nums text-xs font-medium">
                          NPR {s.ltp.toFixed(2)} ({s.changePct >= 0 ? '+' : ''}
                          {s.changePct.toFixed(2)}%)
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.brokers.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-500">Brokers</div>
                  <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
                    {searchResults.brokers.map((b) => (
                      <button
                        key={b.brokerNo}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/brokers?q=${b.brokerNo}`);
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <span className="font-medium">
                          <span className="font-mono">#{b.brokerNo}</span> · {b.name}
                        </span>
                        <span className="text-xs text-slate-500">{b.headquarters}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.ipos.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-500">IPO / FPO</div>
                  <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
                    {searchResults.ipos.map((ipo) => (
                      <button
                        key={ipo.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/ipo-fpo');
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <span className="font-medium">
                          <span className="font-mono">{ipo.symbol}</span> · {ipo.companyName}
                        </span>
                        <span className="text-xs text-slate-500">{ipo.status}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.news.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-500">News</div>
                  <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
                    {searchResults.news.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/news');
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <span className="truncate pr-3 text-xs font-medium">{n.title}</span>
                        <span className="text-xs text-slate-500">{n.category}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.stocks.length === 0 &&
                searchResults.brokers.length === 0 &&
                searchResults.ipos.length === 0 &&
                searchResults.news.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No matching NEPSE records found for "{searchQuery}".
                  </p>
                )}
            </div>
          )}
        </div>
      </Modal>

      {/* Notifications Drawer */}
      {notificationsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40"
          role="dialog"
          aria-modal="true"
          aria-label="Notifications Center"
          onClick={() => setNotificationsOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-sm flex-col border-l border-[#E2E8F0] bg-white shadow-xl dark:border-[#1E293B] dark:bg-[#111827]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-[#1E293B]">
              <div>
                <h2 className="text-sm font-semibold">Notifications</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {unreadCount} unread alerts
                </p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  aria-label="Close notifications"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 divide-y divide-[#E2E8F0] overflow-y-auto dark:divide-[#1E293B]">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No alerts yet. Configure target high/low alerts in your Watchlist.
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markNotificationRead(n.id, n.linkUrl)}
                    className={`w-full px-5 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                      n.isRead ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{n.category.replace('_', ' ')}</span>
                      <span>{n.isRead ? 'Read' : 'Unread'}</span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {n.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {n.message}
                    </p>
                  </button>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* NEPSE Market Timing & Timezone Modal */}
      <Modal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="NEPSE Trading Hours & Timezone"
        subtitle="Nepal Standard Time (Asia/Kathmandu · UTC+05:45) session schedule"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Nepal Standard Time (NPT)</span>
              </div>
              <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {schedule.nptTime} NPT
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {schedule.nptDayName}, {schedule.nptDate} · UTC+05:45
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
              <div className="text-slate-500 dark:text-slate-400">Current Market Status</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    schedule.status === 'OPEN'
                      ? 'bg-[#16A34A]'
                      : schedule.status === 'PRE_OPEN' || schedule.status === 'PRE_OPEN_MATCH'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                  }`}
                />
                <span>{schedule.shortLabel}</span>
              </div>
              <div className="mt-0.5 tabular-nums text-[11px] text-slate-500">
                {schedule.nextEventLabel} ({schedule.countdownText})
              </div>
            </div>
          </div>

          {/* Timezone Preference Switcher */}
          <div className="rounded-lg border border-[#E2E8F0] p-3.5 dark:border-[#1E293B]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                <Globe2 className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Display Clock Timezone</span>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                {formatTimestamp(now)}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTimezonePreference('Asia/Kathmandu')}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  timezonePreference === 'Asia/Kathmandu'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:border-[#3B82F6] dark:bg-blue-950/40 dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] text-slate-600 dark:border-[#1E293B] dark:text-slate-400'
                }`}
              >
                <div className="font-semibold">Asia/Kathmandu (NPT)</div>
                <div className="text-[11px] opacity-80">UTC+05:45 (Exchange Time)</div>
              </button>
              <button
                type="button"
                onClick={() => setTimezonePreference('LOCAL')}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  timezonePreference === 'LOCAL'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:border-[#3B82F6] dark:bg-blue-950/40 dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] text-slate-600 dark:border-[#1E293B] dark:text-slate-400'
                }`}
              >
                <div className="font-semibold">Local Browser Time</div>
                <div className="truncate text-[11px] opacity-80">{localTimezoneName}</div>
              </button>
            </div>
          </div>

          {/* Official NEPSE Sessions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              <span>NEPSE Session Schedule</span>
              <span className="text-[11px] font-normal text-slate-500">
                {schedule.tradingDaysLabel}
              </span>
            </div>
            <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] dark:divide-[#1E293B] dark:border-[#1E293B]">
              {schedule.sessions.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-start justify-between gap-3 px-3.5 py-2.5 ${
                    s.isActive ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                  }`}
                >
                  <div>
                    <div className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {s.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {s.description}
                    </div>
                  </div>
                  <div className="shrink-0 font-mono tabular-nums text-[11px] font-semibold text-[#2563EB] dark:text-[#3B82F6]">
                    {s.windowNpt}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Sync Control */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 dark:border-[#1E293B]">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {syncState?.dataSource === 'OFFICIAL_NEPSE'
                ? `Synced ${syncState.totalScripsTraded} equities (${syncState.asOfDate})`
                : 'Currently displaying simulated snapshot'}
              {syncError && <span className="ml-2 text-red-600">{syncError}</span>}
            </div>
            <button
              type="button"
              disabled={syncing}
              onClick={() => triggerMarketSync(token)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-[#3B82F6]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync NEPSE Data'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
