import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import {
  ALLOWED_REACTIONS,
  createUser,
  db,
  deleteChatMessage,
  evaluateAndGetUserAchievements,
  getAdminUsers,
  getChatHistory,
  getDailyQuiz,
  getDeliveriesSince,
  getLeaderboard,
  getMatchReactionCounts,
  getModerationLogs,
  getPerDeliveryReactionMap,
  getQuizLeaderboard,
  getSystemPredictionStats,
  getUserByEmail,
  getUserNotifications,
  getUserPreferences,
  getUserPredictions,
  initSchema,
  markAllNotificationsRead,
  markNotificationRead,
  saveChatMessage,
  saveMatchReaction,
  saveModerationLog,
  savePrediction,
  saveUserPreferences,
  submitDailyQuiz,
  verifyPassword,
  type ReactionEmoji,
} from './server/db.js';
import { getOptionalUser, requireAdmin, requireAuth, signAuthToken, type AuthedRequest } from './server/auth.js';
import { DEMO_MATCH_ID, matchSimulator } from './server/simulator.js';
import { wsHub } from './server/ws.js';
import { askTheMatchAI, generateMatchIntelligence, moderateChatMessage } from './server/gemini.js';
import { buildDerivedHighlights, computeMatchAnalytics } from './server/intelligence.js';
import { AUS_VS_NZ_2ND_TEST } from './src/data/featuredMatchFacts.js';
import {
  buildExplorerPlayers,
  buildExplorerSchedule,
  buildExplorerTeams,
} from './server/explorer.js';
import type { MatchStateSnapshot, PredictionBucket } from './server/types.js';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize DB & autonomous live simulator
initSchema();
matchSimulator.setBroadcaster((matchId, payload) => {
  wsHub.broadcast(matchId, payload);
});
matchSimulator.initialize();

const app = express();
app.use(express.json({ limit: '1mb' }));

// Simple sliding-window rate limiter for fan chat: max 5 messages per user in 10 seconds
const chatRateBuckets = new Map<number, number[]>();
function checkChatRateLimit(userId: number): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const windowMs = 10_000;
  const maxMsgs = 5;
  const timestamps = (chatRateBuckets.get(userId) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxMsgs) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    chatRateBuckets.set(userId, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  chatRateBuckets.set(userId, timestamps);
  return { allowed: true };
}

// Spam protection for live fan reactions: max 12 reactions per key in 10 seconds
const reactionRateBuckets = new Map<string, number[]>();
function checkReactionRateLimit(key: string): boolean {
  const now = Date.now();
  const windowMs = 10_000;
  const maxReacts = 12;
  const timestamps = (reactionRateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxReacts) {
    reactionRateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  reactionRateBuckets.set(key, timestamps);
  return true;
}

function slugifyPlayer(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function buildMatchesCatalog() {
  const live = matchSimulator.getSnapshot();
  return [
    {
      matchId: live.matchId,
      title: live.title,
      series: 'Bilateral T20I Series · Live Simulation',
      format: live.format,
      status: live.status === 'COMPLETED' ? 'COMPLETED' : 'LIVE',
      statusNote: live.statusNote,
      venue: live.venue,
      date: 'Live Now',
      teamA: live.teamA,
      teamACode: live.teamACode,
      teamB: live.teamB,
      teamBCode: live.teamBCode,
      battingTeamCode: live.battingTeamCode,
      scoreSummary: `${live.battingTeamCode} ${live.score}/${live.wickets} (${live.overs} ov)`,
      secondarySummary: live.firstInningsSummary
        ? `${live.firstInningsSummary.teamCode} ${live.firstInningsSummary.score}/${live.firstInningsSummary.wickets}`
        : `CRR ${live.runRate.toFixed(2)}`,
      innings: live.innings,
      isSimulated: true,
    },
    {
      matchId: 'aus-nz-2nd-test',
      title: AUS_VS_NZ_2ND_TEST.title,
      series: AUS_VS_NZ_2ND_TEST.series,
      format: AUS_VS_NZ_2ND_TEST.format,
      status: 'COMPLETED',
      statusNote: AUS_VS_NZ_2ND_TEST.result,
      venue: AUS_VS_NZ_2ND_TEST.venue,
      date: AUS_VS_NZ_2ND_TEST.dates,
      teamA: AUS_VS_NZ_2ND_TEST.teamA.name,
      teamACode: AUS_VS_NZ_2ND_TEST.teamA.code,
      teamB: AUS_VS_NZ_2ND_TEST.teamB.name,
      teamBCode: AUS_VS_NZ_2ND_TEST.teamB.code,
      battingTeamCode: 'AUS',
      scoreSummary: 'NZ 384 & 329/8 d',
      secondarySummary: 'AUS 363 & 273',
      innings: 4,
      isSimulated: false,
      sourceUrl: AUS_VS_NZ_2ND_TEST.sourceUrl,
      playerOfMatch: AUS_VS_NZ_2ND_TEST.playerOfMatch,
    },
  ];
}

// Deterministic 3-point summary strictly derived from real match snapshot
function buildGroundedMatchSummary(snapshot: MatchStateSnapshot): string[] {
  const topBatter = [...snapshot.battingScorecard, ...snapshot.firstInningsBatting]
    .sort((a, b) => b.runs - a.runs)[0];
  const topBowler = [...snapshot.bowlingStats, ...snapshot.firstInningsBowling]
    .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];
  const highlights: string[] = [
    `${snapshot.battingTeam} stand at ${snapshot.score}/${snapshot.wickets} after ${snapshot.overs} overs (CRR ${snapshot.runRate.toFixed(2)}).`,
  ];
  if (topBatter && topBatter.runs > 0) {
    highlights.push(
      `Leading scorer so far: ${topBatter.name} with ${topBatter.runs} runs off ${topBatter.balls} balls.`
    );
  }
  if (topBowler && topBowler.wickets > 0) {
    highlights.push(
      `Top bowling return: ${topBowler.name} with ${topBowler.wickets}/${topBowler.runsConceded} in ${topBowler.overs} overs.`
    );
  } else {
    highlights.push(
      `Current partnership between ${snapshot.currentPartnership.batter1} and ${snapshot.currentPartnership.batter2} is ${snapshot.currentPartnership.runs} (${snapshot.currentPartnership.balls} balls).`
    );
  }
  return highlights;
}

// ---------- Health & Public Match APIs ----------
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    ok: true,
    matchId: DEMO_MATCH_ID,
    connectedClients: wsHub.getActiveClientCount(DEMO_MATCH_ID),
  });
});

app.get('/api/matches', (_req, res) => {
  res.json({ matches: buildMatchesCatalog() });
});

app.get('/api/matches/:matchId', (req, res) => {
  if (req.params.matchId === 'aus-nz-2nd-test') {
    res.json({ matchId: 'aus-nz-2nd-test', ...AUS_VS_NZ_2ND_TEST });
    return;
  }
  if (req.params.matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  res.json(matchSimulator.getSnapshot());
});

// Required contract: GET /api/matches/:id/balls?since=<seq>
app.get('/api/matches/:matchId/balls', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Ball-by-ball stream unavailable for this match.' });
    return;
  }
  const since = Math.max(0, Number(req.query.since ?? 0) || 0);
  const balls = getDeliveriesSince(matchId, since, 500);
  res.json({ matchId, since, balls });
});

// Preserved alias for existing frontend hook
app.get('/api/matches/:matchId/deliveries', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  const since = Math.max(0, Number(req.query.since ?? 0) || 0);
  const deliveries = getDeliveriesSince(matchId, since, 500);
  res.json({ matchId, since, deliveries });
});

// Match Summary endpoint (3 verified highlights)
app.get('/api/matches/:matchId/summary', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId === 'aus-nz-2nd-test') {
    res.json({
      matchId,
      highlights: [
        `${AUS_VS_NZ_2ND_TEST.result} at ${AUS_VS_NZ_2ND_TEST.venue}.`,
        'New Zealand posted 384 and 329/8 dec; Australia replied with 363 and 273 chasing 351.',
        `Player of the Match: ${AUS_VS_NZ_2ND_TEST.playerOfMatch} (${AUS_VS_NZ_2ND_TEST.seriesStatus}).`,
      ],
    });
    return;
  }
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  res.json({ matchId, highlights: buildGroundedMatchSummary(matchSimulator.getSnapshot()) });
});

// ---------- Cricket Explorer APIs ----------
app.get('/api/explorer/teams', (_req, res) => {
  res.json({ teams: buildExplorerTeams(matchSimulator.getSnapshot()) });
});

app.get('/api/explorer/players', (req, res) => {
  const team = typeof req.query.team === 'string' ? req.query.team : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  res.json(buildExplorerPlayers(matchSimulator.getSnapshot(), team, q));
});

app.get('/api/explorer/schedule', (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  res.json({ fixtures: buildExplorerSchedule(matchSimulator.getSnapshot(), status) });
});

// ---------- Premium Match Analytics, Highlights, Intelligence & Player Centre ----------
app.get('/api/matches/:matchId/analytics', (req, res) => {
  if (req.params.matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Live analytics are available for the active live match.' });
    return;
  }
  res.json(computeMatchAnalytics(matchSimulator.getSnapshot()));
});

app.get('/api/matches/:matchId/highlights', (req, res) => {
  if (req.params.matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Highlights unavailable for this match.' });
    return;
  }
  const inningsParam = req.query.innings !== undefined ? Number(req.query.innings) : undefined;
  const overParam = req.query.over !== undefined ? Number(req.query.over) : undefined;
  const innings = inningsParam !== undefined && Number.isFinite(inningsParam) ? inningsParam : undefined;
  const over = overParam !== undefined && Number.isFinite(overParam) ? overParam : undefined;
  const highlights = buildDerivedHighlights(matchSimulator.getSnapshot(), innings, over);
  res.json({ matchId: req.params.matchId, highlights });
});

app.get('/api/matches/:matchId/intelligence', async (req, res) => {
  if (req.params.matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match intelligence is available for the active live match.' });
    return;
  }
  const snapshot = matchSimulator.getSnapshot();
  const analytics = computeMatchAnalytics(snapshot);
  const intelligence = await generateMatchIntelligence(snapshot, analytics);
  res.json({ matchId: DEMO_MATCH_ID, ...intelligence });
});

app.get('/api/matches/:matchId/players', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId === DEMO_MATCH_ID) {
    const snap = matchSimulator.getSnapshot();
    const recentFormMap = new Map<string, string[]>();
    for (const d of snap.recentBalls) {
      const list = recentFormMap.get(d.bowlerName) || [];
      if (list.length < 6) list.push(d.label);
      recentFormMap.set(d.bowlerName, list);
    }

    const batters = [
      ...snap.battingScorecard.map((b) => ({
        id: slugifyPlayer(b.name),
        ...b,
        team: snap.battingTeam,
        teamCode: snap.battingTeamCode,
        innings: snap.innings,
      })),
      ...snap.firstInningsBatting.map((b) => ({
        id: slugifyPlayer(b.name),
        ...b,
        team: snap.firstInningsSummary?.team || snap.teamA,
        teamCode: snap.firstInningsSummary?.teamCode || snap.teamACode,
        innings: 1,
      })),
    ];

    const bowlers = [
      ...snap.bowlingStats.map((b) => ({
        id: slugifyPlayer(b.name),
        ...b,
        team: snap.bowlingTeam,
        teamCode: snap.bowlingTeamCode,
        innings: snap.innings,
        recentBalls: recentFormMap.get(b.name) || [],
      })),
      ...snap.firstInningsBowling.map((b) => ({
        id: slugifyPlayer(b.name),
        ...b,
        team: snap.firstInningsSummary?.team === snap.teamA ? snap.teamB : snap.teamA,
        teamCode: snap.firstInningsSummary?.teamCode === snap.teamACode ? snap.teamBCode : snap.teamACode,
        innings: 1,
        recentBalls: [],
      })),
    ];

    res.json({ matchId, batters, bowlers });
    return;
  }

  if (matchId === 'aus-nz-2nd-test') {
    const batters = [
      ...AUS_VS_NZ_2ND_TEST.teamA.playingXI.slice(0, 11).map((name, i) => ({
        id: slugifyPlayer(name),
        name,
        team: AUS_VS_NZ_2ND_TEST.teamA.name,
        teamCode: AUS_VS_NZ_2ND_TEST.teamA.code,
        battingOrder: i + 1,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissal: 'Squad member (Test record)',
        onStrike: false,
        innings: 1,
      })),
      ...AUS_VS_NZ_2ND_TEST.teamB.playingXI.slice(0, 11).map((name, i) => ({
        id: slugifyPlayer(name),
        name,
        team: AUS_VS_NZ_2ND_TEST.teamB.name,
        teamCode: AUS_VS_NZ_2ND_TEST.teamB.code,
        battingOrder: i + 1,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissal: 'Squad member (Test record)',
        onStrike: false,
        innings: 1,
      })),
    ];
    res.json({ matchId, batters, bowlers: [] });
    return;
  }

  res.status(404).json({ error: 'Match not found.' });
});

app.get('/api/players/:id/statistics', (req, res) => {
  const id = req.params.id.toLowerCase();
  const snap = matchSimulator.getSnapshot();
  const { players } = buildExplorerPlayers(snap);
  const matched = players.find((p) => p.id === id || slugifyPlayer(p.name) === id);
  if (!matched) {
    res.status(404).json({ error: 'Player not found in recorded match data.' });
    return;
  }
  const battingEntry =
    snap.battingScorecard.find((b) => slugifyPlayer(b.name) === slugifyPlayer(matched.name)) ||
    snap.firstInningsBatting.find((b) => slugifyPlayer(b.name) === slugifyPlayer(matched.name)) ||
    null;
  const bowlingEntry =
    snap.bowlingStats.find((b) => slugifyPlayer(b.name) === slugifyPlayer(matched.name)) ||
    snap.firstInningsBowling.find((b) => slugifyPlayer(b.name) === slugifyPlayer(matched.name)) ||
    null;

  res.json({
    player: matched,
    batting: battingEntry,
    bowling: bowlingEntry,
  });
});

// ---------- Live Fan Reactions (rate-limited, persisted, WS broadcasted) ----------
app.get('/api/matches/:matchId/reactions', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Reactions unavailable for this match.' });
    return;
  }
  const totals = getMatchReactionCounts(matchId);
  const perDelivery = getPerDeliveryReactionMap(matchId);
  res.json({
    ...totals,
    allowedEmojis: ALLOWED_REACTIONS,
    perDelivery,
  });
});

app.post('/api/matches/:matchId/reactions', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Reactions unavailable for this match.' });
    return;
  }
  const body = req.body as { emoji?: string; deliverySeq?: number };
  const emoji = String(body?.emoji || '') as ReactionEmoji;
  if (!ALLOWED_REACTIONS.includes(emoji)) {
    res.status(400).json({ error: `Invalid reaction. Allowed: ${ALLOWED_REACTIONS.join(' ')}` });
    return;
  }
  const deliverySeq =
    typeof body?.deliverySeq === 'number' && Number.isInteger(body.deliverySeq) && body.deliverySeq >= 0
      ? body.deliverySeq
      : 0;

  const user = getOptionalUser(req);
  const rateKey = user ? `u:${user.id}` : `ip:${req.ip || 'anon'}`;
  if (!checkReactionRateLimit(rateKey)) {
    res.status(429).json({ error: 'Too many reactions too quickly. Pause briefly and try again.' });
    return;
  }

  const deliveryCounts = saveMatchReaction(matchId, deliverySeq, user?.id ?? null, emoji);
  const totals = getMatchReactionCounts(matchId);
  if (user) {
    try {
      evaluateAndGetUserAchievements(user.id);
    } catch {
      // non-blocking
    }
  }

  wsHub.broadcast(matchId, {
    type: 'reaction_update',
    matchId,
    deliverySeq,
    emoji,
    deliveryCounts: deliveryCounts.counts,
    totals: totals.counts,
    totalCount: totals.total,
  });

  res.status(201).json({
    matchId,
    deliverySeq,
    emoji,
    deliveryCounts: deliveryCounts.counts,
    totals: totals.counts,
    total: totals.total,
  });
});

// ---------- Global Match & Player Search ----------
app.get('/api/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const statusFilter = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : 'ALL';
  const page = Math.max(1, Number(req.query.page ?? 1) || 1);
  const limit = Math.max(1, Math.min(30, Number(req.query.limit ?? 12) || 12));

  const snap = matchSimulator.getSnapshot();
  const catalog = buildMatchesCatalog();
  const teams = buildExplorerTeams(snap);
  const { players } = buildExplorerPlayers(snap);

  type SearchItem = {
    type: 'MATCH' | 'TEAM' | 'PLAYER';
    id: string;
    title: string;
    subtitle: string;
    status?: string;
    targetView: string;
  };

  const results: SearchItem[] = [];

  for (const m of catalog) {
    const hay = `${m.title} ${m.teamA} ${m.teamB} ${m.teamACode} ${m.teamBCode} ${m.venue} ${m.format}`.toLowerCase();
    const statusMatch = statusFilter === 'ALL' || m.status === statusFilter;
    if (statusMatch && (!q || hay.includes(q))) {
      results.push({
        type: 'MATCH',
        id: m.matchId,
        title: m.title,
        subtitle: `${m.scoreSummary} · ${m.venue}`,
        status: m.status,
        targetView: m.matchId === DEMO_MATCH_ID ? 'match' : 'facts',
      });
    }
  }

  for (const t of teams) {
    const hay = `${t.name} ${t.code} ${t.recentMatchLabel}`.toLowerCase();
    if (statusFilter === 'ALL' && (!q || hay.includes(q))) {
      results.push({
        type: 'TEAM',
        id: t.code,
        title: `${t.name} (${t.code})`,
        subtitle: `${t.squadCount} players · ${t.recentMatchLabel}`,
        targetView: 'teams',
      });
    }
  }

  for (const p of players) {
    const hay = `${p.name} ${p.team} ${p.teamCode} ${p.roleLabel} ${p.matchLabel}`.toLowerCase();
    if (statusFilter === 'ALL' && (!q || hay.includes(q))) {
      results.push({
        type: 'PLAYER',
        id: p.id,
        title: p.name,
        subtitle: `${p.teamCode} · ${p.roleLabel} · ${p.matchLabel}`,
        targetView: 'player-centre',
      });
    }
  }

  const total = results.length;
  const start = (page - 1) * limit;
  const items = results.slice(start, start + limit);

  res.json({
    query: q,
    status: statusFilter,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items,
  });
});

// ---------- User Dashboard, Preferences, Achievements & Notifications ----------
app.get('/api/users/me/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const preferences = getUserPreferences(userId);
  const predictions = getUserPredictions(userId, DEMO_MATCH_ID);
  const leaderboard = getLeaderboard(DEMO_MATCH_ID);
  const meRank = leaderboard.find((l) => l.userId === userId) || null;
  const { achievements } = evaluateAndGetUserAchievements(userId);
  const notifications = getUserNotifications(userId, 12);
  const totalPoints = predictions.reduce((s, p) => s + (p.pointsEarned || 0), 0);
  const scored = predictions.filter((p) => p.status === 'SCORED');
  const exact = scored.filter((p) => p.pointsEarned === 10).length;
  const accuracyPct = scored.length > 0 ? Math.round((exact / scored.length) * 100) : 0;

  const fanLevel =
    totalPoints >= 100
      ? { level: 5, label: 'Stadium Legend', nextAt: null }
      : totalPoints >= 60
      ? { level: 4, label: 'Tactical Analyst', nextAt: 100 }
      : totalPoints >= 30
      ? { level: 3, label: 'Match Strategist', nextAt: 60 }
      : totalPoints >= 10
      ? { level: 2, label: 'Rising Fan', nextAt: 30 }
      : { level: 1, label: 'Rookie Supporter', nextAt: 10 };

  res.json({
    user: req.user,
    preferences,
    stats: {
      totalPoints,
      rank: meRank?.rank ?? null,
      totalPredictions: predictions.length,
      scoredPredictions: scored.length,
      exactHits: exact,
      accuracyPct,
    },
    fanLevel,
    achievements,
    recentPredictions: predictions.slice(0, 8),
    recentNotifications: notifications,
  });
});

app.put('/api/users/me/preferences', requireAuth, (req: AuthedRequest, res) => {
  const body = req.body as {
    favoriteTeams?: unknown;
    favoritePlayers?: unknown;
    recentMatches?: unknown;
  };
  const favoriteTeams = Array.isArray(body.favoriteTeams) ? body.favoriteTeams.map(String) : [];
  const favoritePlayers = Array.isArray(body.favoritePlayers) ? body.favoritePlayers.map(String) : [];
  const recentMatches = Array.isArray(body.recentMatches) ? body.recentMatches.map(String) : undefined;
  const preferences = saveUserPreferences(req.user!.id, favoriteTeams, favoritePlayers, recentMatches);
  res.json({ preferences });
});

app.get('/api/users/me/achievements', requireAuth, (req: AuthedRequest, res) => {
  res.json(evaluateAndGetUserAchievements(req.user!.id));
});

app.get('/api/users/me/predictions', requireAuth, (req: AuthedRequest, res) => {
  res.json({ predictions: getUserPredictions(req.user!.id, DEMO_MATCH_ID) });
});

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const notifications = getUserNotifications(req.user!.id, 30);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ notifications, unreadCount });
});

app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid notification id.' });
    return;
  }
  const ok = markNotificationRead(id, req.user!.id);
  if (!ok) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  res.json({ updated: true, id });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  const count = markAllNotificationsRead(req.user!.id);
  res.json({ updatedCount: count });
});

// ---------- Daily Cricket Quiz & Leaderboard ----------
app.get('/api/quiz/daily', (req, res) => {
  const user = getOptionalUser(req);
  res.json(getDailyQuiz(user?.id));
});

app.post('/api/quiz/submit', requireAuth, (req: AuthedRequest, res) => {
  const body = req.body as { answers?: Record<string, number> };
  if (!body || typeof body.answers !== 'object' || body.answers === null) {
    res.status(400).json({ error: 'Please provide quiz answers.' });
    return;
  }
  const result = submitDailyQuiz(req.user!.id, body.answers);
  const ach = evaluateAndGetUserAchievements(req.user!.id);
  res.json({ ...result, newlyUnlocked: ach.newlyUnlocked, leaderboard: getQuizLeaderboard() });
});

app.get('/api/quiz/leaderboard', (_req, res) => {
  res.json({ leaderboard: getQuizLeaderboard() });
});

// ---------- Authentication APIs ----------
app.post('/api/auth/signup', (req, res) => {
  const body = req.body as Record<string, string>;
  const resolvedName = (body.fullName || body.name || '').trim();
  const { email, password, confirmPassword } = body;

  if (!resolvedName || resolvedName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    res.status(400).json({ error: 'Password and confirmation do not match.' });
    return;
  }

  const existing = getUserByEmail(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const user = createUser(resolvedName, email, password, 'FAN');
  const token = signAuthToken(user);
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as Record<string, string>;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const found = getUserByEmail(email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const user = {
    id: found.id,
    fullName: found.fullName,
    email: found.email,
    role: found.role,
    createdAt: found.createdAt,
  };
  const token = signAuthToken(user);
  res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

// ---------- Predictions APIs ----------
const VALID_BUCKETS = new Set<PredictionBucket>(['0-5', '6-10', '11+']);

app.get('/api/matches/:matchId/predictions', requireAuth, (req: AuthedRequest, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  const snap = matchSimulator.getSnapshot();
  const nextOverNumber = snap.currentOverNumber + 1;
  const canPredictCurrent = snap.currentOverLegalBalls === 0 && snap.status === 'LIVE';
  const targetOverNumber = canPredictCurrent ? snap.currentOverNumber : nextOverNumber;
  const predictions = getUserPredictions(req.user!.id, matchId);
  const totalPoints = predictions.reduce((sum, p) => sum + (p.pointsEarned || 0), 0);

  res.json({
    matchId,
    innings: snap.innings,
    currentOverNumber: snap.currentOverNumber,
    currentOverLegalBalls: snap.currentOverLegalBalls,
    targetOverNumber,
    targetOverLocked: targetOverNumber < snap.maxOvers ? false : true,
    predictions,
    totalPoints,
  });
});

app.post('/api/matches/:matchId/predictions', requireAuth, (req: AuthedRequest, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  const { bucket, overNumber, over, innings } = req.body as {
    bucket?: string;
    overNumber?: number;
    over?: number;
    innings?: number;
  };
  if (!bucket || !VALID_BUCKETS.has(bucket as PredictionBucket)) {
    res.status(400).json({ error: 'Invalid prediction bucket. Choose 0-5, 6-10, or 11+.' });
    return;
  }

  const snap = matchSimulator.getSnapshot();
  if (snap.status !== 'LIVE') {
    res.status(409).json({ error: 'Predictions are paused until live play resumes.' });
    return;
  }

  const rawOver =
    typeof overNumber === 'number' && Number.isInteger(overNumber)
      ? overNumber
      : typeof over === 'number' && Number.isInteger(over)
      ? over
      : snap.currentOverLegalBalls === 0
      ? snap.currentOverNumber
      : snap.currentOverNumber + 1;

  const targetInnings =
    typeof innings === 'number' && Number.isInteger(innings) ? innings : snap.innings;

  if (rawOver >= snap.maxOvers) {
    res.status(409).json({ error: 'No upcoming over remaining in this innings.' });
    return;
  }

  if (
    rawOver < snap.currentOverNumber ||
    (rawOver === snap.currentOverNumber && snap.currentOverLegalBalls > 0)
  ) {
    res.status(409).json({ error: `Predictions for over ${rawOver + 1} are locked because the over has started.` });
    return;
  }

  try {
    const saved = savePrediction(req.user!.id, matchId, targetInnings, rawOver, bucket as PredictionBucket);
    res.status(201).json({ prediction: saved });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('UNIQUE')) {
      res.status(409).json({ error: `You have already submitted a prediction for over ${rawOver + 1}.` });
      return;
    }
    res.status(500).json({ error: 'Unable to save prediction.' });
  }
});

// ---------- Leaderboard APIs ----------
app.get('/api/leaderboard', (req, res) => {
  const matchId = typeof req.query.matchId === 'string' ? req.query.matchId : DEMO_MATCH_ID;
  res.json({ leaderboard: getLeaderboard(matchId) });
});

app.get('/api/matches/:matchId/leaderboard', (req, res) => {
  const matchId = req.params.matchId || DEMO_MATCH_ID;
  res.json({ leaderboard: getLeaderboard(matchId) });
});

// ---------- Fan Chat APIs ----------
app.get('/api/matches/:matchId/chat', (req, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  res.json({ messages: getChatHistory(matchId, 80) });
});

app.post('/api/matches/:matchId/chat', requireAuth, async (req: AuthedRequest, res) => {
  const matchId = req.params.matchId;
  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }
  const body = req.body as { content?: string; text?: string };
  const content = String(body?.content ?? body?.text ?? '').trim();
  if (!content) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }
  if (content.length > 320) {
    res.status(400).json({ error: 'Message must be 320 characters or fewer.' });
    return;
  }

  const rate = checkChatRateLimit(req.user!.id);
  if (!rate.allowed) {
    res.status(429).json({
      error: `Rate limit reached: max 5 messages per 10 seconds. Try again in ${rate.retryAfterSec}s.`,
    });
    return;
  }

  const moderation = await moderateChatMessage(content);
  if (!moderation.allowed) {
    try {
      saveModerationLog({
        matchId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        content,
        reason: moderation.reason || 'Blocked by moderation',
        checkedBy: moderation.checkedBy,
      });
    } catch {
      // non-blocking log write
    }
    res.status(422).json({
      error: moderation.reason || 'Your message was rejected by moderation and was not posted.',
      moderated: true,
    });
    return;
  }

  const saved = saveChatMessage(matchId, req.user!, content);
  try {
    evaluateAndGetUserAchievements(req.user!.id);
  } catch {
    // non-blocking
  }
  wsHub.broadcast(matchId, { type: 'chat', message: saved });
  res.status(201).json({ message: saved });
});

// ---------- Ask the Match AI API ----------
app.post('/api/matches/:matchId/ask', requireAuth, async (req: AuthedRequest, res) => {
  const matchId = req.params.matchId;
  const question = String((req.body as { question?: string })?.question || '').trim();
  if (!question) {
    res.status(400).json({ error: 'Please ask a question about the match.' });
    return;
  }
  if (question.length > 400) {
    res.status(400).json({ error: 'Question must be under 400 characters.' });
    return;
  }

  if (matchId === 'aus-nz-2nd-test') {
    const q = question.toLowerCase();
    let answer = `${AUS_VS_NZ_2ND_TEST.result} at ${AUS_VS_NZ_2ND_TEST.venue}. New Zealand scored 384 & 329/8 dec; Australia scored 363 & 273 chasing 351.`;
    if (q.includes('player of the match') || q.includes('award') || q.includes('mom')) {
      answer = `${AUS_VS_NZ_2ND_TEST.playerOfMatch} won Player of the Match.`;
    } else if (q.includes('toss')) {
      answer = `${AUS_VS_NZ_2ND_TEST.toss}.`;
    } else if (q.includes('umpire') || q.includes('referee') || q.includes('official')) {
      answer = AUS_VS_NZ_2ND_TEST.officials.map((o) => `${o.role}: ${o.name}`).join('; ');
    }
    res.json({
      question,
      answer,
      source: 'grounded-fallback',
      asOfSeq: 0,
      asOfScore: 'NZ 384 & 329/8d · AUS 363 & 273',
    });
    return;
  }

  if (matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Match not found.' });
    return;
  }

  const snapshot = matchSimulator.getSnapshot();
  const result = await askTheMatchAI(question, snapshot);
  res.json({
    question,
    answer: result.answer,
    source: result.source,
    asOfSeq: snapshot.lastSeq,
    asOfScore: `${snapshot.battingTeamCode} ${snapshot.score}/${snapshot.wickets} (${snapshot.overs})`,
  });
});

// ---------- Admin APIs (strictly RBAC protected) ----------
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const snapshot = matchSimulator.getSnapshot();
  const reactionTotal = (
    db.prepare('SELECT COUNT(*) AS cnt FROM match_reactions').get() as { cnt: number }
  ).cnt;
  const notificationTotal = (
    db.prepare('SELECT COUNT(*) AS cnt FROM notifications').get() as { cnt: number }
  ).cnt;
  res.json({
    snapshot,
    connectedClients: wsHub.getActiveClientCount(DEMO_MATCH_ID),
    users: getAdminUsers(),
    leaderboard: getLeaderboard(DEMO_MATCH_ID),
    moderationLogs: getModerationLogs(25),
    predictionStats: getSystemPredictionStats(),
    reactionTotal,
    notificationTotal,
    systemHealth: {
      status: 'healthy',
      uptimeSec: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      nodeVersion: process.version,
    },
  });
});

// Required contract: POST /api/matches/:id/simulate (Admin only)
app.post('/api/matches/:matchId/simulate', requireAdmin, (req, res) => {
  if (req.params.matchId !== DEMO_MATCH_ID) {
    res.status(404).json({ error: 'Simulator only supports the live demo match.' });
    return;
  }
  const { action, outcome, intervalMs } = req.body as {
    action?: 'start' | 'stop' | 'step' | 'reset' | 'interval';
    outcome?: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD' | 'NB';
    intervalMs?: number;
  };
  if (action === 'start') {
    res.json({ snapshot: matchSimulator.start() });
    return;
  }
  if (action === 'stop') {
    res.json({ snapshot: matchSimulator.stop() });
    return;
  }
  if (action === 'reset') {
    res.json({ snapshot: matchSimulator.resetMatch() });
    return;
  }
  if (action === 'interval' && Number.isFinite(intervalMs)) {
    res.json({ snapshot: matchSimulator.setIntervalMs(Number(intervalMs)) });
    return;
  }
  const delivery = matchSimulator.triggerSingleBall(outcome);
  res.json({ delivery, snapshot: matchSimulator.getSnapshot() });
});

app.post('/api/admin/simulator/start', requireAdmin, (_req, res) => {
  res.json({ snapshot: matchSimulator.start() });
});

app.post('/api/admin/simulator/stop', requireAdmin, (_req, res) => {
  res.json({ snapshot: matchSimulator.stop() });
});

app.post('/api/admin/simulator/interval', requireAdmin, (req, res) => {
  const ms = Number((req.body as { intervalMs?: number })?.intervalMs);
  if (!Number.isFinite(ms)) {
    res.status(400).json({ error: 'Provide a valid intervalMs between 1500 and 10000.' });
    return;
  }
  res.json({ snapshot: matchSimulator.setIntervalMs(ms) });
});

app.post('/api/admin/simulator/step', requireAdmin, (req, res) => {
  const outcome = (req.body as { outcome?: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD' | 'NB' })?.outcome;
  const delivery = matchSimulator.triggerSingleBall(outcome);
  res.json({ delivery, snapshot: matchSimulator.getSnapshot() });
});

app.post('/api/admin/simulator/reset', requireAdmin, (_req, res) => {
  res.json({ snapshot: matchSimulator.resetMatch() });
});

app.delete('/api/admin/chat/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid message id.' });
    return;
  }
  const deleted = deleteChatMessage(id);
  if (!deleted) {
    res.status(404).json({ error: 'Chat message not found.' });
    return;
  }
  wsHub.broadcast(DEMO_MATCH_ID, { type: 'chat_deleted', id });
  res.json({ deleted: true, id });
});

// ---------- Frontend Serving (Vite Dev Middleware or Built Dist) ----------
const server = http.createServer(app);
wsHub.attach(server);

async function startServer(): Promise<void> {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found.' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Krikbuzz Live server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
