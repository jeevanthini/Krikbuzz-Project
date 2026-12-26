import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  MapPin,
  Search,
} from 'lucide-react';
import { api } from '../lib/api';
import { TeamCrest } from './TeamCrest';
import type { ExplorerFixtureItem } from '../data/cricketExplorerData';
import type {
  AppView,
  ExplorerPlayerRecord,
  ExplorerTeamSummary,
} from '../types';

function ExplorerHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-1">
        <div className="text-xs font-semibold text-[var(--kb-accent-text)] uppercase tracking-wider">
          {eyebrow}
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--kb-text)]">
          {title}
        </h1>
        <p className="text-sm text-[var(--kb-muted)] max-w-2xl">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function ExplorerLoading() {
  return (
    <div className="grid md:grid-cols-2 gap-4 animate-pulse">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="surface-card rounded-2xl h-36 bg-slate-500/10" />
      ))}
    </div>
  );
}

function ExplorerError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="surface-card rounded-2xl p-10 text-center space-y-4">
      <p className="text-sm text-[#FF7043] font-medium">{message}</p>
      <button
        onClick={onRetry}
        className="px-5 py-2 rounded-xl bg-[#C6FF3D] text-[#080B18] text-xs font-semibold hover:bg-[#d2ff61] transition-colors"
      >
        Retry
      </button>
    </div>
  );
}

function ExplorerEmpty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="surface-card rounded-2xl p-10 text-center space-y-2">
      <div className="font-display text-lg font-bold text-[var(--kb-text)]">{title}</div>
      <p className="text-sm text-[var(--kb-muted)]">{detail}</p>
    </div>
  );
}

/* ---------------- 1. Teams ---------------- */
export function TeamsExplorerView({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const [teams, setTeams] = useState<ExplorerTeamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getExplorerTeams();
      setTeams(res.teams);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load teams.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6 animate-slide-fade">
      <ExplorerHeader
        eyebrow="Cricket Explorer"
        title="Teams"
        subtitle="International squads active in Krikbuzz Live with recorded match totals and squad rosters."
      />
      {loading ? (
        <ExplorerLoading />
      ) : error ? (
        <ExplorerError message={error} onRetry={() => void load()} />
      ) : teams.length === 0 ? (
        <ExplorerEmpty title="No teams available" detail="Team profiles appear once match data is loaded." />
      ) : (
        <div className="grid md:grid-cols-3 gap-5">
          {teams.map((team) => (
            <div key={team.code} className="surface-card rounded-2xl p-6 space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <TeamCrest code={team.code} size="lg" />
                  <div>
                    <h2 className="font-display text-xl font-bold text-[var(--kb-text)]">{team.name}</h2>
                    <div className="text-xs text-[var(--kb-muted)]">{team.code}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-2.5">
                    <div className="text-[11px] text-[var(--kb-muted)]">Matches</div>
                    <div className="font-score text-xl font-bold text-[var(--kb-text)] tabular-nums">
                      {team.recordedMatches}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-2.5">
                    <div className="text-[11px] text-[var(--kb-muted)]">Runs</div>
                    <div className="font-score text-xl font-bold text-[var(--kb-accent-text)] tabular-nums">
                      {team.recordedRuns}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-2.5">
                    <div className="text-[11px] text-[var(--kb-muted)]">Squad</div>
                    <div className="font-score text-xl font-bold text-[var(--kb-sky-text)] tabular-nums">
                      {team.squadCount}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-[var(--kb-text-soft)]">
                  <span className="text-[var(--kb-muted)]">Recent: </span>
                  {team.recentMatchLabel}
                </div>

                {team.squadSample.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[var(--kb-muted)] uppercase tracking-wider">
                      Recorded Players ({team.squadCount})
                    </div>
                    <div className="text-xs text-[var(--kb-text-soft)] leading-relaxed">
                      {team.squadSample.join(' · ')}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--kb-border)] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--kb-muted)] truncate">{team.dataSource}</span>
                <button
                  onClick={() => onNavigate('players')}
                  className="text-xs font-semibold text-[var(--kb-accent-text)] hover:underline whitespace-nowrap"
                >
                  View Players
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- 3. Players ---------------- */
export function PlayersExplorerView() {
  const [players, setPlayers] = useState<ExplorerPlayerRecord[]>([]);
  const [availableTeams, setAvailableTeams] = useState<string[]>([]);
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getExplorerPlayers({ team: teamFilter, q: search });
      setPlayers(res.players);
      setAvailableTeams(res.availableTeams);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load players.');
    } finally {
      setLoading(false);
    }
  }, [teamFilter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6 animate-slide-fade">
      <ExplorerHeader
        eyebrow="Cricket Explorer"
        title="Players"
        subtitle="Recorded match figures drawn directly from AUS vs NZ 2nd Test (Cricbuzz #151228) and the live IND vs AUS T20I simulation. Unrecorded career statistics are not fabricated."
      />

      <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[var(--kb-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player, team, or match..."
            className="w-full pl-9 pr-3 py-2 rounded-xl kb-input border text-sm focus:outline-none focus:border-[#C6FF3D]/60"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', ...availableTeams].map((code) => (
            <button
              key={code}
              onClick={() => setTeamFilter(code)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                teamFilter === code
                  ? 'bg-[#C6FF3D] text-[#080B18]'
                  : 'bg-[var(--kb-surface)] text-[var(--kb-muted)] hover:text-[var(--kb-text)] border border-[var(--kb-border)]'
              }`}
            >
              {code === 'ALL' ? 'All Teams' : code}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <ExplorerLoading />
      ) : error ? (
        <ExplorerError message={error} onRetry={() => void load()} />
      ) : players.length === 0 ? (
        <ExplorerEmpty title="No matching players" detail="Try adjusting your search query or team filter." />
      ) : (
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--kb-surface)] border-b border-[var(--kb-border)] text-xs text-[var(--kb-muted)]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Player</th>
                  <th className="py-3 px-4 font-semibold">Team</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Match Source</th>
                  <th className="py-3 px-4 font-semibold text-right">Runs (Balls)</th>
                  <th className="py-3 px-4 font-semibold text-right">Wickets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--kb-border)]">
                {players.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--kb-card-hover)] transition-colors">
                    <td className="py-3 px-4 font-semibold text-[var(--kb-text)]">{p.name}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-2 text-xs text-[var(--kb-text-soft)]">
                        <TeamCrest code={p.teamCode} size="sm" />
                        {p.teamCode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--kb-muted)]">{p.roleLabel}</td>
                    <td className="py-3 px-4 text-xs text-[var(--kb-text-soft)]">
                      {p.matchLabel}
                      {p.sourceType === 'LIVE_SIMULATION' && (
                        <span className="ml-2 text-[var(--kb-accent-text)] font-semibold">Sim</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-score text-base font-bold text-[var(--kb-text)] tabular-nums">
                      {p.runs !== null ? `${p.runs}${p.balls !== null ? ` (${p.balls})` : ''}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-score text-base font-bold text-[var(--kb-sky-text)] tabular-nums">
                      {p.wickets !== null ? p.wickets : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- 4. Match Schedule ---------------- */
export function MatchScheduleView({ onNavigate }: { onNavigate: (view: AppView) => void }) {
  const [fixtures, setFixtures] = useState<ExplorerFixtureItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getExplorerSchedule(statusFilter);
      setFixtures(res.fixtures);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load schedule.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6 animate-slide-fade">
      <ExplorerHeader
        eyebrow="Cricket Explorer"
        title="Match Schedule"
        subtitle="Live fixture, upcoming Trans-Tasman Trophy Tests, and recent completed results."
      />
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: 'All Fixtures' },
          { id: 'LIVE', label: 'Live' },
          { id: 'UPCOMING', label: 'Upcoming' },
          { id: 'COMPLETED', label: 'Completed' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setStatusFilter(f.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              statusFilter === f.id
                ? 'bg-[#C6FF3D] text-[#080B18]'
                : 'bg-[var(--kb-card)] text-[var(--kb-muted)] hover:text-[var(--kb-text)] border border-[var(--kb-border)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ExplorerLoading />
      ) : error ? (
        <ExplorerError message={error} onRetry={() => void load()} />
      ) : fixtures.length === 0 ? (
        <ExplorerEmpty title="No fixtures found" detail="No scheduled fixtures match the selected status filter." />
      ) : (
        <div className="space-y-4">
          {fixtures.map((fx) => (
            <div key={fx.id} className="surface-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      fx.status === 'LIVE'
                        ? 'text-[var(--kb-accent-text)]'
                        : fx.status === 'UPCOMING'
                        ? 'text-[var(--kb-sky-text)]'
                        : 'text-[var(--kb-muted)]'
                    }`}
                  >
                    {fx.status === 'LIVE' ? '● Live' : fx.status}
                  </span>
                  <span className="text-[var(--kb-muted)]">·</span>
                  <span className="text-[var(--kb-muted)]">{fx.series}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <TeamCrest code={fx.teamACode} size="sm" />
                  <h2 className="font-display text-lg font-bold text-[var(--kb-text)]">{fx.title}</h2>
                  <TeamCrest code={fx.teamBCode} size="sm" />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--kb-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {fx.dates}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {fx.venue}
                  </span>
                  <span className="text-[var(--kb-text-soft)] font-medium">{fx.statusNote}</span>
                </div>
                {fx.scoreSummary && (
                  <div className="font-score text-base font-bold text-[var(--kb-accent-text)]">{fx.scoreSummary}</div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {fx.targetView && (
                  <button
                    onClick={() => onNavigate(fx.targetView!)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6FF3D] text-[#080B18] text-xs font-semibold hover:bg-[#d2ff61] transition-colors"
                  >
                    {fx.targetView === 'match' ? 'Match Centre' : 'Full Facts'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {fx.sourceUrl && (
                  <a
                    href={fx.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] text-xs font-medium text-[var(--kb-text)] hover:border-[#38BDF8]/55 transition-colors"
                  >
                    {fx.sourceLabel}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
