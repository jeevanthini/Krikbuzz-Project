import { useCallback, useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, FastForward, Users, Shield, AlertCircle, Activity, ShieldAlert } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from './ToastProvider';
import type { AdminOverviewResponse, AdminUserSummary, MatchStateSnapshot } from '../types';

interface AdminViewProps {
  onSnapshotChange: () => Promise<void>;
}

const OUTCOMES: Array<'0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD' | 'NB'> = [
  '0', '1', '2', '3', '4', '6', 'W', 'WD', 'NB',
];

export function AdminView({ onSnapshotChange }: AdminViewProps) {
  const [snapshot, setSnapshot] = useState<MatchStateSnapshot | null>(null);
  const [connectedClients, setConnectedClients] = useState(0);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { pushToast } = useToast();

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.adminOverview();
      setOverview(res);
      setSnapshot(res.snapshot);
      setConnectedClients(res.connectedClients);
      setUsers(res.users);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    const timer = window.setInterval(() => {
      void loadOverview();
    }, 5000);
    return () => clearInterval(timer);
  }, [loadOverview]);

  const runAction = async (label: string, fn: () => Promise<{ snapshot: MatchStateSnapshot }>) => {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fn();
      setSnapshot(res.snapshot);
      setNotice(label);
      pushToast('success', 'Simulator updated', label);
      await onSnapshotChange();
      await loadOverview();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Action failed.';
      setError(msg);
      pushToast('error', 'Action failed', msg);
    } finally {
      setBusy(false);
    }
  };

  if (error && !snapshot) {
    return (
      <div className="surface-card rounded-2xl p-6 flex items-center gap-3 text-[#FF7043]">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span className="text-sm">{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-fade">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--kb-sky-text)] font-semibold">
            <Shield className="w-3.5 h-3.5" />
            <span>Administrator Control Console</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--kb-text)] tracking-tight">
            Match Simulator &amp; Users
          </h1>
        </div>
        {snapshot && (
          <div className="text-[15px] font-score text-[var(--kb-text-soft)]">
            {snapshot.battingTeamCode}{' '}
            <strong className="text-[var(--kb-text)]">
              {snapshot.score}/{snapshot.wickets}
            </strong>{' '}
            ({snapshot.overs} ov) · Seq #{snapshot.lastSeq}
          </div>
        )}
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-[#C6FF3D]/14 border border-[#C6FF3D]/40 text-sm text-[var(--kb-text)]">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-[#FF7043]/12 border border-[#FF7043]/40 text-sm text-[#FF7043]">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)] font-medium">Simulator Status</div>
          <div
            className={`font-display text-2xl sm:text-3xl font-bold ${
              snapshot?.simulatorRunning ? 'text-[var(--kb-accent-text)]' : 'text-[var(--kb-orange-text)]'
            }`}
          >
            {snapshot?.simulatorRunning ? 'Running' : 'Paused'}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)] font-medium">Live Viewers</div>
          <div className="font-score text-4xl font-bold text-[var(--kb-text)] leading-none">{connectedClients}</div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)] font-medium">Ball Cadence</div>
          <div className="font-score text-4xl font-bold text-[var(--kb-sky-text)] leading-none">
            {((snapshot?.simulatorIntervalMs ?? 3000) / 1000).toFixed(1)}s
          </div>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-1">
          <div className="text-xs text-[var(--kb-muted)] font-medium">Registered Users</div>
          <div className="font-score text-4xl font-bold text-[var(--kb-purple-text)] leading-none">{users.length}</div>
        </div>
      </div>

      {/* Simulator Controls */}
      <div className="relative rounded-2xl p-[1px] bg-gradient-to-br from-[#38BDF8]/35 via-[#8B5CF6]/20 to-[#C6FF3D]/30">
        <div className="rounded-[15px] bg-[var(--kb-card)] backdrop-blur-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Simulator Engine</h2>
              <p className="text-xs text-[var(--kb-muted)]">
                Controls apply instantly to the demo match and broadcast to every connected viewer.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {snapshot?.simulatorRunning ? (
                <button
                  disabled={busy}
                  onClick={() => runAction('Simulator paused.', () => api.adminStopSimulator())}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF7043]/15 border border-[#FF7043]/45 text-[var(--kb-orange-text)] text-sm font-semibold hover:bg-[#FF7043]/25 transition-colors disabled:opacity-50"
                >
                  <Pause className="w-4 h-4" />
                  Stop Simulator
                </button>
              ) : (
                <button
                  disabled={busy}
                  onClick={() => runAction('Simulator started.', () => api.adminStartSimulator())}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C6FF3D] text-[#080B18] text-sm font-semibold hover:bg-[#d2ff61] transition-colors disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  Start Simulator
                </button>
              )}
              <button
                disabled={busy}
                onClick={() => runAction('Triggered next random delivery.', () => api.adminStepBall())}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#38BDF8] text-[#080B18] text-sm font-semibold hover:bg-[#5cc8fa] transition-colors disabled:opacity-50"
              >
                <FastForward className="w-4 h-4" />
                Next Ball
              </button>
              <button
                disabled={busy}
                onClick={() => runAction('Match reset to 0/0.', () => api.adminResetMatch())}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--kb-surface)] border border-[#FF7043]/40 text-[var(--kb-orange-text)] text-sm font-medium hover:bg-[#FF7043]/15 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Match
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--kb-border)] pt-5">
            <div className="text-xs text-[var(--kb-muted)]">Auto-delivery interval</div>
            <div className="flex flex-wrap gap-2">
              {[1500, 3000, 5000, 8000].map((ms) => {
                const active = snapshot?.simulatorIntervalMs === ms;
                return (
                  <button
                    key={ms}
                    disabled={busy}
                    onClick={() =>
                      runAction(`Cadence set to ${(ms / 1000).toFixed(1)}s per ball.`, () => api.adminSetInterval(ms))
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-score border transition-colors ${
                      active
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[var(--kb-text)] font-bold'
                        : 'bg-[var(--kb-surface)] border-[var(--kb-border)] text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                    }`}
                  >
                    {(ms / 1000).toFixed(1)}s
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--kb-border)] pt-5">
            <div className="text-xs text-[var(--kb-muted)]">
              Trigger a specific ball outcome (watch celebration effects &amp; live predictions!)
            </div>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((o) => (
                <button
                  key={o}
                  disabled={busy}
                  onClick={() => runAction(`Dispatched delivery: ${o}`, () => api.adminStepBall(o))}
                  className={`px-4 py-2 rounded-xl font-score text-sm font-bold border transition-colors disabled:opacity-50 ${
                    o === 'W'
                      ? 'bg-[#FF7043]/15 border-[#FF7043]/50 text-[var(--kb-orange-text)] hover:bg-[#FF7043]/25'
                      : o === '4'
                      ? 'bg-[#C6FF3D]/18 border-[#C6FF3D]/55 text-[var(--kb-accent-text)] hover:bg-[#C6FF3D]/30'
                      : o === '6'
                      ? 'bg-[#38BDF8]/18 border-[#38BDF8]/55 text-[var(--kb-sky-text)] hover:bg-[#38BDF8]/30'
                      : 'bg-[var(--kb-surface)] border-[var(--kb-border)] text-[var(--kb-text)] hover:bg-[var(--kb-card-hover)]'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[var(--kb-accent-text)]" />
          <h2 className="font-display text-2xl font-bold text-[var(--kb-text)]">Registered Accounts</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-[var(--kb-muted)] border-b border-[var(--kb-border)]">
                <th className="py-2.5 text-left font-medium">Name</th>
                <th className="py-2.5 text-left font-medium">Email</th>
                <th className="py-2.5 text-left font-medium">Role</th>
                <th className="py-2.5 text-right font-medium">Points</th>
                <th className="py-2.5 text-right font-medium">Predictions</th>
                <th className="py-2.5 text-right font-medium">Chat Msgs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--kb-border)]">
              {users.map((u) => (
                <tr key={u.id} className="kb-hover">
                  <td className="py-2.5 text-[var(--kb-text)] font-medium">{u.fullName}</td>
                  <td className="py-2.5 text-[var(--kb-muted)]">{u.email}</td>
                  <td className="py-2.5 text-xs">
                    <span className={u.role === 'ADMIN' ? 'text-[var(--kb-sky-text)] font-semibold' : 'text-[var(--kb-text-soft)]'}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-score text-[var(--kb-accent-text)]">{u.totalPoints}</td>
                  <td className="py-2.5 text-right font-score text-[var(--kb-text-soft)]">{u.totalPredictions}</td>
                  <td className="py-2.5 text-right font-score text-[var(--kb-muted)]">{u.chatCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Health, Prediction Analytics & Moderation Logs */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C6FF3D]" />
            <h2 className="font-display text-xl font-bold text-[var(--kb-text)]">System Health &amp; Prediction Stats</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3">
              <div className="text-[var(--kb-muted)]">Server Status</div>
              <div className="font-score text-xl font-bold text-[#C6FF3D] uppercase">
                {overview?.systemHealth?.status || 'healthy'}
              </div>
              <div className="text-[11px] text-[var(--kb-muted)] mt-0.5">
                {overview?.systemHealth?.nodeVersion || 'Node.js'} · {overview?.systemHealth?.memoryMb ?? 0} MB RSS
              </div>
            </div>
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3">
              <div className="text-[var(--kb-muted)]">Uptime &amp; Traffic</div>
              <div className="font-score text-xl font-bold text-[#38BDF8]">
                {overview?.systemHealth ? `${overview.systemHealth.uptimeSec}s` : '—'}
              </div>
              <div className="text-[11px] text-[var(--kb-muted)] mt-0.5">
                {overview?.reactionTotal ?? 0} reactions · {overview?.notificationTotal ?? 0} alerts
              </div>
            </div>
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3">
              <div className="text-[var(--kb-muted)]">Predictions Scored</div>
              <div className="font-score text-xl font-bold text-[var(--kb-text)]">
                {overview?.predictionStats?.scored ?? 0} / {overview?.predictionStats?.total ?? 0}
              </div>
              <div className="text-[11px] text-[var(--kb-muted)] mt-0.5">
                {overview?.predictionStats?.totalPoints ?? 0} total pts awarded
              </div>
            </div>
            <div className="rounded-xl bg-[var(--kb-surface)] border border-[var(--kb-border)] p-3">
              <div className="text-[var(--kb-muted)]">Exact Bucket Accuracy</div>
              <div className="font-score text-xl font-bold text-[#FF7043]">
                {overview?.predictionStats?.exactAccuracyPct ?? 0}%
              </div>
              <div className="text-[11px] text-[var(--kb-muted)] mt-0.5">
                {overview?.predictionStats?.exactHits ?? 0} exact · {overview?.predictionStats?.adjacentHits ?? 0} close
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#FF7043]" />
            <h2 className="font-display text-xl font-bold text-[var(--kb-text)]">Moderation History</h2>
          </div>
          {!overview?.moderationLogs || overview.moderationLogs.length === 0 ? (
            <p className="text-xs text-[var(--kb-muted)] py-6 text-center">
              No chat messages blocked by moderation yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {overview.moderationLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-[var(--kb-surface)] border border-[#FF7043]/30 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--kb-text)]">{log.userName}</span>
                    <span className="uppercase text-[10px] font-bold text-[#FF7043]">{log.checkedBy}</span>
                  </div>
                  <p className="text-[var(--kb-muted)] truncate">&ldquo;{log.content}&rdquo;</p>
                  <p className="text-[11px] text-[#FF7043]">{log.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
