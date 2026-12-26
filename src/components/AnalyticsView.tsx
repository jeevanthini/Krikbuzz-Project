import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Flame,
  Gauge,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  MatchAnalyticsResponse,
  MatchHighlightItem,
  MatchIntelligenceResponse,
  MatchStateSnapshot,
} from '../types';

interface AnalyticsViewProps {
  snapshot: MatchStateSnapshot;
  lastHighlight: MatchHighlightItem | null;
}

export function AnalyticsView({ snapshot, lastHighlight }: AnalyticsViewProps) {
  const [analytics, setAnalytics] = useState<MatchAnalyticsResponse | null>(null);
  const [intelligence, setIntelligence] = useState<MatchIntelligenceResponse | null>(null);
  const [highlights, setHighlights] = useState<MatchHighlightItem[]>([]);
  const [hlInnings, setHlInnings] = useState<'ALL' | '1' | '2'>('ALL');
  const [hlOver, setHlOver] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      const [aRes, hRes] = await Promise.all([
        api.getAnalytics(snapshot.matchId),
        api.getHighlights(
          snapshot.matchId,
          hlInnings === 'ALL' ? undefined : Number(hlInnings),
          hlOver.trim() !== '' ? Number(hlOver) - 1 : undefined
        ),
      ]);
      setAnalytics(aRes);
      setHighlights(hRes.highlights);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load match analytics.');
    } finally {
      setLoading(false);
    }
  }, [snapshot.matchId, hlInnings, hlOver]);

  const loadIntelligence = useCallback(async () => {
    setAiLoading(true);
    try {
      const res = await api.getIntelligence(snapshot.matchId);
      setIntelligence(res);
    } catch {
      // keep previous state if transient failure
    } finally {
      setAiLoading(false);
    }
  }, [snapshot.matchId]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics, snapshot.lastSeq]);

  useEffect(() => {
    void loadIntelligence();
  }, [loadIntelligence]);

  useEffect(() => {
    if (!lastHighlight) return;
    if (hlInnings !== 'ALL' && Number(hlInnings) !== lastHighlight.innings) return;
    if (hlOver.trim() !== '' && Number(hlOver) - 1 !== lastHighlight.overNumber) return;
    setHighlights((prev) =>
      prev.some((h) => h.seq === lastHighlight.seq && h.kind === lastHighlight.kind)
        ? prev
        : [lastHighlight, ...prev].slice(0, 60)
    );
  }, [lastHighlight, hlInnings, hlOver]);

  if (loading && !analytics) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="surface-card rounded-2xl h-36" />
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="surface-card rounded-2xl h-72" />
          <div className="surface-card rounded-2xl h-72" />
        </div>
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="surface-card rounded-2xl p-10 text-center space-y-3">
        <p className="text-sm text-[#FF7043]">{error}</p>
        <button
          onClick={() => void loadAnalytics()}
          className="px-4 py-2 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!analytics) return null;

  const inn1 = analytics.overComparison.firstInnings;
  const inn2 = analytics.overComparison.secondInnings;
  const activeSeries = snapshot.innings === 2 ? inn2 : inn1;
  const maxRunsOver = Math.max(
    12,
    ...inn1.map((o) => o.runs),
    ...inn2.map((o) => o.runs)
  );
  const maxCumScore = Math.max(
    40,
    ...inn1.map((o) => o.endScore),
    ...inn2.map((o) => o.endScore)
  );
  const maxOverCount = Math.max(6, inn1.length, inn2.length);

  const chartW = 560;
  const chartH = 210;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const toPoints = (series: typeof inn1) => {
    if (series.length === 0) return '';
    const coords = [{ x: padL, y: padT + plotH }];
    series.forEach((pt) => {
      const x = padL + (pt.over / maxOverCount) * plotW;
      const y = padT + plotH - (pt.endScore / maxCumScore) * plotH;
      coords.push({ x, y });
    });
    return coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border border-[var(--kb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[var(--kb-accent-text)]">
            <BarChart3 className="w-4 h-4" />
            Live Match Analytics · Real SQLite Deliveries
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--kb-text)] mt-1">
            {snapshot.teamA} vs {snapshot.teamB}
          </h1>
          <p className="text-sm text-[var(--kb-muted)] mt-0.5">
            {snapshot.battingTeam} {snapshot.score}/{snapshot.wickets} ({snapshot.overs} ov) · CRR {snapshot.runRate.toFixed(2)}
            {snapshot.requiredRunRate !== null ? ` · RRR ${snapshot.requiredRunRate.toFixed(2)}` : ''}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
          <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-4 py-2.5">
            <div className="text-[11px] text-[var(--kb-muted)] uppercase">Boundaries</div>
            <div className="font-score text-xl font-bold text-[#C6FF3D]">
              {analytics.totals.fours}×4 · {analytics.totals.sixes}×6
            </div>
          </div>
          <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-4 py-2.5">
            <div className="text-[11px] text-[var(--kb-muted)] uppercase">Boundary Runs</div>
            <div className="font-score text-xl font-bold text-[#38BDF8]">
              {analytics.totals.boundaryRunPct}%
            </div>
          </div>
          <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-4 py-2.5">
            <div className="text-[11px] text-[var(--kb-muted)] uppercase">Dot-Ball %</div>
            <div className="font-score text-xl font-bold text-[#FF7043]">
              {analytics.totals.dotBallPct}%
            </div>
          </div>
          <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-4 py-2.5">
            <div className="text-[11px] text-[var(--kb-muted)] uppercase">Projected (Est.)</div>
            <div className="font-score text-xl font-bold text-[#8B5CF6]">
              {analytics.projectedFinalScore ?? '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Live Match Momentum Meter */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-3 border border-[var(--kb-border)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5 text-[#C6FF3D]" />
            <h2 className="font-display text-lg font-bold text-[var(--kb-text)]">
              Live Match Momentum Meter
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30">
              Analytical Estimate
            </span>
          </div>
          <span className="text-xs text-[var(--kb-muted)]">
            Last 12 balls: {analytics.momentum.recentRunRate.toFixed(2)} RPO · {analytics.momentum.recentWickets} wkt
          </span>
        </div>

        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-[#C6FF3D]">
            {analytics.momentum.battingTeam} ({analytics.momentum.battingPct}%)
          </span>
          <span className="text-[var(--kb-muted)]">Edge: {analytics.momentum.leaderTeam}</span>
          <span className="text-[#38BDF8]">
            {analytics.momentum.bowlingTeam} ({analytics.momentum.bowlingPct}%)
          </span>
        </div>

        <div className="h-3.5 rounded-full overflow-hidden bg-[var(--kb-surface)] border border-[var(--kb-border)] flex">
          <div
            className="h-full bg-gradient-to-r from-[#C6FF3D] to-[#84cc16] transition-all duration-500"
            style={{ width: `${analytics.momentum.battingPct}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-[#0ea5e9] to-[#38BDF8] transition-all duration-500"
            style={{ width: `${analytics.momentum.bowlingPct}%` }}
          />
        </div>

        <p className="text-[11px] text-[var(--kb-muted)]">{analytics.momentum.disclaimer}</p>
      </div>

      {/* Charts Row: Run Progression & Over-by-Over Comparison */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[var(--kb-text)] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#C6FF3D]" />
              Run Progression & Wicket Markers
            </h3>
            <span className="text-xs text-[var(--kb-muted)]">Cumulative</span>
          </div>

          {analytics.insufficientData || activeSeries.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[var(--kb-muted)]">
              Waiting for recorded deliveries…
            </div>
          ) : (
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + plotH * (1 - t);
                const val = Math.round(maxCumScore * t);
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      x2={chartW - padR}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-500/20"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 6}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[var(--kb-muted)] text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {inn1.length > 0 && (
                <polyline
                  fill="none"
                  stroke="#C6FF3D"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={toPoints(inn1)}
                />
              )}
              {inn2.length > 0 && (
                <polyline
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={toPoints(inn2)}
                />
              )}

              {activeSeries.map((pt) => {
                const x = padL + (pt.over / maxOverCount) * plotW;
                const y = padT + plotH - (pt.endScore / maxCumScore) * plotH;
                return (
                  <g key={`p-${pt.innings}-${pt.over}`}>
                    <circle
                      cx={x}
                      cy={y}
                      r={pt.wickets > 0 ? 5.5 : 3.5}
                      fill={pt.wickets > 0 ? '#FF7043' : snapshot.innings === 2 ? '#38BDF8' : '#C6FF3D'}
                    >
                      <title>
                        Ov {pt.over}: {pt.endScore} runs ({pt.runs} in over, {pt.wickets} wkt)
                      </title>
                    </circle>
                    <text
                      x={x}
                      y={chartH - 8}
                      textAnchor="middle"
                      className="fill-[var(--kb-muted)] text-[10px]"
                    >
                      {pt.over}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
          <div className="flex items-center gap-4 text-xs text-[var(--kb-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C6FF3D]" /> 1st Innings
            </span>
            {inn2.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" /> 2nd Innings
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF7043]" /> Wicket Over
            </span>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[var(--kb-text)] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
              Over-by-Over Runs Comparison
            </h3>
            <span className="text-xs text-[var(--kb-muted)]">Per over</span>
          </div>

          <div className="h-52 flex items-end gap-2 pt-4 overflow-x-auto pb-2">
            {Array.from({ length: Math.max(inn1.length, inn2.length) }, (_, idx) => idx + 1).map((ov) => {
              const o1 = inn1.find((p) => p.over === ov);
              const o2 = inn2.find((p) => p.over === ov);
              return (
                <div key={ov} className="flex-1 min-w-[28px] flex flex-col items-center gap-1.5">
                  <div className="w-full h-36 flex items-end justify-center gap-1">
                    {o1 && (
                      <div
                        title={`Inn 1 Ov ${ov}: ${o1.runs} runs, ${o1.wickets} wkt`}
                        className={`w-3 rounded-t-md transition-all ${
                          o1.wickets > 0 ? 'bg-[#FF7043]' : 'bg-[#C6FF3D]'
                        }`}
                        style={{ height: `${Math.max(8, (o1.runs / maxRunsOver) * 100)}%` }}
                      />
                    )}
                    {o2 && (
                      <div
                        title={`Inn 2 Ov ${ov}: ${o2.runs} runs, ${o2.wickets} wkt`}
                        className={`w-3 rounded-t-md transition-all ${
                          o2.wickets > 0 ? 'bg-rose-500' : 'bg-[#38BDF8]'
                        }`}
                        style={{ height: `${Math.max(8, (o2.runs / maxRunsOver) * 100)}%` }}
                      />
                    )}
                  </div>
                  <span className="text-[10px] text-[var(--kb-muted)] font-mono">O{ov}</span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--kb-border)]">
            {analytics.phases.map((ph) => (
              <div key={ph.label} className="rounded-xl bg-[var(--kb-surface)] p-2.5 border border-[var(--kb-border)]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--kb-muted)]">
                  {ph.label} ({ph.range})
                </div>
                <div className="font-score text-lg font-bold text-[var(--kb-text)] mt-0.5">
                  {ph.runs}/{ph.wickets}
                </div>
                <div className="text-[11px] text-[var(--kb-muted)]">
                  RR {ph.runRate} · {ph.dotPct}% dots
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Match Intelligence */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 border border-[#8B5CF6]/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#8B5CF6]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--kb-text)] flex items-center gap-2">
                AI Match Intelligence
                {intelligence && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#8B5CF6]/15 text-[#8B5CF6]">
                    {intelligence.source === 'ai' ? 'Gemini AI · Estimate' : 'Analytical Estimate'}
                  </span>
                )}
              </h2>
              <p className="text-xs text-[var(--kb-muted)]">
                Grounded strictly in recorded deliveries. Projections &amp; win share are analytical estimates.
              </p>
            </div>
          </div>
          <button
            onClick={() => void loadIntelligence()}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] hover:bg-[var(--kb-card-hover)] text-xs font-semibold text-[var(--kb-text)] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
            Refresh Insights
          </button>
        </div>

        {intelligence ? (
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#C6FF3D]">Match Situation</div>
              <p className="text-[var(--kb-text-soft)] leading-relaxed">{intelligence.situation}</p>
              <p className="text-xs text-[var(--kb-muted)]">{intelligence.projectedScoreNote}</p>
            </div>
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">Momentum &amp; Win Share (Est.)</div>
              <p className="text-[var(--kb-text-soft)] leading-relaxed">{intelligence.momentumSummary}</p>
              <p className="text-xs text-[var(--kb-muted)]">{intelligence.winProbabilityNote}</p>
            </div>
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#FF7043]">Batting &amp; Bowling Insights</div>
              <p className="text-[var(--kb-text-soft)]">{intelligence.battingInsight}</p>
              <p className="text-[var(--kb-text-soft)]">{intelligence.bowlingInsight}</p>
            </div>
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">Key Turning Points</div>
              {intelligence.turningPoints.length === 0 ? (
                <p className="text-xs text-[var(--kb-muted)]">No major turning points recorded yet.</p>
              ) : (
                <ul className="space-y-1 text-[var(--kb-text-soft)] list-disc list-inside">
                  {intelligence.turningPoints.map((tp, i) => (
                    <li key={i}>{tp}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="text-sm text-[var(--kb-muted)] py-4">Generating intelligence from match records…</div>
        )}
      </div>

      {/* Automatic Match Highlights & Wicket Timeline */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 surface-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-[var(--kb-text)] flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FF7043]" />
              Automatic Match Highlights
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={hlInnings}
                onChange={(e) => setHlInnings(e.target.value as 'ALL' | '1' | '2')}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--kb-surface)] border border-[var(--kb-border)] text-[var(--kb-text)]"
                aria-label="Filter highlights by innings"
              >
                <option value="ALL">All Innings</option>
                <option value="1">1st Innings</option>
                <option value="2">2nd Innings</option>
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={hlOver}
                onChange={(e) => setHlOver(e.target.value)}
                placeholder="Over #"
                className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--kb-surface)] border border-[var(--kb-border)] text-[var(--kb-text)]"
                aria-label="Filter highlights by over"
              />
            </div>
          </div>

          {highlights.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--kb-muted)]">
              No highlights match your current filter.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {highlights.map((h) => {
                const badgeCls =
                  h.kind === 'WICKET'
                    ? 'bg-[#FF7043]/20 text-[#FF7043] border-[#FF7043]/35'
                    : h.kind === 'SIX'
                    ? 'bg-[#C6FF3D]/20 text-[#C6FF3D] border-[#C6FF3D]/35'
                    : 'bg-[#38BDF8]/20 text-[#38BDF8] border-[#38BDF8]/35';
                return (
                  <div
                    key={`${h.seq}-${h.kind}`}
                    className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3.5 flex items-start gap-3"
                  >
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border shrink-0 ${badgeCls}`}>
                      {h.kind}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[var(--kb-text)]">{h.title}</div>
                      <p className="text-xs text-[var(--kb-muted)] mt-0.5">{h.summary}</p>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--kb-muted)] shrink-0">
                      I{h.innings} · O{h.overNumber + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-[var(--kb-text)] flex items-center gap-2">
            <Target className="w-4 h-4 text-[#FF7043]" />
            Wicket Timeline &amp; Partnership
          </h3>
          <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3.5">
            <div className="text-[11px] uppercase text-[var(--kb-muted)]">Current Partnership</div>
            <div className="font-score text-2xl font-bold text-[#C6FF3D] mt-0.5">
              {analytics.partnership.runs} <span className="text-sm text-[var(--kb-muted)]">({analytics.partnership.balls} balls)</span>
            </div>
            <div className="text-xs text-[var(--kb-text-soft)] mt-1">
              {analytics.partnership.batter1} &amp; {analytics.partnership.batter2}
            </div>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {analytics.wicketTimeline.length === 0 ? (
              <p className="text-xs text-[var(--kb-muted)] py-4 text-center">No wickets fallen in this innings yet.</p>
            ) : (
              analytics.wicketTimeline.map((w) => (
                <div
                  key={w.wicketNumber}
                  className="flex items-center justify-between rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#FF7043]/20 text-[#FF7043] font-bold flex items-center justify-center">
                      {w.wicketNumber}
                    </span>
                    <span className="font-semibold text-[var(--kb-text)]">{w.batterName}</span>
                  </div>
                  <span className="font-score text-sm text-[var(--kb-text-soft)]">
                    {w.score} ({w.overs})
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="pt-2 border-t border-[var(--kb-border)] flex items-center gap-2 text-[11px] text-[var(--kb-muted)]">
            <Zap className="w-3.5 h-3.5 text-[#C6FF3D]" />
            Auto-updates on every live delivery.
          </div>
        </div>
      </div>
    </div>
  );
}
