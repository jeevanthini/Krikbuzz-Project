import { useEffect, useState } from 'react';
import { ArrowLeftRight, Shield, UserRound } from 'lucide-react';
import { api } from '../lib/api';
import { TeamCrest } from './TeamCrest';
import type { MatchStateSnapshot, PlayerCentreBatter, PlayerCentreBowler } from '../types';

interface PlayerCentreViewProps {
  snapshot: MatchStateSnapshot;
}

export function PlayerCentreView({ snapshot }: PlayerCentreViewProps) {
  const [batters, setBatters] = useState<PlayerCentreBatter[]>([]);
  const [bowlers, setBowlers] = useState<PlayerCentreBowler[]>([]);
  const [tab, setTab] = useState<'batters' | 'bowlers' | 'compare'>('batters');
  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getMatchPlayers(snapshot.matchId)
      .then((res) => {
        if (!active) return;
        setBatters(res.batters);
        setBowlers(res.bowlers);
        const activeBatters = res.batters.filter((b) => b.balls > 0 || b.runs > 0);
        if (!compareA && activeBatters[0]) setCompareA(activeBatters[0].id);
        if (!compareB && activeBatters[1]) setCompareB(activeBatters[1].id);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load player statistics.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [snapshot.matchId, snapshot.lastSeq, compareA, compareB]);

  const activeBatters = batters.filter((b) => b.balls > 0 || b.runs > 0 || b.onStrike);
  const activeBowlers = bowlers.filter((b) => b.legalBalls > 0 || b.runsConceded > 0 || b.isCurrent);
  const batterA = batters.find((b) => b.id === compareA) || activeBatters[0];
  const batterB = batters.find((b) => b.id === compareB) || activeBatters[1];

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[var(--kb-accent-text)]">
            <UserRound className="w-4 h-4" />
            Player Performance Centre
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--kb-text)] mt-1">
            {snapshot.teamA} vs {snapshot.teamB}
          </h1>
          <p className="text-sm text-[var(--kb-muted)] mt-0.5">
            Live batting, bowling, and head-to-head comparison strictly from recorded match data.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--kb-surface)] p-1 rounded-xl border border-[var(--kb-border)]">
          {([
            ['batters', 'Batters'],
            ['bowlers', 'Bowlers'],
            ['compare', 'Compare'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === key
                  ? 'bg-[#C6FF3D] text-[#080B18]'
                  : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="surface-card rounded-2xl h-36" />
          ))}
        </div>
      ) : error ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#FF7043]">{error}</div>
      ) : tab === 'batters' ? (
        activeBatters.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-[var(--kb-muted)]">
            No batting figures recorded yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeBatters.map((b) => (
              <div
                key={`${b.id}-${b.innings}`}
                className={`surface-card rounded-2xl p-5 space-y-3 border ${
                  b.onStrike ? 'border-[#C6FF3D]/50' : 'border-[var(--kb-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <TeamCrest code={b.teamCode} size="sm" />
                    <div>
                      <div className="font-display text-base font-bold text-[var(--kb-text)]">
                        {b.name} {b.onStrike ? '*' : ''}
                      </div>
                      <div className="text-[11px] text-[var(--kb-muted)]">
                        {b.team} · Inn {b.innings}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      b.isOut
                        ? 'bg-[#FF7043]/15 text-[#FF7043]'
                        : 'bg-[#C6FF3D]/15 text-[#C6FF3D]'
                    }`}
                  >
                    {b.isOut ? 'Out' : 'Not Out'}
                  </span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="font-score text-4xl font-bold text-[var(--kb-text)]">{b.runs}</span>
                  <span className="text-sm text-[var(--kb-muted)]">({b.balls} balls)</span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--kb-border)] text-center">
                  <div>
                    <div className="text-[10px] uppercase text-[var(--kb-muted)]">SR</div>
                    <div className="font-score text-base font-bold text-[#38BDF8]">{b.strikeRate}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[var(--kb-muted)]">4s</div>
                    <div className="font-score text-base font-bold text-[var(--kb-text)]">{b.fours}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[var(--kb-muted)]">6s</div>
                    <div className="font-score text-base font-bold text-[#C6FF3D]">{b.sixes}</div>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--kb-muted)] truncate">{b.dismissal}</p>
              </div>
            ))}
          </div>
        )
      ) : tab === 'bowlers' ? (
        activeBowlers.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center text-sm text-[var(--kb-muted)]">
            No bowling figures recorded yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeBowlers.map((b) => (
              <div
                key={`${b.id}-${b.innings}`}
                className={`surface-card rounded-2xl p-5 space-y-3 border ${
                  b.isCurrent ? 'border-[#38BDF8]/50' : 'border-[var(--kb-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <TeamCrest code={b.teamCode} size="sm" />
                    <div>
                      <div className="font-display text-base font-bold text-[var(--kb-text)]">{b.name}</div>
                      <div className="text-[11px] text-[var(--kb-muted)]">
                        {b.team} · Inn {b.innings}
                      </div>
                    </div>
                  </div>
                  {b.isCurrent && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#38BDF8]/15 text-[#38BDF8]">
                      Bowling
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="font-score text-4xl font-bold text-[var(--kb-text)]">
                    {b.wickets}/{b.runsConceded}
                  </span>
                  <span className="text-sm text-[var(--kb-muted)]">({b.overs} ov)</span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--kb-border)] text-center">
                  <div>
                    <div className="text-[10px] uppercase text-[var(--kb-muted)]">Econ</div>
                    <div className="font-score text-base font-bold text-[#FF7043]">{b.economy}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[var(--kb-muted)]">Maidens</div>
                    <div className="font-score text-base font-bold text-[var(--kb-text)]">{b.maidens}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[var(--kb-muted)]">Overs</div>
                    <div className="font-score text-base font-bold text-[#38BDF8]">{b.overs}</div>
                  </div>
                </div>

                {b.recentBalls.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="text-[10px] uppercase text-[var(--kb-muted)] mr-1">Recent</span>
                    {b.recentBalls.map((lbl, idx) => (
                      <span
                        key={idx}
                        className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center ${
                          lbl === 'W'
                            ? 'bg-[#FF7043]/25 text-[#FF7043]'
                            : lbl === '6'
                            ? 'bg-[#C6FF3D]/25 text-[#C6FF3D]'
                            : lbl === '4'
                            ? 'bg-[#38BDF8]/25 text-[#38BDF8]'
                            : 'bg-[var(--kb-surface)] text-[var(--kb-muted)]'
                        }`}
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="surface-card rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--kb-text)]">
            <ArrowLeftRight className="w-4 h-4 text-[#C6FF3D]" />
            Side-by-Side Batter Comparison
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <select
              value={compareA}
              onChange={(e) => setCompareA(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] text-sm text-[var(--kb-text)]"
            >
              {activeBatters.map((b) => (
                <option key={`a-${b.id}-${b.innings}`} value={b.id}>
                  {b.name} ({b.teamCode}) — {b.runs}({b.balls})
                </option>
              ))}
            </select>
            <select
              value={compareB}
              onChange={(e) => setCompareB(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] text-sm text-[var(--kb-text)]"
            >
              {activeBatters.map((b) => (
                <option key={`b-${b.id}-${b.innings}`} value={b.id}>
                  {b.name} ({b.teamCode}) — {b.runs}({b.balls})
                </option>
              ))}
            </select>
          </div>

          {batterA && batterB ? (
            <div className="space-y-4">
              {([
                ['Runs', batterA.runs, batterB.runs],
                ['Balls Faced', batterA.balls, batterB.balls],
                ['Strike Rate', batterA.strikeRate, batterB.strikeRate],
                ['Fours', batterA.fours, batterB.fours],
                ['Sixes', batterA.sixes, batterB.sixes],
              ] as const).map(([label, va, vb]) => {
                const max = Math.max(1, va, vb);
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="font-score text-base text-[#C6FF3D]">{va}</span>
                      <span className="text-[var(--kb-muted)] uppercase tracking-wider">{label}</span>
                      <span className="font-score text-base text-[#38BDF8]">{vb}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-2.5 rounded-full bg-[var(--kb-surface)] overflow-hidden flex justify-end">
                        <div className="h-full bg-[#C6FF3D] rounded-full" style={{ width: `${(va / max) * 100}%` }} />
                      </div>
                      <div className="h-2.5 rounded-full bg-[var(--kb-surface)] overflow-hidden">
                        <div className="h-full bg-[#38BDF8] rounded-full" style={{ width: `${(vb / max) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-sm text-[var(--kb-muted)] flex flex-col items-center gap-2">
              <Shield className="w-6 h-6 opacity-50" />
              Select two batters with recorded match deliveries to compare.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
