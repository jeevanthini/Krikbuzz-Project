import { Trophy, Award, Medal } from 'lucide-react';
import { UserAvatar } from './TeamCrest';
import type { LeaderboardEntry, PublicUser } from '../types';

interface LeaderboardViewProps {
  leaderboard: LeaderboardEntry[];
  user: PublicUser | null;
}

export function LeaderboardView({ leaderboard, user }: LeaderboardViewProps) {
  const first = leaderboard[0];
  const second = leaderboard[1];
  const third = leaderboard[2];
  const selfEntry = user ? leaderboard.find((e) => e.userId === user.id) : null;

  const renderPodiumCard = (entry: LeaderboardEntry, position: 1 | 2 | 3) => {
    const isGold = position === 1;
    const isSilver = position === 2;

    const cardCls = isGold
      ? 'border-[#FACC15]/70 bg-gradient-to-b from-[#FACC15]/16 via-[var(--kb-card)] to-[var(--kb-card)] md:-translate-y-5 shadow-[0_0_36px_-12px_rgba(250,204,21,0.45)]'
      : isSilver
      ? 'border-[#CBD5E1]/55 bg-gradient-to-b from-[#CBD5E1]/14 via-[var(--kb-card)] to-[var(--kb-card)]'
      : 'border-[#F97316]/60 bg-gradient-to-b from-[#F97316]/14 via-[var(--kb-card)] to-[var(--kb-card)]';

    const labelCls = isGold ? 'text-[#FACC15]' : isSilver ? 'text-[#CBD5E1]' : 'text-[#F97316]';
    const labelText = isGold ? 'GOLD · #1' : isSilver ? 'SILVER · #2' : 'BRONZE · #3';
    const Icon = isGold ? Trophy : isSilver ? Award : Medal;

    return (
      <div
        key={entry.userId}
        className={`relative rounded-2xl p-6 border backdrop-blur-xl flex flex-col items-center text-center gap-3.5 transition-all duration-300 ${cardCls}`}
      >
        <div className={`inline-flex items-center gap-1.5 font-score text-sm font-bold tracking-wider ${labelCls}`}>
          <Icon className="w-4 h-4" />
          <span>{labelText}</span>
        </div>

        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center font-display text-xl font-bold border-2 ${
            isGold
              ? 'bg-gradient-to-br from-[#FACC15] to-[#EAB308] text-[#080B18] border-[#FEF08A]'
              : isSilver
              ? 'bg-gradient-to-br from-[#E2E8F0] to-[#94A3B8] text-[#080B18] border-[#F8FAFC]'
              : 'bg-gradient-to-br from-[#FB923C] to-[#C2410C] text-white border-[#FDBA74]'
          }`}
        >
          {entry.fullName
            .split(' ')
            .map((s) => s[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()}
        </div>

        <div className="space-y-0.5 max-w-full">
          <div className="font-display font-bold text-lg text-[var(--kb-text)] truncate">{entry.fullName}</div>
          {entry.userId === user?.id && (
            <div className="text-[11px] font-semibold text-[var(--kb-accent-text)]">Your Position</div>
          )}
        </div>

        <div className="font-score text-5xl font-bold text-[var(--kb-text)] leading-none tabular-nums">
          {entry.totalPoints}
          <span className="text-base text-[var(--kb-muted)] font-semibold ml-1">pts</span>
        </div>

        <div className="text-xs text-[var(--kb-muted)] border-t border-[var(--kb-border)] pt-3 w-full font-score">
          <strong className="text-[var(--kb-text)]">{entry.correctPredictions}</strong> exact of{' '}
          <strong className="text-[var(--kb-text)]">{entry.totalPredictions}</strong> picks
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-slide-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#FACC15] font-semibold">
            <Trophy className="w-3.5 h-3.5" />
            <span>Updates live whenever an over closes</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] tracking-tight">
            Champions Leaderboard
          </h1>
        </div>

        {selfEntry && (
          <div className="surface-card rounded-xl px-5 py-3 flex items-center gap-4 border-[#C6FF3D]/40">
            <div className="text-xs text-[var(--kb-muted)]">Your Standing</div>
            <div className="font-score text-2xl font-bold text-[#C6FF3D] leading-none">
              #{selfEntry.rank}
            </div>
            <div className="font-score text-lg font-bold text-[var(--kb-text)] leading-none">
              {selfEntry.totalPoints} pts
            </div>
          </div>
        )}
      </div>

      {/* Gold, Silver, Bronze Podium */}
      {first && (
        <div className="grid md:grid-cols-3 gap-5 items-end pt-4">
          <div className="order-2 md:order-1">{second ? renderPodiumCard(second, 2) : null}</div>
          <div className="order-1 md:order-2">{renderPodiumCard(first, 1)}</div>
          <div className="order-3">{third ? renderPodiumCard(third, 3) : null}</div>
        </div>
      )}

      {/* Full Rankings Table */}
      <div className="surface-card rounded-2xl p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-[var(--kb-muted)] border-b border-[var(--kb-border)]">
                <th className="py-3 text-left font-medium w-16">Rank</th>
                <th className="py-3 text-left font-medium">Predictor</th>
                <th className="py-3 text-right font-medium">Total Points</th>
                <th className="py-3 text-right font-medium">Correct</th>
                <th className="py-3 text-right font-medium">Picks</th>
                <th className="py-3 text-right font-medium">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--kb-border)]">
              {leaderboard.map((entry) => {
                const accuracy =
                  entry.totalPredictions > 0
                    ? Math.round((entry.correctPredictions / entry.totalPredictions) * 100)
                    : 0;
                const isSelf = entry.userId === user?.id;
                return (
                  <tr
                    key={entry.userId}
                    className={`transition-colors duration-200 ${isSelf ? 'bg-[#C6FF3D]/10' : 'kb-hover'}`}
                  >
                    <td
                      className={`py-3 font-score font-bold ${
                        entry.rank === 1
                          ? 'text-[#FACC15]'
                          : entry.rank === 2
                          ? 'text-[#CBD5E1]'
                          : entry.rank === 3
                          ? 'text-[#F97316]'
                          : 'text-[var(--kb-text-soft)]'
                      }`}
                    >
                      #{entry.rank}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={entry.fullName} size="sm" />
                        <span className="text-[var(--kb-text)] font-medium">
                          {entry.fullName}
                          {isSelf && <span className="ml-2 text-xs text-[var(--kb-accent-text)] font-semibold">You</span>}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 text-right font-score font-bold text-[var(--kb-text)] text-base">
                      {entry.totalPoints}
                    </td>
                    <td className="py-3 text-right font-score text-[var(--kb-accent-text)]">
                      {entry.correctPredictions}
                    </td>
                    <td className="py-3 text-right font-score text-[var(--kb-text-soft)]">
                      {entry.totalPredictions}
                    </td>
                    <td className="py-3 text-right font-score text-[var(--kb-muted)]">{accuracy}%</td>
                  </tr>
                );
              })}
              {leaderboard.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--kb-muted)]">
                    No ranked predictions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
