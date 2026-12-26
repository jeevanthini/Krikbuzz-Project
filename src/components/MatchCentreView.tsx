import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Flame, Sparkles, TrendingUp, Users, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { BallOutcomeChip, ScoreEventBanner, StadiumSilhouette, TeamCrest } from './TeamCrest';
import { useToast } from './ToastProvider';
import type {
  ChatMessageRecord,
  DeliveryEvent,
  MatchStateSnapshot,
  OverSummary,
  PublicUser,
} from '../types';

interface MatchCentreViewProps {
  snapshot: MatchStateSnapshot;
  deliveries: DeliveryEvent[];
  chatMessages: ChatMessageRecord[];
  user: PublicUser | null;
  lastReactionUpdate?: {
    deliverySeq: number;
    totals: Record<string, number>;
    totalCount: number;
  } | null;
  onRequireAuth: () => void;
  onLeaderboardRefresh: () => void;
}

type MatchTab =
  | 'overview'
  | 'live'
  | 'scorecard'
  | 'squads'
  | 'overs'
  | 'graphs'
  | 'commentary'
  | 'highlights'
  | 'info';

const STADIUM_BG = '/src/assets/images/stadium_x_hero_1797845321826.jpg';

function ManhattanChart({ overs, innings }: { overs: OverSummary[]; innings: number }) {
  const filtered = overs.filter((o) => o.innings === innings);
  if (filtered.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[var(--kb-muted)]">
        Runs per over chart populates after the first delivery.
      </div>
    );
  }
  const maxRuns = Math.max(12, ...filtered.map((o) => o.runs));
  const chartHeight = 116;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--kb-muted)]">
        <span className="font-semibold text-[var(--kb-text)]">Runs per Over · Innings {innings}</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8] inline-block" /> Runs
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#C6FF3D] inline-block" /> 11+
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#FF7043] inline-block" /> Wicket
          </span>
        </div>
      </div>

      <div className="flex items-end gap-2 overflow-x-auto pb-2 pt-4" style={{ minHeight: `${chartHeight + 36}px` }}>
        {filtered.map((ov) => {
          const h = Math.max(10, Math.round((ov.runs / maxRuns) * chartHeight));
          const hasWicket = ov.wickets > 0;
          const barClass = hasWicket
            ? 'bg-gradient-to-t from-[#FF7043] to-[#FB923C]'
            : ov.runs >= 11
            ? 'bg-gradient-to-t from-[#22C55E] to-[#C6FF3D]'
            : 'bg-gradient-to-t from-[#0284C7] to-[#38BDF8]';
          return (
            <div
              key={`${ov.innings}-${ov.overNumber}`}
              className="flex flex-col items-center gap-1.5 min-w-[28px] flex-1 max-w-[44px]"
            >
              <span className="font-score text-xs text-[var(--kb-text-soft)]">{ov.runs}</span>
              <div
                className={`w-full rounded-t-md transition-all duration-300 ${barClass}`}
                style={{ height: `${h}px` }}
                title={`Over ${ov.overNumber + 1}: ${ov.runs} runs, ${ov.wickets} wicket(s)`}
              />
              <span className="font-score text-[11px] text-[var(--kb-muted)]">{ov.overNumber + 1}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** SVG Match Momentum chart calculated strictly from real over-by-over runs & wickets */
function MomentumChart({
  overs,
  innings,
  battingCode,
  bowlingCode,
}: {
  overs: OverSummary[];
  innings: number;
  battingCode: string;
  bowlingCode: string;
}) {
  const filtered = overs.filter((o) => o.innings === innings);
  if (filtered.length < 2) {
    return (
      <div className="py-6 text-center text-xs text-[var(--kb-muted)]">
        Momentum curve unlocks once at least two overs are recorded.
      </div>
    );
  }

  let balance = 0;
  const pts = filtered.map((ov, idx) => {
    const delta = ov.runs - 7 - ov.wickets * 6;
    balance = Math.max(-25, Math.min(25, balance + delta));
    return { over: ov.overNumber + 1, value: balance, idx };
  });

  const w = 520;
  const h = 130;
  const mid = h / 2;
  const xStep = pts.length > 1 ? (w - 40) / (pts.length - 1) : 0;

  const polyline = pts
    .map((p, i) => {
      const x = 20 + i * xStep;
      const y = mid - (p.value / 25) * (mid - 16);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const latestBalance = pts[pts.length - 1].value;
  const leading =
    latestBalance > 2
      ? `${battingCode} holding edge`
      : latestBalance < -2
      ? `${bowlingCode} holding edge`
      : 'Evenly poised';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--kb-text)] inline-flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-[var(--kb-accent-text)]" />
          Indicative Match Momentum
        </span>
        <span className="font-score text-sm text-[var(--kb-accent-text)] font-bold">{leading}</span>
      </div>
      <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32 min-w-[320px]">
          <line x1="20" y1={mid} x2={w - 20} y2={mid} stroke="rgba(148,163,184,0.28)" strokeDasharray="4 4" />
          <polyline
            fill="none"
            stroke="#C6FF3D"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
          {pts.map((p, i) => {
            const x = 20 + i * xStep;
            const y = mid - (p.value / 25) * (mid - 16);
            return (
              <circle
                key={p.over}
                cx={x}
                cy={y}
                r="3.5"
                fill={p.value >= 0 ? '#C6FF3D' : '#FF7043'}
              />
            );
          })}
        </svg>
        <div className="flex items-center justify-between text-[11px] text-[var(--kb-muted)] pt-1">
          <span>Above line: {battingCode} momentum (runs)</span>
          <span>Below line: {bowlingCode} momentum (wickets)</span>
        </div>
      </div>
      <p className="text-[11px] text-[var(--kb-muted)]">
        Calculated strictly from actual runs scored and wickets fallen per over — indicative only, not a win guarantee.
      </p>
    </div>
  );
}

/** SVG cumulative run-rate progression chart */
function RunRateChart({ overs, innings }: { overs: OverSummary[]; innings: number }) {
  const filtered = overs.filter((o) => o.innings === innings);
  if (filtered.length < 2) return null;

  let cumRuns = 0;
  const pts = filtered.map((ov, i) => {
    cumRuns += ov.runs;
    return { over: ov.overNumber + 1, rr: cumRuns / (i + 1) };
  });
  const maxRR = Math.max(12, ...pts.map((p) => p.rr));
  const w = 520;
  const h = 110;
  const xStep = (w - 40) / (pts.length - 1);
  const path = pts
    .map((p, i) => `${(20 + i * xStep).toFixed(1)},${(h - 14 - (p.rr / maxRR) * (h - 28)).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[var(--kb-text)]">Run Rate Progression · Innings {innings}</span>
        <span className="font-score text-[var(--kb-sky-text)] font-bold">
          Latest {pts[pts.length - 1].rr.toFixed(2)} RPO
        </span>
      </div>
      <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28 min-w-[320px]">
          <polyline
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={path}
          />
          {pts.map((p, i) => (
            <circle
              key={p.over}
              cx={20 + i * xStep}
              cy={h - 14 - (p.rr / maxRR) * (h - 28)}
              r="3"
              fill="#38BDF8"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

const REACTION_EMOJIS = ['❤️', '🔥', '👏', '😮', '😢'] as const;

export function MatchCentreView({ snapshot, deliveries, lastReactionUpdate }: MatchCentreViewProps) {
  const [activeTab, setActiveTab] = useState<MatchTab>('overview');
  const [scorecardInnings, setScorecardInnings] = useState<1 | 2>(snapshot.innings === 2 ? 2 : 1);
  const [selectedOverKey, setSelectedOverKey] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ seq: number; label: string; detail: string } | null>(null);
  const [summaryHighlights, setSummaryHighlights] = useState<string[]>([]);
  const [reactionTotals, setReactionTotals] = useState<Record<string, number>>({});
  const [reactionTotalCount, setReactionTotalCount] = useState(0);
  const [reactingEmoji, setReactingEmoji] = useState<string | null>(null);
  const seenSeqRef = useRef<number>(snapshot.lastSeq);
  const { pushToast } = useToast();

  useEffect(() => {
    api
      .getReactions(snapshot.matchId)
      .then((res) => {
        setReactionTotals(res.counts || {});
        setReactionTotalCount(res.total || 0);
      })
      .catch(() => {});
  }, [snapshot.matchId]);

  useEffect(() => {
    if (!lastReactionUpdate) return;
    setReactionTotals(lastReactionUpdate.totals);
    setReactionTotalCount(lastReactionUpdate.totalCount);
  }, [lastReactionUpdate]);

  const handleReact = async (emoji: string) => {
    setReactingEmoji(emoji);
    try {
      const res = await api.postReaction(emoji, snapshot.lastSeq, snapshot.matchId);
      setReactionTotals(res.totals);
      setReactionTotalCount(res.total);
    } catch (err) {
      pushToast('error', 'Reaction paused', err instanceof Error ? err.message : 'Please try again shortly.');
    } finally {
      setReactingEmoji(null);
    }
  };

  // Trigger green boundary animation (4/6) or red/orange wicket alert on live WebSocket deliveries
  useEffect(() => {
    const latest = deliveries[0];
    if (!latest) return;
    if (latest.seq > seenSeqRef.current) {
      seenSeqRef.current = latest.seq;
      if (latest.label === '4' || latest.label === '6' || latest.label === 'W') {
        const detail = `${latest.batterName} · ${latest.bowlerName}`;
        setCelebration({ seq: latest.seq, label: latest.label, detail });
        pushToast(
          latest.label === 'W' ? 'error' : 'success',
          latest.label === 'W' ? 'WICKET ALERT!' : latest.label === '6' ? 'MAXIMUM — SIX!' : 'BOUNDARY — FOUR!',
          `${latest.overDisplay} · ${detail}`
        );
        const t = window.setTimeout(() => setCelebration(null), 2800);
        return () => clearTimeout(t);
      }
    }
  }, [deliveries, pushToast]);

  // Load factual 3-point Match Summary from backend
  useEffect(() => {
    api
      .getMatchSummary(snapshot.matchId)
      .then((res) => setSummaryHighlights(res.highlights))
      .catch(() => {});
  }, [snapshot.matchId, snapshot.lastSeq]);

  const activeBatters = snapshot.battingScorecard.filter((b) => !b.isOut).slice(0, 2);
  const currentBowler = snapshot.bowlingStats.find((b) => b.isCurrent);
  const recentBalls = deliveries.slice(0, 12).reverse();

  const showingFirstInningsHistorical = scorecardInnings === 1 && snapshot.innings === 2;
  const battingRows = showingFirstInningsHistorical
    ? snapshot.firstInningsBatting.filter((b) => b.balls > 0 || b.isOut)
    : snapshot.battingScorecard.filter((b) => b.balls > 0 || b.isOut || (!b.isOut && b.dismissal === 'not out'));
  const bowlingRows = showingFirstInningsHistorical
    ? snapshot.firstInningsBowling.filter((b) => b.legalBalls > 0 || b.runsConceded > 0)
    : snapshot.bowlingStats.filter((b) => b.legalBalls > 0 || b.runsConceded > 0 || b.isCurrent);

  const totalFours = snapshot.battingScorecard.reduce((s, b) => s + b.fours, 0);
  const totalSixes = snapshot.battingScorecard.reduce((s, b) => s + b.sixes, 0);
  const boundaryRuns = totalFours * 4 + totalSixes * 6;
  const runningRuns = Math.max(0, snapshot.score - boundaryRuns - snapshot.extras.total);
  const scoreTotal = Math.max(1, snapshot.score);
  const totalBoundaries = Math.max(1, totalFours + totalSixes);

  // Player Spotlight derived strictly from live scorecard records
  const allBatters = useMemo(
    () => [...snapshot.battingScorecard, ...snapshot.firstInningsBatting],
    [snapshot.battingScorecard, snapshot.firstInningsBatting]
  );
  const allBowlers = useMemo(
    () => [...snapshot.bowlingStats, ...snapshot.firstInningsBowling],
    [snapshot.bowlingStats, snapshot.firstInningsBowling]
  );

  const topScorer = [...allBatters].sort((a, b) => b.runs - a.runs)[0];
  const topWicketTaker = [...allBowlers].sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];
  const highestSR = [...allBatters].filter((b) => b.balls >= 6).sort((a, b) => b.strikeRate - a.strikeRate)[0];
  const bestEconomy = [...allBowlers].filter((b) => b.legalBalls >= 6).sort((a, b) => a.economy - b.economy)[0];

  const keyHighlights = useMemo(
    () => deliveries.filter((d) => d.label === 'W' || d.label === '6' || d.label === '4').slice(0, 20),
    [deliveries]
  );

  const isBoundaryFlash = celebration && (celebration.label === '4' || celebration.label === '6');
  const isWicketFlash = celebration && celebration.label === 'W';

  const oversForInnings = snapshot.overSummaries.filter((o) => o.innings === snapshot.innings).slice().reverse();
  const activeOverObj =
    oversForInnings.find((o) => `${o.innings}-${o.overNumber}` === selectedOverKey) ?? oversForInnings[0];
  const deliveriesForActiveOver = activeOverObj
    ? deliveries.filter((d) => d.innings === activeOverObj.innings && d.over === activeOverObj.overNumber).slice().reverse()
    : [];

  const tabs: Array<{ id: MatchTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'live', label: 'Live' },
    { id: 'scorecard', label: 'Scorecard' },
    { id: 'squads', label: 'Squads' },
    { id: 'overs', label: 'Overs' },
    { id: 'graphs', label: 'Graphs' },
    { id: 'commentary', label: 'Commentary' },
    { id: 'highlights', label: 'Highlights' },
    { id: 'info', label: 'Match Info' },
  ];

  return (
    <div className="space-y-6 animate-slide-fade">
      {/* Cinematic Broadcast Scoreboard Header */}
      <div
        className={`relative rounded-2xl p-[1px] transition-all duration-300 shadow-2xl shadow-black/50 ${
          isWicketFlash
            ? 'bg-gradient-to-br from-[#FF7043] via-[#EF4444] to-[#FF7043] glow-orange'
            : isBoundaryFlash
            ? 'bg-gradient-to-br from-[#22C55E] via-[#C6FF3D] to-[#38BDF8] glow-lime'
            : 'bg-gradient-to-br from-[#C6FF3D]/50 via-[#38BDF8]/35 to-[#8B5CF6]/45'
        }`}
      >
        <div className="relative rounded-[15px] bg-[#080B18] p-6 sm:p-7 space-y-6 overflow-hidden">
          <img
            src={STADIUM_BG}
            alt="Stadium floodlight scoreboard atmosphere"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-22"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080B18]/95 via-[#080B18]/82 to-[#101729]/82" />
          <StadiumSilhouette className="absolute bottom-0 right-0 w-[460px] h-24 text-[#C6FF3D]/7 pointer-events-none" />

          {isBoundaryFlash && (
            <div
              key={`flash-${celebration.seq}`}
              className="absolute inset-0 bg-gradient-to-r from-[#22C55E]/35 via-[#C6FF3D]/25 to-[#38BDF8]/25 animate-boundary-flash pointer-events-none"
            />
          )}
          {isWicketFlash && (
            <div
              key={`flash-${celebration.seq}`}
              className="absolute inset-0 bg-gradient-to-r from-[#FF7043]/40 via-[#EF4444]/30 to-transparent animate-boundary-flash pointer-events-none"
            />
          )}

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[#C6FF3D] font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#C6FF3D] animate-live-dot" aria-hidden="true" />
                {snapshot.status === 'LIVE' ? 'LIVE' : snapshot.status === 'INNINGS_BREAK' ? 'INNINGS BREAK' : 'COMPLETED'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F8FAFC] font-medium">{snapshot.title}</span>
              <span aria-hidden="true">·</span>
              <span>{snapshot.format}</span>
              <span aria-hidden="true">·</span>
              <span>{snapshot.venue}</span>
            </div>
            <div>
              {celebration ? (
                <ScoreEventBanner key={celebration.seq} label={celebration.label} detail={celebration.detail} />
              ) : (
                <span className="text-[#CBD5E1] font-medium">{snapshot.statusNote}</span>
              )}
            </div>
          </div>

          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 flex items-center gap-5">
              <TeamCrest code={snapshot.battingTeamCode} size="xl" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-sm text-[#94A3B8]">
                  <span className="text-[#F8FAFC] font-semibold">{snapshot.battingTeam}</span>
                  <span>vs {snapshot.bowlingTeamCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>Innings {snapshot.innings}</span>
                </div>
                <div
                  key={snapshot.lastSeq}
                  className="font-score text-6xl sm:text-8xl font-bold leading-none text-[#F8FAFC] tabular-nums animate-score-bump"
                >
                  {snapshot.score}/{snapshot.wickets}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] font-score text-[#CBD5E1]">
                  <span>
                    Overs: <strong className="text-[#F8FAFC]">{snapshot.overs}</strong> / {snapshot.maxOvers}
                  </span>
                  <span>
                    CRR: <strong className="text-[#C6FF3D]">{snapshot.runRate.toFixed(2)}</strong>
                  </span>
                  {snapshot.target !== null && (
                    <span>
                      Target: <strong className="text-[#38BDF8]">{snapshot.target}</strong>
                    </span>
                  )}
                  {snapshot.requiredRunRate !== null && (
                    <span>
                      RRR: <strong className="text-[#FF7043]">{snapshot.requiredRunRate.toFixed(2)}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
              <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-5">
                <div className="text-xs text-[#94A3B8]">At the crease</div>
                {activeBatters.map((b) => (
                  <div key={b.name} className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-[#F8FAFC] font-medium truncate">
                      {b.name}
                      {b.onStrike ? <span className="text-[#C6FF3D] ml-1">*</span> : null}
                    </span>
                    <span className="font-score text-[#C6FF3D] shrink-0 text-base">
                      {b.runs} <span className="text-xs text-[#94A3B8]">({b.balls})</span>
                    </span>
                  </div>
                ))}
                <div className="text-xs text-[#94A3B8] pt-1">
                  Partnership: <span className="font-score text-[#F8FAFC]">{snapshot.currentPartnership.runs}</span> ({snapshot.currentPartnership.balls} balls)
                </div>
              </div>

              <div className="space-y-2 border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-5">
                <div className="text-xs text-[#94A3B8]">Bowling · {snapshot.bowlingTeamCode}</div>
                {currentBowler ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-[#F8FAFC] font-medium truncate">{currentBowler.name}</span>
                      <span className="font-score text-[#38BDF8] shrink-0 text-base">
                        {currentBowler.wickets}/{currentBowler.runsConceded}
                      </span>
                    </div>
                    <div className="text-xs font-score text-[#94A3B8]">
                      {currentBowler.overs} ov · Econ {currentBowler.economy.toFixed(2)}
                    </div>
                  </div>
                ) : null}
                {snapshot.firstInningsSummary && (
                  <div className="text-xs text-[#CBD5E1] pt-1 font-score">
                    1st Inn: {snapshot.firstInningsSummary.teamCode} {snapshot.firstInningsSummary.score}/
                    {snapshot.firstInningsSummary.wickets} ({snapshot.firstInningsSummary.overs})
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="relative z-10 border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs text-[#94A3B8] mr-1 shrink-0 font-medium">Ball timeline</span>
              {recentBalls.map((b) => (
                <BallOutcomeChip key={b.seq} label={b.label} size="md" />
              ))}
            </div>
            <div className="text-xs font-score text-[#94A3B8] shrink-0">
              Extras: <strong className="text-[#F8FAFC]">{snapshot.extras.total}</strong> ({snapshot.extras.wides} wd, {snapshot.extras.noBalls} nb)
            </div>
          </div>
        </div>
      </div>

      {/* Live Fan Reactions Bar (Persisted & WebSocket Synced) */}
      <div className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-[var(--kb-border)]">
        <div className="flex items-center gap-2 text-xs text-[var(--kb-muted)]">
          <span className="font-semibold text-[var(--kb-text)]">Live Fan Reactions</span>
          <span>· {reactionTotalCount} total</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {REACTION_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => void handleReact(emoji)}
              disabled={reactingEmoji === emoji}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--kb-surface)] hover:bg-[#C6FF3D]/15 border border-[var(--kb-border)] hover:border-[#C6FF3D]/40 text-xs font-semibold text-[var(--kb-text)] transition-all active:scale-95 disabled:opacity-60"
            >
              <span className="text-sm">{emoji}</span>
              <span className="font-score text-sm text-[var(--kb-text-soft)]">
                {reactionTotals[emoji] || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 9-Tab Navigation Bar */}
      <div className="flex items-center gap-1 p-1.5 bg-[var(--kb-surface)]/92 backdrop-blur-md rounded-2xl border border-[var(--kb-border)] overflow-x-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#C6FF3D] text-[#080B18]'
                  : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Split Workspace */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="surface-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--kb-purple-text)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Match Summary Highlights</span>
                </div>
                <div className="space-y-2.5">
                  {summaryHighlights.map((line, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm text-[var(--kb-text-soft)]">
                      <span className="font-score text-[var(--kb-accent-text)] font-bold shrink-0">0{i + 1}</span>
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="surface-card rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs text-[var(--kb-muted)]">Top Batter</div>
                  <div className="font-display text-xl font-bold text-[var(--kb-text)]">
                    {topScorer?.name || '—'}
                  </div>
                  <div className="font-score text-lg text-[var(--kb-accent-text)]">
                    {topScorer ? `${topScorer.runs} (${topScorer.balls})` : '—'}
                  </div>
                </div>
                <div className="surface-card rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs text-[var(--kb-muted)]">Leading Bowler</div>
                  <div className="font-display text-xl font-bold text-[var(--kb-text)]">
                    {topWicketTaker?.name || '—'}
                  </div>
                  <div className="font-score text-lg text-[var(--kb-sky-text)]">
                    {topWicketTaker ? `${topWicketTaker.wickets}/${topWicketTaker.runsConceded} (${topWicketTaker.overs})` : '—'}
                  </div>
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6">
                <MomentumChart
                  overs={snapshot.overSummaries}
                  innings={snapshot.innings}
                  battingCode={snapshot.battingTeamCode}
                  bowlingCode={snapshot.bowlingTeamCode}
                />
              </div>
            </div>
          )}

          {/* 2. LIVE */}
          {activeTab === 'live' && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Live Feed</h2>
                <span className="text-xs font-score text-[var(--kb-accent-text)]">Seq #{snapshot.lastSeq}</span>
              </div>
              <div className="divide-y divide-[var(--kb-border)]">
                {deliveries.slice(0, 12).map((d) => (
                  <div key={d.seq} className="py-3 flex items-start gap-3 animate-ball-pop">
                    <div className="flex flex-col items-center w-11 shrink-0 gap-1">
                      <span className="font-score text-xs text-[var(--kb-muted)]">{d.overDisplay}</span>
                      <BallOutcomeChip label={d.label} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-[var(--kb-muted)]">
                        <strong className="text-[var(--kb-text)]">{d.bowlerName}</strong> to {d.batterName} ·{' '}
                        <span className="font-score">
                          {d.totalScore}/{d.totalWickets}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--kb-text-soft)] mt-0.5">{d.commentary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. SCORECARD */}
          {activeTab === 'scorecard' && (
            <div className="surface-card rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Full Scorecard</h2>
                {snapshot.innings === 2 && (
                  <div className="flex items-center gap-1 p-1 bg-[var(--kb-surface)] rounded-xl border border-[var(--kb-border)]">
                    <button
                      onClick={() => setScorecardInnings(1)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                        scorecardInnings === 1 ? 'bg-[#C6FF3D] text-[#080B18]' : 'text-[var(--kb-muted)]'
                      }`}
                    >
                      1st Inn ({snapshot.teamACode})
                    </button>
                    <button
                      onClick={() => setScorecardInnings(2)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                        scorecardInnings === 2 ? 'bg-[#38BDF8] text-[#080B18]' : 'text-[var(--kb-muted)]'
                      }`}
                    >
                      2nd Inn ({snapshot.teamBCode})
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-[var(--kb-muted)] border-b border-[var(--kb-border)]">
                      <th className="py-2.5 text-left font-medium">Batter</th>
                      <th className="py-2.5 text-right font-medium">R</th>
                      <th className="py-2.5 text-right font-medium">B</th>
                      <th className="py-2.5 text-right font-medium">4s</th>
                      <th className="py-2.5 text-right font-medium">6s</th>
                      <th className="py-2.5 text-right font-medium">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--kb-border)]">
                    {battingRows.map((b) => (
                      <tr key={b.name} className="kb-hover">
                        <td className="py-2.5 pr-4">
                          <div className="text-[var(--kb-text)] font-medium">
                            {b.name}
                            {b.onStrike ? <span className="text-[var(--kb-accent-text)] ml-1">*</span> : null}
                          </div>
                          <div className="text-xs text-[var(--kb-muted)]">{b.dismissal}</div>
                        </td>
                        <td className="py-2.5 text-right font-score font-bold text-[var(--kb-text)]">{b.runs}</td>
                        <td className="py-2.5 text-right font-score text-[var(--kb-text-soft)]">{b.balls}</td>
                        <td className="py-2.5 text-right font-score text-[var(--kb-accent-text)]">{b.fours}</td>
                        <td className="py-2.5 text-right font-score text-[var(--kb-sky-text)]">{b.sixes}</td>
                        <td className="py-2.5 text-right font-score text-[var(--kb-muted)]">{b.strikeRate.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 pt-2 border-t border-[var(--kb-border)]">
                <h3 className="font-semibold text-[var(--kb-text)] text-sm">Bowling Figures</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-[var(--kb-muted)] border-b border-[var(--kb-border)]">
                        <th className="py-2 text-left font-medium">Bowler</th>
                        <th className="py-2 text-right font-medium">O</th>
                        <th className="py-2 text-right font-medium">M</th>
                        <th className="py-2 text-right font-medium">R</th>
                        <th className="py-2 text-right font-medium">W</th>
                        <th className="py-2 text-right font-medium">ECON</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--kb-border)] font-score">
                      {bowlingRows.map((b) => (
                        <tr key={b.name} className="kb-hover">
                          <td className="py-2.5 font-sans text-[var(--kb-text)] font-medium">
                            {b.name}
                            {b.isCurrent && !showingFirstInningsHistorical && (
                              <span className="text-[var(--kb-sky-text)] ml-1.5 text-xs">bowling</span>
                            )}
                          </td>
                          <td className="py-2.5 text-right text-[var(--kb-text-soft)]">{b.overs}</td>
                          <td className="py-2.5 text-right text-[var(--kb-muted)]">{b.maidens}</td>
                          <td className="py-2.5 text-right text-[var(--kb-text-soft)]">{b.runsConceded}</td>
                          <td className="py-2.5 text-right font-bold text-[var(--kb-orange-text)]">{b.wickets}</td>
                          <td className="py-2.5 text-right text-[var(--kb-muted)]">{b.economy.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {snapshot.fallOfWickets.length > 0 && !showingFirstInningsHistorical && (
                <div className="space-y-2 pt-3 border-t border-[var(--kb-border)]">
                  <h3 className="font-semibold text-[var(--kb-text)] text-sm">Fall of Wickets</h3>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--kb-text-soft)] font-score">
                    {snapshot.fallOfWickets.map((f) => (
                      <span key={f.wicketNumber}>
                        <strong className="text-[var(--kb-orange-text)]">{f.wicketNumber}-{f.score}</strong>{' '}
                        <span className="font-sans text-[var(--kb-muted)]">
                          ({f.batterName}, {f.overs})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. SQUADS */}
          {activeTab === 'squads' && (
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="surface-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <TeamCrest code={snapshot.battingTeamCode} size="sm" />
                  <h2 className="font-display text-xl font-bold text-[var(--kb-text)]">
                    {snapshot.battingTeam} Lineup
                  </h2>
                </div>
                <div className="divide-y divide-[var(--kb-border)] text-sm">
                  {snapshot.battingScorecard.map((b) => (
                    <div key={b.name} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[var(--kb-text)] font-medium">{b.name}</div>
                        <div className="text-xs text-[var(--kb-muted)]">Batter · {b.isOut ? 'Out' : b.balls > 0 ? 'Batting' : 'Listed'}</div>
                      </div>
                      <span className="font-score text-xs text-[var(--kb-accent-text)]">
                        {b.balls > 0 ? `${b.runs}(${b.balls})` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <TeamCrest code={snapshot.bowlingTeamCode} size="sm" />
                  <h2 className="font-display text-xl font-bold text-[var(--kb-text)]">
                    {snapshot.bowlingTeam} Attack
                  </h2>
                </div>
                <div className="divide-y divide-[var(--kb-border)] text-sm">
                  {snapshot.bowlingStats.map((b) => (
                    <div key={b.name} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[var(--kb-text)] font-medium">{b.name}</div>
                        <div className="text-xs text-[var(--kb-muted)]">Bowler · {b.isCurrent ? 'Current Spell' : 'Squad'}</div>
                      </div>
                      <span className="font-score text-xs text-[var(--kb-sky-text)]">
                        {b.legalBalls > 0 ? `${b.wickets}/${b.runsConceded}` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. OVERS */}
          {activeTab === 'overs' && (
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Over-by-Over Explorer</h2>
                <span className="text-xs text-[var(--kb-muted)]">Select an over to inspect deliveries</span>
              </div>

              <div className="space-y-2.5">
                {oversForInnings.map((ov) => {
                  const key = `${ov.innings}-${ov.overNumber}`;
                  const active = activeOverObj && key === `${activeOverObj.innings}-${activeOverObj.overNumber}`;
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedOverKey(key)}
                      className={`w-full p-4 rounded-xl border text-left transition-all flex flex-wrap items-center justify-between gap-3 ${
                        active
                          ? 'bg-[#C6FF3D]/12 border-[#C6FF3D]/55'
                          : 'bg-[var(--kb-surface)] border-[var(--kb-border)] hover:bg-[var(--kb-card-hover)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-score text-lg font-bold text-[var(--kb-text)] w-14">
                          Ov {ov.overNumber + 1}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {ov.balls.map((lbl, idx) => (
                            <BallOutcomeChip key={idx} label={lbl} size="sm" />
                          ))}
                        </div>
                      </div>
                      <div className="font-score text-sm text-[var(--kb-text-soft)]">
                        <strong className="text-[var(--kb-accent-text)]">{ov.runs}</strong> runs
                        {ov.wickets > 0 && (
                          <span className="text-[var(--kb-orange-text)] ml-2">{ov.wickets} wkt</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {deliveriesForActiveOver.length > 0 && activeOverObj && (
                <div className="border-t border-[var(--kb-border)] pt-4 space-y-2.5">
                  <h3 className="text-sm font-semibold text-[var(--kb-text)]">
                    Over {activeOverObj.overNumber + 1} Deliveries
                  </h3>
                  <div className="divide-y divide-[var(--kb-border)]">
                    {deliveriesForActiveOver.map((d) => (
                      <div key={d.seq} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-score text-[var(--kb-muted)] w-8">{d.overDisplay}</span>
                          <BallOutcomeChip label={d.label} size="sm" />
                          <span className="text-[var(--kb-text-soft)] truncate">
                            {d.bowlerName} to {d.batterName}
                          </span>
                        </div>
                        <span className="text-[var(--kb-muted)] shrink-0">
                          {d.extraType ? `Extra (${d.extraType})` : 'Legal ball'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. GRAPHS */}
          {activeTab === 'graphs' && (
            <div className="space-y-5">
              <div className="surface-card rounded-2xl p-6">
                <ManhattanChart overs={snapshot.overSummaries} innings={snapshot.innings} />
              </div>
              <div className="surface-card rounded-2xl p-6">
                <RunRateChart overs={snapshot.overSummaries} innings={snapshot.innings} />
              </div>
              <div className="surface-card rounded-2xl p-6">
                <MomentumChart
                  overs={snapshot.overSummaries}
                  innings={snapshot.innings}
                  battingCode={snapshot.battingTeamCode}
                  bowlingCode={snapshot.bowlingTeamCode}
                />
              </div>
            </div>
          )}

          {/* 7. COMMENTARY */}
          {activeTab === 'commentary' && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Ball-by-Ball Commentary</h2>
                <span className="text-xs font-score text-[var(--kb-muted)]">{deliveries.length} events</span>
              </div>
              <div className="divide-y divide-[var(--kb-border)]">
                {deliveries.map((d) => (
                  <div key={d.seq} className="py-3.5 flex items-start gap-3.5 animate-ball-pop">
                    <div className="flex flex-col items-center gap-1 w-11 shrink-0">
                      <span className="font-score text-xs text-[var(--kb-muted)]">{d.overDisplay}</span>
                      <BallOutcomeChip label={d.label} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--kb-muted)]">
                        <span className="text-[var(--kb-text)] font-medium">
                          {d.bowlerName} to {d.batterName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-score">
                          {d.totalScore}/{d.totalWickets}
                        </span>
                        {d.commentarySource === 'ai' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--kb-purple-text)] font-semibold">AI</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-[var(--kb-text-soft)] leading-relaxed">{d.commentary}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. HIGHLIGHTS & PLAYER SPOTLIGHT */}
          {activeTab === 'highlights' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="surface-card rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs text-[var(--kb-accent-text)] font-semibold flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    Top Scorer
                  </div>
                  <div className="font-display text-xl font-bold text-[var(--kb-text)]">{topScorer?.name || '—'}</div>
                  <div className="font-score text-sm text-[var(--kb-text-soft)]">
                    {topScorer ? `${topScorer.runs} runs (${topScorer.balls} balls · SR ${topScorer.strikeRate.toFixed(1)})` : '—'}
                  </div>
                </div>
                <div className="surface-card rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs text-[var(--kb-orange-text)] font-semibold flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" />
                    Leading Wicket-Taker
                  </div>
                  <div className="font-display text-xl font-bold text-[var(--kb-text)]">{topWicketTaker?.name || '—'}</div>
                  <div className="font-score text-sm text-[var(--kb-text-soft)]">
                    {topWicketTaker ? `${topWicketTaker.wickets}/${topWicketTaker.runsConceded} (${topWicketTaker.overs} ov)` : '—'}
                  </div>
                </div>
                <div className="surface-card rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs text-[var(--kb-sky-text)] font-semibold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    Highest Strike Rate (6+ balls)
                  </div>
                  <div className="font-display text-xl font-bold text-[var(--kb-text)]">{highestSR?.name || '—'}</div>
                  <div className="font-score text-sm text-[var(--kb-text-soft)]">
                    {highestSR ? `SR ${highestSR.strikeRate.toFixed(1)} (${highestSR.runs} off ${highestSR.balls})` : '—'}
                  </div>
                </div>
                <div className="surface-card rounded-2xl p-5 space-y-1.5">
                  <div className="text-xs text-[var(--kb-purple-text)] font-semibold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Best Economy (1+ ov)
                  </div>
                  <div className="font-display text-xl font-bold text-[var(--kb-text)]">{bestEconomy?.name || '—'}</div>
                  <div className="font-score text-sm text-[var(--kb-text-soft)]">
                    {bestEconomy ? `Econ ${bestEconomy.economy.toFixed(2)} (${bestEconomy.overs} ov)` : '—'}
                  </div>
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Key Moments</h2>
                <div className="divide-y divide-[var(--kb-border)]">
                  {keyHighlights.map((d) => (
                    <div key={d.seq} className="py-3 flex items-start gap-3">
                      <BallOutcomeChip label={d.label} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-score text-[var(--kb-muted)]">
                          {d.overDisplay} · {d.batterName} vs {d.bowlerName}
                        </div>
                        <p className="text-sm text-[var(--kb-text-soft)] mt-0.5">{d.commentary}</p>
                      </div>
                    </div>
                  ))}
                  {keyHighlights.length === 0 && (
                    <p className="py-6 text-center text-sm text-[var(--kb-muted)]">
                      Key boundaries and wickets appear here as play progresses.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 9. MATCH INFO */}
          {activeTab === 'info' && (
            <div className="surface-card rounded-2xl p-6 divide-y divide-[var(--kb-border)] text-sm">
              {[
                { label: 'Match Title', value: snapshot.title },
                { label: 'Format', value: `${snapshot.format} (${snapshot.maxOvers} overs per side)` },
                { label: 'Venue', value: snapshot.venue },
                { label: 'Status', value: `${snapshot.status} · ${snapshot.statusNote}` },
                { label: 'Teams', value: `${snapshot.teamA} (${snapshot.teamACode}) vs ${snapshot.teamB} (${snapshot.teamBCode})` },
                { label: 'Extras', value: `${snapshot.extras.total} (${snapshot.extras.wides} wd, ${snapshot.extras.noBalls} nb)` },
                { label: 'Last Sequence ID', value: `#${snapshot.lastSeq}` },
                { label: 'Match ID', value: snapshot.matchId },
              ].map((row) => (
                <div key={row.label} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-xs text-[var(--kb-muted)]">{row.label}</span>
                  <span className="font-medium text-[var(--kb-text)] sm:text-right">{row.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Companion Column */}
        <div className="xl:col-span-4 space-y-6">
          <div className="surface-card rounded-2xl p-6">
            <ManhattanChart overs={snapshot.overSummaries} innings={snapshot.innings} />
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-5">
            <h3 className="font-display text-2xl font-bold text-[var(--kb-text)]">Match Pulse</h3>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-score">
                <span className="text-[var(--kb-accent-text)] font-bold">4s: {totalFours}</span>
                <span className="text-[var(--kb-muted)] font-sans">Boundary Mix</span>
                <span className="text-[var(--kb-sky-text)] font-bold">6s: {totalSixes}</span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--kb-surface)] border border-[var(--kb-border)]">
                <div
                  className="bg-gradient-to-r from-[#22C55E] to-[#C6FF3D] transition-all duration-300"
                  style={{ width: `${(totalFours / totalBoundaries) * 100}%` }}
                />
                <div
                  className="bg-gradient-to-r from-[#38BDF8] to-[#8B5CF6] transition-all duration-300"
                  style={{ width: `${(totalSixes / totalBoundaries) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--kb-muted)]">
                <span>Runs Breakdown</span>
                <span className="font-score text-[var(--kb-text-soft)]">
                  {Math.round((boundaryRuns / scoreTotal) * 100)}% boundaries
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--kb-surface)] border border-[var(--kb-border)]">
                <div className="bg-[#C6FF3D]" style={{ width: `${(boundaryRuns / scoreTotal) * 100}%` }} />
                <div className="bg-[#38BDF8]" style={{ width: `${(runningRuns / scoreTotal) * 100}%` }} />
                <div className="bg-[#FF7043]" style={{ width: `${(snapshot.extras.total / scoreTotal) * 100}%` }} />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--kb-muted)] font-score">
                <span className="text-[var(--kb-accent-text)]">Boundaries {boundaryRuns}</span>
                <span className="text-[var(--kb-sky-text)]">Running {runningRuns}</span>
                <span className="text-[var(--kb-orange-text)]">Extras {snapshot.extras.total}</span>
              </div>
            </div>

            <div className="divide-y divide-[var(--kb-border)] text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--kb-muted)]">Projected ({snapshot.maxOvers} ov)</span>
                <span className="font-score text-[var(--kb-text)] font-bold text-base">
                  {snapshot.legalBalls > 0 ? Math.round(snapshot.runRate * snapshot.maxOvers) : '—'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--kb-muted)]">Current Over</span>
                <span className="font-score text-[var(--kb-accent-text)] font-bold text-base">
                  {snapshot.currentOverRuns} ({snapshot.currentOverLegalBalls}/6)
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-[var(--kb-muted)]">Event Sequence</span>
                <span className="font-score text-[var(--kb-purple-text)] font-bold text-base">#{snapshot.lastSeq}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
