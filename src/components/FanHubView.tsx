import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock, Sparkles, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from './ToastProvider';
import type {
  AchievementItem,
  DailyQuizResponse,
  PublicUser,
  QuizLeaderboardEntry,
  QuizSubmitResponse,
} from '../types';

interface FanHubViewProps {
  user: PublicUser | null;
  onRequireAuth: () => void;
}

export function FanHubView({ user, onRequireAuth }: FanHubViewProps) {
  const { pushToast } = useToast();
  const [quiz, setQuiz] = useState<DailyQuizResponse | null>(null);
  const [quizLb, setQuizLb] = useState<QuizLeaderboardEntry[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitResult, setSubmitResult] = useState<QuizSubmitResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, lbRes] = await Promise.all([api.getDailyQuiz(), api.getQuizLeaderboard()]);
      setQuiz(qRes);
      setQuizLb(lbRes.leaderboard);
      if (user) {
        const achRes = await api.getAchievements();
        setAchievements(achRes.achievements);
      }
    } catch {
      // handled gracefully in empty state
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!quiz) return;
    if (Object.keys(answers).length < quiz.questions.length) {
      pushToast('error', 'Incomplete quiz', 'Please answer all quiz questions before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitDailyQuiz(answers);
      setSubmitResult(res);
      setQuizLb(res.leaderboard);
      pushToast('success', `Quiz scored ${res.score}/${res.totalQuestions}!`);
      if (res.newlyUnlocked.length > 0) {
        pushToast('info', `Unlocked ${res.newlyUnlocked.length} new badge(s)!`);
      }
      const achRes = await api.getAchievements();
      setAchievements(achRes.achievements);
    } catch (err) {
      pushToast('error', 'Quiz submission failed', err instanceof Error ? err.message : 'Unable to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !quiz) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="surface-card rounded-2xl h-56" />
        <div className="surface-card rounded-2xl h-48" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[var(--kb-accent-text)]">
            <Award className="w-4 h-4" />
            Fan Gamification · Daily Quiz &amp; Badges
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--kb-text)] mt-1">
            Quiz &amp; Achievements
          </h1>
          <p className="text-sm text-[var(--kb-muted)] mt-0.5">
            Test your cricket knowledge, unlock badges from real activity, and climb the Quiz Leaderboard.
          </p>
        </div>
        {quiz && (
          <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-4 py-2 text-xs text-[var(--kb-muted)]">
            Daily Edition · <strong className="text-[var(--kb-text)]">{quiz.quizDate}</strong>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Daily Quiz */}
        <div className="lg:col-span-2 surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--kb-text)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C6FF3D]" />
              Daily Cricket Quiz
            </h2>
            {submitResult && (
              <span className="px-3 py-1 rounded-full bg-[#C6FF3D]/15 text-[#C6FF3D] text-xs font-bold">
                Score: {submitResult.score}/{submitResult.totalQuestions}
              </span>
            )}
          </div>

          {!quiz || quiz.questions.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--kb-muted)]">No quiz questions loaded yet.</div>
          ) : (
            <div className="space-y-4">
              {quiz.questions.map((q, qi) => {
                const breakdown = submitResult?.breakdown.find((b) => b.id === q.id);
                const revealedCorrect = breakdown?.correctIndex ?? q.correctIndex;
                const revealedExp = breakdown?.explanation ?? q.explanation;

                return (
                  <div key={q.id} className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--kb-text)]">
                        {qi + 1}. {q.question}
                      </p>
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--kb-card)] text-[var(--kb-muted)] shrink-0">
                        {q.category}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => {
                        const selected = answers[q.id] === oi;
                        const isCorrectOpt = revealedCorrect === oi;
                        let style =
                          'border-[var(--kb-border)] bg-[var(--kb-card)] text-[var(--kb-text-soft)] hover:bg-[var(--kb-card-hover)]';
                        if (selected && revealedCorrect === undefined) {
                          style = 'border-[#C6FF3D] bg-[#C6FF3D]/15 text-[var(--kb-text)]';
                        } else if (revealedCorrect !== undefined && isCorrectOpt) {
                          style = 'border-[#C6FF3D] bg-[#C6FF3D]/20 text-[var(--kb-text)]';
                        } else if (breakdown && selected && !breakdown.isCorrect) {
                          style = 'border-[#FF7043] bg-[#FF7043]/15 text-[#FF7043]';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                            className={`text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition-all ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {revealedExp && (
                      <p className="text-xs text-[var(--kb-muted)] pt-1 border-t border-[var(--kb-border)]">
                        {revealedExp}
                      </p>
                    )}
                  </div>
                );
              })}

              <button
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-bold hover:bg-[#d2ff61] disabled:opacity-50"
              >
                {user ? (submitting ? 'Scoring Quiz…' : 'Submit Quiz Answers') : 'Sign In to Submit Quiz'}
              </button>
            </div>
          )}
        </div>

        {/* Quiz Leaderboard */}
        <div className="surface-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-[var(--kb-text)] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#C6FF3D]" />
            Quiz Leaderboard
          </h3>
          {quizLb.length === 0 ? (
            <p className="text-xs text-[var(--kb-muted)] py-8 text-center">
              Be the first fan to post a Daily Quiz score!
            </p>
          ) : (
            <div className="space-y-2">
              {quizLb.map((entry) => (
                <div
                  key={entry.userId}
                  className="flex items-center justify-between rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#C6FF3D]/15 text-[#C6FF3D] font-bold flex items-center justify-center shrink-0">
                      {entry.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--kb-text)] truncate">{entry.fullName}</div>
                      <div className="text-[10px] text-[var(--kb-muted)]">
                        {entry.quizzesPlayed} quiz{entry.quizzesPlayed === 1 ? '' : 'zes'}
                      </div>
                    </div>
                  </div>
                  <span className="font-score text-lg font-bold text-[#C6FF3D] shrink-0">
                    {entry.totalScore}/{entry.totalQuestions}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[var(--kb-text)]">Achievement Badges</h2>
          {!user && (
            <button
              onClick={onRequireAuth}
              className="text-xs font-semibold text-[#C6FF3D] hover:underline"
            >
              Sign in to track your badges →
            </button>
          )}
        </div>

        {!user ? (
          <p className="text-sm text-[var(--kb-muted)]">
            Sign in to unlock achievements like First Prediction, Perfect Over, Super Fan, and Quiz Ace.
          </p>
        ) : achievements.length === 0 ? (
          <p className="text-sm text-[var(--kb-muted)]">No achievements available yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-4 space-y-2 ${
                  a.unlocked
                    ? 'bg-[#C6FF3D]/10 border-[#C6FF3D]/40'
                    : 'bg-[var(--kb-surface)] border-[var(--kb-border)] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[var(--kb-text)]">{a.name}</div>
                  {a.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-[#C6FF3D] shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[var(--kb-muted)] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[var(--kb-muted)]">{a.description}</p>
                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-[var(--kb-border)]">
                  <span className="uppercase tracking-wider text-[var(--kb-muted)]">{a.category}</span>
                  <span className={a.unlocked ? 'text-[#C6FF3D] font-semibold' : 'text-[var(--kb-muted)]'}>
                    {a.unlocked ? 'Unlocked' : a.thresholdNote}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
