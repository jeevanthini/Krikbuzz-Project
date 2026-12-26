import { useState } from 'react';
import { Award, Calendar, ExternalLink, MapPin, Shield, Trophy, Users } from 'lucide-react';
import { AUS_VS_NZ_2ND_TEST } from '../data/featuredMatchFacts';
import { StadiumSilhouette, TeamCrest } from './TeamCrest';

const STADIUM_BG = '/src/assets/images/stadium_x_hero_1797845321826.jpg';

export function MatchFactsView() {
  const match = AUS_VS_NZ_2ND_TEST;
  const [selectedInningsId, setSelectedInningsId] = useState(match.innings[3].id);
  const activeInnings = match.innings.find((i) => i.id === selectedInningsId) ?? match.innings[0];

  const combinedRuns = match.teamA.totalRuns + match.teamB.totalRuns;
  const nzSharePct = Math.round((match.teamB.totalRuns / combinedRuns) * 100);
  const ausSharePct = 100 - nzSharePct;

  return (
    <div className="space-y-6 animate-slide-fade">
      {/* Cinematic Match Facts Hero */}
      <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-[#C6FF3D]/45 via-[#38BDF8]/35 to-[#8B5CF6]/45 shadow-2xl shadow-black/45">
        <div className="relative rounded-[15px] bg-[#080B18] p-6 sm:p-8 space-y-6 overflow-hidden">
          <img
            src={STADIUM_BG}
            alt="Adelaide Oval night Test atmosphere"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-22"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080B18]/95 via-[#080B18]/84 to-[#101729]/80" />
          <StadiumSilhouette className="absolute bottom-0 right-0 w-[440px] h-24 text-[#C6FF3D]/8 pointer-events-none" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                <span className="text-[#C6FF3D] font-semibold">Match Facts · Cricbuzz #{match.cricbuzzMatchId}</span>
                <span aria-hidden="true">·</span>
                <span>{match.matchLabel}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC] tracking-tight">
                {match.title}
              </h1>
              <p className="text-sm text-[#CBD5E1]">{match.series}</p>
            </div>

            <a
              href={match.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6FF3D] text-[#080B18] text-xs font-semibold hover:bg-[#d2ff61] transition-colors whitespace-nowrap shrink-0"
            >
              Open Cricbuzz Match Facts
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* 4-Innings Result Summary */}
          <div className="relative z-10 grid sm:grid-cols-2 gap-6 pt-2 border-t border-white/10">
            <div className="flex items-center gap-4">
              <TeamCrest code="NZ" size="xl" />
              <div className="space-y-0.5">
                <div className="text-sm text-[#94A3B8] font-medium">New Zealand</div>
                <div className="font-score text-3xl sm:text-4xl font-bold text-[#C6FF3D] leading-none">
                  384 &amp; 329/8 d
                </div>
                <div className="text-xs text-[#CBD5E1] font-score">Total match runs: {match.teamB.totalRuns}</div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <TeamCrest code="AUS" size="xl" />
              <div className="space-y-0.5">
                <div className="text-sm text-[#94A3B8] font-medium">Australia</div>
                <div className="font-score text-3xl sm:text-4xl font-bold text-[#F8FAFC] leading-none">
                  363 &amp; 273
                </div>
                <div className="text-xs text-[#CBD5E1] font-score">Target {match.target} · Total runs: {match.teamA.totalRuns}</div>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 font-semibold text-[#C6FF3D]">
                <Trophy className="w-4 h-4" />
                {match.result}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-[#CBD5E1]">{match.seriesStatus}</span>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-[#38BDF8] font-semibold">
              <Award className="w-4 h-4" />
              Player of the Match: {match.playerOfMatch}
            </div>
          </div>
        </div>
      </div>

      {/* Key Match Metadata Row */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[var(--kb-muted)]">
            <Calendar className="w-3.5 h-3.5 text-[var(--kb-sky-text)]" />
            <span>Dates</span>
          </div>
          <div className="font-semibold text-[var(--kb-text)] text-sm">{match.dates}</div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[var(--kb-muted)]">
            <MapPin className="w-3.5 h-3.5 text-[var(--kb-accent-text)]" />
            <span>Venue</span>
          </div>
          <div className="font-semibold text-[var(--kb-text)] text-sm">{match.venue}</div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[var(--kb-muted)]">
            <Shield className="w-3.5 h-3.5 text-[var(--kb-orange-text)]" />
            <span>Toss</span>
          </div>
          <div className="font-semibold text-[var(--kb-text)] text-sm">{match.toss}</div>
        </div>
      </div>

      {/* Main Split: 4-Innings Scorecard & Side Facts */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Innings Switcher */}
          <div className="flex items-center gap-1.5 p-1.5 bg-[var(--kb-surface)]/92 rounded-2xl border border-[var(--kb-border)] overflow-x-auto">
            {match.innings.map((inn) => {
              const active = inn.id === activeInnings.id;
              return (
                <button
                  key={inn.id}
                  onClick={() => setSelectedInningsId(inn.id)}
                  className={`px-4 py-2 rounded-xl text-sm font-score font-bold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? inn.teamCode === 'NZ'
                        ? 'bg-[#C6FF3D] text-[#080B18]'
                        : 'bg-[#38BDF8] text-[#080B18]'
                      : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)]'
                  }`}
                >
                  {inn.tabLabel}
                </button>
              );
            })}
          </div>

          {/* Active Innings Batting & Bowling Tables */}
          <div className="surface-card rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--kb-border)] pb-4">
              <div>
                <div className="text-xs text-[var(--kb-muted)]">{activeInnings.team} Batting</div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--kb-text)]">
                  {activeInnings.scoreDisplay}{' '}
                  <span className="font-score text-lg text-[var(--kb-accent-text)]">({activeInnings.overs})</span>
                </h2>
              </div>
              <span className="text-xs text-[var(--kb-muted)]">{activeInnings.note}</span>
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
                  {activeInnings.batting.map((b) => (
                    <tr key={b.name} className="kb-hover">
                      <td className="py-2.5 pr-4">
                        <div className="text-[var(--kb-text)] font-medium">{b.name}</div>
                        <div className="text-xs text-[var(--kb-muted)]">{b.dismissal}</div>
                      </td>
                      <td className="py-2.5 text-right font-score font-bold text-[var(--kb-text)]">
                        {b.runs === null ? '—' : b.runs}
                      </td>
                      <td className="py-2.5 text-right font-score text-[var(--kb-text-soft)]">
                        {b.balls === null ? '—' : b.balls}
                      </td>
                      <td className="py-2.5 text-right font-score text-[var(--kb-accent-text)]">
                        {b.fours ?? '—'}
                      </td>
                      <td className="py-2.5 text-right font-score text-[var(--kb-sky-text)]">
                        {b.sixes ?? '—'}
                      </td>
                      <td className="py-2.5 text-right font-score text-[var(--kb-muted)]">
                        {b.strikeRate ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {activeInnings.extras && (
              <div className="text-xs text-[var(--kb-muted)] font-score pt-1">
                Extras: <strong className="text-[var(--kb-text)]">{activeInnings.extras}</strong>
              </div>
            )}

            <div className="space-y-3 pt-4 border-t border-[var(--kb-border)]">
              <h3 className="font-semibold text-[var(--kb-text)] text-sm">
                Bowling Figures ({activeInnings.bowlingCode})
              </h3>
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
                    {activeInnings.bowling.map((b) => (
                      <tr key={b.name} className="kb-hover">
                        <td className="py-2.5 font-sans text-[var(--kb-text)] font-medium">{b.name}</td>
                        <td className="py-2.5 text-right text-[var(--kb-text-soft)]">{b.overs}</td>
                        <td className="py-2.5 text-right text-[var(--kb-muted)]">{b.maidens ?? '—'}</td>
                        <td className="py-2.5 text-right text-[var(--kb-text-soft)]">
                          {b.runs === null ? '—' : b.runs}
                        </td>
                        <td className="py-2.5 text-right font-bold text-[var(--kb-orange-text)]">{b.wickets}</td>
                        <td className="py-2.5 text-right text-[var(--kb-muted)]">{b.economy ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {activeInnings.fallOfWickets && activeInnings.fallOfWickets.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[var(--kb-border)]">
                <h3 className="font-semibold text-[var(--kb-text)] text-sm">Fall of Wickets</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-score text-[var(--kb-text-soft)]">
                  {activeInnings.fallOfWickets.map((f) => (
                    <span key={f}>{f}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Match Runs Comparison, Officials, Playing XIs */}
        <div className="xl:col-span-4 space-y-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[var(--kb-text)]">Total Match Runs</h3>
            <div className="flex items-center justify-between text-xs font-score">
              <span className="text-[var(--kb-accent-text)] font-bold">NZ: {match.teamB.totalRuns}</span>
              <span className="text-[var(--kb-muted)] font-sans">Combined {combinedRuns}</span>
              <span className="text-[var(--kb-sky-text)] font-bold">AUS: {match.teamA.totalRuns}</span>
            </div>
            <div className="h-3 rounded-full overflow-hidden flex bg-[var(--kb-surface)] border border-[var(--kb-border)]">
              <div
                className="bg-gradient-to-r from-[#22C55E] to-[#C6FF3D]"
                style={{ width: `${nzSharePct}%` }}
              />
              <div
                className="bg-gradient-to-r from-[#38BDF8] to-[#8B5CF6]"
                style={{ width: `${ausSharePct}%` }}
              />
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-2xl font-bold text-[var(--kb-text)]">Match Officials</h3>
            <div className="divide-y divide-[var(--kb-border)] text-sm">
              {match.officials.map((o) => (
                <div key={o.role + o.name} className="py-2.5">
                  <div className="text-xs text-[var(--kb-muted)]">{o.role}</div>
                  <div className="text-[var(--kb-text)] font-medium">{o.name}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--kb-accent-text)]" />
              <h3 className="font-display text-2xl font-bold text-[var(--kb-text)]">Playing XIs</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-[var(--kb-sky-text)] mb-1.5">Australia</div>
                <p className="text-xs text-[var(--kb-text-soft)] leading-relaxed">
                  {match.teamA.playingXI.join(' · ')}
                </p>
              </div>
              <div className="border-t border-[var(--kb-border)] pt-3">
                <div className="text-xs font-semibold text-[var(--kb-accent-text)] mb-1.5">New Zealand</div>
                <p className="text-xs text-[var(--kb-text-soft)] leading-relaxed">
                  {match.teamB.playingXI.join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
