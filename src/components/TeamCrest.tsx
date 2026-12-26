export function TeamCrest({ code, size = 'md' }: { code: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[11px] rounded-lg'
      : size === 'lg'
      ? 'w-12 h-12 text-base rounded-xl'
      : size === 'xl'
      ? 'w-14 h-14 text-lg rounded-2xl'
      : 'w-9 h-9 text-sm rounded-xl';
  const upper = code.toUpperCase();
  const crestCls =
    upper === 'IND'
      ? 'bg-gradient-to-br from-[#38BDF8]/30 via-[#1D4ED8]/25 to-[#8B5CF6]/25 text-[#38BDF8] border-[#38BDF8]/55 shadow-[#38BDF8]/15'
      : upper === 'NZ'
      ? 'bg-gradient-to-br from-[#F8FAFC]/20 via-[#64748B]/25 to-[#0F172A]/40 text-[#F8FAFC] border-[#CBD5E1]/50 shadow-slate-500/15'
      : upper === 'SA'
      ? 'bg-gradient-to-br from-[#10B981]/30 via-[#047857]/25 to-[#FACC15]/20 text-[#34D399] border-[#10B981]/55 shadow-[#10B981]/15'
      : upper === 'ENG'
      ? 'bg-gradient-to-br from-[#EF4444]/28 via-[#1E3A8A]/25 to-[#0F172A]/30 text-[#FCA5A5] border-[#EF4444]/50 shadow-[#EF4444]/15'
      : upper === 'PAK'
      ? 'bg-gradient-to-br from-[#22C55E]/28 via-[#15803D]/25 to-[#052E16]/35 text-[#4ADE80] border-[#22C55E]/55 shadow-[#22C55E]/15'
      : 'bg-gradient-to-br from-[#C6FF3D]/28 via-[#84CC16]/18 to-[#059669]/22 text-[#C6FF3D] border-[#C6FF3D]/55 shadow-[#C6FF3D]/15';

  return (
    <div
      className={`${dims} relative flex items-center justify-center font-score font-bold tracking-wider shrink-0 select-none overflow-hidden border shadow-lg ${crestCls}`}
      aria-label={`${code} crest`}
    >
      <span className="absolute inset-0 seam-pattern opacity-40" aria-hidden="true" />
      <span className="relative z-10">{upper}</span>
    </div>
  );
}

export function BallOutcomeChip({ label, size = 'sm' }: { label: string; size?: 'sm' | 'md' }) {
  const dims = size === 'md' ? 'w-9 h-9 text-sm' : 'w-7 h-7 text-xs';
  let style = 'bg-[var(--kb-card-hover)] text-[var(--kb-text-soft)] border border-[var(--kb-border)]';
  if (label === '4') {
    style = 'bg-[#C6FF3D] text-[#080B18] font-bold border border-[#C6FF3D] shadow-[0_0_12px_-2px_rgba(198,255,61,0.6)]';
  } else if (label === '6') {
    style = 'bg-[#38BDF8] text-[#080B18] font-bold border border-[#38BDF8] shadow-[0_0_12px_-2px_rgba(56,189,248,0.6)]';
  } else if (label === 'W') {
    style = 'bg-[#FF7043] text-white font-bold border border-[#FF7043] shadow-[0_0_14px_-2px_rgba(255,112,67,0.65)]';
  } else if (label === 'WD' || label === 'NB') {
    style = 'bg-[#8B5CF6]/25 text-[#C4B5FD] font-bold border border-[#8B5CF6]/55';
  } else if (label === '0') {
    style = 'bg-[var(--kb-chip-dot-bg)] text-[var(--kb-chip-dot-text)] border border-[var(--kb-border)]';
  }

  return (
    <span
      className={`${dims} ${style} rounded-lg inline-flex items-center justify-center font-score shrink-0 leading-none transition-transform duration-150 hover:scale-105`}
      title={label === 'W' ? 'Wicket' : label === 'WD' ? 'Wide' : label === 'NB' ? 'No ball' : `${label} runs`}
    >
      {label}
    </span>
  );
}

/** Subtle SVG cricket stadium silhouette skyline used strictly as atmospheric background art */
export function StadiumSilhouette({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 120"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M0 120V92H60L80 78H160V46H172V78H220L265 62C370 30 830 30 935 62L980 78H1028V46H1040V78H1120L1140 92H1200V120H0Z"
        fill="currentColor"
      />
      <rect x="161" y="28" width="10" height="18" rx="2" fill="currentColor" />
      <rect x="1029" y="28" width="10" height="18" rx="2" fill="currentColor" />
      <path
        d="M270 92C410 72 790 72 930 92"
        stroke="rgba(198,255,61,0.22)"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
    </svg>
  );
}

/** Subtle inline cricket ball emblem with stitched seam for the Krikbuzz Live brand mark */
export function KrikbuzzLogoMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="url(#kbBallGrad)" />
      <path
        d="M9.5 6.8C13.5 11.2 15.8 18.8 14.5 26.2"
        stroke="#080B18"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="2.5 2.5"
      />
      <path
        d="M15.2 5.4C19.2 10.2 21.5 17.8 20.1 25.4"
        stroke="#080B18"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="2.5 2.5"
      />
      <defs>
        <linearGradient id="kbBallGrad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C6FF3D" />
          <stop offset="1" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Green/lime boundary & orange/red wicket broadcast celebration banner */
export function ScoreEventBanner({ label, detail }: { label: string; detail: string }) {
  const isSix = label === '6';
  const isFour = label === '4';
  const isWicket = label === 'W';

  if (!isSix && !isFour && !isWicket) return null;

  const title = isWicket ? 'WICKET ALERT!' : isSix ? 'MAXIMUM — SIX!' : 'BOUNDARY — FOUR!';
  const styles = isWicket
    ? 'from-[#FF7043] to-[#EF4444] text-white glow-orange'
    : isSix
    ? 'from-[#22C55E] via-[#C6FF3D] to-[#38BDF8] text-[#080B18] glow-lime'
    : 'from-[#C6FF3D] to-[#22C55E] text-[#080B18] glow-lime';

  return (
    <div
      className={`animate-event-banner inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-gradient-to-r ${styles} font-display text-sm font-bold tracking-wide shadow-lg`}
    >
      <span>{title}</span>
      <span className="font-sans text-xs font-semibold opacity-85 hidden sm:inline truncate max-w-[260px]">
        {detail}
      </span>
    </div>
  );
}

/** Compact deterministic avatar badge for Fan Zone users */
export function UserAvatar({
  name,
  role,
  size = 'sm',
}: {
  name: string;
  role?: 'FAN' | 'ADMIN';
  size?: 'sm' | 'md';
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const palette = [
    'from-[#38BDF8]/30 to-[#1D4ED8]/25 text-[#38BDF8] border-[#38BDF8]/40',
    'from-[#C6FF3D]/25 to-[#65A30D]/20 text-[#C6FF3D] border-[#C6FF3D]/40',
    'from-[#8B5CF6]/30 to-[#6D28D9]/25 text-[#C4B5FD] border-[#8B5CF6]/45',
    'from-[#FF7043]/28 to-[#EA580C]/22 text-[#FF7043] border-[#FF7043]/45',
  ];
  const idx = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % palette.length;
  const cls = role === 'ADMIN' ? palette[0] : palette[idx];
  const dims = size === 'md' ? 'w-9 h-9 text-xs' : 'w-7 h-7 text-[10px]';

  return (
    <div
      className={`${dims} rounded-xl bg-gradient-to-br border font-display font-bold flex items-center justify-center shrink-0 select-none ${cls}`}
      aria-hidden="true"
    >
      {initials || 'KB'}
    </div>
  );
}
