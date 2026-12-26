import type {
  AdminUserSummary,
  ChatMessageRecord,
  LeaderboardEntry,
  MatchStateSnapshot,
  PredictionBucket,
  PredictionRecord,
  PredictionsResponse,
  PublicUser,
} from '../types';

const TOKEN_KEY = 'krikbuzz_jwt_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  moderated?: boolean;

  constructor(message: string, status: number, moderated?: boolean) {
    super(message);
    this.status = status;
    this.moderated = moderated;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      String(data.error || `Request failed (${res.status})`),
      res.status,
      Boolean(data.moderated)
    );
  }
  return data as T;
}

export const api = {
  // Match
  getMatches: () => request<{ matches: import('../types').MatchCatalogEntry[] }>('/api/matches'),
  getMatch: (matchId = 'demo') => request<MatchStateSnapshot>(`/api/matches/${matchId}`),
  getMatchSummary: (matchId = 'demo') =>
    request<{ matchId: string; highlights: string[] }>(`/api/matches/${matchId}/summary`),

  // Cricket Explorer
  getExplorerTeams: () =>
    request<{ teams: import('../types').ExplorerTeamSummary[] }>('/api/explorer/teams'),
  getExplorerPlayers: (params?: { team?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.team && params.team !== 'ALL') sp.set('team', params.team);
    if (params?.q?.trim()) sp.set('q', params.q.trim());
    const qs = sp.toString();
    return request<{ players: import('../types').ExplorerPlayerRecord[]; availableTeams: string[] }>(
      `/api/explorer/players${qs ? `?${qs}` : ''}`
    );
  },
  getExplorerSchedule: (status?: string) => {
    const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    return request<{ fixtures: import('../data/cricketExplorerData').ExplorerFixtureItem[] }>(
      `/api/explorer/schedule${qs}`
    );
  },

  // Auth
  signup: (payload: { fullName: string; email: string; password: string; confirmPassword: string }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<{ user: PublicUser }>('/api/auth/me'),

  // Predictions
  getPredictions: (matchId = 'demo') => request<PredictionsResponse>(`/api/matches/${matchId}/predictions`),
  submitPrediction: (bucket: PredictionBucket, overNumber: number, matchId = 'demo') =>
    request<{ prediction: PredictionRecord }>(`/api/matches/${matchId}/predictions`, {
      method: 'POST',
      body: JSON.stringify({ bucket, overNumber }),
    }),

  // Leaderboard
  getLeaderboard: (matchId = 'demo') =>
    request<{ leaderboard: LeaderboardEntry[] }>(`/api/leaderboard?matchId=${encodeURIComponent(matchId)}`),

  // Chat
  getChatHistory: (matchId = 'demo') =>
    request<{ messages: ChatMessageRecord[] }>(`/api/matches/${matchId}/chat`),
  sendChatMessage: (content: string, matchId = 'demo') =>
    request<{ message: ChatMessageRecord }>(`/api/matches/${matchId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  // Ask AI
  askMatch: (question: string, matchId = 'demo') =>
    request<{
      question: string;
      answer: string;
      source: string;
      asOfSeq: number;
      asOfScore: string;
    }>(`/api/matches/${matchId}/ask`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  // Premium Analytics, Intelligence, Highlights & Player Centre
  getAnalytics: (matchId = 'demo') =>
    request<import('../types').MatchAnalyticsResponse>(`/api/matches/${matchId}/analytics`),
  getHighlights: (matchId = 'demo', innings?: number, over?: number) => {
    const sp = new URLSearchParams();
    if (innings !== undefined) sp.set('innings', String(innings));
    if (over !== undefined) sp.set('over', String(over));
    const qs = sp.toString();
    return request<{ matchId: string; highlights: import('../types').MatchHighlightItem[] }>(
      `/api/matches/${matchId}/highlights${qs ? `?${qs}` : ''}`
    );
  },
  getIntelligence: (matchId = 'demo') =>
    request<import('../types').MatchIntelligenceResponse>(`/api/matches/${matchId}/intelligence`),
  getMatchPlayers: (matchId = 'demo') =>
    request<{
      matchId: string;
      batters: import('../types').PlayerCentreBatter[];
      bowlers: import('../types').PlayerCentreBowler[];
    }>(`/api/matches/${matchId}/players`),

  // Live Fan Reactions
  getReactions: (matchId = 'demo') =>
    request<import('../types').MatchReactionsResponse>(`/api/matches/${matchId}/reactions`),
  postReaction: (emoji: string, deliverySeq = 0, matchId = 'demo') =>
    request<{
      matchId: string;
      deliverySeq: number;
      emoji: string;
      deliveryCounts: Record<string, number>;
      totals: Record<string, number>;
      total: number;
    }>(`/api/matches/${matchId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji, deliverySeq }),
    }),

  // Global Search
  search: (q: string, status = 'ALL', page = 1, limit = 12) => {
    const sp = new URLSearchParams({ q, status, page: String(page), limit: String(limit) });
    return request<{
      query: string;
      status: string;
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      items: import('../types').SearchResultItem[];
    }>(`/api/search?${sp.toString()}`);
  },

  // User Dashboard, Preferences, Achievements & Notifications
  getUserDashboard: () => request<import('../types').UserDashboardResponse>('/api/users/me/dashboard'),
  updatePreferences: (payload: { favoriteTeams: string[]; favoritePlayers: string[]; recentMatches?: string[] }) =>
    request<{ preferences: import('../types').UserPreferences }>('/api/users/me/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getAchievements: () =>
    request<{ newlyUnlocked: string[]; achievements: import('../types').AchievementItem[] }>(
      '/api/users/me/achievements'
    ),
  getNotifications: () =>
    request<{ notifications: import('../types').NotificationItem[]; unreadCount: number }>(
      '/api/notifications'
    ),
  markNotificationRead: (id: number) =>
    request<{ updated: boolean; id: number }>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    request<{ updatedCount: number }>('/api/notifications/read-all', { method: 'POST' }),

  // Daily Quiz
  getDailyQuiz: () => request<import('../types').DailyQuizResponse>('/api/quiz/daily'),
  submitDailyQuiz: (answers: Record<string, number>) =>
    request<import('../types').QuizSubmitResponse>('/api/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  getQuizLeaderboard: () =>
    request<{ leaderboard: import('../types').QuizLeaderboardEntry[] }>('/api/quiz/leaderboard'),

  // Admin
  adminOverview: () =>
    request<import('../types').AdminOverviewResponse>('/api/admin/overview'),
  adminStartSimulator: () =>
    request<{ snapshot: MatchStateSnapshot }>('/api/admin/simulator/start', { method: 'POST' }),
  adminStopSimulator: () =>
    request<{ snapshot: MatchStateSnapshot }>('/api/admin/simulator/stop', { method: 'POST' }),
  adminSetInterval: (intervalMs: number) =>
    request<{ snapshot: MatchStateSnapshot }>('/api/admin/simulator/interval', {
      method: 'POST',
      body: JSON.stringify({ intervalMs }),
    }),
  adminStepBall: (outcome?: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD' | 'NB') =>
    request<{ delivery: unknown; snapshot: MatchStateSnapshot }>('/api/admin/simulator/step', {
      method: 'POST',
      body: JSON.stringify(outcome ? { outcome } : {}),
    }),
  adminResetMatch: () =>
    request<{ snapshot: MatchStateSnapshot }>('/api/admin/simulator/reset', { method: 'POST' }),
  adminDeleteChat: (id: number) =>
    request<{ deleted: boolean; id: number }>(`/api/admin/chat/${id}`, { method: 'DELETE' }),
};
