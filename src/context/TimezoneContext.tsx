import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  formatTimestampInTimezone,
  getNepseMarketSchedule,
  getResolvedLocalTimezone,
  NepseMarketSchedule,
  TimezonePreference,
} from '../lib/nepseTime';
import { MarketSyncState } from '../types/market';

interface TimezoneContextValue {
  timezonePreference: TimezonePreference;
  setTimezonePreference: (tz: TimezonePreference) => void;
  toggleTimezone: () => void;
  localTimezoneName: string;
  now: Date;
  schedule: NepseMarketSchedule;
  syncState: MarketSyncState | null;
  syncing: boolean;
  syncError: string | null;
  refreshSchedule: () => Promise<void>;
  triggerMarketSync: (authToken?: string | null) => Promise<void>;
  formatTimestamp: (input: Date | string | number, includeDate?: boolean) => string;
}

const TimezoneContext = createContext<TimezoneContextValue | undefined>(undefined);

export function TimezoneProvider({ children }: { children: React.ReactNode }) {
  const [timezonePreference, setTimezonePrefState] = useState<TimezonePreference>(() => {
    try {
      const saved = localStorage.getItem('nepse-pulse-tz');
      return saved === 'LOCAL' ? 'LOCAL' : 'Asia/Kathmandu';
    } catch {
      return 'Asia/Kathmandu';
    }
  });

  const [now, setNow] = useState<Date>(() => new Date());
  const [syncState, setSyncState] = useState<MarketSyncState | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const localTimezoneName = useMemo(() => getResolvedLocalTimezone(), []);

  const setTimezonePreference = useCallback((tz: TimezonePreference) => {
    setTimezonePrefState(tz);
    try {
      localStorage.setItem('nepse-pulse-tz', tz);
    } catch {
      // ignore storage failure
    }
  }, []);

  const toggleTimezone = useCallback(() => {
    setTimezonePreference(timezonePreference === 'Asia/Kathmandu' ? 'LOCAL' : 'Asia/Kathmandu');
  }, [timezonePreference, setTimezonePreference]);

  // Tick every second for real-time Nepal Standard Time & market countdown
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const refreshSchedule = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/market/schedule');
      if (!res.ok) return;
      const data = await res.json();
      if (data.syncState) {
        setSyncState(data.syncState);
      }
    } catch {
      // ignore transient network check
    }
  }, []);

  useEffect(() => {
    refreshSchedule();
  }, [refreshSchedule]);

  const triggerMarketSync = useCallback(async (authToken?: string | null) => {
    setSyncing(true);
    setSyncError(null);
    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/v1/market/sync-official', {
        method: 'POST',
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to sync NEPSE market data');
      }
      await refreshSchedule();
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  }, [refreshSchedule]);

  const schedule = useMemo(() => getNepseMarketSchedule(now), [now]);

  const formatTimestamp = useCallback(
    (input: Date | string | number, includeDate = true) =>
      formatTimestampInTimezone(input, timezonePreference, includeDate),
    [timezonePreference]
  );

  return (
    <TimezoneContext.Provider
      value={{
        timezonePreference,
        setTimezonePreference,
        toggleTimezone,
        localTimezoneName,
        now,
        schedule,
        syncState,
        syncing,
        syncError,
        refreshSchedule,
        triggerMarketSync,
        formatTimestamp,
      }}
    >
      {children}
    </TimezoneContext.Provider>
  );
}

export function useTimezone() {
  const ctx = useContext(TimezoneContext);
  if (!ctx) throw new Error('useTimezone must be used inside TimezoneProvider');
  return ctx;
}
