import { useState } from 'react';
import { Sparkles, Send } from 'lucide-react';
import { api } from '../lib/api';
import type { MatchStateSnapshot, PublicUser } from '../types';

interface StatSnapshot {
  label: string;
  value: string;
}

interface AskEntry {
  id: number;
  question: string;
  answer: string;
  asOfScore: string;
  stats: StatSnapshot[];
}

interface AskMatchPanelProps {
  matchId: string;
  snapshot?: MatchStateSnapshot | null;
  user: PublicUser | null;
  onRequireAuth: () => void;
  compact?: boolean;
}

const AI_BANNER = '/src/assets/images/krik_ai_analytics_1797845320282.jpg';

const SUGGESTED = [
  'Who is the top scorer?',
  'What is the current score?',
  'How many wickets have fallen?',
  'Who is the current bowler?',
  'How many runs were scored in the last over?',
  'Which batters are currently batting?',
];

/** Builds factual visual stat cards strictly from the live database-backed match snapshot */
function buildVerifiedStatCards(snapshot?: MatchStateSnapshot | null): StatSnapshot[] {
  if (!snapshot) return [];
  const topBatter = [...snapshot.battingScorecard].sort((a, b) => b.runs - a.runs)[0];
  const bowler = snapshot.bowlingStats.find((b) => b.isCurrent);
  const cards: StatSnapshot[] = [
    { label: `${snapshot.battingTeamCode} Score`, value: `${snapshot.score}/${snapshot.wickets} (${snapshot.overs})` },
    { label: 'Run Rate', value: snapshot.runRate.toFixed(2) },
  ];
  if (topBatter && topBatter.balls > 0) {
    cards.push({ label: 'Top Scorer', value: `${topBatter.name} ${topBatter.runs}(${topBatter.balls})` });
  }
  if (bowler) {
    cards.push({ label: 'Current Bowler', value: `${bowler.name} ${bowler.wickets}/${bowler.runsConceded}` });
  }
  return cards.slice(0, 4);
}

export function AskMatchPanel({
  matchId,
  snapshot,
  user,
  onRequireAuth,
  compact = false,
}: AskMatchPanelProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AskEntry[]>([]);

  const submitQuestion = async (q: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const clean = q.trim();
    if (!clean) return;

    setLoading(true);
    setError(null);
    setQuestion('');
    try {
      const res = await api.askMatch(clean, matchId);
      setHistory((prev) => [
        ...prev,
        {
          id: Date.now(),
          question: clean,
          answer: res.answer,
          asOfScore: res.asOfScore,
          stats: buildVerifiedStatCards(snapshot),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to answer right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`${
        compact
          ? 'flex flex-col h-[500px]'
          : 'relative rounded-2xl p-[1px] bg-gradient-to-br from-[#8B5CF6]/60 via-[#38BDF8]/35 to-[#C6FF3D]/30 shadow-[0_0_36px_-14px_rgba(139,92,246,0.5)]'
      }`}
    >
      <div
        className={`${
          compact
            ? 'flex flex-col h-full'
            : 'rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl overflow-hidden flex flex-col h-[640px] seam-pattern'
        }`}
      >
        {/* Futuristic Studio Banner Header */}
        <div className={compact ? 'pb-4 border-b border-[var(--kb-border)] shrink-0' : 'relative h-28 shrink-0 overflow-hidden bg-[#080B18] border-b border-white/10'}>
          {!compact && (
            <>
              <img
                src={AI_BANNER}
                alt="Krik AI parabolic cricket analytics studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#080B18]/92 via-[#080B18]/72 to-[#080B18]/50" />
            </>
          )}
          <div className={`${compact ? '' : 'absolute inset-0 px-6 flex items-center justify-between gap-4'}`}>
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center shrink-0 glow-purple">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div className="space-y-0.5">
                <h2 className={`font-display text-2xl font-bold leading-none ${compact ? 'text-[var(--kb-text)]' : 'text-[#F8FAFC]'}`}>
                  Krik AI
                </h2>
                <p className={`text-xs ${compact ? 'text-[var(--kb-muted)]' : 'text-[#CBD5E1]'}`}>
                  Database-grounded cricket analyst · Zero invented statistics
                </p>
              </div>
            </div>
            {snapshot && !compact && (
              <div className="hidden sm:block text-right font-score">
                <div className="text-[11px] font-sans text-[#94A3B8]">Synced Snapshot</div>
                <div className="text-xl font-bold text-[#C6FF3D]">
                  {snapshot.battingTeamCode} {snapshot.score}/{snapshot.wickets} ({snapshot.overs})
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Conversation Area */}
        <div className={`flex-1 overflow-y-auto space-y-5 ${compact ? 'py-4 pr-1' : 'p-6'}`}>
          {history.length === 0 ? (
            <div className="space-y-4 py-2">
              <p className="text-sm text-[var(--kb-muted)]">Suggested live match questions:</p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={loading}
                    onClick={() => submitQuestion(s)}
                    className="text-left px-4 py-3 rounded-xl bg-[var(--kb-surface)] hover:border-[#8B5CF6]/55 hover:bg-[#8B5CF6]/12 border border-[var(--kb-border)] text-xs font-medium text-[var(--kb-text-soft)] transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="space-y-3 animate-ball-pop">
                <div className="flex justify-end">
                  <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-gradient-to-r from-[#8B5CF6]/25 to-[#38BDF8]/20 border border-[#8B5CF6]/45 text-sm text-[var(--kb-text)]">
                    {item.question}
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[92%] px-4 py-3.5 rounded-2xl rounded-bl-sm bg-[var(--kb-surface)] border border-[var(--kb-border)] space-y-3">
                    <p className="text-sm text-[var(--kb-text)] leading-relaxed">{item.answer}</p>

                    {/* Visual Answer Stat Cards from real match state */}
                    {item.stats.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--kb-border)]">
                        {item.stats.map((st) => (
                          <div key={st.label} className="rounded-lg bg-[var(--kb-card)] border border-[var(--kb-border)] px-3 py-2">
                            <div className="text-[10px] text-[var(--kb-muted)]">{st.label}</div>
                            <div className="font-score text-sm font-bold text-[var(--kb-accent-text)] truncate">
                              {st.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-[11px] font-score text-[var(--kb-purple-text)] font-bold">
                      Verified at {item.asOfScore}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[var(--kb-surface)] border border-[#8B5CF6]/40 text-xs text-[var(--kb-purple-text)] font-medium">
                <span>Krik AI is checking live match records</span>
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] animate-dot-1" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-dot-2" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6FF3D] animate-dot-3" />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className={`${compact ? 'pt-3' : 'px-6 py-4'} border-t border-[var(--kb-border)] space-y-2 shrink-0`}>
          {error && <p className="text-xs text-[#FF7043]">{error}</p>}
          {user ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitQuestion(question);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask Krik AI about scores, batters, bowlers, or overs..."
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl kb-input border text-sm placeholder-[#64748B] focus:outline-none focus:border-[#8B5CF6]"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white font-semibold text-sm hover:opacity-95 transition-opacity disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Ask</span>
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={onRequireAuth}
              className="w-full py-2.5 rounded-xl bg-[var(--kb-surface)] hover:bg-[var(--kb-card-hover)] border border-[var(--kb-border)] text-sm font-medium text-[var(--kb-text)] transition-colors"
            >
              Sign in to ask Krik AI live questions
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
