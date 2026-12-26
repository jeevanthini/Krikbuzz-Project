import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Radio,
  MessageSquare,
  Trophy,
  Sparkles,
  ShieldCheck,
  Zap,
  Target,
  BarChart3,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { AUS_VS_NZ_2ND_TEST } from '../data/featuredMatchFacts';
import { BallOutcomeChip, KrikbuzzLogoMark, StadiumSilhouette, TeamCrest } from './TeamCrest';
import { ThemeSwitcher, type BackgroundPreset } from './ThemeSwitcher';
import type { AppView, LeaderboardEntry, MatchStateSnapshot, PublicUser } from '../types';
import type { ConnectionState } from '../hooks/useLiveMatch';

interface LandingPageProps {
  snapshot: MatchStateSnapshot | null;
  leaderboard: LeaderboardEntry[];
  connectionState: ConnectionState;
  user: PublicUser | null;
  onNavigate: (view: AppView, authMode?: 'login' | 'signup') => void;
  theme: {
    preset: BackgroundPreset;
    isDark: boolean;
    onSelect: (preset: BackgroundPreset) => void;
    onFlip: () => void;
  };
}

const HERO_IMG = '/src/assets/images/stadium_x_hero_1797845321826.jpg';
const AI_IMG = '/src/assets/images/krik_ai_analytics_1797845320282.jpg';
const PITCH_IMG = '/src/assets/images/feature_match_pitch_1797838758619.jpg';
const CROWD_IMG = '/src/assets/images/feature_crowd_energy_1797838759314.jpg';

export function LandingPage({
  snapshot,
  leaderboard,
  connectionState,
  user,
  onNavigate,
  theme,
}: LandingPageProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const recentLabels = snapshot?.recentBalls.slice(0, 6).reverse().map((b) => b.label) ?? [];

  return (
    <div className="min-h-screen kb-bg-app transition-colors duration-200 overflow-x-hidden">
      {/* Transparent-to-Frosted Broadcast Header */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-200 ${
          scrolled
            ? 'kb-header backdrop-blur-xl border-b border-[var(--kb-border)] shadow-lg shadow-black/25'
            : 'bg-gradient-to-b from-[#080B18]/85 via-[#080B18]/40 to-transparent border-b border-white/5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            onClick={() => onNavigate('landing')}
            className={`inline-flex items-center gap-2.5 font-display text-xl sm:text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 ${
              scrolled ? 'text-[var(--kb-text)]' : 'text-[#F8FAFC]'
            }`}
          >
            <KrikbuzzLogoMark className="w-6 h-6 shrink-0" />
            <span>
              Krikbuzz <span className={scrolled ? 'text-[var(--kb-accent-text)]' : 'text-[#C6FF3D]'}>Live</span>
            </span>
          </button>

          <nav
            className={`hidden md:flex items-center gap-7 text-sm font-medium ${
              scrolled ? 'text-[var(--kb-muted)]' : 'text-[#CBD5E1]'
            }`}
          >
            <button
              onClick={() => onNavigate('match')}
              className="hover:text-[#C6FF3D] transition-colors whitespace-nowrap shrink-0"
            >
              Match Centre
            </button>
            <button
              onClick={() => onNavigate('matches')}
              className="hover:text-[#C6FF3D] transition-colors whitespace-nowrap shrink-0"
            >
              Live Matches
            </button>
            <a href="#features" className="hover:text-[#C6FF3D] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#krik-ai" className="hover:text-[#C6FF3D] transition-colors whitespace-nowrap shrink-0">
              Krik AI
            </a>
            <button
              onClick={() => onNavigate('facts')}
              className="hover:text-[#C6FF3D] transition-colors whitespace-nowrap shrink-0"
            >
              Match Facts
            </button>
            <button
              onClick={() => onNavigate('leaderboard')}
              className="hover:text-[#C6FF3D] transition-colors whitespace-nowrap shrink-0"
            >
              Leaderboard
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSwitcher
              preset={theme.preset}
              isDark={theme.isDark}
              onSelect={theme.onSelect}
              onFlip={theme.onFlip}
              compact
            />
            <button
              onClick={() => onNavigate(user ? 'dashboard' : 'auth', 'signup')}
              className="px-4 py-2 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold hover:bg-[#d2ff61] transition-all whitespace-nowrap shrink-0 shadow-[0_0_22px_-6px_rgba(198,255,61,0.65)]"
            >
              {user ? 'Dashboard' : 'Join Now'}
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`md:hidden p-2 rounded-lg transition-colors ${
                scrolled ? 'text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)]' : 'text-[#F8FAFC] hover:bg-white/10'
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation Bar */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[var(--kb-border)] bg-[#080B18]/95 backdrop-blur-xl px-6 py-4 flex flex-col gap-1 text-sm font-medium text-[#CBD5E1]">
            <button
              onClick={() => { setMobileMenuOpen(false); onNavigate('match'); }}
              className="text-left py-2.5 hover:text-[#C6FF3D] transition-colors"
            >
              Match Centre
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onNavigate('matches'); }}
              className="text-left py-2.5 hover:text-[#C6FF3D] transition-colors"
            >
              Live Matches
            </button>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 hover:text-[#C6FF3D] transition-colors"
            >
              Features
            </a>
            <a
              href="#krik-ai"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 hover:text-[#C6FF3D] transition-colors"
            >
              Krik AI
            </a>
            <button
              onClick={() => { setMobileMenuOpen(false); onNavigate('facts'); }}
              className="text-left py-2.5 hover:text-[#C6FF3D] transition-colors"
            >
              Match Facts
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onNavigate('leaderboard'); }}
              className="text-left py-2.5 hover:text-[#C6FF3D] transition-colors"
            >
              Leaderboard
            </button>
          </nav>
        )}
      </header>

      {/* Full-Screen Cinematic Stadium X Hero */}
      <section className="relative min-h-[92vh] lg:min-h-[96vh] flex items-center overflow-hidden bg-[#080B18] border-b border-[var(--kb-border)]">
        {/* Background Stadium Bowl & Animated Floodlights */}
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt="Futuristic international cricket stadium illuminated by floodlights at night"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-60 scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B18] via-[#080B18]/55 to-[#080B18]/65" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080B18]/92 via-[#080B18]/55 to-[#080B18]/35" />
          {/* Restrained ambient floodlight glow */}
          <div className="absolute -top-28 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#C6FF3D]/14 blur-3xl animate-ambient-drift pointer-events-none" />
          <div className="absolute top-16 right-8 w-96 h-96 rounded-full bg-[#38BDF8]/16 blur-3xl animate-ambient-drift pointer-events-none" style={{ animationDelay: '3s' }} />
          <div className="absolute bottom-0 right-1/3 w-80 h-80 rounded-full bg-[#8B5CF6]/14 blur-3xl pointer-events-none" />
        </div>

        <StadiumSilhouette className="absolute bottom-0 inset-x-0 w-full h-24 text-[#080B18]/85 pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-28 pb-20 lg:pt-32 lg:pb-24 w-full">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#E2E8F0]">
                {connectionState === 'live' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C6FF3D] animate-live-dot glow-lime" aria-hidden="true" />
                )}
                <span className="text-[#C6FF3D] font-semibold">
                  {connectionState === 'live' ? 'Match Live Now' : 'Connecting Live Feed'}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-[#38BDF8] font-medium">Stadium X Experience</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>{snapshot?.format || 'T20 International'}</span>
              </div>

              <h1
                className="font-display font-bold text-[#F8FAFC] leading-[0.98] tracking-tight"
                style={{ fontSize: 'clamp(2.8rem, 6vw, 5.1rem)', textWrap: 'balance' }}
              >
                CRICKET{' '}
                <span className="bg-gradient-to-r from-[#C6FF3D] via-[#38BDF8] to-[#8B5CF6] bg-clip-text text-transparent">
                  NEVER
                </span>{' '}
                STOPS.
              </h1>

              <p className="text-lg sm:text-xl text-[#CBD5E1] font-medium max-w-xl leading-relaxed">
                Every Ball. Every Moment. Every Fan.
              </p>
              <p className="text-sm sm:text-base text-[#94A3B8] max-w-lg leading-relaxed">
                Follow live international scores with sequence-safe WebSocket streaming, lock in over predictions, rally in the moderated Fan Zone, and query Krik AI for grounded match insights.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-3">
                <button
                  onClick={() => onNavigate('match')}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#C6FF3D] text-[#080B18] font-semibold text-sm hover:bg-[#d2ff61] transition-all shadow-[0_0_30px_-6px_rgba(198,255,61,0.7)] whitespace-nowrap"
                >
                  Explore Live Match
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate(user ? 'dashboard' : 'auth', 'signup')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#151E32]/85 backdrop-blur-md text-[#F8FAFC] border border-slate-400/25 font-semibold text-sm hover:border-[#38BDF8]/65 hover:bg-[#1b2640] transition-all whitespace-nowrap"
                >
                  {user ? 'Open Dashboard' : 'Join the Community'}
                </button>
              </div>
            </div>

            {/* Hero Right: Compact Live Scoreboard Preview */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-[#C6FF3D]/55 via-[#38BDF8]/35 to-[#8B5CF6]/50 shadow-2xl shadow-black/70">
                <div className="rounded-[15px] bg-[#101729]/90 backdrop-blur-xl p-6 space-y-5 seam-pattern">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span>{snapshot?.title || 'Live International Fixture'}</span>
                    <span className="inline-flex items-center gap-1.5 text-[#C6FF3D] font-semibold">
                      <Radio className="w-3.5 h-3.5 animate-live-dot" />
                      {snapshot?.status === 'LIVE' ? 'Live' : snapshot?.status || 'Connecting'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-1">
                    <div className="flex items-center gap-3.5">
                      <TeamCrest code={snapshot?.battingTeamCode || 'IND'} size="lg" />
                      <div>
                        <div className="text-xs text-[#94A3B8] font-medium">{snapshot?.battingTeam || 'India'}</div>
                        <div
                          key={snapshot?.lastSeq}
                          className="font-score text-5xl sm:text-6xl font-bold leading-none text-[#F8FAFC] tabular-nums animate-score-bump"
                        >
                          {snapshot ? `${snapshot.score}/${snapshot.wickets}` : '—/—'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-score space-y-0.5">
                      <div className="text-xs font-sans text-[#94A3B8]">Overs</div>
                      <div className="text-2xl font-bold text-[#F8FAFC] leading-none">{snapshot?.overs ?? '0.0'}</div>
                      <div className="text-xs font-bold text-[#38BDF8]">CRR {snapshot?.runRate.toFixed(2) ?? '0.00'}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap border-t border-white/10 pt-4">
                    <span className="text-xs text-[#94A3B8] mr-1">Last balls</span>
                    {recentLabels.length > 0 ? (
                      recentLabels.map((lbl, i) => <BallOutcomeChip key={i} label={lbl} size="md" />)
                    ) : (
                      <span className="text-xs text-[#94A3B8]">Awaiting live delivery...</span>
                    )}
                  </div>

                  {snapshot?.recentBalls[0] && (
                    <p className="text-sm text-[#CBD5E1] leading-relaxed border-t border-white/10 pt-4">
                      <span className="font-score text-[#C6FF3D] font-bold mr-2">{snapshot.recentBalls[0].overDisplay}</span>
                      {snapshot.recentBalls[0].commentary}
                    </p>
                  )}

                  <button
                    onClick={() => onNavigate('match')}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#C6FF3D]/18 via-[#38BDF8]/18 to-[#8B5CF6]/18 hover:from-[#C6FF3D]/28 hover:to-[#38BDF8]/28 border border-[#C6FF3D]/40 text-sm font-semibold text-[#F8FAFC] transition-all"
                  >
                    Enter Live Match Centre
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Live Match Strip */}
      <section id="featured" className="relative border-b border-[var(--kb-border)] bg-[var(--kb-surface)]/80">
        <div className="max-w-7xl mx-auto px-6 py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--kb-sky-text)]">Featured Match</div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)]">
                {snapshot?.teamA || 'India'} vs {snapshot?.teamB || 'Australia'}
              </h2>
              <p className="text-sm text-[var(--kb-muted)]">
                {snapshot?.venue || 'Wankhede Stadium, Mumbai'} · {snapshot?.format || 'T20 International'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('predictions')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--kb-accent-text)] hover:underline self-start sm:self-auto"
            >
              Open Prediction Arena
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-5 space-y-1">
              <div className="text-xs text-[var(--kb-muted)]">Live Score</div>
              <div className="font-score text-4xl font-bold text-[var(--kb-text)] tabular-nums leading-none">
                {snapshot ? `${snapshot.score}/${snapshot.wickets}` : '—/—'}
              </div>
              <div className="text-xs text-[var(--kb-accent-text)] font-score pt-1">
                {snapshot?.battingTeamCode || 'IND'} · {snapshot?.overs ?? '0.0'} ov
              </div>
            </div>
            <div className="surface-card rounded-2xl p-5 space-y-1">
              <div className="text-xs text-[var(--kb-muted)]">Current Run Rate</div>
              <div className="font-score text-4xl font-bold text-[var(--kb-sky-text)] tabular-nums leading-none">
                {snapshot?.runRate.toFixed(2) ?? '0.00'}
              </div>
              <div className="text-xs text-[var(--kb-muted)] pt-1">
                {snapshot?.target ? `Target ${snapshot.target}` : `Max ${snapshot?.maxOvers ?? 20} overs`}
              </div>
            </div>
            <div className="surface-card rounded-2xl p-5 space-y-1">
              <div className="text-xs text-[var(--kb-muted)]">Current Partnership</div>
              <div className="font-score text-4xl font-bold text-[var(--kb-orange-text)] tabular-nums leading-none">
                {snapshot?.currentPartnership.runs ?? 0}
              </div>
              <div className="text-xs text-[var(--kb-muted)] pt-1">
                {snapshot?.currentPartnership.balls ?? 0} balls at the crease
              </div>
            </div>
            <div className="surface-card rounded-2xl p-5 space-y-1">
              <div className="text-xs text-[var(--kb-muted)]">Top Predictor</div>
              <div className="font-display text-2xl font-bold text-[var(--kb-text)] truncate pt-1">
                {leaderboard[0]?.fullName ?? 'Open Race'}
              </div>
              <div className="text-xs text-[var(--kb-accent-text)] font-score pt-1">
                {leaderboard[0] ? `${leaderboard[0].totalPoints} pts` : 'Predict to claim #1'}
              </div>
            </div>
          </div>

          {/* Verified Cricbuzz Match Facts Card: AUS vs NZ 2nd Test */}
          <div className="relative rounded-2xl p-[1px] bg-gradient-to-r from-[#C6FF3D]/35 via-[#38BDF8]/30 to-[#8B5CF6]/35">
            <div className="rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--kb-muted)]">
                  <span className="text-[var(--kb-accent-text)] font-semibold">Recent Result · Test Match</span>
                  <span aria-hidden="true">·</span>
                  <span>{AUS_VS_NZ_2ND_TEST.venue}</span>
                  <span aria-hidden="true">·</span>
                  <span>{AUS_VS_NZ_2ND_TEST.dates}</span>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center gap-2.5">
                    <TeamCrest code="NZ" size="sm" />
                    <span className="font-score text-xl font-bold text-[var(--kb-text)]">384 &amp; 329/8 d</span>
                  </div>
                  <span className="text-xs text-[var(--kb-muted)]">vs</span>
                  <div className="inline-flex items-center gap-2.5">
                    <TeamCrest code="AUS" size="sm" />
                    <span className="font-score text-xl font-bold text-[var(--kb-text-soft)]">363 &amp; 273</span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--kb-text-soft)]">
                  <strong className="text-[var(--kb-accent-text)]">{AUS_VS_NZ_2ND_TEST.result}</strong> · Player of the Match:{' '}
                  <strong>{AUS_VS_NZ_2ND_TEST.playerOfMatch}</strong> · {AUS_VS_NZ_2ND_TEST.seriesStatus}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => onNavigate('facts')}
                  className="px-4 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-xs font-semibold hover:bg-[#d2ff61] transition-colors whitespace-nowrap"
                >
                  View Full Match Facts
                </button>
                <a
                  href={AUS_VS_NZ_2ND_TEST.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] hover:border-[#38BDF8]/55 text-xs font-medium text-[var(--kb-text)] transition-colors whitespace-nowrap"
                >
                  Cricbuzz Source
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Application Features Bento */}
      <section id="features" className="relative pitch-pattern">
        <div className="max-w-7xl mx-auto px-6 py-20 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold text-[var(--kb-accent-text)]">Broadcast Architecture</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] leading-tight">
              Built for the speed of modern cricket
            </h2>
            <p className="text-[var(--kb-muted)] text-base leading-relaxed">
              Every surface works together in real time—live scoreboards, sequence-safe delivery replay, over predictions, Champions Leaderboard, and a moderated Fan Zone.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 surface-card surface-card-interactive rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#101729] relative">
                <img
                  src={PITCH_IMG}
                  alt="Leather cricket ball beside wooden stumps under night floodlights"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080B18]/80 via-transparent to-transparent" />
              </div>
              <div className="p-7 space-y-3 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--kb-accent-text)]">
                  <Zap className="w-3.5 h-3.5" />
                  <span>01. Real-Time Engine</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[var(--kb-text)] leading-snug">
                  Sequence-safe scores with instant replay
                </h3>
                <p className="text-sm text-[var(--kb-muted)] leading-relaxed">
                  Deliveries persist with strictly ordered sequence numbers and push live over native WebSockets. Reconnect mid-over and replay missed deliveries automatically without gaps.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 surface-card surface-card-interactive rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#101729] relative">
                <img
                  src={CROWD_IMG}
                  alt="Packed cricket crowd celebrating inside a floodlit stadium"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080B18]/75 via-transparent to-transparent" />
              </div>
              <div className="p-7 space-y-3 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--kb-orange-text)]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>02. Fan Zone</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[var(--kb-text)] leading-snug">
                  Moderated stadium energy
                </h3>
                <p className="text-sm text-[var(--kb-muted)] leading-relaxed">
                  Talk tactics live with avatars, timestamps, 5-messages-per-10-seconds rate protection, and automated AI moderation keeping the room welcoming.
                </p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <button
              onClick={() => onNavigate('predictions')}
              className="surface-card surface-card-interactive rounded-2xl p-6 text-left space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FF7043]/15 border border-[#FF7043]/35 flex items-center justify-center">
                <Target className="w-5 h-5 text-[var(--kb-orange-text)]" />
              </div>
              <h3 className="font-display font-bold text-[var(--kb-text)] text-lg">03. Prediction Arena</h3>
              <p className="text-sm text-[var(--kb-muted)] leading-relaxed">
                Pick 0–5, 6–10, or 11+ runs before ball one. Earn 10 points for an exact call or 3 points for an adjacent bucket.
              </p>
            </button>

            <button
              onClick={() => onNavigate('leaderboard')}
              className="surface-card surface-card-interactive rounded-2xl p-6 text-left space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/35 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-[#FACC15]" />
              </div>
              <h3 className="font-display font-bold text-[var(--kb-text)] text-lg">04. Champions Leaderboard</h3>
              <p className="text-sm text-[var(--kb-muted)] leading-relaxed">
                Climb the gold, silver, and bronze podium as live overs close and points update automatically across all viewers.
              </p>
            </button>

            <button
              onClick={() => onNavigate('match')}
              className="surface-card surface-card-interactive rounded-2xl p-6 text-left space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-[var(--kb-sky-text)]" />
              </div>
              <h3 className="font-display font-bold text-[var(--kb-text)] text-lg">05. Broadcast Analytics</h3>
              <p className="text-sm text-[var(--kb-muted)] leading-relaxed">
                Interactive Manhattan graphs, full batting and bowling scorecards, boundary mix bars, and fall of wickets in real time.
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* Dedicated Krik AI – AI-Powered Cricket Experience Section */}
      <section id="krik-ai" className="border-t border-[var(--kb-border)] bg-[var(--kb-surface)]/85 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--kb-purple-text)]">
              <Sparkles className="w-4 h-4" />
              <span>AI-Powered Cricket Intelligence</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[var(--kb-text)] leading-[1.06]">
              Meet <span className="bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] bg-clip-text text-transparent">Krik AI</span>. Your live match analyst.
            </h2>
            <p className="text-base text-[var(--kb-muted)] leading-relaxed max-w-xl">
              Ask about current scorers, bowling figures, fall of wickets, or last-over momentum. Every answer is grounded strictly in live database records—never fabricated statistics.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="surface-card rounded-xl p-4 space-y-1">
                <div className="text-sm font-semibold text-[var(--kb-text)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--kb-accent-text)]" />
                  Database-grounded
                </div>
                <p className="text-xs text-[var(--kb-muted)]">Verifies every figure directly against the live snapshot.</p>
              </div>
              <div className="surface-card rounded-xl p-4 space-y-1">
                <div className="text-sm font-semibold text-[var(--kb-text)] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--kb-purple-text)]" />
                  Async AI Commentary
                </div>
                <p className="text-xs text-[var(--kb-muted)]">Enriches deliveries seamlessly without blocking live scores.</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('ask')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white font-semibold text-sm hover:opacity-95 transition-opacity glow-purple"
            >
              Launch Krik AI
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-[#8B5CF6]/55 via-[#38BDF8]/40 to-[#C6FF3D]/35 shadow-2xl shadow-black/50">
              <div className="rounded-[15px] overflow-hidden bg-[#080B18]">
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={AI_IMG}
                    alt="Luminous parabolic cricket ball trajectory arc above stumps in a futuristic broadcast studio"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#CBD5E1]">
                  <span className="font-medium">Try asking: &ldquo;Who is the top scorer?&rdquo;</span>
                  <span className="font-score text-[#C6FF3D] font-bold">
                    {snapshot ? `Synced at ${snapshot.score}/${snapshot.wickets}` : 'Live sync ready'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Footer */}
      <footer className="border-t border-[var(--kb-border)] kb-bg-app">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-display text-2xl font-bold text-[var(--kb-text)]">
              <KrikbuzzLogoMark className="w-5 h-5" />
              <span>
                Krikbuzz <span className="text-[var(--kb-accent-text)]">Live</span>
              </span>
            </div>
            <p className="text-xs text-[var(--kb-muted)]">
              Stadium X real-time cricket match centre with live WebSockets, over predictions, moderated fan chat, and Krik AI.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--kb-muted)]">
            <button onClick={() => onNavigate('matches')} className="hover:text-[var(--kb-text)] transition-colors">
              Live Matches
            </button>
            <button onClick={() => onNavigate('match')} className="hover:text-[var(--kb-text)] transition-colors">
              Match Centre
            </button>
            <button onClick={() => onNavigate('predictions')} className="hover:text-[var(--kb-text)] transition-colors">
              Prediction Arena
            </button>
            <button onClick={() => onNavigate('leaderboard')} className="hover:text-[var(--kb-text)] transition-colors">
              Leaderboard
            </button>
            <button onClick={() => onNavigate('ask')} className="hover:text-[var(--kb-text)] transition-colors">
              Krik AI
            </button>
            <span>© 2026 Krikbuzz Live</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
