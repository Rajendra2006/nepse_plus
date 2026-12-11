import React, { useState } from 'react';
import { CheckCircle2, Globe2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useTimezone } from '../context/TimezoneContext';
import { TimezonePreference } from '../lib/nepseTime';
import { AuthUser } from '../types/market';

export function SettingsPage() {
  const { user, setUser, apiFetch } = useAuth();
  const { theme, setTheme } = useTheme();
  const { timezonePreference, setTimezonePreference, localTimezoneName, now, formatTimestamp } =
    useTimezone();

  const [name, setName] = useState(user?.name || '');
  const [themePref, setThemePref] = useState<'light' | 'dark'>(
    user?.themePreference || theme
  );
  const [tzPref, setTzPref] = useState<TimezonePreference>(
    user?.timezonePreference || timezonePreference
  );
  const [emailAlerts, setEmailAlerts] = useState(user?.emailAlerts ?? true);
  const [priceAlerts, setPriceAlerts] = useState(user?.priceAlerts ?? true);
  const [ipoAlerts, setIpoAlerts] = useState(user?.ipoAlerts ?? true);
  const [signalAlerts, setSignalAlerts] = useState(user?.signalAlerts ?? true);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ user: AuthUser }>('/api/v1/user/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        name,
        themePreference: themePref,
        timezonePreference: tzPref,
        emailAlerts,
        priceAlerts,
        ipoAlerts,
        signalAlerts,
      }),
    });
    setUser(res.user);
    setTheme(themePref);
    setTimezonePreference(tzPref);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Profile & Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your investor profile, Light/Dark interface theme, market timezone, and alert preferences
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
          Settings saved and synced to your profile.
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#1E293B] dark:bg-[#111827]"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-name" className="mb-1 block text-xs font-medium">
              Display Name
            </label>
            <input
              id="set-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>
          <div>
            <label htmlFor="set-email" className="mb-1 block text-xs font-medium">
              Email Address
            </label>
            <input
              id="set-email"
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-lg border border-[#E2E8F0] bg-slate-100 px-3 py-2 text-sm text-slate-500 dark:border-[#1E293B] dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] pt-5 dark:border-[#1E293B]">
          <div className="text-xs font-semibold">Appearance Theme</div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Switch between crisp Light Mode and low-glare Dark Mode
          </p>
          <div className="mt-3 flex gap-2">
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setThemePref(mode);
                  setTheme(mode);
                }}
                className={`rounded-lg border px-4 py-2 text-xs font-medium capitalize transition-colors ${
                  themePref === mode
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:border-[#3B82F6] dark:bg-blue-950/40 dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] text-slate-600 dark:border-[#1E293B] dark:text-slate-400'
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] pt-5 dark:border-[#1E293B]">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Globe2 className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Market Clock & Timezone</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Live preview: <span className="font-mono tabular-nums font-medium">{formatTimestamp(now)}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                { id: 'Asia/Kathmandu', label: 'Nepal Time (Asia/Kathmandu · UTC+05:45)' },
                { id: 'LOCAL', label: `Local Browser Time (${localTimezoneName})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTzPref(opt.id);
                  setTimezonePreference(opt.id);
                }}
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
                  tzPref === opt.id
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:border-[#3B82F6] dark:bg-blue-950/40 dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] text-slate-600 dark:border-[#1E293B] dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-[#E2E8F0] pt-5 dark:border-[#1E293B]">
          <div className="text-xs font-semibold">Notification Preferences</div>
          {[
            { label: 'Watchlist Price Target Alerts', checked: priceAlerts, onChange: setPriceAlerts },
            { label: 'IPO / FPO Open & Allotment Alerts', checked: ipoAlerts, onChange: setIpoAlerts },
            { label: 'Trading Signal Updates', checked: signalAlerts, onChange: setSignalAlerts },
            { label: 'Daily Market Summary Digest (Email)', checked: emailAlerts, onChange: setEmailAlerts },
          ].map((item) => (
            <label
              key={item.label}
              className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E8F0] px-4 py-3 text-xs dark:border-[#1E293B]"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.onChange(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end border-t border-[#E2E8F0] pt-4 dark:border-[#1E293B]">
          <button
            type="submit"
            className="rounded-lg bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
