import { useEffect, useState } from 'react';
import { ArrowRight, Trophy, MessageSquare, Sparkles, Target, Radio, Activity, CalendarClock, Award, Heart, BarChart3, UserRound } from 'lucide-react';
import { api } from '../lib/api';
import { BallOutcomeChip, StadiumSilhouette, TeamCrest, UserAvatar } from './TeamCrest';
import { useToast } from './ToastProvider';
import type {
  AppView,
  DeliveryEvent,
  LeaderboardEntry,
  MatchStateSnapshot,
  PublicUser,
  UserDashboardResponse,
} from '../types';

interface DashboardViewProps {
  user: PublicUser;
  snapshot: MatchStateSnapshot;
  deliveries: DeliveryEvent[];
  leaderboard: LeaderboardEntry[];
  onNavigate: (view: AppView) => void;
}

const STADIUM_BG = '/src/assets/images/stadium_x_hero_1797845321826.jpg';

export function DashboardView({
  user,
  snapshot,
  deliveries,
  leaderboard,
  onNavigate,
}: DashboardViewProps) {
  const [personal, setPersonal] = useState<UserDashboardResponse | null>(null);
  const [favTeams, setFavTeams] = useState<string[]>(['IND']);
  const [favPlayersInput, setFavPlayersInput] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const { pushToast } = useToast();

  useEffect(() => {
    api
      .getUserDashboard()
      .then((res) => {
        setPersonal(res);
        setFavTeams(res.preferences.favoriteTeams || ['IND']);
        setFavPlayersInput((res.preferences.favoritePlayers || []).join(', '));
      })
      .catch(() => {});
  }, [user.id]);

  const toggleFavTeam = (code: string) => {
    setFavTeams((prev) => (prev.includes(code) ? prev.filter((t) => t !== code) : [...prev, code].slice(0, 6)));
  };

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const players = favPlayersInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.updatePreferences({
        favoriteTeams: favTeams,
        favoritePlayers: players,
      });
      setPersonal((prev) => (prev ? { ...prev, preferences: res.preferences } : prev));
      pushToast('success', 'Preferences saved!');
    } catch (err) {
      pushToast('error', 'Save failed', err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const activeBatters = snapshot.battingScorecard.filter((b) => !b.isOut).slice(0, 2);
  const currentBowler = snapshot.bowlingStats.find((b) => b.isCurrent);
  const recentBalls = deliveries.slice(0, 6).reverse();
  const userRank = leaderboard.find((e) => e.userId === user.id);
  const projectedScore = snapshot.legalBalls > 0 ? Math.round(snapshot.runRate * snapshot.maxOvers) : 0;
  const totalBoundaries = snapshot.battingScorecard.reduce((s, b) => s + b.fours + b.sixes, 0);
  const targetOver = snapshot.currentOverLegalBalls === 0 && snapshot.status === 'LIVE'
    ? snapshot.currentOverNumber + 1
    : snapshot.currentOverNumber + 2;

  return (
    <div className="space-y-6 animate-slide-fade">
      {/* Personalized Welcome Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[var(--kb-muted)] font-medium">
            Stadium X Command Centre ·{' '}
            <span className={user.role === 'ADMIN' ? 'text-[var(--kb-sky-text)] font-semibold' : 'text-[var(--kb-accent-text)] font-semibold'}>
              {user.role === 'ADMIN' ? 'Match Administrator' : 'Fan Member'}
            </span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] tracking-tight">
            Welcome back, {user.fullName.split(' ')[0]}
          </h1>
        </div>
        <button
          onClick={() => onNavigate('match')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold hover:bg-[#d2ff61] transition-all self-start sm:self-auto shadow-[0_0_22px_-6px_rgba(198,255,61,0.6)]"
        >
          Live Match Centre
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Asymmetric Command Centre Hero: Featured Live Match + Quick Match State */}
      <div className="grid xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 relative rounded-2xl p-[1px] bg-gradient-to-br from-[#C6FF3D]/45 via-[#38BDF8]/30 to-[#8B5CF6]/40 overflow-hidden shadow-2xl shadow-black/35">
          <div className="relative h-full rounded-[15px] bg-[#080B18] p-6 space-y-6 overflow-hidden flex flex-col justify-between">
            <img
              src={STADIUM_BG}
              alt="Live cricket stadium backdrop"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080B18] via-[#080B18]/88 to-[#101729]/75" />
            <StadiumSilhouette className="absolute bottom-0 right-0 w-96 h-20 text-[#C6FF3D]/8 pointer-events-none" />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#C6FF3D] font-semibold">
                  <Radio className="w-3.5 h-3.5 animate-live-dot" />
                  {snapshot.status === 'LIVE' ? 'Live Now' : snapshot.status === 'INNINGS_BREAK' ? 'Innings Break' : 'Completed'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#F8FAFC] font-medium">{snapshot.title}</span>
                <span aria-hidden="true">·</span>
                <span>{snapshot.venue}</span>
              </div>
              <span className="font-score text-sm text-[#38BDF8]">Seq #{snapshot.lastSeq}</span>
            </div>

            <div className="relative z-10 grid sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-7 flex items-center gap-5">
                <TeamCrest code={snapshot.battingTeamCode} size="xl" />
                <div>
                  <div className="text-sm text-[#94A3B8] font-medium">
                    {snapshot.battingTeam} · Innings {snapshot.innings}
                  </div>
                  <div
                    key={snapshot.lastSeq}
                    className="font-score text-6xl sm:text-7xl font-bold leading-none tabular-nums text-[#F8FAFC] animate-score-bump"
                  >
                    {snapshot.score}/{snapshot.wickets}
                  </div>
                  <div className="text-sm text-[#CBD5E1] mt-1 font-score">
                    {snapshot.overs} / {snapshot.maxOvers} ov · <span className="text-[#C6FF3D]">CRR {snapshot.runRate.toFixed(2)}</span>
                    {snapshot.target ? ` · Target ${snapshot.target}` : ''}
                  </div>
                </div>
              </div>

              <div className="sm:col-span-5 space-y-2.5 sm:border-l sm:border-white/10 sm:pl-5 text-sm">
                <div className="text-xs text-[#94A3B8]">At the crease</div>
                {activeBatters.map((b) => (
                  <div key={b.name} className="flex items-center justify-between gap-2">
                    <span className="text-[#F8FAFC] truncate font-medium">
                      {b.name}
                      {b.onStrike ? <span className="text-[#C6FF3D] ml-1">*</span> : null}
                    </span>
                    <span className="font-score text-[#C6FF3D] shrink-0">
                      {b.runs} ({b.balls})
                    </span>
                  </div>
                ))}
                {currentBowler && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                    <span className="text-[#94A3B8] truncate">Bowler: {currentBowler.name}</span>
                    <span className="font-score text-[#38BDF8] shrink-0">
                      {currentBowler.wickets}/{currentBowler.runsConceded} ({currentBowler.overs})
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-xs text-[#94A3B8] mr-1 shrink-0">Recent balls</span>
                {recentBalls.map((d) => (
                  <BallOutcomeChip key={d.seq} label={d.label} size="md" />
                ))}
              </div>
              <span className="text-xs text-[#CBD5E1] font-medium">{snapshot.statusNote}</span>
            </div>
          </div>
        </div>

        {/* Right Side: Live Match Phase / Next Over & Quick Rank */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <div className="surface-card rounded-2xl p-5 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--kb-sky-text)]">
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Match Stage</span>
              </div>
              <div className="font-display text-xl font-bold text-[var(--kb-text)]">
                {snapshot.innings === 1
                  ? `1st Innings · ${snapshot.teamACode} vs ${snapshot.teamBCode}`
                  : snapshot.status === 'COMPLETED'
                  ? 'Match Concluded'
                  : `Chase · Target ${snapshot.target}`}
              </div>
              <p className="text-xs text-[var(--kb-muted)] leading-relaxed">
                {snapshot.status === 'LIVE'
                  ? `Next open prediction window: Over ${Math.min(targetOver, snapshot.maxOvers)} before ball one is bowled.`
                  : snapshot.statusNote}
              </p>
            </div>
            <button
              onClick={() => onNavigate('predictions')}
              className="w-full py-2.5 rounded-xl bg-[#FF7043]/15 hover:bg-[#FF7043]/25 border border-[#FF7043]/40 text-sm font-semibold text-[var(--kb-orange-text)] transition-colors"
            >
              Go to Prediction Arena
            </button>
          </div>

          <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs text-[var(--kb-muted)]">Your Standing</div>
              <div className="font-score text-3xl font-bold text-[var(--kb-text)] leading-none">
                {userRank ? `#${userRank.rank}` : 'Unranked'}
              </div>
              <div className="text-xs text-[var(--kb-accent-text)] font-score">
                {userRank ? `${userRank.totalPoints} pts · ${userRank.correctPredictions} exact` : 'Make a call to join'}
              </div>
            </div>
            <button
              onClick={() => onNavigate('leaderboard')}
              className="px-4 py-2 rounded-xl bg-[var(--kb-surface)] hover:bg-[var(--kb-card-hover)] border border-[var(--kb-border)] text-xs font-semibold text-[var(--kb-text)] whitespace-nowrap"
            >
              View Podium
            </button>
          </div>
        </div>
      </div>

      {/* Quick Statistics Strip (Real Backend Data) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[var(--kb-accent-text)]" />
            Projected ({snapshot.maxOvers} ov)
          </div>
          <div className="font-score text-4xl font-bold text-[var(--kb-text)] leading-none">
            {projectedScore > 0 ? projectedScore : '—'}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)]">Current Over Runs</div>
          <div className="font-score text-4xl font-bold text-[var(--kb-sky-text)] leading-none">
            {snapshot.currentOverRuns}{' '}
            <span className="text-base text-[var(--kb-muted)]">({snapshot.currentOverLegalBalls}/6)</span>
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)]">Partnership</div>
          <div className="font-score text-4xl font-bold text-[var(--kb-orange-text)] leading-none">
            {snapshot.currentPartnership.runs}{' '}
            <span className="text-base text-[var(--kb-muted)]">({snapshot.currentPartnership.balls})</span>
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)]">Boundaries Hit</div>
          <div className="font-score text-4xl font-bold text-[var(--kb-purple-text)] leading-none">
            {totalBoundaries}
          </div>
        </div>
      </div>

      {/* Quick Access Modules */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('predictions')}
          className="surface-card surface-card-interactive rounded-2xl p-5 text-left space-y-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FF7043]/15 border border-[#FF7043]/35 flex items-center justify-center">
            <Target className="w-4 h-4 text-[var(--kb-orange-text)]" />
          </div>
          <div>
            <div className="font-semibold text-[var(--kb-text)]">Prediction Arena</div>
            <p className="text-xs text-[var(--kb-muted)] mt-0.5">Predict 0–5, 6–10, or 11+ runs per over.</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('leaderboard')}
          className="surface-card surface-card-interactive rounded-2xl p-5 text-left space-y-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FACC15]/15 border border-[#FACC15]/35 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-[#FACC15]" />
          </div>
          <div>
            <div className="font-semibold text-[var(--kb-text)]">Champions Leaderboard</div>
            <p className="text-xs text-[var(--kb-muted)] mt-0.5">
              {leaderboard[0] ? `${leaderboard[0].fullName} leads (${leaderboard[0].totalPoints} pts)` : 'Live fan podium.'}
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('chat')}
          className="surface-card surface-card-interactive rounded-2xl p-5 text-left space-y-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center">
            <MessageSquare className="w-4 h-4 text-[var(--kb-sky-text)]" />
          </div>
          <div>
            <div className="font-semibold text-[var(--kb-text)]">Fan Zone</div>
            <p className="text-xs text-[var(--kb-muted)] mt-0.5">AI-moderated live matchday chat.</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('ask')}
          className="surface-card surface-card-interactive rounded-2xl p-5 text-left space-y-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/18 border border-[#8B5CF6]/40 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[var(--kb-purple-text)]" />
          </div>
          <div>
            <div className="font-semibold text-[var(--kb-text)]">Krik AI</div>
            <p className="text-xs text-[var(--kb-muted)] mt-0.5">Ask grounded live match questions.</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('analytics')}
          className="surface-card surface-card-interactive rounded-2xl p-5 text-left space-y-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#C6FF3D]/15 border border-[#C6FF3D]/35 flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-[#C6FF3D]" />
          </div>
          <div>
            <div className="font-semibold text-[var(--kb-text)]">Match Analytics</div>
            <p className="text-xs text-[var(--kb-muted)] mt-0.5">Momentum, phase splits &amp; AI insights.</p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('player-centre')}
          className="surface-card surface-card-interactive rounded-2xl p-5 text-left space-y-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/35 flex items-center justify-center">
            <UserRound className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <div>
            <div className="font-semibold text-[var(--kb-text)]">Player Centre</div>
            <p className="text-xs text-[var(--kb-muted)] mt-0.5">Live stats &amp; head-to-head comparison.</p>
          </div>
        </button>
      </div>

      {/* Personalized Fan Preferences, Level & Badges */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--kb-text)]">
              <Heart className="w-4 h-4 text-[#FF7043]" />
              Favorite Teams &amp; Players
            </div>
            <button
              onClick={() => void handleSavePrefs()}
              disabled={savingPrefs}
              className="px-3.5 py-1.5 rounded-lg bg-[#C6FF3D] text-[#080B18] text-xs font-bold hover:bg-[#d2ff61] disabled:opacity-50"
            >
              {savingPrefs ? 'Saving…' : 'Save Preferences'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {['IND', 'AUS', 'NZ', 'ENG', 'SA', 'PAK'].map((code) => {
              const active = favTeams.includes(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleFavTeam(code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-[#C6FF3D]/18 border-[#C6FF3D] text-[#C6FF3D]'
                      : 'bg-[var(--kb-surface)] border-[var(--kb-border)] text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-[var(--kb-muted)]">
              Favorite Players (comma-separated)
            </label>
            <input
              value={favPlayersInput}
              onChange={(e) => setFavPlayersInput(e.target.value)}
              placeholder="e.g. Virat Kohli, Jasprit Bumrah, Pat Cummins"
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] text-sm text-[var(--kb-text)]"
            />
          </div>
        </div>

        <div className="lg:col-span-5 surface-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--kb-text)]">
              <Award className="w-4 h-4 text-[#C6FF3D]" />
              Fan Level &amp; Badges
            </div>
            <button onClick={() => onNavigate('fanhub')} className="text-xs text-[#38BDF8] hover:underline">
              Quiz &amp; All Badges
            </button>
          </div>
          {personal ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-lg font-bold text-[var(--kb-text)]">
                  Lv.{personal.fanLevel.level} · {personal.fanLevel.label}
                </span>
                <span className="text-xs text-[var(--kb-muted)]">
                  {personal.stats.accuracyPct}% exact accuracy
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {personal.achievements.filter((a) => a.unlocked).length === 0 ? (
                  <span className="text-xs text-[var(--kb-muted)]">
                    Submit a prediction or take the Daily Quiz to earn your first badge.
                  </span>
                ) : (
                  personal.achievements
                    .filter((a) => a.unlocked)
                    .map((a) => (
                      <span
                        key={a.id}
                        className="px-2.5 py-1 rounded-lg bg-[#C6FF3D]/15 border border-[#C6FF3D]/35 text-[11px] font-semibold text-[#C6FF3D]"
                      >
                        {a.name}
                      </span>
                    ))
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--kb-muted)]">Loading fan level &amp; badges…</p>
          )}
        </div>
      </div>

      {/* Featured Match Facts Callout */}
      <button
        onClick={() => onNavigate('facts')}
        className="w-full surface-card surface-card-interactive rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 text-left"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex -space-x-2">
            <TeamCrest code="NZ" size="sm" />
            <TeamCrest code="AUS" size="sm" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--kb-text)]">
              Australia vs New Zealand · 2nd Test Match Facts
            </div>
            <div className="text-xs text-[var(--kb-muted)]">
              NZ 384 &amp; 329/8 d vs AUS 363 &amp; 273 · New Zealand won by 77 runs · Adelaide Oval
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--kb-sky-text)] shrink-0">
          Open Facts &amp; Scorecard
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>

      {/* Latest Commentary & Top Prediction Performers */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Latest Ball Updates</h2>
            <button onClick={() => onNavigate('match')} className="text-xs font-medium text-[var(--kb-sky-text)] hover:underline">
              Full feed
            </button>
          </div>
          <div className="divide-y divide-[var(--kb-border)]">
            {deliveries.slice(0, 6).map((d) => (
              <div key={d.seq} className="py-3 flex items-start gap-3">
                <BallOutcomeChip label={d.label} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[var(--kb-muted)] font-score">
                    {d.overDisplay} · {d.bowlerName} to {d.batterName}
                  </div>
                  <p className="text-sm text-[var(--kb-text-soft)] mt-0.5 leading-relaxed">{d.commentary}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Top Predictors</h2>
            <button onClick={() => onNavigate('leaderboard')} className="text-xs font-medium text-[var(--kb-sky-text)] hover:underline">
              View podium
            </button>
          </div>
          <div className="divide-y divide-[var(--kb-border)]">
            {leaderboard.slice(0, 5).map((entry) => (
              <div key={entry.userId} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-score text-sm w-6 shrink-0 font-bold ${
                      entry.rank === 1
                        ? 'text-[#FACC15]'
                        : entry.rank === 2
                        ? 'text-[#CBD5E1]'
                        : entry.rank === 3
                        ? 'text-[#F97316]'
                        : 'text-[var(--kb-muted)]'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <UserAvatar name={entry.fullName} size="sm" />
                  <span className="text-sm text-[var(--kb-text)] truncate font-medium">
                    {entry.fullName}
                    {entry.userId === user.id ? ' (you)' : ''}
                  </span>
                </div>
                <span className="font-score text-sm font-bold text-[var(--kb-accent-text)] shrink-0">
                  {entry.totalPoints} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
