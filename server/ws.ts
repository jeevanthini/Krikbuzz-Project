import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'node:http';
import { getDeliveriesSince } from './db.js';
import { matchSimulator } from './simulator.js';

interface TrackedSocket extends WebSocket {
  isAlive?: boolean;
  matchId?: string;
}

export class MatchWebSocketHub {
  private wss: WebSocketServer | null = null;
  private rooms = new Map<string, Set<TrackedSocket>>();
  private pingTimer: NodeJS.Timeout | null = null;

  attach(server: Server): void {
    this.wss = new WebSocketServer({ noServer: true });

    server.on('upgrade', (req, socket, head) => {
      try {
        const url = new URL(req.url || '/', 'http://localhost');
        if (url.pathname !== '/ws') {
          return;
        }
        this.wss?.handleUpgrade(req, socket, head, (ws) => {
          this.wss?.emit('connection', ws, req);
        });
      } catch {
        socket.destroy();
      }
    });

    this.wss.on('connection', (rawWs, req) => {
      const ws = rawWs as TrackedSocket;
      ws.isAlive = true;

      const url = new URL(req.url || '/', 'http://localhost');
      const matchId = url.searchParams.get('matchId') || 'demo';
      const sinceParam = url.searchParams.get('since');
      const since = sinceParam !== null && Number.isFinite(Number(sinceParam)) ? Math.max(0, Math.floor(Number(sinceParam))) : 0;

      ws.matchId = matchId;
      let set = this.rooms.get(matchId);
      if (!set) {
        set = new Set<TrackedSocket>();
        this.rooms.set(matchId, set);
      }
      set.add(ws);

      // Step 1: Send authoritative snapshot so client UI aligns immediately
      const snapshot = matchSimulator.getSnapshot();
      this.sendSafe(ws, {
        type: 'connected',
        matchId,
        since,
        lastSeq: snapshot.lastSeq,
        snapshot,
      });

      // Step 2: Replay every missed delivery with seq > since in ascending order BEFORE live messages
      if (since >= 0) {
        const missed = getDeliveriesSince(matchId, since, 500);
        for (const delivery of missed) {
          this.sendSafe(ws, {
            ...delivery,
            replayed: true,
          });
        }
      }

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (data) => {
        try {
          const parsed = JSON.parse(String(data)) as { type?: string };
          if (parsed.type === 'ping') {
            this.sendSafe(ws, { type: 'pong', ts: Date.now() });
          }
        } catch {
          // ignore malformed messages
        }
      });

      ws.on('close', () => {
        this.rooms.get(matchId)?.delete(ws);
      });

      ws.on('error', () => {
        this.rooms.get(matchId)?.delete(ws);
      });
    });

    this.pingTimer = setInterval(() => {
      for (const clients of this.rooms.values()) {
        for (const ws of clients) {
          if (ws.isAlive === false) {
            clients.delete(ws);
            ws.terminate();
            continue;
          }
          ws.isAlive = false;
          ws.ping();
        }
      }
    }, 25_000);
  }

  broadcast(matchId: string, payload: Record<string, unknown>): void {
    const clients = this.rooms.get(matchId);
    if (!clients || clients.size === 0) return;
    const raw = JSON.stringify(payload);
    for (const ws of clients) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(raw);
      }
    }
  }

  getActiveClientCount(matchId?: string): number {
    if (matchId) {
      return this.rooms.get(matchId)?.size ?? 0;
    }
    let total = 0;
    for (const clients of this.rooms.values()) {
      total += clients.size;
    }
    return total;
  }

  private sendSafe(ws: WebSocket, payload: Record<string, unknown>): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  close(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.wss?.close();
  }
}

export const wsHub = new MatchWebSocketHub();
