import React, { useState } from 'react';
import { 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  ArrowRight, 
  Sun, 
  Moon, 
  AlertTriangle 
} from 'lucide-react';
import LaunchpadLogo from './LaunchpadLogo';

// Authorized accounts - both username AND password must strictly match
const AUTHORIZED_ACCOUNTS = [
  {
    username: 'admin',
    password: 'launchpad2026',
    name: 'Launchpad Admin',
    role: 'Operations & Community Lead',
    email: 'admin@launchpadcoworkingph.com',
    avatar: 'A'
  },
  {
    username: 'admin@launchpad.ph',
    password: 'launchpad2026',
    name: 'Launchpad Admin',
    role: 'Operations & Community Lead',
    email: 'admin@launchpad.ph',
    avatar: 'A'
  },
  {
    username: 'launchpad',
    password: 'launchpad2026',
    name: 'Launchpad Staff',
    role: 'Space Manager',
    email: 'staff@launchpadcoworkingph.com',
    avatar: 'L'
  },
  {
    username: 'manager',
    password: 'launchpad2026',
    name: 'Community Manager',
    role: 'Community Lead',
    email: 'manager@launchpadcoworkingph.com',
    avatar: 'M'
  }
];

export default function LoginView({ onLogin, theme, setTheme }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  
  // Specific error state tracking which field failed
  const [fieldErrors, setFieldErrors] = useState({
    user: false,
    pass: false,
    message: ''
  });
  
  const [isLoading, setIsLoading] = useState(false);

  const isDark = theme === 'dark';

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setFieldErrors({ user: false, pass: false, message: '' });
    
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password;

    if (!cleanUser) {
      setFieldErrors({
        user: true,
        pass: false,
        message: 'Please enter your username or email address.'
      });
      return;
    }

    if (!cleanPass) {
      setFieldErrors({
        user: false,
        pass: true,
        message: 'Please enter your password.'
      });
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      // 1. Check if the username exists
      const account = AUTHORIZED_ACCOUNTS.find(
        acc => acc.username.toLowerCase() === cleanUser
      );

      // If username does NOT match any authorized account, strictly deny access
      if (!account) {
        setIsLoading(false);
        setFieldErrors({
          user: true,
          pass: false,
          message: 'Incorrect username: This user account does not exist. Access denied.'
        });
        return;
      }

      // 2. If username matches, verify password
      if (account.password !== cleanPass) {
        setIsLoading(false);
        setFieldErrors({
          user: false,
          pass: true,
          message: 'Incorrect password: Password does not match this user account. Access denied.'
        });
        return;
      }

      // 3. BOTH username and password are correct: Grant access
      onLogin(account, rememberMe);
    }, 350);
  };

  const hasAnyError = Boolean(fieldErrors.message);

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col justify-between selection:bg-[#d4eb52] selection:text-slate-950 transition-colors duration-200 relative overflow-hidden">
      
      {/* Decorative Brand Accent Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-[#d4eb52]/15 via-[#d4eb52]/5 to-transparent pointer-events-none blur-3xl -z-10" />

      {/* Top Navbar with Theme Toggle */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#d4eb52] border-2 border-[#b8ce35] flex items-center justify-center shadow-md shadow-lime-500/20 shrink-0">
            <LaunchpadLogo className="w-6 h-6" isDark={false} />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-black tracking-[0.25em] text-slate-950 dark:text-white uppercase leading-tight font-sans">
              LAUNCHPAD
            </span>
            <span className="text-[9px] font-extrabold tracking-[0.25em] text-[#718c06] dark:text-[#d4eb52] uppercase leading-tight font-sans">
              COWORKING
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Light / Dark Mode Toggle */}
          <button
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className="p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-slate-100 border-slate-200 text-slate-700 shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:text-amber-300 dark:hover:bg-slate-700"
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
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
        </div>
      </header>

      {/* Main Login Card Section */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className={`w-full max-w-md bg-white dark:bg-slate-900 border ${hasAnyError ? 'border-red-300 dark:border-red-500/60' : 'border-slate-200 dark:border-slate-800'} rounded-3xl shadow-xl dark:shadow-2xl p-6 sm:p-8 backdrop-blur-sm relative transition-all duration-200`}>
          
          {/* Top Brand Emblem */}
          <div className="text-center mb-6">
            <div className="inline-flex h-16 w-16 rounded-2xl bg-[#d4eb52] border-2 border-[#b8ce35] p-2 items-center justify-center shadow-lg shadow-lime-500/25 mb-3 transform hover:scale-105 transition-transform">
              <LaunchpadLogo className="w-11 h-11" isDark={false} />
            </div>

            <h1 className="text-xl sm:text-2xl font-black tracking-[0.2em] text-slate-950 dark:text-white uppercase font-sans">
              LAUNCHPAD
            </h1>
            <p className="text-xs font-extrabold tracking-[0.25em] text-[#718c06] dark:text-[#d4eb52] uppercase font-sans mt-0.5">
              COWORKING
            </p>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold mt-3">
              <ShieldCheck className="w-3.5 h-3.5 text-[#718c06] dark:text-lime-400" />
              <span>Private Room Monitoring Portal</span>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Sign in to manage and monitor private meeting rooms, live session limits, and audio notifications.
            </p>
          </div>

          {/* Warning Icon Alert Banner */}
          {hasAnyError && (
            <div className="mb-5 p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-500/60 text-red-700 dark:text-red-300 text-xs flex items-center gap-3 shadow-md animate-shake">
              <div className="h-8 w-8 rounded-xl bg-red-100 dark:bg-red-900/60 border border-red-300 dark:border-red-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 animate-bounce" />
              </div>
              <div className="flex-1 font-bold leading-tight">
                <span>{fieldErrors.message}</span>
                <span className="block text-[11px] font-normal text-red-600 dark:text-red-400 opacity-90 mt-0.5">
                  Access is denied until valid credentials are provided.
                </span>
              </div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleFormSubmit} className="space-y-4">
            
            {/* Username / Email field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Username or Staff Email
                </label>
                {fieldErrors.user && (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 animate-fade-in">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    <span>Invalid Username</span>
                  </span>
                )}
              </div>
              <div className="relative">
                <User className={`w-4 h-4 absolute left-3.5 top-3.5 transition-colors ${fieldErrors.user ? 'text-red-500' : 'text-slate-400'}`} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.user || fieldErrors.message) {
                      setFieldErrors(prev => ({ ...prev, user: false, message: prev.pass ? prev.message : '' }));
                    }
                  }}
                  placeholder="Enter your username or email"
                  autoComplete="username"
                  className={`w-full rounded-xl pl-10 pr-10 py-2.5 text-sm placeholder-slate-400 focus:outline-none transition font-medium ${
                    fieldErrors.user 
                      ? 'bg-red-50/40 dark:bg-red-950/30 border-2 border-red-400 dark:border-red-500 text-red-900 dark:text-red-100 focus:border-red-500' 
                      : 'bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-[#718c06] dark:focus:border-lime-400 focus:bg-white dark:focus:bg-slate-800'
                  }`}
                  required
                />
                {/* Warning icon inside username input if username is incorrect */}
                {fieldErrors.user && (
                  <div className="absolute right-3.5 top-3 text-red-500 animate-fade-in" title="Username does not exist">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>

            {/* Password field with toggle visibility & warning icon */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Password
                </label>
                {fieldErrors.pass ? (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 animate-fade-in">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    <span>Incorrect Password</span>
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Confidential
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className={`w-4 h-4 absolute left-3.5 top-3.5 transition-colors ${fieldErrors.pass ? 'text-red-500' : 'text-slate-400'}`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.pass || fieldErrors.message) {
                      setFieldErrors(prev => ({ ...prev, pass: false, message: prev.user ? prev.message : '' }));
                    }
                  }}
                  placeholder="Enter your security password"
                  autoComplete="current-password"
                  className={`w-full rounded-xl pl-10 pr-16 py-2.5 text-sm placeholder-slate-400 focus:outline-none transition font-medium ${
                    fieldErrors.pass 
                      ? 'bg-red-50/40 dark:bg-red-950/30 border-2 border-red-400 dark:border-red-500 text-red-900 dark:text-red-100 focus:border-red-500' 
                      : 'bg-slate-50 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-[#718c06] dark:focus:border-lime-400 focus:bg-white dark:focus:bg-slate-800'
                  }`}
                  required
                />
                
                <div className="absolute right-3.5 top-3 flex items-center gap-1.5">
                  {/* Warning icon right in password input if password is incorrect */}
                  {fieldErrors.pass && (
                    <div className="text-red-500 animate-fade-in" title="Password is incorrect">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600 dark:text-slate-400 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-[#718c06] focus:ring-[#d4eb52] accent-[#718c06]"
                />
                <span>Remember me</span>
              </label>
              
              <span className="text-slate-400 dark:text-slate-500 text-[11px]">
                Authorized staff only
              </span>
            </div>

            {/* Submit Button */}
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
      <footer className="py-4 text-center text-xs text-slate-500 dark:text-slate-400 max-w-6xl w-full mx-auto px-4">
        <span>© Launchpad Coworking Philippines • Secured Room Monitoring System</span>
      </footer>

    </div>
  );
}
