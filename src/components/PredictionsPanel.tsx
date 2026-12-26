import { useCallback, useEffect, useState } from 'react';
import { Lock, CheckCircle2, AlertCircle, Target, Flame, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from './ToastProvider';
import type {
  MatchStateSnapshot,
  PredictionBucket,
  PredictionsResponse,
  PublicUser,
} from '../types';

interface PredictionsPanelProps {
  snapshot: MatchStateSnapshot;
  user: PublicUser | null;
  onRequireAuth: () => void;
  onPredicted?: () => void;
  compact?: boolean;
}

const BUCKETS: Array<{
  value: PredictionBucket;
  title: string;
  desc: string;
  activeCls: string;
  accentText: string;
}> = [
  {
    value: '0-5',
    title: '0–5 RUNS',
    desc: 'Tight bowling or wicket',
    activeCls: 'border-[#38BDF8] bg-[#38BDF8]/16 shadow-[0_0_24px_-8px_rgba(56,189,248,0.5)]',
    accentText: 'text-[#38BDF8]',
  },
  {
    value: '6-10',
    title: '6–10 RUNS',
    desc: 'Steady strike rotation',
    activeCls: 'border-[#C6FF3D] bg-[#C6FF3D]/16 shadow-[0_0_24px_-8px_rgba(198,255,61,0.5)]',
    accentText: 'text-[#C6FF3D]',
  },
  {
    value: '11+',
    title: '11+ RUNS',
    desc: 'Explosive boundary over',
    activeCls: 'border-[#FF7043] bg-[#FF7043]/16 shadow-[0_0_24px_-8px_rgba(255,112,67,0.55)]',
    accentText: 'text-[#FF7043]',
  },
];

export function PredictionsPanel({
  snapshot,
  user,
  onRequireAuth,
  onPredicted,
  compact = false,
}: PredictionsPanelProps) {
  const [data, setData] = useState<PredictionsResponse | null>(null);
  const [selected, setSelected] = useState<PredictionBucket>('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { pushToast } = useToast();

  const loadPredictions = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getPredictions(snapshot.matchId);
      setData(res);
    } catch {
      // ignore transient error
    }
  }, [user, snapshot.matchId]);

  useEffect(() => {
    void loadPredictions();
  }, [loadPredictions, snapshot.currentOverNumber, snapshot.innings, snapshot.status]);

  const targetOverNumber =
    snapshot.currentOverLegalBalls === 0 && snapshot.status === 'LIVE'
      ? snapshot.currentOverNumber
      : snapshot.currentOverNumber + 1;

  const isTargetAvailable = snapshot.status === 'LIVE' && targetOverNumber < snapshot.maxOvers;
  const existingForTarget = data?.predictions.find(
    (p) => p.innings === snapshot.innings && p.overNumber === targetOverNumber
  );

  const ballsLeftInCurrentOver = Math.max(0, 6 - snapshot.currentOverLegalBalls);
  const overProgressPct = Math.round((snapshot.currentOverLegalBalls / 6) * 100);

  const handleSubmit = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.submitPrediction(selected, targetOverNumber, snapshot.matchId);
      const msg = `Locked in ${selected} runs for Over ${targetOverNumber + 1}.`;
      setFeedback({ type: 'success', text: msg });
      pushToast('success', 'Prediction locked', msg);
      await loadPredictions();
      onPredicted?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit prediction.';
      setFeedback({ type: 'error', text: msg });
      pushToast('error', 'Prediction not saved', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-slide-fade">
      <div
        className={
          compact
            ? 'space-y-5'
            : 'relative rounded-2xl p-[1px] bg-gradient-to-br from-[#FF7043]/45 via-[#C6FF3D]/30 to-[#8B5CF6]/40 shadow-2xl shadow-black/30'
        }
      >
        <div
          className={
            compact
              ? 'space-y-5'
              : 'rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 sm:p-7 space-y-6 seam-pattern'
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[var(--kb-orange-text)] font-semibold">
                <Target className="w-3.5 h-3.5" />
                <span>Prediction Arena · Innings {snapshot.innings}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] tracking-tight leading-tight">
                PREDICT THE NEXT OVER.
              </h2>
              <p className="text-sm text-[var(--kb-muted)]">
                {snapshot.status !== 'LIVE'
                  ? 'Predictions resume when live play starts.'
                  : snapshot.currentOverLegalBalls === 0
                  ? `Over ${targetOverNumber + 1} is about to begin — lock your pick before ball one.`
                  : `Over ${snapshot.currentOverNumber + 1} is locked. Predict Over ${targetOverNumber + 1} now.`}
              </p>
            </div>
            {user && (
              <div className="text-right">
                <div className="text-xs text-[var(--kb-muted)] font-medium">Arena Points</div>
                <div className="font-score text-5xl font-bold text-[var(--kb-accent-text)] leading-none mt-0.5 tabular-nums">
                  {data?.totalPoints ?? 0}
                  <span className="text-base text-[var(--kb-muted)] ml-1">pts</span>
                </div>
              </div>
            )}
          </div>

          {/* Live Over Countdown Progress Bar driven by actual match legal balls */}
          {snapshot.status === 'LIVE' && (
            <div className="space-y-2 p-4 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--kb-text-soft)] font-medium">
                  <Clock className="w-3.5 h-3.5 text-[var(--kb-sky-text)]" />
                  {snapshot.currentOverLegalBalls === 0
                    ? `Over ${targetOverNumber + 1} window open`
                    : `Current over progress · ${snapshot.currentOverLegalBalls}/6 legal balls`}
                </span>
                <span className="font-score text-sm text-[var(--kb-accent-text)] font-bold">
                  {snapshot.currentOverLegalBalls === 0
                    ? 'Closing on ball 1'
                    : `${ballsLeftInCurrentOver} ball${ballsLeftInCurrentOver === 1 ? '' : 's'} until Over ${targetOverNumber + 1}`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--kb-card-hover)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#38BDF8] via-[#C6FF3D] to-[#FF7043] transition-all duration-300"
                  style={{ width: `${overProgressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-[var(--kb-muted)] border-y border-[var(--kb-border)] py-3">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[var(--kb-accent-text)]" />
              Exact bucket: <strong className="text-[var(--kb-accent-text)] font-score text-sm">10 pts</strong>
            </span>
            <span>
              Adjacent bucket: <strong className="text-[var(--kb-sky-text)] font-score text-sm">3 pts</strong>
            </span>
            <span>
              Miss: <strong className="text-[var(--kb-text)] font-score text-sm">0 pts</strong>
            </span>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-center gap-2 p-3.5 rounded-xl text-sm ${
                feedback.type === 'success'
                  ? 'bg-[#C6FF3D]/14 border border-[#C6FF3D]/40 text-[var(--kb-text)]'
                  : 'bg-[#FF7043]/12 border border-[#FF7043]/40 text-[#FF7043]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--kb-accent-text)] shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#FF7043] shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {existingForTarget ? (
            <div className="p-5 rounded-xl bg-[var(--kb-surface)] border border-[#C6FF3D]/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#C6FF3D]/15 flex items-center justify-center">
                  <Lock className="w-4 h-4 text-[var(--kb-accent-text)]" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--kb-text)]">
                    Locked for Over {targetOverNumber + 1}:{' '}
                    <span className="font-score text-base text-[var(--kb-accent-text)]">
                      {existingForTarget.bucket} RUNS
                    </span>
                  </div>
                  <div className="text-xs text-[var(--kb-muted)]">Result and points calculate automatically at over end.</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-3 gap-4">
                {BUCKETS.map((b) => {
                  const active = selected === b.value;
                  return (
                    <button
                      key={b.value}
                      type="button"
                      disabled={!isTargetAvailable}
                      onClick={() => setSelected(b.value)}
                      className={`p-6 rounded-2xl border text-left transition-all duration-150 disabled:opacity-50 ${
                        active
                          ? `${b.activeCls} -translate-y-1`
                          : 'bg-[var(--kb-surface)] border-[var(--kb-border)] text-[var(--kb-text-soft)] hover:bg-[var(--kb-card-hover)] hover:border-slate-400/30'
                      }`}
                    >
                      <div className={`font-score text-3xl font-bold leading-none ${active ? b.accentText : 'text-[var(--kb-text)]'}`}>
                        {b.title}
                      </div>
                      <div className="text-xs text-[var(--kb-muted)] mt-2">{b.desc}</div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!isTargetAvailable || submitting}
                onClick={handleSubmit}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold hover:bg-[#d2ff61] transition-all disabled:opacity-50 shadow-[0_0_24px_-6px_rgba(198,255,61,0.6)]"
              >
                {!user
                  ? 'Sign in to lock prediction'
                  : submitting
                  ? 'Locking prediction...'
                  : `Lock ${selected} for Over ${targetOverNumber + 1}`}
              </button>
            </div>
          )}
        </div>
      </div>

      {user && (
        <div
          className={
            compact ? 'space-y-3 border-t border-[var(--kb-border)] pt-5' : 'surface-card rounded-2xl p-6 space-y-4'
          }
        >
          <h3 className="font-display text-2xl font-bold text-[var(--kb-text)]">Prediction History</h3>
          {data && data.predictions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-[var(--kb-muted)] border-b border-[var(--kb-border)]">
                    <th className="py-2.5 text-left font-medium">Over</th>
                    <th className="py-2.5 text-left font-medium">Pick</th>
                    <th className="py-2.5 text-right font-medium">Actual</th>
                    <th className="py-2.5 text-right font-medium">Points</th>
                    <th className="py-2.5 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--kb-border)] font-score">
                  {data.predictions.map((p) => (
                    <tr key={p.id} className="kb-hover">
                      <td className="py-2.5 text-[var(--kb-text)]">
                        Inn {p.innings} · Ov {p.overNumber + 1}
                      </td>
                      <td className="py-2.5 text-[var(--kb-sky-text)]">{p.bucket}</td>
                      <td className="py-2.5 text-right text-[var(--kb-text-soft)]">
                        {p.actualRuns === null ? '—' : p.actualRuns}
                      </td>
                      <td
                        className={`py-2.5 text-right font-bold ${
                          p.pointsEarned === 10
                            ? 'text-[var(--kb-accent-text)]'
                            : p.pointsEarned === 3
                            ? 'text-[var(--kb-sky-text)]'
                            : 'text-[var(--kb-muted)]'
                        }`}
                      >
                        {p.pointsEarned === null ? '—' : `+${p.pointsEarned}`}
                      </td>
                      <td className="py-2.5 text-right font-sans text-xs text-[var(--kb-muted)]">
                        {p.status === 'SCORED' ? 'Scored' : 'Locked'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[var(--kb-muted)] py-4">
              No predictions submitted yet. Lock in your call for Over {targetOverNumber + 1} to earn points.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
