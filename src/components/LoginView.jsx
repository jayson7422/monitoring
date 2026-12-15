import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Sun,
  Moon,
  AlertCircle
} from 'lucide-react';
import LaunchpadLogo from './LaunchpadLogo';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const USERNAME_TO_AUTH_EMAIL = {
  Admin: 'adminmonitoring@launchpadcoworkingph.com',
  Staff: 'staffmonitoring@launchpadcoworkingph.com'
};

export default function LoginView({ onLogin, theme, setTheme }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({
    user: false,
    pass: false,
    message: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const isDark = theme === 'dark';

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({ user: false, pass: false, message: '' });

    if (!isSupabaseConfigured || !supabase) {
      setFieldErrors({
        user: false,
        pass: false,
        message: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
      });
      return;
    }

    const cleanUsername = username.trim();
    if (!cleanUsername) {
      setFieldErrors({
        user: true,
        pass: false,
        message: 'Enter your username.'
      });
      return;
    }

    if (!password) {
      setFieldErrors({
        user: false,
        pass: true,
        message: 'Enter your password.'
      });
      return;
    }

    const mappedEmail = USERNAME_TO_AUTH_EMAIL[cleanUsername];
    if (!mappedEmail) {
      setFieldErrors({
        user: true,
        pass: true,
        message: 'Invalid username or password.'
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: mappedEmail,
        password
      });

      if (error) {
        setFieldErrors({
          user: true,
          pass: true,
          message: 'Invalid username or password.'
        });
        return;
      }

      if (data?.user) {
        onLogin(data.user);
      }
    } catch (err) {
      setFieldErrors({
        user: false,
        pass: false,
        message: err.message || 'Unable to sign in right now.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const hasAnyError = Boolean(fieldErrors.message);

  return (
    <div className="min-h-dvh bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Brand Panel (Desktop) */}
      <section
        aria-label="Launchpad Coworking Overview"
        className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#151513] text-[#f2f1eb] p-10 xl:p-12 border-r border-[#2a2a26] relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#52524a 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="h-10 w-10 rounded-md bg-launchpad-lime flex items-center justify-center shrink-0">
            <LaunchpadLogo className="w-6 h-6" />
          </div>
          <div className="flex flex-col select-none leading-none font-display">
            <div className="w-[144px] flex justify-between text-[0.95rem] font-bold text-launchpad-lime uppercase">
              {'LAUNCHPAD'.split('').map((ch, i) => (
                <span key={i}>{ch}</span>
              ))}
            </div>
            <div className="w-[144px] flex justify-between text-[0.95rem] font-bold text-[#f2f1eb] uppercase mt-0.5">
              {'COWORKING'.split('').map((ch, i) => (
                <span key={i}>{ch}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-launchpad-lime">
            <span className="h-2 w-2 rounded-full bg-launchpad-lime" aria-hidden="true" />
            <span>OPERATIONS DESK</span>
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-bold uppercase tracking-tight leading-[1.05] text-[#f2f1eb]">
            Live Meeting Room Control
          </h1>

          <p className="text-sm text-[#a6a49b] leading-relaxed">
            Real-time room occupancy across LP1, LP3, and One Griffinstone with per-room Google Calendar sync, client-arrival tracking, and wrap-up alerts.
          </p>

          <dl className="grid grid-cols-2 gap-4 pt-6 border-t border-[#2a2a26] text-xs">
            <div>
              <dt className="text-[#8a887f] font-mono uppercase">Locations</dt>
              <dd className="text-[#f2f1eb] font-semibold mt-1">LP1 · LP3 · LPOG</dd>
            </div>
            <div>
              <dt className="text-[#8a887f] font-mono uppercase">Alert Stages</dt>
              <dd className="text-[#f2f1eb] font-semibold mt-1">30m Wrap-up / 10m Final</dd>
            </div>
          </dl>
        </div>

        <div className="relative z-10 text-xs text-[#8a887f] font-mono">
          Launchpad Coworking Philippines
        </div>
      </section>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-7 flex flex-col justify-between min-h-dvh">
        <header className="px-6 sm:px-10 py-5 flex items-center justify-between border-b border-line lg:border-b-0">
          <div className="flex items-center gap-3 lg:invisible">
            <div className="h-9 w-9 rounded-md bg-launchpad-lime flex items-center justify-center shrink-0">
              <LaunchpadLogo className="w-5 h-5" />
            </div>
            <div className="flex flex-col select-none leading-none font-display">
              <div className="w-[128px] flex justify-between text-sm font-bold text-ink uppercase">
                {'LAUNCHPAD'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
              <div className="w-[128px] flex justify-between text-sm font-bold text-ink-secondary uppercase mt-0.5">
                {'COWORKING'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="px-3 py-1.5 rounded-md border border-line bg-surface hover:bg-subtle text-xs font-semibold text-ink-secondary hover:text-ink inline-flex items-center gap-1.5"
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 sm:px-10 py-8">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <p className="text-xs font-mono uppercase tracking-wider text-ink-muted mb-2">
                Access Portal
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-ink">
                Sign in to monitor rooms
              </h2>
              <p className="text-sm text-ink-secondary mt-1.5">
                Use your authorized Launchpad credentials.
              </p>
            </div>

            {hasAnyError && (
              <div
                id="login-error"
                role="alert"
                className="mb-6 p-3.5 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="font-medium leading-relaxed">{fieldErrors.message}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.user || fieldErrors.message) {
                      setFieldErrors(prev => ({ ...prev, user: false, message: '' }));
                    }
                  }}
                  placeholder="Admin or Staff"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  aria-invalid={fieldErrors.user ? 'true' : 'false'}
                  aria-describedby={fieldErrors.user && hasAnyError ? 'login-error' : undefined}
                  required
                  className={`w-full rounded-md px-3.5 py-2.5 text-sm bg-surface text-ink placeholder:text-ink-muted border transition-colors ${
                    fieldErrors.user
                      ? 'border-rose-600 dark:border-rose-400'
                      : 'border-line-strong hover:border-ink-muted focus:border-ink dark:focus:border-launchpad-lime'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="staff-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.pass || fieldErrors.message) {
                        setFieldErrors(prev => ({ ...prev, pass: false, message: '' }));
                      }
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    enterKeyHint="done"
                    aria-invalid={fieldErrors.pass ? 'true' : 'false'}
                    aria-describedby={fieldErrors.pass && hasAnyError ? 'login-error' : undefined}
                    required
                    className={`w-full rounded-md pl-3.5 pr-11 py-2.5 text-sm bg-surface text-ink placeholder:text-ink-muted border transition-colors ${
                      fieldErrors.pass
                        ? 'border-rose-600 dark:border-rose-400'
                        : 'border-line-strong hover:border-ink-muted focus:border-ink dark:focus:border-launchpad-lime'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-ink-muted hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-md bg-launchpad-lime hover:bg-launchpad-lime-hover text-launchpad-lime-ink font-bold text-sm border border-[#aebf22] inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <span className="h-4 w-4 border-2 border-launchpad-lime-ink border-t-transparent rounded-full animate-spin" aria-label="Signing in" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </div>
        </main>

        <footer className="px-6 sm:px-10 py-4 text-xs text-ink-muted flex items-center justify-between border-t border-line lg:border-t-0">
          <span>Secured Room Monitoring System</span>
          <span className="font-mono">LP-MON</span>
        </footer>
      </div>
    </div>
  );
}
