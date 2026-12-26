import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '../lib/api';
import type { AppView, SearchResultItem } from '../types';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
}

export function GlobalSearchModal({ open, onClose, onNavigate }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      api
        .search(query, status, page, 10)
        .then((res) => {
          if (!active) return;
          setItems(res.items);
          setTotalPages(res.totalPages);
        })
        .catch(() => {
          if (!active) return;
          setItems([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query, status, page]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl rounded-2xl bg-[var(--kb-surface)] border border-[var(--kb-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--kb-border)]">
          <Search className="w-4 h-4 text-[var(--kb-muted)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search matches, teams, players, venues…"
            className="flex-1 bg-transparent text-sm text-[var(--kb-text)] placeholder:text-[var(--kb-muted)] outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[var(--kb-muted)] hover:text-[var(--kb-text)]"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--kb-border)] overflow-x-auto">
          {(['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                status === st
                  ? 'bg-[#C6FF3D] text-[#080B18]'
                  : 'bg-[var(--kb-card)] text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--kb-border)]">
          {loading ? (
            <p className="p-6 text-center text-xs text-[var(--kb-muted)]">Searching…</p>
          ) : items.length === 0 ? (
            <p className="p-6 text-center text-xs text-[var(--kb-muted)]">No matching records found.</p>
          ) : (
            items.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                onClick={() => {
                  onNavigate(item.targetView);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 hover:bg-[var(--kb-card-hover)] flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--kb-text)] truncate">{item.title}</div>
                  <div className="text-xs text-[var(--kb-muted)] truncate">{item.subtitle}</div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[var(--kb-card)] border border-[var(--kb-border)] text-[var(--kb-muted)] shrink-0">
                  {item.status || item.type}
                </span>
              </button>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-2.5 border-t border-[var(--kb-border)] flex items-center justify-between text-xs text-[var(--kb-muted)]">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded bg-[var(--kb-card)] disabled:opacity-40"
            >
              Prev
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded bg-[var(--kb-card)] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
