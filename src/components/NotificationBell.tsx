import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../lib/api';
import type { NotificationItem, PublicUser } from '../types';

interface NotificationBellProps {
  user: PublicUser | null;
  lastNotification: NotificationItem | null;
  onRequireAuth: () => void;
}

export function NotificationBell({ user, lastNotification, onRequireAuth }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getNotifications();
      setItems(res.notifications);
      setUnread(res.unreadCount);
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!lastNotification || !user) return;
    setItems((prev) =>
      prev.some((n) => n.id === lastNotification.id)
        ? prev
        : [lastNotification, ...prev].slice(0, 30)
    );
    setUnread((c) => c + 1);
  }, [lastNotification, user]);

  const handleMarkRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnread((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => {
          if (!user) {
            onRequireAuth();
            return;
          }
          setOpen((v) => !v);
          if (!open) void loadNotifications();
        }}
        className="relative p-2 rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] hover:bg-[var(--kb-card-hover)] text-[var(--kb-text-soft)] transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {user && unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7043] text-[#080B18] text-[9px] font-bold flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && user && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 max-w-[90vw] z-50 rounded-2xl bg-[var(--kb-surface)] border border-[var(--kb-border)] shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--kb-border)] flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--kb-text)]">Live Notifications</span>
              {unread > 0 && (
                <button
                  onClick={() => void handleMarkAll()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C6FF3D] hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[var(--kb-border)]">
              {items.length === 0 ? (
                <p className="p-6 text-center text-xs text-[var(--kb-muted)]">
                  No notifications yet. Wickets, sixes, and prediction results appear here live.
                </p>
              ) : (
                items.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      if (!n.isRead) void handleMarkRead(n.id);
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-[var(--kb-card-hover)] transition-colors ${
                      n.isRead ? 'opacity-65' : 'bg-[#C6FF3D]/5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--kb-text)]">{n.title}</span>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#C6FF3D] mt-1 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-[var(--kb-muted)] mt-0.5 line-clamp-2">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
