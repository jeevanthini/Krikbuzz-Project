import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, MapPin, Radio, Trophy, Calendar } from 'lucide-react';
import { api } from '../lib/api';
import { TeamCrest } from './TeamCrest';
import type { AppView, MatchCatalogEntry } from '../types';

interface LiveMatchesViewProps {
  onOpenView: (view: AppView) => void;
}

type FilterMode = 'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED';

export function LiveMatchesView({ onOpenView }: LiveMatchesViewProps) {
  const [matches, setMatches] = useState<MatchCatalogEntry[]>([]);
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await api.getMatches();
        if (mounted) {
          setMatches(res.matches);
          setError(null);
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load matches.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const filtered = matches.filter((m) => (filter === 'ALL' ? true : m.status === filter));

  const filters: Array<{ id: FilterMode; label: string }> = [
    { id: 'ALL', label: 'All Matches' },
    { id: 'LIVE', label: 'Live' },
    { id: 'UPCOMING', label: 'Upcoming' },
    { id: 'COMPLETED', label: 'Completed' },
  ];

  return (
    <div className="space-y-6 animate-slide-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[var(--kb-accent-text)]">International &amp; Live Fixtures</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] tracking-tight">
            Matches Directory
          </h1>
          <p className="text-sm text-[var(--kb-muted)]">
            Match status and live scores sync directly from the Krikbuzz Live backend.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--kb-surface)] rounded-xl border border-[var(--kb-border)] overflow-x-auto self-start sm:self-auto">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#C6FF3D] text-[#080B18]'
                    : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid lg:grid-cols-2 gap-6 animate-pulse">
          {[0, 1].map((i) => (
            <div key={i} className="surface-card rounded-2xl h-56 bg-slate-500/10" />
          ))}
        </div>
      ) : error ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#FF7043]">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-[var(--kb-text)]">No matches in this filter</p>
          <p className="text-xs text-[var(--kb-muted)]">
            Switch to All Matches to view live and completed international fixtures.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {filtered.map((m) => {
            const isLive = m.status === 'LIVE';
            return (
              <div
                key={m.matchId}
                className={`relative rounded-2xl p-[1px] transition-transform duration-200 hover:-translate-y-0.5 ${
                  isLive
                    ? 'bg-gradient-to-br from-[#C6FF3D]/55 via-[#38BDF8]/35 to-[#8B5CF6]/45'
                    : 'bg-[var(--kb-border)]'
                }`}
              >
                <div className="rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 space-y-5 h-full flex flex-col justify-between seam-pattern">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--kb-muted)] font-medium truncate">{m.series}</span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold shrink-0 ${
                          isLive ? 'text-[var(--kb-accent-text)]' : 'text-[var(--kb-sky-text)]'
                        }`}
                      >
                        {isLive ? (
                          <>
                            <Radio className="w-3.5 h-3.5 animate-live-dot" />
                            <span>LIVE · {m.format}</span>
                          </>
                        ) : (
                          <>
                            <Trophy className="w-3.5 h-3.5" />
                            <span>{m.status} · {m.format}</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">{m.title}</h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--kb-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {m.venue}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {m.date}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 py-3 border-y border-[var(--kb-border)]">
                      <div className="flex items-center gap-3">
                        <TeamCrest code={m.teamACode} size="md" />
                        <TeamCrest code={m.teamBCode} size="md" />
                      </div>
                      <div className="text-right font-score">
                        <div className="text-2xl font-bold text-[var(--kb-text)] leading-none">{m.scoreSummary}</div>
                        <div className="text-xs text-[var(--kb-muted)] mt-1">{m.secondarySummary}</div>
                      </div>
                    </div>

                    <p className="text-sm text-[var(--kb-text-soft)] font-medium">
                      {m.statusNote}
                      {m.playerOfMatch ? ` · Player of the Match: ${m.playerOfMatch}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      onClick={() => onOpenView(m.matchId === 'aus-nz-2nd-test' ? 'facts' : 'match')}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        isLive
                          ? 'bg-[#C6FF3D] text-[#080B18] hover:bg-[#d2ff61]'
                          : 'bg-[#38BDF8] text-[#080B18] hover:bg-[#5cc8fa]'
                      }`}
                    >
                      {m.matchId === 'aus-nz-2nd-test' ? 'Open Match Facts & Scorecard' : 'View Match Centre'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {m.sourceUrl && (
                      <a
                        href={m.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] hover:border-[#38BDF8]/50 text-xs font-medium text-[var(--kb-text)] transition-colors"
                      >
                        Reference
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
