import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { loginWithEmail, loginWithGoogle, isLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await loginWithEmail(email, password);
      navigate('/portfolio');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    }
  };

  const handleGoogle = async () => {
    setError(null);
    try {
      await loginWithGoogle();
      navigate('/portfolio');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Sign in to NEPSE Pulse
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Access your persisted portfolio holdings, watchlists, and price alerts
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-medium">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@nepse-pulse.local"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-medium">
                Password
              </label>
              <Link
                to="/reset-password"
                className="text-xs text-[#2563EB] hover:underline dark:text-[#3B82F6]"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 dark:bg-[#3B82F6]"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#1E293B]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-[#1E293B]" />
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={handleGoogle}
          className="w-full rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:hover:bg-slate-800"
        >
          Continue with Google
        </button>

        {/* Quick Demo Credentials */}
        <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
          <div className="font-medium text-slate-700 dark:text-slate-300">
            Pre-Seeded Test Accounts
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('demo@nepse-pulse.local');
                setPassword('Demo@12345');
              }}
              className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              Fill Investor Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@nepse-pulse.local');
                setPassword('Admin@12345');
              }}
              className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              Fill Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Don't have an account?{' '}
          <Link to="/register" className="font-medium text-[#2563EB] hover:underline">
            Create Investor Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { registerWithEmail, loginWithGoogle, isLoading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await registerWithEmail(name, email, password);
      setRegistered(true);
      setTimeout(() => navigate('/portfolio'), 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Create NEPSE Pulse Account
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Start tracking your NEPSE portfolio, watchlists, and saved screener presets
        </p>

        {registered ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
            <div>
              <div className="font-semibold">Account Verified & Created</div>
              <p className="mt-0.5">Redirecting you to your portfolio workspace...</p>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reg-name" className="mb-1 block text-xs font-medium">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sita Gurung"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-medium">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="investor@example.com"
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
                />
              </div>
              <div>
                <label htmlFor="reg-password" className="mb-1 block text-xs font-medium">
                  Password (min 8 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => loginWithGoogle().then(() => navigate('/portfolio')).catch((e) => setError(e.message))}
              className="mt-3 w-full rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-xs font-medium hover:bg-slate-50 dark:border-[#1E293B] dark:hover:bg-slate-800"
            >
              Sign up with Google
            </button>
          </>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/v1/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Failed to send reset link');
      return;
    }
    setSentMessage(data.message);
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <h1 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Reset Password
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Enter your registered email address to receive a recovery link
        </p>

        {sentMessage ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
              <span>{sentMessage}</span>
            </div>
            <Link
              to="/login"
              className="block w-full rounded-lg bg-[#2563EB] px-4 py-2 text-center text-xs font-medium text-white"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="reset-email" className="mb-1 block text-xs font-medium">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="investor@nepse-pulse.local"
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#0B1120]"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Send Reset Instructions
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
