import { useEffect, useRef, useState } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';

export type BackgroundPreset = 'midnight' | 'emerald' | 'navy' | 'carbon' | 'light' | 'warm';

interface ThemePresetOption {
  id: BackgroundPreset;
  label: string;
  mode: 'dark' | 'light';
  swatch: string;
  ring: string;
}

export const BACKGROUND_PRESETS: ThemePresetOption[] = [
  { id: 'midnight', label: 'Midnight Navy', mode: 'dark', swatch: '#080B18', ring: '#C6FF3D' },
  { id: 'emerald', label: 'Stadium Turf', mode: 'dark', swatch: '#05110D', ring: '#34D399' },
  { id: 'navy', label: 'Floodlight Navy', mode: 'dark', swatch: '#070E22', ring: '#38BDF8' },
  { id: 'carbon', label: 'Carbon Dark', mode: 'dark', swatch: '#0C0E12', ring: '#94A3B8' },
  { id: 'light', label: 'Crisp Light', mode: 'light', swatch: '#EEF2F8', ring: '#0F172A' },
  { id: 'warm', label: 'Warm Chalk', mode: 'light', swatch: '#F4F1EA', ring: '#475569' },
];

const STORAGE_KEY = 'krikbuzz_bg_preset';

export function useTheme() {
  const [preset, setPreset] = useState<BackgroundPreset>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as BackgroundPreset | null;
      if (saved && BACKGROUND_PRESETS.some((p) => p.id === saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'midnight';
  });

  useEffect(() => {
    const meta = BACKGROUND_PRESETS.find((p) => p.id === preset) ?? BACKGROUND_PRESETS[0];
    const root = document.documentElement;
    if (meta.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-bg', meta.id);
    try {
      localStorage.setItem(STORAGE_KEY, meta.id);
    } catch {
      // ignore storage errors
    }
  }, [preset]);

  const currentMeta = BACKGROUND_PRESETS.find((p) => p.id === preset) ?? BACKGROUND_PRESETS[0];
  const isDark = currentMeta.mode === 'dark';

  const flipMode = () => {
    setPreset((prev) => {
      const cur = BACKGROUND_PRESETS.find((p) => p.id === prev);
      return cur?.mode === 'dark' ? 'light' : 'midnight';
    });
  };

  return { preset, setPreset, isDark, flipMode, currentMeta };
}

interface ThemeSwitcherProps {
  preset: BackgroundPreset;
  isDark: boolean;
  onSelect: (preset: BackgroundPreset) => void;
  onFlip: () => void;
  compact?: boolean;
}

export function ThemeSwitcher({ preset, isDark, onSelect, onFlip, compact = false }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1.5 shrink-0">
      {/* One-click Dark / Light Flip Button */}
      <button
        type="button"
        onClick={onFlip}
        title={isDark ? 'Switch to light background' : 'Switch to dark background'}
        aria-label={isDark ? 'Switch to light background' : 'Switch to dark background'}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--kb-border)] bg-[var(--kb-card)] text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)] transition-colors text-xs font-medium whitespace-nowrap"
      >
        {isDark ? <Sun className="w-3.5 h-3.5 text-[#A3E635]" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
        {!compact && <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>}
      </button>

      {/* Background Color Picker Popover */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Choose background color"
        aria-label="Choose background color"
        aria-expanded={open}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors ${
          open
            ? 'border-[#A3E635] bg-[var(--kb-card-hover)] text-[var(--kb-text)]'
            : 'border-[var(--kb-border)] bg-[var(--kb-card)] text-[var(--kb-text-soft)] hover:text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)]'
        }`}
      >
        <Palette className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-10 z-50 w-56 rounded-xl p-3 bg-[var(--kb-card)] border border-[var(--kb-border)] shadow-2xl shadow-black/30 space-y-2.5 animate-ball-pop"
          role="menu"
          aria-label="Background theme options"
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[var(--kb-text)]">Background Theme</span>
            <button
              type="button"
              onClick={onFlip}
              className="text-[11px] font-medium text-[var(--kb-sky-text)] hover:underline"
            >
              Flip {isDark ? 'Light' : 'Dark'}
            </button>
          </div>
          <div className="space-y-1">
            {BACKGROUND_PRESETS.map((opt) => {
              const active = preset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onSelect(opt.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#A3E635]/15 text-[var(--kb-text)] border border-[#A3E635]/40'
                      : 'text-[var(--kb-text-soft)] hover:bg-[var(--kb-card-hover)] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-4 h-4 rounded-full border border-slate-500/40 shrink-0"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span>{opt.label}</span>
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-[var(--kb-accent-text)]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
