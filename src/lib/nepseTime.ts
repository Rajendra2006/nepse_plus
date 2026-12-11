export const NEPSE_TIMEZONE = 'Asia/Kathmandu';
export const NEPSE_OFFSET_LABEL = 'UTC+05:45';
export const NEPSE_OFFSET_MINUTES = 5 * 60 + 45; // +345 mins (fixed, no DST)

export type TimezonePreference = 'Asia/Kathmandu' | 'LOCAL';
export type NepseMarketStatus = 'PRE_OPEN' | 'PRE_OPEN_MATCH' | 'OPEN' | 'CLOSED';

export interface NepseSessionWindow {
  id: 'pre-open-entry' | 'pre-open-match' | 'continuous' | 'settlement';
  title: string;
  windowNpt: string;
  description: string;
  isActive: boolean;
}

export interface NepseMarketSchedule {
  status: NepseMarketStatus;
  shortLabel: 'PRE-OPEN' | 'MATCHING' | 'OPEN' | 'CLOSED';
  label: string;
  nextEventLabel: string;
  countdownSeconds: number;
  countdownText: string;
  isTradingDay: boolean;
  nptDate: string; // YYYY-MM-DD
  nptTime: string; // HH:MM:SS
  nptDayName: string;
  nptDisplay: string;
  tradingDaysLabel: string;
  openTimeNpt: string;
  closeTimeNpt: string;
  preOpenTimeNpt: string;
  sessions: NepseSessionWindow[];
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function getNptDateParts(now: Date = new Date()) {
  const nptMs = now.getTime() + NEPSE_OFFSET_MINUTES * 60_000;
  const d = new Date(nptMs);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth(); // 0-11
  const day = d.getUTCDate();
  const weekday = d.getUTCDay(); // 0=Sun .. 6=Sat
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const second = d.getUTCSeconds();

  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
  const timeStr = `${pad(hour)}:${pad(minute)}:${pad(second)}`;
  const dayName = WEEKDAY_NAMES[weekday];
  const monthName = MONTH_NAMES[month];

  return {
    year,
    month,
    day,
    weekday,
    hour,
    minute,
    second,
    dateStr,
    timeStr,
    dayName,
    display: `${dayName}, ${pad(day)} ${monthName} ${year} · ${timeStr} NPT`,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(safe / 86_400);
  const hours = Math.floor((safe % 86_400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (days > 0) {
    return `${days}d ${hours}h ${mins}m`;
  }
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function getNepseMarketSchedule(now: Date = new Date()): NepseMarketSchedule {
  const parts = getNptDateParts(now);
  const secOfDay = parts.hour * 3600 + parts.minute * 60 + parts.second;

  // NEPSE trading week: Monday (1) to Friday (5)
  const isTradingDay = parts.weekday >= 1 && parts.weekday <= 5;

  const PRE_OPEN_START = 10 * 3600 + 30 * 60; // 10:30:00
  const PRE_OPEN_MATCH = 10 * 3600 + 45 * 60; // 10:45:00
  const REGULAR_OPEN = 11 * 3600; // 11:00:00
  const REGULAR_CLOSE = 15 * 3600; // 15:00:00

  let status: NepseMarketStatus = 'CLOSED';
  let shortLabel: NepseMarketSchedule['shortLabel'] = 'CLOSED';
  let label = 'Market Closed';
  let nextEventLabel = 'Opens Mon 10:30 NPT';
  let countdownSeconds = 0;

  if (isTradingDay && secOfDay >= PRE_OPEN_START && secOfDay < PRE_OPEN_MATCH) {
    status = 'PRE_OPEN';
    shortLabel = 'PRE-OPEN';
    label = 'Pre-Open Order Entry';
    countdownSeconds = PRE_OPEN_MATCH - secOfDay;
    nextEventLabel = 'Auction match at 10:45 NPT · Open 11:00 NPT';
  } else if (isTradingDay && secOfDay >= PRE_OPEN_MATCH && secOfDay < REGULAR_OPEN) {
    status = 'PRE_OPEN_MATCH';
    shortLabel = 'MATCHING';
    label = 'Pre-Open Price Discovery';
    countdownSeconds = REGULAR_OPEN - secOfDay;
    nextEventLabel = 'Continuous session opens at 11:00 NPT';
  } else if (isTradingDay && secOfDay >= REGULAR_OPEN && secOfDay < REGULAR_CLOSE) {
    status = 'OPEN';
    shortLabel = 'OPEN';
    label = 'Market Open · Continuous Trading';
    countdownSeconds = REGULAR_CLOSE - secOfDay;
    nextEventLabel = 'Closes at 15:00 NPT';
  } else {
    status = 'CLOSED';
    shortLabel = 'CLOSED';
    if (isTradingDay && secOfDay < PRE_OPEN_START) {
      label = 'Market Closed · Pre-Market';
      countdownSeconds = PRE_OPEN_START - secOfDay;
      nextEventLabel = 'Pre-Open 10:30 NPT · Regular 11:00 NPT';
    } else {
      // After 15:00 on Mon-Fri or Weekend (Sat/Sun)
      let daysAhead = 1;
      if (parts.weekday === 5) daysAhead = 3; // Fri -> Mon
      else if (parts.weekday === 6) daysAhead = 2; // Sat -> Mon
      else if (parts.weekday === 0) daysAhead = 1; // Sun -> Mon
      const nextWeekdayIdx = (parts.weekday + daysAhead) % 7;
      const nextDayName = WEEKDAY_NAMES[nextWeekdayIdx];

      label =
        parts.weekday === 0 || parts.weekday === 6
          ? 'Market Closed · Weekend'
          : 'Market Closed · Post-Close';
      countdownSeconds = daysAhead * 86_400 - secOfDay + PRE_OPEN_START;
      nextEventLabel = `Opens ${nextDayName} 11:00 NPT (Pre-Open 10:30 NPT)`;
    }
  }

  const sessions: NepseSessionWindow[] = [
    {
      id: 'pre-open-entry',
      title: 'Pre-Open Order Entry',
      windowNpt: '10:30 AM – 10:45 AM NPT',
      description: 'Limit order entry, modification & cancellation within +/-2% opening band.',
      isActive: status === 'PRE_OPEN',
    },
    {
      id: 'pre-open-match',
      title: 'Pre-Open Matching & Buffer',
      windowNpt: '10:45 AM – 11:00 AM NPT',
      description: 'Single-price auction matching establishes official daily opening prices.',
      isActive: status === 'PRE_OPEN_MATCH',
    },
    {
      id: 'continuous',
      title: 'Continuous Trading Session',
      windowNpt: '11:00 AM – 03:00 PM NPT',
      description: 'Regular price-time priority order book & odd-lot execution until close.',
      isActive: status === 'OPEN',
    },
    {
      id: 'settlement',
      title: 'Clearing & Settlement',
      windowNpt: 'T+2 Business Days',
      description: 'CDS & Clearing (CDSC) electronic demat & funds settlement cycle.',
      isActive: false,
    },
  ];

  return {
    status,
    shortLabel,
    label,
    nextEventLabel,
    countdownSeconds,
    countdownText: formatCountdown(countdownSeconds),
    isTradingDay,
    nptDate: parts.dateStr,
    nptTime: parts.timeStr,
    nptDayName: parts.dayName,
    nptDisplay: parts.display,
    tradingDaysLabel: 'Monday – Friday (Closed Sat, Sun & Public Holidays)',
    openTimeNpt: '11:00 AM NPT',
    closeTimeNpt: '03:00 PM NPT',
    preOpenTimeNpt: '10:30 AM – 10:45 AM NPT',
    sessions,
  };
}

export function getResolvedLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function formatTimestampInTimezone(
  input: Date | string | number,
  pref: TimezonePreference = 'Asia/Kathmandu',
  includeDate = true
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return String(input);

  const tz = pref === 'Asia/Kathmandu' ? NEPSE_TIMEZONE : getResolvedLocalTimezone();
  const suffix = pref === 'Asia/Kathmandu' ? 'NPT' : tz.split('/').pop()?.replace('_', ' ') || 'Local';

  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      year: includeDate ? 'numeric' : undefined,
      month: includeDate ? 'short' : undefined,
      day: includeDate ? '2-digit' : undefined,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return `${formatter.format(date)} ${suffix}`;
  } catch {
    return `${date.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
  }
}
