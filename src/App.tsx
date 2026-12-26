import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Radio,
  Target,
  Trophy,
  MessageSquare,
  Sparkles,
  Shield,
  LogOut,
  Menu,
  X,
  LogIn,
  FileText,
  LayoutGrid,
  User,
  Users,
  UserRound,
  CalendarDays,
  BarChart3,
  Award,
  Search,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './lib/api';
import { useLiveMatch } from './hooks/useLiveMatch';
import { KrikbuzzLogoMark } from './components/TeamCrest';
import { ThemeSwitcher, useTheme } from './components/ThemeSwitcher';
import { ToastProvider } from './components/ToastProvider';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { DashboardView } from './components/DashboardView';
import { MatchCentreView } from './components/MatchCentreView';
import { MatchFactsView } from './components/MatchFactsView';
import { LiveMatchesView } from './components/LiveMatchesView';
import { ProfileView } from './components/ProfileView';
import {
  MatchScheduleView,
  PlayersExplorerView,
  TeamsExplorerView,
} from './components/CricketExplorerViews';
import { PredictionsPanel } from './components/PredictionsPanel';
import { LeaderboardView } from './components/LeaderboardView';
import { FanChatPanel } from './components/FanChatPanel';
import { AskMatchPanel } from './components/AskMatchPanel';
import { AdminView } from './components/AdminView';
import { AnalyticsView } from './components/AnalyticsView';
import { PlayerCentreView } from './components/PlayerCentreView';
import { FanHubView } from './components/FanHubView';
import { NotificationBell } from './components/NotificationBell';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import type { AppView, PublicUser } from './types';

function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card rounded-2xl p-6 space-y-5">
        <div className="h-4 w-48 rounded bg-slate-500/20" />
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-slate-500/20" />
          <div className="space-y-2.5 flex-1">
            <div className="h-12 w-44 rounded bg-slate-500/20" />
            <div className="h-4 w-64 rounded bg-slate-500/20" />
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="w-9 h-9 rounded-lg bg-slate-500/20" />
          ))}
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface-card rounded-2xl h-28 bg-slate-500/10" />
        ))}
      </div>
    </div>
  );
}

function AppShell() {
  const [view, setView] = useState<AppView>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [user, setUser] = useState<PublicUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { preset, setPreset, isDark, flipMode } = useTheme();

  const {
    snapshot,
    deliveries,
    leaderboard,
    chatMessages,
    lastReactionUpdate,
    lastHighlight,
    lastNotification,
    connectionState,
    loading,
    error,
    refreshLeaderboard,
    refreshSnapshot,
  } = useLiveMatch('demo');

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    api
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setStoredToken(null);
      });
  }, []);

  const navigate = (nextView: AppView, mode?: 'login' | 'signup') => {
    if (mode) setAuthMode(mode);
    if (nextView === 'admin' && user?.role !== 'ADMIN') {
      setView(user ? 'dashboard' : 'auth');
      setAuthMode('login');
      return;
    }
    if ((nextView === 'dashboard' || nextView === 'profile') && !user) {
      setAuthMode('login');
      setView('auth');
      return;
    }
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = (authedUser: PublicUser) => {
    setUser(authedUser);
    setView(authedUser.role === 'ADMIN' ? 'admin' : 'dashboard');
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setView('landing');
    setMobileMenuOpen(false);
  };

  if (view === 'landing') {
    return (
      <LandingPage
        snapshot={snapshot}
        leaderboard={leaderboard}
        connectionState={connectionState}
        user={user}
        onNavigate={navigate}
        theme={{ preset, isDark, onSelect: setPreset, onFlip: flipMode }}
      />
    );
  }

  if (view === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        onAuthSuccess={handleAuthSuccess}
        onBack={() => navigate('landing')}
        theme={{ preset, isDark, onSelect: setPreset, onFlip: flipMode }}
      />
    );
  }

  type NavItem = { id: AppView; label: string; icon: React.ReactNode; show: boolean };
  type NavSection = { title?: string; items: NavItem[] };

  const navSections: NavSection[] = [
    {
      items: [
        { id: 'dashboard', label: 'Command Centre', icon: <LayoutDashboard className="w-4 h-4 shrink-0" />, show: Boolean(user) },
        { id: 'matches', label: 'Live Matches', icon: <LayoutGrid className="w-4 h-4 shrink-0" />, show: true },
        { id: 'match', label: 'Match Centre', icon: <Radio className="w-4 h-4 shrink-0" />, show: true },
        { id: 'analytics', label: 'Match Analytics', icon: <BarChart3 className="w-4 h-4 shrink-0" />, show: true },
        { id: 'player-centre', label: 'Player Centre', icon: <UserRound className="w-4 h-4 shrink-0" />, show: true },
        { id: 'facts', label: 'AUS vs NZ Facts', icon: <FileText className="w-4 h-4 shrink-0" />, show: true },
      ],
    },
    {
      title: 'CRICKET EXPLORER',
      items: [
        { id: 'teams', label: 'Teams', icon: <Users className="w-4 h-4 shrink-0" />, show: true },
        { id: 'players', label: 'Players', icon: <UserRound className="w-4 h-4 shrink-0" />, show: true },
        { id: 'schedule', label: 'Match Schedule', icon: <CalendarDays className="w-4 h-4 shrink-0" />, show: true },
      ],
    },
    {
      title: 'FAN EXPERIENCE',
      items: [
        { id: 'predictions', label: 'Predictions', icon: <Target className="w-4 h-4 shrink-0" />, show: true },
        { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4 shrink-0" />, show: true },
        { id: 'fanhub', label: 'Quiz & Badges', icon: <Award className="w-4 h-4 shrink-0" />, show: true },
        { id: 'chat', label: 'Fan Zone', icon: <MessageSquare className="w-4 h-4 shrink-0" />, show: true },
        { id: 'ask', label: 'Krik AI', icon: <Sparkles className="w-4 h-4 shrink-0" />, show: true },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { id: 'admin', label: 'Admin Console', icon: <Shield className="w-4 h-4 shrink-0" />, show: user?.role === 'ADMIN' },
      ],
    },
  ];

  const visibleSections = navSections
    .map((sec) => ({ ...sec, items: sec.items.filter((i) => i.show) }))
    .filter((sec) => sec.items.length > 0);

  const allVisibleItems = visibleSections.flatMap((s) => s.items);
  const activePageLabel =
    view === 'profile'
      ? 'Profile'
      : allVisibleItems.find((n) => n.id === view)?.label || 'Krikbuzz Live';

  const renderSidebarContent = () => (
    <>
      <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleSections.map((section, idx) => (
          <div key={section.title || `group-${idx}`} className="space-y-1">
            {section.title && (
              <div className="px-3 pb-1.5 text-[10px] font-bold tracking-[0.14em] uppercase text-[var(--kb-muted)]/80">
                {section.title}
              </div>
            )}
            {section.items.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all border-l-2 ${
                    active
                      ? 'border-[#C6FF3D] bg-[#C6FF3D]/14 text-[var(--kb-accent-text)] font-semibold'
                      : 'border-transparent text-[var(--kb-muted)] hover:text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)] font-medium'
                  }`}
                >
                  {item.icon}
                  <span className="truncate text-left">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Profile & Auth Section */}
      <div className="p-3.5 border-t border-[var(--kb-border)] bg-[var(--kb-surface)] space-y-2.5 shrink-0">
        {user ? (
          <>
            <button
              onClick={() => navigate('profile')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-all border-l-2 ${
                view === 'profile'
                  ? 'border-[#C6FF3D] bg-[#C6FF3D]/14 text-[var(--kb-accent-text)]'
                  : 'border-transparent hover:bg-[var(--kb-card-hover)] text-[var(--kb-text)]'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-[#C6FF3D]/15 border border-[#C6FF3D]/35 flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-[var(--kb-accent-text)]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate">{user.fullName}</div>
                <div className="text-[11px] text-[var(--kb-muted)] truncate">Profile · {user.role}</div>
              </div>
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--kb-card)] border border-[var(--kb-border)] hover:bg-[var(--kb-card-hover)] text-xs font-medium text-[var(--kb-text-soft)] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </>
        ) : (
          <button
            onClick={() => navigate('auth', 'login')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold hover:bg-[#d2ff61] transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Sign In / Join
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen kb-bg-app flex transition-colors duration-200">
      {/* Desktop & Tablet Fixed Scrollable Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[var(--kb-surface)]/95 backdrop-blur-xl border-r border-[var(--kb-border)] sticky top-0 h-screen transition-colors duration-200">
        <div className="h-16 px-5 flex items-center border-b border-[var(--kb-border)] shrink-0">
          <button
            onClick={() => navigate('landing')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[var(--kb-text)]"
          >
            <KrikbuzzLogoMark className="w-6 h-6 shrink-0" />
            <span>
              Krikbuzz <span className="text-[var(--kb-accent-text)]">Live</span>
            </span>
          </button>
        </div>
        {renderSidebarContent()}
      </aside>

      {/* Mobile & Tablet Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[var(--kb-surface)] border-r border-[var(--kb-border)] flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--kb-border)] shrink-0">
              <button
                onClick={() => navigate('landing')}
                className="inline-flex items-center gap-2 font-display text-xl font-bold text-[var(--kb-text)]"
              >
                <KrikbuzzLogoMark className="w-5 h-5" />
                <span>
                  Krikbuzz <span className="text-[var(--kb-accent-text)]">Live</span>
                </span>
              </button>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[var(--kb-muted)] hover:text-[var(--kb-text)]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 kb-header backdrop-blur-xl border-b border-[var(--kb-border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[var(--kb-muted)] hover:text-[var(--kb-text)]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-[var(--kb-text)] truncate">
              {activePageLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-xs">
            {snapshot && (
              <button
                onClick={() => navigate('match')}
                className="hidden sm:inline-flex items-center gap-2 font-score text-sm text-[var(--kb-text-soft)] hover:text-[var(--kb-text)] transition-colors whitespace-nowrap"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    connectionState === 'live'
                      ? 'bg-[#C6FF3D] animate-live-dot glow-lime'
                      : connectionState === 'reconnecting'
                      ? 'bg-[#FF7043]'
                      : 'bg-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {snapshot.battingTeamCode}{' '}
                  <strong className="text-[var(--kb-text)]">
                    {snapshot.score}/{snapshot.wickets}
                  </strong>{' '}
                  ({snapshot.overs})
                </span>
              </button>
            )}
            <span className="sm:hidden inline-flex items-center gap-1.5 text-[var(--kb-muted)]">
              <span
                className={`w-2 h-2 rounded-full ${
                  connectionState === 'live'
                    ? 'bg-[#C6FF3D] animate-live-dot glow-lime'
                    : connectionState === 'reconnecting'
                    ? 'bg-[#FF7043]'
                    : 'bg-slate-500'
                }`}
                aria-hidden="true"
              />
            </span>
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] hover:bg-[var(--kb-card-hover)] text-[var(--kb-text-soft)] transition-colors"
              aria-label="Global Search"
              title="Search matches, teams, players"
            >
              <Search className="w-4 h-4" />
            </button>
            <NotificationBell
              user={user}
              lastNotification={lastNotification}
              onRequireAuth={() => navigate('auth', 'login')}
            />
            <ThemeSwitcher
              preset={preset}
              isDark={isDark}
              onSelect={setPreset}
              onFlip={flipMode}
              compact
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading && !snapshot ? (
            <LoadingSkeleton />
          ) : error && !snapshot ? (
            <div className="surface-card rounded-2xl p-12 text-center space-y-4">
              <p className="text-sm text-[#FF7043] font-medium">{error}</p>
              <button
                onClick={() => void refreshSnapshot()}
                className="px-5 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold"
              >
                Retry Connection
              </button>
            </div>
          ) : snapshot ? (
            <>
              {view === 'dashboard' && user && (
                <DashboardView
                  user={user}
                  snapshot={snapshot}
                  deliveries={deliveries}
                  leaderboard={leaderboard}
                  onNavigate={navigate}
                />
              )}

              {view === 'match' && (
                <MatchCentreView
                  snapshot={snapshot}
                  deliveries={deliveries}
                  chatMessages={chatMessages}
                  user={user}
                  lastReactionUpdate={lastReactionUpdate}
                  onRequireAuth={() => navigate('auth', 'login')}
                  onLeaderboardRefresh={() => void refreshLeaderboard()}
                />
              )}

              {view === 'analytics' && (
                <AnalyticsView snapshot={snapshot} lastHighlight={lastHighlight} />
              )}

              {view === 'player-centre' && (
                <PlayerCentreView snapshot={snapshot} />
              )}

              {view === 'fanhub' && (
                <FanHubView user={user} onRequireAuth={() => navigate('auth', 'login')} />
              )}

              {view === 'matches' && <LiveMatchesView onOpenView={navigate} />}

              {view === 'facts' && <MatchFactsView />}

              {view === 'teams' && <TeamsExplorerView onNavigate={navigate} />}
              {view === 'players' && <PlayersExplorerView />}
              {view === 'schedule' && <MatchScheduleView onNavigate={navigate} />}

              {view === 'predictions' && (
                <PredictionsPanel
                  snapshot={snapshot}
                  user={user}
                  onRequireAuth={() => navigate('auth', 'login')}
                  onPredicted={() => void refreshLeaderboard()}
                />
              )}

              {view === 'leaderboard' && (
                <LeaderboardView leaderboard={leaderboard} user={user} />
              )}

              {view === 'chat' && (
                <FanChatPanel
                  matchId={snapshot.matchId}
                  messages={chatMessages}
                  user={user}
                  onRequireAuth={() => navigate('auth', 'login')}
                />
              )}

              {view === 'ask' && (
                <AskMatchPanel
                  matchId={snapshot.matchId}
                  snapshot={snapshot}
                  user={user}
                  onRequireAuth={() => navigate('auth', 'login')}
                />
              )}

              {view === 'profile' && user && (
                <ProfileView user={user} leaderboard={leaderboard} onNavigate={navigate} />
              )}

              {view === 'admin' && user?.role === 'ADMIN' && (
                <AdminView onSnapshotChange={refreshSnapshot} />
              )}
            </>
          ) : null}
        </main>
      </div>
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
