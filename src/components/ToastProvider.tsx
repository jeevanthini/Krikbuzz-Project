import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, Flame, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'event';

interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
}

interface ToastContextValue {
  pushToast: (kind: ToastKind, title: string, detail?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (kind: ToastKind, title: string, detail?: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, kind, title, detail }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 3600);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const styles =
            t.kind === 'success'
              ? 'border-[#C6FF3D]/55 bg-[#101729]/95 text-[#F8FAFC]'
              : t.kind === 'error'
              ? 'border-[#FF7043]/60 bg-[#101729]/95 text-[#F8FAFC]'
              : t.kind === 'event'
              ? 'border-[#38BDF8]/60 bg-[#101729]/95 text-[#F8FAFC]'
              : 'border-slate-400/30 bg-[#101729]/95 text-[#F8FAFC]';

          const Icon =
            t.kind === 'success'
              ? CheckCircle2
              : t.kind === 'error'
              ? AlertTriangle
              : t.kind === 'event'
              ? Flame
              : Info;

          const iconColor =
            t.kind === 'success'
              ? 'text-[#C6FF3D]'
              : t.kind === 'error'
              ? 'text-[#FF7043]'
              : t.kind === 'event'
              ? 'text-[#38BDF8]'
              : 'text-[#94A3B8]';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto animate-toast-in rounded-xl border px-4 py-3 backdrop-blur-xl shadow-2xl shadow-black/50 flex items-start gap-3 ${styles}`}
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-snug">{t.title}</div>
                {t.detail && <div className="text-xs text-[#94A3B8] mt-0.5 leading-snug">{t.detail}</div>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
