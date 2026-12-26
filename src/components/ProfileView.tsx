import { useEffect, useState } from 'react';
import { Award, Shield, Target, Trophy, User as UserIcon } from 'lucide-react';
import { api } from '../lib/api';
import { UserAvatar } from './TeamCrest';
import type { AppView, LeaderboardEntry, PredictionsResponse, PublicUser } from '../types';

interface ProfileViewProps {
  user: PublicUser;
  leaderboard: LeaderboardEntry[];
  onNavigate: (view: AppView) => void;
}

export function ProfileView({ user, leaderboard, onNavigate }: ProfileViewProps) {
  const [predData, setPredData] = useState<PredictionsResponse | null>(null);
  const rankEntry = leaderboard.find((e) => e.userId === user.id);

  useEffect(() => {
    api
      .getPredictions('demo')
      .then((res) => setPredData(res))
      .catch(() => {});
  }, []);

  const totalPicks = predData?.predictions.length ?? rankEntry?.totalPredictions ?? 0;
  const exactPicks = predData
    ? predData.predictions.filter((p) => p.status === 'SCORED' && p.pointsEarned === 10).length
    : rankEntry?.correctPredictions ?? 0;
  const accuracy = totalPicks > 0 ? Math.round((exactPicks / totalPicks) * 100) : 0;

  return (
    <div className="space-y-6 animate-slide-fade">
      {/* Profile Identity Header */}
      <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-[#C6FF3D]/45 via-[#38BDF8]/30 to-[#8B5CF6]/45">
        <div className="rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 seam-pattern">
          <div className="flex items-center gap-5">
            <UserAvatar name={user.fullName} role={user.role} size="md" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={user.role === 'ADMIN' ? 'text-[var(--kb-sky-text)] font-semibold' : 'text-[var(--kb-accent-text)] font-semibold'}>
                  {user.role === 'ADMIN' ? 'Administrator Account' : 'Fan Member'}
                </span>
                <span aria-hidden="true" className="text-[var(--kb-muted)]">·</span>
                <span className="text-[var(--kb-muted)]">
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h1 className="font-display text-3xl font-bold text-[var(--kb-text)]">{user.fullName}</h1>
              <p className="text-sm text-[var(--kb-muted)]">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('predictions')}
              className="px-4 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-xs font-semibold hover:bg-[#d2ff61] transition-colors"
            >
              Prediction Arena
            </button>
            <button
              onClick={() => onNavigate('leaderboard')}
              className="px-4 py-2.5 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] text-xs font-semibold text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)] transition-colors"
            >
              View Leaderboard
            </button>
          </div>
        </div>
      </div>

      {/* Personal Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--kb-muted)]">
            <Trophy className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>Global Rank</span>
          </div>
          <div className="font-score text-4xl font-bold text-[var(--kb-text)] leading-none">
            {rankEntry ? `#${rankEntry.rank}` : '—'}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--kb-muted)]">
            <Award className="w-3.5 h-3.5 text-[var(--kb-accent-text)]" />
            <span>Total Points</span>
          </div>
          <div className="font-score text-4xl font-bold text-[var(--kb-accent-text)] leading-none">
            {predData?.totalPoints ?? rankEntry?.totalPoints ?? 0}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--kb-muted)]">
            <Target className="w-3.5 h-3.5 text-[var(--kb-sky-text)]" />
            <span>Exact Calls</span>
          </div>
          <div className="font-score text-4xl font-bold text-[var(--kb-sky-text)] leading-none">
            {exactPicks} <span className="text-base text-[var(--kb-muted)]">/ {totalPicks}</span>
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[var(--kb-muted)]">
            {user.role === 'ADMIN' ? (
              <Shield className="w-3.5 h-3.5 text-[var(--kb-purple-text)]" />
            ) : (
              <UserIcon className="w-3.5 h-3.5 text-[var(--kb-orange-text)]" />
            )}
            <span>Accuracy</span>
          </div>
          <div className="font-score text-4xl font-bold text-[var(--kb-orange-text)] leading-none">
            {accuracy}%
          </div>
        </div>
      </div>

      {/* Personal Prediction History */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Your Prediction Log</h2>
        {predData && predData.predictions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-[var(--kb-muted)] border-b border-[var(--kb-border)]">
                  <th className="py-2.5 text-left font-medium">Over</th>
                  <th className="py-2.5 text-left font-medium">Bucket</th>
                  <th className="py-2.5 text-right font-medium">Actual Runs</th>
                  <th className="py-2.5 text-right font-medium">Points</th>
                  <th className="py-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--kb-border)] font-score">
                {predData.predictions.map((p) => (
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
          <p className="text-sm text-[var(--kb-muted)] py-6">
            No predictions recorded yet. Head to the Prediction Arena before the next over begins.
          </p>
        )}
      </div>
    </div>
  );
}
