import { useEffect, useRef, useState } from 'react';
import { Send, AlertTriangle, Trash2, MessageSquare } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { UserAvatar } from './TeamCrest';
import { useToast } from './ToastProvider';
import type { ChatMessageRecord, PublicUser } from '../types';

interface FanChatPanelProps {
  matchId: string;
  messages: ChatMessageRecord[];
  user: PublicUser | null;
  onRequireAuth: () => void;
  compact?: boolean;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function FanChatPanel({
  matchId,
  messages,
  user,
  onRequireAuth,
  compact = false,
}: FanChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'error' | 'moderated'; text: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const { pushToast } = useToast();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    setNotice(null);
    try {
      await api.sendChatMessage(text, matchId);
      setDraft('');
    } catch (err) {
      if (err instanceof ApiError && (err.status === 422 || err.moderated)) {
        const msg = err.message || 'Message rejected by moderation and not posted.';
        setNotice({ kind: 'moderated', text: msg });
        pushToast('error', 'Blocked by moderation', msg);
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to send message.';
        setNotice({ kind: 'error', text: msg });
        pushToast('error', 'Chat limit or error', msg);
      }
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.adminDeleteChat(id);
      pushToast('info', 'Message removed');
    } catch {
      // silent
    }
  };

  return (
    <div
      className={`${
        compact
          ? 'flex flex-col h-[480px]'
          : 'relative rounded-2xl p-[1px] bg-gradient-to-br from-[#38BDF8]/40 via-[#8B5CF6]/20 to-[#C6FF3D]/30 shadow-2xl shadow-black/30'
      }`}
    >
      <div
        className={`${
          compact
            ? 'flex flex-col h-full'
            : 'rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 flex flex-col h-[620px]'
        }`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--kb-border)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-[var(--kb-sky-text)]" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--kb-text)] leading-none">Fan Zone</h2>
              <p className="text-xs text-[var(--kb-muted)] mt-1">
                AI-moderated live room · Max 5 messages per 10 seconds
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-score text-[var(--kb-sky-text)] font-bold">
            <span className="w-2 h-2 rounded-full bg-[#C6FF3D] animate-live-dot" aria-hidden="true" />
            {messages.length} msgs
          </span>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {messages.map((m) => {
            const isOwn = user?.id === m.userId;
            return (
              <div
                key={m.id}
                className={`flex items-end gap-2.5 ${isOwn ? 'flex-row-reverse' : 'flex-row'} animate-ball-pop`}
              >
                <UserAvatar name={m.userName} role={m.userRole} size="sm" />
                <div className={`flex flex-col max-w-[82%] ${isOwn ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-2 text-[11px] text-[var(--kb-muted)] mb-1">
                    <span
                      className={
                        m.userRole === 'ADMIN'
                          ? 'text-[var(--kb-sky-text)] font-semibold'
                          : 'text-[var(--kb-text-soft)] font-medium'
                      }
                    >
                      {m.userName}
                      {m.userRole === 'ADMIN' ? ' · Admin' : ''}
                    </span>
                    <span className="font-score">{formatTime(m.createdAt)}</span>
                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => handleDelete(m.id)}
                        className="text-[var(--kb-muted)] hover:text-[#FF7043] transition-colors"
                        title="Delete message"
                        aria-label="Delete message"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                      isOwn
                        ? 'bg-[#C6FF3D] text-[#080B18] font-medium rounded-br-sm'
                        : 'bg-[var(--kb-surface)] text-[var(--kb-text)] border border-[var(--kb-border)] rounded-bl-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              </div>
            );
          })}
          {messages.length === 0 && (
            <p className="text-sm text-[var(--kb-muted)] text-center py-12">
              Be the first fan to drop a thought on this over.
            </p>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="pt-3 border-t border-[var(--kb-border)] space-y-2.5 shrink-0">
          {notice && (
            <div
              role="alert"
              className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FF7043]/12 border border-[#FF7043]/40 text-xs text-[#FF7043]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice.text}</span>
            </div>
          )}

          {user ? (
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={320}
                placeholder="Share your call with the Fan Zone..."
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl kb-input border text-sm placeholder-[#64748B] focus:outline-none focus:border-[#38BDF8]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#38BDF8] text-[#080B18] font-semibold text-sm hover:bg-[#5cc8fa] transition-colors disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{sending ? 'Checking...' : 'Send'}</span>
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={onRequireAuth}
              className="w-full py-2.5 rounded-xl bg-[var(--kb-surface)] hover:bg-[var(--kb-card-hover)] border border-[var(--kb-border)] text-sm font-medium text-[var(--kb-text)] transition-colors"
            >
              Sign in to join the Fan Zone
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
