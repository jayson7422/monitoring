import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Sun,
  Moon,
  AlertTriangle
} from 'lucide-react';
import LaunchpadLogo from './LaunchpadLogo';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export default function LoginView({ onLogin, theme, setTheme }) {
  const [email, setEmail] = useState('');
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

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFieldErrors({
        user: true,
        pass: false,
        message: 'Please enter your staff email address.'
      });
      return;
    }

    if (!password) {
      setFieldErrors({
        user: false,
        pass: true,
        message: 'Please enter your password.'
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (error) {
        setFieldErrors({
          user: true,
          pass: true,
          message: error.message || 'Invalid email or password.'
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
    <div className="min-h-screen bg-stone-50 dark:bg-black text-slate-800 dark:text-white flex flex-col justify-between selection:bg-[#d4eb52] selection:text-slate-950 transition-colors duration-200 relative overflow-hidden">

      {/* Top Navbar with Theme Toggle */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#c5d63c] border-2 border-[#a9b928] flex items-center justify-center shadow-md shadow-lime-500/20 shrink-0">
            <LaunchpadLogo className="w-6 h-6" />
          </div>
          <div
            className="flex flex-col select-none leading-none"
            style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
          >
            <div className="w-[136px] flex justify-between text-sm font-bold text-slate-950 dark:text-[#c5d63c] uppercase">
              {'LAUNCHPAD'.split('').map((ch, i) => (
                <span key={i}>{ch}</span>
              ))}
            </div>
            <div className="w-[136px] flex justify-between text-sm font-bold text-slate-950 dark:text-[#c5d63c] uppercase mt-0.5">
              {'COWORKING'.split('').map((ch, i) => (
                <span key={i}>{ch}</span>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className="p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-slate-100 border-slate-200 text-slate-700 shadow-sm dark:bg-neutral-900 dark:border-neutral-800 dark:text-amber-300 dark:hover:bg-neutral-800"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Theme"
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-700" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </header>

      {/* Main Login Card Section */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className={`w-full max-w-md bg-white dark:bg-neutral-950 border ${hasAnyError ? 'border-red-300 dark:border-red-500/60' : 'border-slate-200 dark:border-neutral-800'} rounded-3xl shadow-xl dark:shadow-2xl p-6 sm:p-8 relative transition-all duration-200`}>

          {/* Top Brand Emblem */}
          <div className="text-center mb-6">
            <div className="inline-flex h-16 w-16 rounded-2xl bg-[#c5d63c] border-2 border-[#a9b928] p-2 items-center justify-center shadow-lg shadow-lime-500/25 mb-3 transform hover:scale-105 transition-transform">
              <LaunchpadLogo className="w-11 h-11" />
            </div>

            <div
              className="flex flex-col items-center select-none leading-none mb-1"
              style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
            >
              <div className="w-[180px] flex justify-between text-lg font-bold text-slate-950 dark:text-[#c5d63c] uppercase">
                {'LAUNCHPAD'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
              <div className="w-[180px] flex justify-between text-lg font-bold text-slate-950 dark:text-[#c5d63c] uppercase mt-0.5">
                {'COWORKING'.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 text-[11px] font-bold mt-3">
              <ShieldCheck className="w-3.5 h-3.5 text-[#718c06] dark:text-[#d4eb52]" />
              <span>Private Room Monitoring Portal</span>
            </div>

            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-2">
              Sign in with your Supabase staff account to monitor live meeting rooms.
            </p>
          </div>

          {/* Error Alert Banner */}
          {hasAnyError && (
            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-500/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-3 shadow-md animate-shake">
              <div className="h-8 w-8 rounded-xl bg-red-100 dark:bg-red-900/60 border border-red-300 dark:border-red-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1 font-bold leading-tight">
                <span>{fieldErrors.message}</span>
              </div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleFormSubmit} className="space-y-4">

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-neutral-300 uppercase tracking-wider mb-1.5">
                Staff Email
              </label>
              <div className="relative">
                <Mail className={`w-4 h-4 absolute left-3.5 top-3.5 transition-colors ${fieldErrors.user ? 'text-red-500' : 'text-slate-400'}`} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.user || fieldErrors.message) {
                      setFieldErrors(prev => ({ ...prev, user: false, message: '' }));
                    }
                  }}
                  placeholder="staff@launchpadcoworkingph.com"
                  autoComplete="email"
                  className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-sm placeholder-slate-400 focus:outline-none transition font-medium ${
                    fieldErrors.user
                      ? 'bg-red-50/40 dark:bg-red-950/30 border-2 border-red-400 dark:border-red-500 text-red-900 dark:text-red-100 focus:border-red-500'
                      : 'bg-slate-50 dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:border-[#718c06] dark:focus:border-[#d4eb52] focus:bg-white dark:focus:bg-neutral-900'
                  }`}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-neutral-300 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className={`w-4 h-4 absolute left-3.5 top-3.5 transition-colors ${fieldErrors.pass ? 'text-red-500' : 'text-slate-400'}`} />
                <input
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
                  className={`w-full rounded-xl pl-10 pr-12 py-2.5 text-sm placeholder-slate-400 focus:outline-none transition font-medium ${
                    fieldErrors.pass
                      ? 'bg-red-50/40 dark:bg-red-950/30 border-2 border-red-400 dark:border-red-500 text-red-900 dark:text-red-100 focus:border-red-500'
                      : 'bg-slate-50 dark:bg-neutral-900 border border-slate-300 dark:border-neutral-800 text-slate-900 dark:text-white focus:border-[#718c06] dark:focus:border-[#d4eb52] focus:bg-white dark:focus:bg-neutral-900'
                  }`}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 transition"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#d4eb52] hover:bg-[#c5db40] active:scale-[0.99] text-slate-950 font-extrabold text-sm shadow-md shadow-lime-500/25 border border-[#b8ce35] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="h-4 w-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to Launchpad</span>
                  <ArrowRight className="w-4 h-4 text-slate-950" />
                </>
              )}
            </button>
          </form>

        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-slate-500 dark:text-neutral-400 max-w-6xl w-full mx-auto px-4">
        <span>© Launchpad Coworking Philippines • Secured Room Monitoring System</span>
      </footer>

    </div>
  );
}
