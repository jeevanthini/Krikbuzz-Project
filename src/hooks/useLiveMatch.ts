import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type {
  ChatMessageRecord,
  DeliveryEvent,
  LeaderboardEntry,
  MatchHighlightItem,
  MatchStateSnapshot,
  NotificationItem,
} from '../types';

export type ConnectionState = 'connecting' | 'live' | 'reconnecting' | 'offline';

export interface ReactionWsUpdate {
  deliverySeq: number;
  emoji: string;
  deliveryCounts: Record<string, number>;
  totals: Record<string, number>;
  totalCount: number;
}

interface UseLiveMatchResult {
  snapshot: MatchStateSnapshot | null;
  deliveries: DeliveryEvent[];
  leaderboard: LeaderboardEntry[];
  chatMessages: ChatMessageRecord[];
  lastReactionUpdate: ReactionWsUpdate | null;
  lastHighlight: MatchHighlightItem | null;
  lastNotification: NotificationItem | null;
  connectionState: ConnectionState;
  lastSeq: number;
  loading: boolean;
  error: string | null;
  refreshLeaderboard: () => Promise<void>;
  refreshSnapshot: () => Promise<void>;
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessageRecord[]>>;
}

export function useLiveMatch(matchId = 'demo'): UseLiveMatchResult {
  const [snapshot, setSnapshot] = useState<MatchStateSnapshot | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryEvent[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageRecord[]>([]);
  const [lastReactionUpdate, setLastReactionUpdate] = useState<ReactionWsUpdate | null>(null);
  const [lastHighlight, setLastHighlight] = useState<MatchHighlightItem | null>(null);
  const [lastNotification, setLastNotification] = useState<NotificationItem | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [lastSeq, setLastSeq] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lastSeqRef = useRef(0);
  const reconnectAttemptRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

  const mergeDelivery = useCallback((incoming: DeliveryEvent) => {
    setDeliveries((prev) => {
      if (prev.some((d) => d.seq === incoming.seq)) {
        return prev;
      }
      return [incoming, ...prev].sort((a, b) => b.seq - a.seq).slice(0, 60);
    });
    if (incoming.seq > lastSeqRef.current) {
      lastSeqRef.current = incoming.seq;
      setLastSeq(incoming.seq);
    }
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const res = await api.getLeaderboard(matchId);
      if (!unmountedRef.current) {
        setLeaderboard(res.leaderboard);
      }
    } catch {
      // silent refresh failure
    }
  }, [matchId]);

  const refreshSnapshot = useCallback(async () => {
    try {
      const snap = await api.getMatch(matchId);
      if (!unmountedRef.current) {
        setSnapshot(snap);
        setDeliveries(snap.recentBalls);
        if (snap.lastSeq > lastSeqRef.current) {
          lastSeqRef.current = snap.lastSeq;
          setLastSeq(snap.lastSeq);
        }
      }
    } catch {
      // ignore transient error
    }
  }, [matchId]);

  // Initial REST hydration
  useEffect(() => {
    unmountedRef.current = false;
    setLoading(true);
    setError(null);

    Promise.all([
      api.getMatch(matchId),
      api.getLeaderboard(matchId),
      api.getChatHistory(matchId),
    ])
      .then(([snap, lb, chat]) => {
        if (unmountedRef.current) return;
        setSnapshot(snap);
        setDeliveries(snap.recentBalls);
        lastSeqRef.current = snap.lastSeq;
        setLastSeq(snap.lastSeq);
        setLeaderboard(lb.leaderboard);
        setChatMessages(chat.messages);
        setLoading(false);
      })
      .catch((err) => {
        if (unmountedRef.current) return;
        setError(err instanceof Error ? err.message : 'Unable to load match data.');
        setLoading(false);
      });

    return () => {
      unmountedRef.current = true;
    };
  }, [matchId]);

  // Native WebSocket connection with sequence-based replay (/ws?matchId=demo&since=<seq>)
  useEffect(() => {
    const connect = () => {
      if (unmountedRef.current) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const since = lastSeqRef.current;
      const wsUrl = `${protocol}//${window.location.host}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;

      setConnectionState((prev) => (prev === 'live' ? 'live' : reconnectAttemptRef.current > 0 ? 'reconnecting' : 'connecting'));

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) {
          ws.close();
          return;
        }
        reconnectAttemptRef.current = 0;
        setConnectionState('live');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          const type = String(msg.type || '');

          if (type === 'connected') {
            if (msg.snapshot) {
              const snap = msg.snapshot as MatchStateSnapshot;
              setSnapshot(snap);
              if (lastSeqRef.current === 0 && snap.recentBalls.length > 0) {
                setDeliveries(snap.recentBalls);
                lastSeqRef.current = snap.lastSeq;
                setLastSeq(snap.lastSeq);
              }
            }
            return;
          }

          if (type === 'ball') {
            const delivery = msg as unknown as DeliveryEvent;
            mergeDelivery(delivery);
            if (msg.snapshot) {
              setSnapshot(msg.snapshot as MatchStateSnapshot);
            }
            return;
          }

          if (type === 'commentary_update') {
            const seq = Number(msg.seq);
            const commentary = String(msg.commentary || '');
            const commentarySource = (msg.commentarySource as 'ai' | 'fallback') || 'ai';
            setDeliveries((prev) =>
              prev.map((d) => (d.seq === seq ? { ...d, commentary, commentarySource } : d))
            );
            return;
          }

          if (type === 'leaderboard_update' && Array.isArray(msg.leaderboard)) {
            setLeaderboard(msg.leaderboard as LeaderboardEntry[]);
            return;
          }

          if (type === 'chat' && msg.message) {
            const chatMsg = msg.message as ChatMessageRecord;
            setChatMessages((prev) => {
              if (prev.some((m) => m.id === chatMsg.id)) return prev;
              return [...prev, chatMsg].slice(-100);
            });
            return;
          }

          if (type === 'chat_deleted' && typeof msg.id === 'number') {
            setChatMessages((prev) => prev.filter((m) => m.id !== msg.id));
            return;
          }

          if (type === 'simulator_status') {
            setSnapshot((prev) =>
              prev
                ? {
                    ...prev,
                    simulatorRunning: Boolean(msg.running),
                    simulatorIntervalMs: Number(msg.intervalMs ?? prev.simulatorIntervalMs),
                  }
                : prev
            );
            return;
          }

          if ((type === 'innings_change' || type === 'match_reset') && msg.snapshot) {
            const snap = msg.snapshot as MatchStateSnapshot;
            setSnapshot(snap);
            setDeliveries(snap.recentBalls);
            lastSeqRef.current = snap.lastSeq;
            setLastSeq(snap.lastSeq);
            return;
          }

          if (type === 'reaction_update') {
            setLastReactionUpdate({
              deliverySeq: Number(msg.deliverySeq ?? 0),
              emoji: String(msg.emoji || ''),
              deliveryCounts: (msg.deliveryCounts as Record<string, number>) || {},
              totals: (msg.totals as Record<string, number>) || {},
              totalCount: Number(msg.totalCount ?? 0),
            });
            return;
          }

          if (type === 'highlight' && msg.highlight) {
            setLastHighlight(msg.highlight as MatchHighlightItem);
            return;
          }

          if (type === 'notification' && msg.notification) {
            setLastNotification(msg.notification as NotificationItem);
            return;
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
        setConnectionState('reconnecting');
        const delay = Math.min(8000, 1000 * Math.pow(1.5, reconnectAttemptRef.current));
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [matchId, mergeDelivery]);

  return {
    snapshot,
    deliveries,
    leaderboard,
    chatMessages,
    lastReactionUpdate,
    lastHighlight,
    lastNotification,
    connectionState,
    lastSeq,
    loading,
    error,
    refreshLeaderboard,
    refreshSnapshot,
    setChatMessages,
  };
}
