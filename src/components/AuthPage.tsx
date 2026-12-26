import { useState } from 'react';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { KrikbuzzLogoMark, StadiumSilhouette } from './TeamCrest';
import { ThemeSwitcher, type BackgroundPreset } from './ThemeSwitcher';
import { useToast } from './ToastProvider';
import type { PublicUser } from '../types';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  onAuthSuccess: (user: PublicUser) => void;
  onBack: () => void;
  theme: {
    preset: BackgroundPreset;
    isDark: boolean;
    onSelect: (preset: BackgroundPreset) => void;
    onFlip: () => void;
  };
}

const HERO_IMG = '/src/assets/images/stadium_x_hero_1797845321826.jpg';

export function AuthPage({ initialMode, onAuthSuccess, onBack, theme }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { pushToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'signup'
          ? await api.signup({ fullName: fullName.trim(), email: email.trim(), password, confirmPassword })
          : await api.login({ email: email.trim(), password });
      setStoredToken(res.token);
      pushToast(
        'success',
        mode === 'signup' ? 'Welcome to Krikbuzz Live!' : 'Signed in successfully',
        `Logged in as ${res.user.fullName} (${res.user.role})`
      );
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (role: 'FAN' | 'ADMIN') => {
    setMode('login');
    setError(null);
    if (role === 'ADMIN') {
      setEmail('admin@krikbuzz.live');
      setPassword('Admin@123');
    } else {
      setEmail('rohan@krikbuzz.live');
      setPassword('Fan@123');
    }
  };

  return (
    <div className="min-h-screen kb-bg-app flex flex-col lg:grid lg:grid-cols-12 transition-colors duration-200">
      {/* Left Stadium X Atmosphere Showcase */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#080B18] flex-col justify-between p-12 border-r border-[var(--kb-border)]">
        <img
          src={HERO_IMG}
          alt="Futuristic international cricket stadium bowl at night"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080B18] via-[#080B18]/65 to-[#080B18]/50" />
        <div className="absolute top-16 left-12 w-72 h-72 rounded-full bg-[#C6FF3D]/14 blur-3xl animate-ambient-drift pointer-events-none" />
        <div className="absolute bottom-24 right-12 w-72 h-72 rounded-full bg-[#8B5CF6]/18 blur-3xl pointer-events-none" />
        <StadiumSilhouette className="absolute bottom-0 inset-x-0 w-full h-24 text-[#080B18]/90 pointer-events-none" />

        <div className="relative z-10">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2.5 font-display text-2xl font-bold text-[#F8FAFC]"
          >
            <KrikbuzzLogoMark className="w-7 h-7" />
            <span>
              Krikbuzz <span className="text-[#C6FF3D]">Live</span>
            </span>
          </button>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="text-xs font-semibold text-[#38BDF8]">Stadium X Access Pass</div>
          <h2 className="font-display text-4xl font-bold text-[#F8FAFC] leading-tight">
            Every ball, prediction, and fan debate under one roof.
          </h2>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            Sign in to enter the Prediction Arena, climb the Champions Leaderboard podium, join the moderated Fan Zone, and talk live strategy with Krik AI.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15 font-score">
            <div>
              <div className="text-2xl font-bold text-[#C6FF3D]">10 pts</div>
              <div className="text-xs font-sans text-[#94A3B8]">Exact call</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#38BDF8]">Live WS</div>
              <div className="text-xs font-sans text-[#94A3B8]">Sequence sync</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#8B5CF6]">Krik AI</div>
              <div className="text-xs font-sans text-[#94A3B8]">Grounded stats</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex-1 lg:col-span-6 flex flex-col">
        <header className="px-6 h-16 flex items-center justify-between gap-4 border-b border-[var(--kb-border)] lg:border-b-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-[var(--kb-muted)] hover:text-[var(--kb-text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <span className="lg:hidden inline-flex items-center gap-1.5 font-display text-xl font-bold text-[var(--kb-text)]">
              <KrikbuzzLogoMark className="w-5 h-5" />
              Krikbuzz <span className="text-[var(--kb-accent-text)]">Live</span>
            </span>
            <ThemeSwitcher
              preset={theme.preset}
              isDark={theme.isDark}
              onSelect={theme.onSelect}
              onFlip={theme.onFlip}
              compact
            />
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-5 py-10">
          <div className="w-full max-w-md space-y-6 animate-slide-fade">
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] tracking-tight">
                {mode === 'login' ? 'Sign in to Stadium X' : 'Create your fan pass'}
              </h1>
              <p className="text-sm text-[var(--kb-muted)]">
                {mode === 'login'
                  ? 'Access predictions, Fan Zone chat, and Krik AI.'
                  : 'Join Krikbuzz Live and compete on the Champions Leaderboard.'}
              </p>
            </div>

            <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-[#C6FF3D]/35 via-[#38BDF8]/20 to-[#8B5CF6]/35">
              <div className="rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 sm:p-7 space-y-6">
                <div className="grid grid-cols-2 p-1 bg-[var(--kb-surface)] rounded-xl border border-[var(--kb-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
                      mode === 'login'
                        ? 'bg-[#C6FF3D] text-[#080B18]'
                        : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
                      mode === 'signup'
                        ? 'bg-[#C6FF3D] text-[#080B18]'
                        : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FF7043]/12 border border-[#FF7043]/40 text-sm text-[#FF7043]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div className="space-y-1.5">
                      <label htmlFor="fullName" className="block text-xs font-medium text-[var(--kb-text-soft)]">
                        Full Name
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Arjun Verma"
                        className="w-full px-3.5 py-2.5 rounded-xl kb-input border placeholder-[#64748B] text-sm focus:outline-none focus:border-[#C6FF3D]"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="email" className="block text-xs font-medium text-[var(--kb-text-soft)]">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl kb-input border placeholder-[#64748B] text-sm focus:outline-none focus:border-[#C6FF3D]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="password" className="block text-xs font-medium text-[var(--kb-text-soft)]">
                      Password
                    </label>
                    <input
                      id="password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                      className="w-full px-3.5 py-2.5 rounded-xl kb-input border placeholder-[#64748B] text-sm focus:outline-none focus:border-[#C6FF3D]"
                    />
                  </div>

                  {mode === 'signup' && (
                    <div className="space-y-1.5">
                      <label htmlFor="confirmPassword" className="block text-xs font-medium text-[var(--kb-text-soft)]">
                        Confirm Password
                      </label>
                      <input
                        id="confirmPassword"
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full px-3.5 py-2.5 rounded-xl kb-input border placeholder-[#64748B] text-sm focus:outline-none focus:border-[#C6FF3D]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-[#C6FF3D] text-[#080B18] font-semibold text-sm hover:bg-[#d2ff61] transition-colors disabled:opacity-60 shadow-[0_0_20px_-6px_rgba(198,255,61,0.55)]"
                  >
                    {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>

                <div className="border-t border-[var(--kb-border)] pt-4 space-y-2.5">
                  <div className="text-xs text-[var(--kb-muted)]">Quick demo accounts</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => fillDemoAccount('FAN')}
                      className="px-3 py-2.5 rounded-xl bg-[var(--kb-surface)] hover:border-[#C6FF3D]/50 border border-[var(--kb-border)] text-left transition-colors"
                    >
                      <div className="text-xs font-semibold text-[var(--kb-text)]">Fan Pass</div>
                      <div className="text-[11px] text-[var(--kb-muted)] truncate">rohan@krikbuzz.live</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemoAccount('ADMIN')}
                      className="px-3 py-2.5 rounded-xl bg-[var(--kb-surface)] hover:border-[#38BDF8]/50 border border-[var(--kb-border)] text-left transition-colors"
                    >
                      <div className="text-xs font-semibold text-[var(--kb-sky-text)]">Admin Pass</div>
                      <div className="text-[11px] text-[var(--kb-muted)] truncate">admin@krikbuzz.live</div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
