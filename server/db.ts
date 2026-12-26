import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AdminUserSummary,
  ChatMessageRecord,
  DeliveryEvent,
  LeaderboardEntry,
  PredictionBucket,
  PredictionRecord,
  PublicUser,
  UserRole,
} from './types.js';

const dbPath = process.env.SQLITE_PATH || path.resolve(process.cwd(), 'data', 'krikbuzz.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'FAN' CHECK (role IN ('FAN', 'ADMIN')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      venue TEXT NOT NULL,
      format TEXT NOT NULL,
      max_overs INTEGER NOT NULL DEFAULT 20,
      status TEXT NOT NULL DEFAULT 'LIVE' CHECK (status IN ('LIVE', 'INNINGS_BREAK', 'COMPLETED')),
      status_note TEXT NOT NULL DEFAULT '',
      innings INTEGER NOT NULL DEFAULT 1,
      team_a TEXT NOT NULL,
      team_a_code TEXT NOT NULL,
      team_b TEXT NOT NULL,
      team_b_code TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      wickets INTEGER NOT NULL DEFAULT 0,
      legal_balls INTEGER NOT NULL DEFAULT 0,
      target INTEGER,
      first_innings_json TEXT,
      state_json TEXT,
      last_seq INTEGER NOT NULL DEFAULT 0,
      simulator_running INTEGER NOT NULL DEFAULT 1,
      simulator_interval_ms INTEGER NOT NULL DEFAULT 3000,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      over_number INTEGER NOT NULL,
      ball_number INTEGER NOT NULL,
      over_display TEXT NOT NULL,
      runs INTEGER NOT NULL,
      batter_runs INTEGER NOT NULL,
      extra_type TEXT,
      wicket INTEGER NOT NULL DEFAULT 0,
      dismissal_text TEXT,
      batter_name TEXT NOT NULL,
      bowler_name TEXT NOT NULL,
      label TEXT NOT NULL,
      commentary TEXT NOT NULL,
      commentary_source TEXT NOT NULL DEFAULT 'fallback',
      total_score INTEGER NOT NULL,
      total_wickets INTEGER NOT NULL,
      overs_str TEXT NOT NULL,
      run_rate REAL NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(match_id, seq),
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_deliveries_match_seq ON deliveries(match_id, seq);

    CREATE TABLE IF NOT EXISTS predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      match_id TEXT NOT NULL,
      innings INTEGER NOT NULL,
      over_number INTEGER NOT NULL,
      bucket TEXT NOT NULL CHECK (bucket IN ('0-5', '6-10', '11+')),
      actual_runs INTEGER,
      points_earned INTEGER,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SCORED')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, match_id, innings, over_number),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      user_role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_chat_match_id ON chat_messages(match_id, id DESC);

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id INTEGER PRIMARY KEY,
      favorite_teams_json TEXT NOT NULL DEFAULT '["IND"]',
      favorite_players_json TEXT NOT NULL DEFAULT '[]',
      recent_matches_json TEXT NOT NULL DEFAULT '["demo"]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      threshold_note TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      achievement_id TEXT NOT NULL,
      unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, achievement_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_user_ach_user ON user_achievements(user_id);

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL,
      category TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      quiz_date TEXT NOT NULL,
      score INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, quiz_date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_quiz_results_score ON quiz_results(score DESC, submitted_at ASC);

    CREATE TABLE IF NOT EXISTS match_reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id TEXT NOT NULL,
      delivery_seq INTEGER NOT NULL DEFAULT 0,
      user_id INTEGER,
      emoji TEXT NOT NULL CHECK (emoji IN ('❤️', '🔥', '👏', '😮', '😢')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_reactions_match_seq ON match_reactions(match_id, delivery_seq);

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      match_id TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, id DESC);

    CREATE TABLE IF NOT EXISTS match_highlights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      innings INTEGER NOT NULL,
      over_number INTEGER NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(match_id, seq, kind)
    );

    CREATE INDEX IF NOT EXISTS idx_highlights_match_seq ON match_highlights(match_id, seq DESC);

    CREATE TABLE IF NOT EXISTS moderation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id TEXT NOT NULL,
      user_id INTEGER,
      user_name TEXT NOT NULL,
      content TEXT NOT NULL,
      reason TEXT NOT NULL,
      checked_by TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_mod_logs_created ON moderation_logs(id DESC);
  `);

  seedInitialUsersAndChat();
  seedAchievementsAndQuiz();
}

function seedInitialUsersAndChat(): void {
  const existingUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (existingUsers.cnt > 0) return;

  const insertUser = db.prepare(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@krikbuzz.live').toLowerCase();
  insertUser.run('Match Admin', adminEmail, hashPassword('Admin@123'), 'ADMIN');
  const u1 = Number(insertUser.run('Rohan Sharma', 'rohan@krikbuzz.live', hashPassword('Fan@123'), 'FAN').lastInsertRowid);
  const u2 = Number(insertUser.run('Ananya Iyer', 'ananya@krikbuzz.live', hashPassword('Fan@123'), 'FAN').lastInsertRowid);
  const u3 = Number(insertUser.run('Vikram Patel', 'vikram@krikbuzz.live', hashPassword('Fan@123'), 'FAN').lastInsertRowid);
  const u4 = Number(insertUser.run('Meera Nair', 'meera@krikbuzz.live', hashPassword('Fan@123'), 'FAN').lastInsertRowid);

  // Store IDs on a helper hook if demo match is seeded afterward
  globalSeedUsers = [
    { id: u1, name: 'Rohan Sharma', role: 'FAN' },
    { id: u2, name: 'Ananya Iyer', role: 'FAN' },
    { id: u3, name: 'Vikram Patel', role: 'FAN' },
    { id: u4, name: 'Meera Nair', role: 'FAN' },
  ];
}

let globalSeedUsers: Array<{ id: number; name: string; role: UserRole }> = [];

export function seedPostMatchRecords(matchId: string): void {
  if (globalSeedUsers.length === 0) return;
  const predCount = db.prepare('SELECT COUNT(*) AS cnt FROM predictions WHERE match_id = ?').get(matchId) as { cnt: number };
  if (predCount.cnt === 0) {
    const insertPred = db.prepare(`
      INSERT OR IGNORE INTO predictions (user_id, match_id, innings, over_number, bucket, actual_runs, points_earned, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'SCORED')
    `);
    // Seed believable completed prediction history so the leaderboard starts populated with real DB rows
    const [u1, u2, u3, u4] = globalSeedUsers;
    insertPred.run(u1.id, matchId, 1, 0, '6-10', 8, 10);
    insertPred.run(u1.id, matchId, 1, 1, '11+', 12, 10);
    insertPred.run(u1.id, matchId, 1, 2, '6-10', 9, 10);

    insertPred.run(u2.id, matchId, 1, 0, '6-10', 8, 10);
    insertPred.run(u2.id, matchId, 1, 1, '6-10', 12, 3);
    insertPred.run(u2.id, matchId, 1, 2, '6-10', 9, 10);

    insertPred.run(u3.id, matchId, 1, 0, '0-5', 8, 3);
    insertPred.run(u3.id, matchId, 1, 1, '11+', 12, 10);
    insertPred.run(u3.id, matchId, 1, 2, '11+', 9, 3);

    insertPred.run(u4.id, matchId, 1, 0, '11+', 8, 3);
    insertPred.run(u4.id, matchId, 1, 1, '0-5', 12, 0);
    insertPred.run(u4.id, matchId, 1, 2, '6-10', 9, 10);
  }

  const chatCount = db.prepare('SELECT COUNT(*) AS cnt FROM chat_messages WHERE match_id = ?').get(matchId) as { cnt: number };
  if (chatCount.cnt === 0) {
    const insertChat = db.prepare(`
      INSERT INTO chat_messages (match_id, user_id, user_name, user_role, content, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const now = Date.now();
    const [u1, u2, u3, u4] = globalSeedUsers;
    insertChat.run(matchId, u1.id, u1.name, u1.role, 'What a deck under the lights tonight — batting looks effortless so far.', new Date(now - 95_000).toISOString());
    insertChat.run(matchId, u2.id, u2.name, u2.role, 'Going 6-10 on the next over. Hard length seems harder to get away.', new Date(now - 64_000).toISOString());
    insertChat.run(matchId, u3.id, u3.name, u3.role, 'That cover drive through extra cover was pure class.', new Date(now - 31_000).toISOString());
    insertChat.run(matchId, u4.id, u4.name, u4.role, 'India pacing this powerplay cleanly. Prediction locked in!', new Date(now - 12_000).toISOString());
  }
}

export function mapUserRow(row: {
  id: number;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}): PublicUser {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role as UserRole,
    createdAt: row.created_at,
  };
}

export function getUserByEmail(email: string): (PublicUser & { passwordHash: string }) | null {
  const row = db
    .prepare('SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE email = ?')
    .get(email.toLowerCase()) as
    | { id: number; full_name: string; email: string; password_hash: string; role: string; created_at: string }
    | undefined;
  if (!row) return null;
  return {
    ...mapUserRow(row),
    passwordHash: row.password_hash,
  };
}

export function getUserById(id: number): PublicUser | null {
  const row = db
    .prepare('SELECT id, full_name, email, role, created_at FROM users WHERE id = ?')
    .get(id) as
    | { id: number; full_name: string; email: string; role: string; created_at: string }
    | undefined;
  return row ? mapUserRow(row) : null;
}

export function createUser(fullName: string, email: string, password: string, role: UserRole = 'FAN'): PublicUser {
  const normalized = email.trim().toLowerCase();
  const res = db
    .prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(fullName.trim(), normalized, hashPassword(password), role);
  const created = getUserById(Number(res.lastInsertRowid));
  if (!created) throw new Error('Failed to create user');
  return created;
}

export function mapDeliveryRow(row: Record<string, unknown>): DeliveryEvent {
  return {
    type: 'ball',
    seq: Number(row.seq),
    matchId: String(row.match_id),
    innings: Number(row.innings),
    over: Number(row.over_number),
    ball: Number(row.ball_number),
    overDisplay: String(row.over_display),
    runs: Number(row.runs),
    batterRuns: Number(row.batter_runs),
    extraType: (row.extra_type as 'WD' | 'NB' | null) ?? null,
    wicket: Number(row.wicket) === 1,
    dismissalText: row.dismissal_text ? String(row.dismissal_text) : null,
    batterName: String(row.batter_name),
    bowlerName: String(row.bowler_name),
    label: String(row.label),
    commentary: String(row.commentary),
    commentarySource: (row.commentary_source as 'ai' | 'fallback' | 'pending') || 'fallback',
    totalScore: Number(row.total_score),
    totalWickets: Number(row.total_wickets),
    oversStr: String(row.overs_str),
    runRate: Number(row.run_rate),
    timestamp: String(row.created_at),
  };
}

export function getDeliveriesSince(matchId: string, sinceSeq: number, limit = 500): DeliveryEvent[] {
  const rows = db
    .prepare(
      'SELECT * FROM deliveries WHERE match_id = ? AND seq > ? ORDER BY seq ASC LIMIT ?'
    )
    .all(matchId, sinceSeq, limit) as Array<Record<string, unknown>>;
  return rows.map(mapDeliveryRow);
}

export function getRecentDeliveries(matchId: string, limit = 40): DeliveryEvent[] {
  const rows = db
    .prepare(
      'SELECT * FROM deliveries WHERE match_id = ? ORDER BY seq DESC LIMIT ?'
    )
    .all(matchId, limit) as Array<Record<string, unknown>>;
  return rows.map(mapDeliveryRow);
}

export function updateDeliveryCommentary(
  matchId: string,
  seq: number,
  commentary: string,
  source: 'ai' | 'fallback'
): void {
  db.prepare(
    'UPDATE deliveries SET commentary = ?, commentary_source = ? WHERE match_id = ? AND seq = ?'
  ).run(commentary, source, matchId, seq);
}

export function getUserPredictions(userId: number, matchId: string): PredictionRecord[] {
  const rows = db
    .prepare(
      `SELECT id, user_id, match_id, innings, over_number, bucket, actual_runs, points_earned, status, created_at
       FROM predictions
       WHERE user_id = ? AND match_id = ?
       ORDER BY innings DESC, over_number DESC`
    )
    .all(userId, matchId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    userId: Number(r.user_id),
    matchId: String(r.match_id),
    innings: Number(r.innings),
    overNumber: Number(r.over_number),
    bucket: String(r.bucket) as PredictionBucket,
    actualRuns: r.actual_runs === null ? null : Number(r.actual_runs),
    pointsEarned: r.points_earned === null ? null : Number(r.points_earned),
    status: String(r.status) as 'PENDING' | 'SCORED',
    createdAt: String(r.created_at),
  }));
}

export function savePrediction(
  userId: number,
  matchId: string,
  innings: number,
  overNumber: number,
  bucket: PredictionBucket
): PredictionRecord {
  const res = db
    .prepare(
      `INSERT INTO predictions (user_id, match_id, innings, over_number, bucket, status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`
    )
    .run(userId, matchId, innings, overNumber, bucket);

  const row = db
    .prepare(
      `SELECT id, user_id, match_id, innings, over_number, bucket, actual_runs, points_earned, status, created_at
       FROM predictions WHERE id = ?`
    )
    .get(Number(res.lastInsertRowid)) as Record<string, unknown>;

  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    matchId: String(row.match_id),
    innings: Number(row.innings),
    overNumber: Number(row.over_number),
    bucket: String(row.bucket) as PredictionBucket,
    actualRuns: null,
    pointsEarned: null,
    status: 'PENDING',
    createdAt: String(row.created_at),
  };
}

export function bucketForRuns(runs: number): PredictionBucket {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function calculatePredictionPoints(predicted: PredictionBucket, actualRuns: number): number {
  const actual = bucketForRuns(actualRuns);
  if (predicted === actual) return 10;
  const order: PredictionBucket[] = ['0-5', '6-10', '11+'];
  const diff = Math.abs(order.indexOf(predicted) - order.indexOf(actual));
  return diff === 1 ? 3 : 0;
}

export function scorePredictionsForOver(
  matchId: string,
  innings: number,
  overNumber: number,
  actualRuns: number
): number {
  const pending = db
    .prepare(
      `SELECT id, bucket FROM predictions
       WHERE match_id = ? AND innings = ? AND over_number = ? AND status = 'PENDING'`
    )
    .all(matchId, innings, overNumber) as Array<{ id: number; bucket: PredictionBucket }>;

  if (pending.length === 0) return 0;

  const updateStmt = db.prepare(
    `UPDATE predictions SET actual_runs = ?, points_earned = ?, status = 'SCORED' WHERE id = ?`
  );
  for (const row of pending) {
    const pts = calculatePredictionPoints(row.bucket, actualRuns);
    updateStmt.run(actualRuns, pts, row.id);
  }
  return pending.length;
}

export function getLeaderboard(matchId?: string): LeaderboardEntry[] {
  const rows = (
    matchId
      ? db
          .prepare(
            `SELECT
              u.id AS user_id,
              u.full_name,
              COALESCE(SUM(CASE WHEN p.status = 'SCORED' THEN p.points_earned ELSE 0 END), 0) AS total_points,
              COALESCE(SUM(CASE WHEN p.status = 'SCORED' AND p.points_earned = 10 THEN 1 ELSE 0 END), 0) AS correct_predictions,
              COALESCE(COUNT(p.id), 0) AS total_predictions
            FROM users u
            LEFT JOIN predictions p ON p.user_id = u.id AND p.match_id = ?
            WHERE u.role = 'FAN' OR p.id IS NOT NULL
            GROUP BY u.id
            ORDER BY total_points DESC, correct_predictions DESC, total_predictions ASC, u.full_name ASC`
          )
          .all(matchId)
      : db
          .prepare(
            `SELECT
              u.id AS user_id,
              u.full_name,
              COALESCE(SUM(CASE WHEN p.status = 'SCORED' THEN p.points_earned ELSE 0 END), 0) AS total_points,
              COALESCE(SUM(CASE WHEN p.status = 'SCORED' AND p.points_earned = 10 THEN 1 ELSE 0 END), 0) AS correct_predictions,
              COALESCE(COUNT(p.id), 0) AS total_predictions
            FROM users u
            LEFT JOIN predictions p ON p.user_id = u.id
            WHERE u.role = 'FAN' OR p.id IS NOT NULL
            GROUP BY u.id
            ORDER BY total_points DESC, correct_predictions DESC, total_predictions ASC, u.full_name ASC`
          )
          .all()
  ) as Array<Record<string, unknown>>;

  return rows.map((r, idx) => ({
    rank: idx + 1,
    userId: Number(r.user_id),
    fullName: String(r.full_name),
    totalPoints: Number(r.total_points),
    correctPredictions: Number(r.correct_predictions),
    totalPredictions: Number(r.total_predictions),
  }));
}

export function getChatHistory(matchId: string, limit = 60): ChatMessageRecord[] {
  const rows = db
    .prepare(
      `SELECT id, match_id, user_id, user_name, user_role, content, created_at
       FROM chat_messages WHERE match_id = ?
       ORDER BY id DESC LIMIT ?`
    )
    .all(matchId, limit) as Array<Record<string, unknown>>;

  return rows.reverse().map((r) => ({
    id: Number(r.id),
    matchId: String(r.match_id),
    userId: Number(r.user_id),
    userName: String(r.user_name),
    userRole: String(r.user_role) as UserRole,
    content: String(r.content),
    createdAt: String(r.created_at),
  }));
}

export function saveChatMessage(
  matchId: string,
  user: PublicUser,
  content: string
): ChatMessageRecord {
  const createdAt = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO chat_messages (match_id, user_id, user_name, user_role, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(matchId, user.id, user.fullName, user.role, content, createdAt);

  return {
    id: Number(res.lastInsertRowid),
    matchId,
    userId: user.id,
    userName: user.fullName,
    userRole: user.role,
    content,
    createdAt,
  };
}

export function deleteChatMessage(id: number): boolean {
  const res = db.prepare('DELETE FROM chat_messages WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function getAdminUsers(): AdminUserSummary[] {
  const rows = db
    .prepare(
      `SELECT
        u.id, u.full_name, u.email, u.role, u.created_at,
        COALESCE((SELECT SUM(points_earned) FROM predictions p WHERE p.user_id = u.id AND p.status = 'SCORED'), 0) AS total_points,
        COALESCE((SELECT COUNT(*) FROM predictions p WHERE p.user_id = u.id), 0) AS total_predictions,
        COALESCE((SELECT COUNT(*) FROM chat_messages c WHERE c.user_id = u.id), 0) AS chat_count
      FROM users u
      ORDER BY u.role ASC, u.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    fullName: String(r.full_name),
    email: String(r.email),
    role: String(r.role) as UserRole,
    createdAt: String(r.created_at),
    totalPoints: Number(r.total_points),
    totalPredictions: Number(r.total_predictions),
    chatCount: Number(r.chat_count),
  }));
}

/* ---------- Premium Feature Persistence Helpers ---------- */

function seedAchievementsAndQuiz(): void {
  const achInsert = db.prepare(
    'INSERT OR IGNORE INTO achievements (id, name, description, category, threshold_note) VALUES (?, ?, ?, ?, ?)'
  );
  const achs: Array<[string, string, string, string, string]> = [
    ['first_prediction', 'First Prediction', 'Submitted your very first over prediction.', 'Predictions', '1 prediction submitted'],
    ['perfect_over', 'Perfect Over', 'Hit an exact over-runs bucket for 10 points.', 'Predictions', '1 exact bucket (+10 pts)'],
    ['prediction_master', 'Prediction Master', 'Scored 3 or more exact over predictions.', 'Predictions', '3 exact buckets'],
    ['cricket_expert', 'Cricket Expert', 'Earned 50 or more total prediction points.', 'Predictions', '50+ points'],
    ['super_fan', 'Super Fan', 'Active in Fan Zone chat or live reactions.', 'Community', '1+ chat or reaction'],
    ['quiz_starter', 'Quiz Challenger', 'Completed a Daily Cricket Quiz.', 'Quiz', '1 quiz submitted'],
    ['quiz_ace', 'Quiz Ace', 'Scored 80% or higher on a Daily Cricket Quiz.', 'Quiz', '≥80% quiz score'],
  ];
  for (const a of achs) achInsert.run(...a);

  const quizInsert = db.prepare(
    'INSERT OR IGNORE INTO quiz_questions (id, question, options_json, correct_index, explanation, category) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const qs: Array<[string, string, string[], number, string, string]> = [
    [
      'q1',
      'Who won the 2nd Test between Australia and New Zealand at Adelaide Oval (Dec 2026)?',
      ['Australia', 'New Zealand', 'Match Drawn', 'Tie'],
      1,
      'New Zealand won the 2nd Test by 77 runs after posting 384 and 329/8 dec.',
      'Recent Match',
    ],
    [
      'q2',
      'Who was named Player of the Match in the AUS vs NZ 2nd Test (Dec 2026)?',
      ['Steve Smith', 'Tom Latham', 'Nathan Smith', 'Mitchell Starc'],
      2,
      'Nathan Smith earned Player of the Match honours at Adelaide Oval.',
      'Recent Match',
    ],
    [
      'q3',
      'In a standard T20 match, which overs make up the mandatory fielding Powerplay?',
      ['Overs 1–4', 'Overs 1–6', 'Overs 1–10', 'Overs 16–20'],
      1,
      'In T20 cricket, the first 6 overs constitute the mandatory Powerplay.',
      'Rules',
    ],
    [
      'q4',
      'How many legal deliveries make up one standard cricket over?',
      ['4', '5', '6', '8'],
      2,
      'One standard over consists of 6 legal deliveries; wides and no-balls are re-bowled.',
      'Rules',
    ],
    [
      'q5',
      'In Krikbuzz Live Prediction Arena, how many points are awarded for an exact over bucket?',
      ['3 points', '5 points', '10 points', '15 points'],
      2,
      'Exact bucket predictions earn 10 points; adjacent buckets earn 3 points.',
      'Platform',
    ],
  ];
  for (const [id, question, opts, idx, exp, cat] of qs) {
    quizInsert.run(id, question, JSON.stringify(opts), idx, exp, cat);
  }
}

export interface UserPreferencesRecord {
  userId: number;
  favoriteTeams: string[];
  favoritePlayers: string[];
  recentMatches: string[];
  updatedAt: string;
}

export function getUserPreferences(userId: number): UserPreferencesRecord {
  const row = db
    .prepare('SELECT user_id, favorite_teams_json, favorite_players_json, recent_matches_json, updated_at FROM user_preferences WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) {
    return { userId, favoriteTeams: ['IND'], favoritePlayers: [], recentMatches: ['demo'], updatedAt: new Date().toISOString() };
  }
  const safeParse = (s: unknown, fallback: string[]) => {
    try {
      const parsed = JSON.parse(String(s));
      return Array.isArray(parsed) ? parsed.map(String) : fallback;
    } catch {
      return fallback;
    }
  };
  return {
    userId,
    favoriteTeams: safeParse(row.favorite_teams_json, ['IND']),
    favoritePlayers: safeParse(row.favorite_players_json, []),
    recentMatches: safeParse(row.recent_matches_json, ['demo']),
    updatedAt: String(row.updated_at),
  };
}

export function saveUserPreferences(
  userId: number,
  favoriteTeams: string[],
  favoritePlayers: string[],
  recentMatches?: string[]
): UserPreferencesRecord {
  const current = getUserPreferences(userId);
  const nextTeams = Array.from(new Set(favoriteTeams.map((t) => t.trim().toUpperCase()).filter(Boolean))).slice(0, 6);
  const nextPlayers = Array.from(new Set(favoritePlayers.map((p) => p.trim()).filter(Boolean))).slice(0, 10);
  const nextRecent = recentMatches
    ? Array.from(new Set(recentMatches.filter(Boolean))).slice(0, 6)
    : current.recentMatches;

  db.prepare(
    `INSERT INTO user_preferences (user_id, favorite_teams_json, favorite_players_json, recent_matches_json, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       favorite_teams_json = excluded.favorite_teams_json,
       favorite_players_json = excluded.favorite_players_json,
       recent_matches_json = excluded.recent_matches_json,
       updated_at = datetime('now')`
  ).run(userId, JSON.stringify(nextTeams), JSON.stringify(nextPlayers), JSON.stringify(nextRecent));

  return getUserPreferences(userId);
}

export function evaluateAndGetUserAchievements(userId: number) {
  const predStats = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'SCORED' AND points_earned = 10 THEN 1 ELSE 0 END), 0) AS exact_cnt,
        COALESCE(SUM(CASE WHEN status = 'SCORED' THEN points_earned ELSE 0 END), 0) AS total_pts
       FROM predictions WHERE user_id = ?`
    )
    .get(userId) as { total: number; exact_cnt: number; total_pts: number };

  const chatCnt = (
    db.prepare('SELECT COUNT(*) AS cnt FROM chat_messages WHERE user_id = ?').get(userId) as { cnt: number }
  ).cnt;
  const reactCnt = (
    db.prepare('SELECT COUNT(*) AS cnt FROM match_reactions WHERE user_id = ?').get(userId) as { cnt: number }
  ).cnt;
  const quizBest = db
    .prepare(
      'SELECT COUNT(*) AS cnt, COALESCE(MAX(CAST(score AS REAL) / MAX(total_questions, 1)), 0) AS best_ratio FROM quiz_results WHERE user_id = ?'
    )
    .get(userId) as { cnt: number; best_ratio: number };

  const unlock = (id: string, condition: boolean) => {
    if (!condition) return false;
    const res = db
      .prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)')
      .run(userId, id);
    return Number(res.changes) > 0;
  };

  const newlyUnlocked: string[] = [];
  const checks: Array<[string, boolean]> = [
    ['first_prediction', predStats.total >= 1],
    ['perfect_over', predStats.exact_cnt >= 1],
    ['prediction_master', predStats.exact_cnt >= 3],
    ['cricket_expert', predStats.total_pts >= 50],
    ['super_fan', chatCnt + reactCnt >= 1],
    ['quiz_starter', quizBest.cnt >= 1],
    ['quiz_ace', quizBest.best_ratio >= 0.8],
  ];
  for (const [id, ok] of checks) {
    if (unlock(id, ok)) newlyUnlocked.push(id);
  }

  const rows = db
    .prepare(
      `SELECT a.id, a.name, a.description, a.category, a.threshold_note, ua.unlocked_at
       FROM achievements a
       LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?
       ORDER BY (ua.unlocked_at IS NULL) ASC, a.category ASC, a.name ASC`
    )
    .all(userId) as Array<Record<string, unknown>>;

  return {
    newlyUnlocked,
    achievements: rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      description: String(r.description),
      category: String(r.category),
      thresholdNote: String(r.threshold_note),
      unlocked: Boolean(r.unlocked_at),
      unlockedAt: r.unlocked_at ? String(r.unlocked_at) : null,
    })),
  };
}

export function getDailyQuiz(userId?: number) {
  const today = new Date().toISOString().slice(0, 10);
  const rows = db
    .prepare('SELECT id, question, options_json, correct_index, explanation, category FROM quiz_questions ORDER BY id ASC')
    .all() as Array<Record<string, unknown>>;

  let submission: { score: number; totalQuestions: number; submittedAt: string } | null = null;
  if (userId) {
    const sub = db
      .prepare('SELECT score, total_questions, submitted_at FROM quiz_results WHERE user_id = ? AND quiz_date = ?')
      .get(userId, today) as Record<string, unknown> | undefined;
    if (sub) {
      submission = {
        score: Number(sub.score),
        totalQuestions: Number(sub.total_questions),
        submittedAt: String(sub.submitted_at),
      };
    }
  }

  return {
    quizDate: today,
    alreadySubmitted: Boolean(submission),
    submission,
    questions: rows.map((r) => ({
      id: String(r.id),
      question: String(r.question),
      options: JSON.parse(String(r.options_json)) as string[],
      category: String(r.category),
      ...(submission ? { correctIndex: Number(r.correct_index), explanation: String(r.explanation) } : {}),
    })),
  };
}

export function submitDailyQuiz(userId: number, answers: Record<string, number>) {
  const today = new Date().toISOString().slice(0, 10);
  const rows = db
    .prepare('SELECT id, correct_index, explanation FROM quiz_questions ORDER BY id ASC')
    .all() as Array<{ id: string; correct_index: number; explanation: string }>;

  let score = 0;
  const breakdown = rows.map((q) => {
    const chosen = typeof answers[q.id] === 'number' ? answers[q.id] : -1;
    const isCorrect = chosen === q.correct_index;
    if (isCorrect) score += 1;
    return {
      id: q.id,
      chosenIndex: chosen,
      correctIndex: q.correct_index,
      isCorrect,
      explanation: q.explanation,
    };
  });

  db.prepare(
    `INSERT INTO quiz_results (user_id, quiz_date, score, total_questions, submitted_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, quiz_date) DO UPDATE SET
       score = excluded.score,
       total_questions = excluded.total_questions,
       submitted_at = datetime('now')`
  ).run(userId, today, score, rows.length);

  return {
    quizDate: today,
    score,
    totalQuestions: rows.length,
    breakdown,
  };
}

export function getQuizLeaderboard() {
  const rows = db
    .prepare(
      `SELECT u.id AS user_id, u.full_name, SUM(q.score) AS total_score, SUM(q.total_questions) AS total_questions, COUNT(q.id) AS quizzes_played
       FROM quiz_results q
       JOIN users u ON u.id = q.user_id
       GROUP BY u.id
       ORDER BY total_score DESC, quizzes_played ASC, u.full_name ASC
       LIMIT 20`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r, idx) => ({
    rank: idx + 1,
    userId: Number(r.user_id),
    fullName: String(r.full_name),
    totalScore: Number(r.total_score),
    totalQuestions: Number(r.total_questions),
    quizzesPlayed: Number(r.quizzes_played),
  }));
}

export const ALLOWED_REACTIONS = ['❤️', '🔥', '👏', '😮', '😢'] as const;
export type ReactionEmoji = (typeof ALLOWED_REACTIONS)[number];

export function saveMatchReaction(
  matchId: string,
  deliverySeq: number,
  userId: number | null,
  emoji: ReactionEmoji
) {
  db.prepare(
    'INSERT INTO match_reactions (match_id, delivery_seq, user_id, emoji) VALUES (?, ?, ?, ?)'
  ).run(matchId, deliverySeq, userId, emoji);
  return getMatchReactionCounts(matchId, deliverySeq);
}

export function getMatchReactionCounts(matchId: string, deliverySeq?: number) {
  const rows = (
    deliverySeq !== undefined
      ? db
          .prepare('SELECT emoji, COUNT(*) AS cnt FROM match_reactions WHERE match_id = ? AND delivery_seq = ? GROUP BY emoji')
          .all(matchId, deliverySeq)
      : db
          .prepare('SELECT emoji, COUNT(*) AS cnt FROM match_reactions WHERE match_id = ? GROUP BY emoji')
          .all(matchId)
  ) as Array<{ emoji: string; cnt: number }>;

  const counts: Record<string, number> = {};
  for (const e of ALLOWED_REACTIONS) counts[e] = 0;
  let total = 0;
  for (const r of rows) {
    counts[r.emoji] = Number(r.cnt);
    total += Number(r.cnt);
  }
  return { matchId, deliverySeq: deliverySeq ?? null, counts, total };
}

export function getPerDeliveryReactionMap(matchId: string) {
  const rows = db
    .prepare(
      'SELECT delivery_seq, emoji, COUNT(*) AS cnt FROM match_reactions WHERE match_id = ? AND delivery_seq > 0 GROUP BY delivery_seq, emoji'
    )
    .all(matchId) as Array<{ delivery_seq: number; emoji: string; cnt: number }>;

  const map: Record<number, Record<string, number>> = {};
  for (const r of rows) {
    const seq = Number(r.delivery_seq);
    if (!map[seq]) map[seq] = {};
    map[seq][r.emoji] = Number(r.cnt);
  }
  return map;
}

export function createNotification(payload: {
  userId?: number | null;
  matchId?: string | null;
  type: string;
  title: string;
  message: string;
}) {
  const createdAt = new Date().toISOString();
  const res = db
    .prepare(
      'INSERT INTO notifications (user_id, match_id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
    )
    .run(payload.userId ?? null, payload.matchId ?? null, payload.type, payload.title, payload.message, createdAt);
  return {
    id: Number(res.lastInsertRowid),
    userId: payload.userId ?? null,
    matchId: payload.matchId ?? null,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    isRead: false,
    createdAt,
  };
}

export function getUserNotifications(userId: number, limit = 30) {
  const rows = db
    .prepare(
      `SELECT id, user_id, match_id, type, title, message, is_read, created_at
       FROM notifications
       WHERE user_id IS NULL OR user_id = ?
       ORDER BY id DESC LIMIT ?`
    )
    .all(userId, limit) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    userId: r.user_id === null ? null : Number(r.user_id),
    matchId: r.match_id ? String(r.match_id) : null,
    type: String(r.type),
    title: String(r.title),
    message: String(r.message),
    isRead: Number(r.is_read) === 1,
    createdAt: String(r.created_at),
  }));
}

export function markNotificationRead(id: number, userId: number): boolean {
  const res = db
    .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id IS NULL OR user_id = ?)')
    .run(id, userId);
  return Number(res.changes) > 0;
}

export function markAllNotificationsRead(userId: number): number {
  const res = db
    .prepare('UPDATE notifications SET is_read = 1 WHERE is_read = 0 AND (user_id IS NULL OR user_id = ?)')
    .run(userId);
  return Number(res.changes);
}

export function saveHighlight(payload: {
  matchId: string;
  seq: number;
  innings: number;
  overNumber: number;
  kind: string;
  title: string;
  summary: string;
}) {
  const res = db
    .prepare(
      `INSERT OR IGNORE INTO match_highlights (match_id, seq, innings, over_number, kind, title, summary)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(payload.matchId, payload.seq, payload.innings, payload.overNumber, payload.kind, payload.title, payload.summary);
  if (Number(res.changes) === 0) return null;
  return { id: Number(res.lastInsertRowid), ...payload, createdAt: new Date().toISOString() };
}

export function getMatchHighlightsFromDb(matchId: string, innings?: number, over?: number) {
  let sql = 'SELECT id, match_id, seq, innings, over_number, kind, title, summary, created_at FROM match_highlights WHERE match_id = ?';
  const params: Array<string | number> = [matchId];
  if (innings !== undefined && Number.isFinite(innings)) {
    sql += ' AND innings = ?';
    params.push(innings);
  }
  if (over !== undefined && Number.isFinite(over)) {
    sql += ' AND over_number = ?';
    params.push(over);
  }
  sql += ' ORDER BY seq DESC LIMIT 80';
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    matchId: String(r.match_id),
    seq: Number(r.seq),
    innings: Number(r.innings),
    overNumber: Number(r.over_number),
    kind: String(r.kind),
    title: String(r.title),
    summary: String(r.summary),
    createdAt: String(r.created_at),
  }));
}

export function saveModerationLog(payload: {
  matchId: string;
  userId: number | null;
  userName: string;
  content: string;
  reason: string;
  checkedBy: string;
}) {
  db.prepare(
    'INSERT INTO moderation_logs (match_id, user_id, user_name, content, reason, checked_by) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(payload.matchId, payload.userId, payload.userName, payload.content, payload.reason, payload.checkedBy);
}

export function getModerationLogs(limit = 25) {
  const rows = db
    .prepare('SELECT id, match_id, user_name, content, reason, checked_by, created_at FROM moderation_logs ORDER BY id DESC LIMIT ?')
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    matchId: String(r.match_id),
    userName: String(r.user_name),
    content: String(r.content),
    reason: String(r.reason),
    checkedBy: String(r.checked_by),
    createdAt: String(r.created_at),
  }));
}

export function getSystemPredictionStats() {
  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN status = 'SCORED' THEN 1 ELSE 0 END), 0) AS scored,
         COALESCE(SUM(CASE WHEN status = 'SCORED' AND points_earned = 10 THEN 1 ELSE 0 END), 0) AS exact_hits,
         COALESCE(SUM(CASE WHEN status = 'SCORED' AND points_earned = 3 THEN 1 ELSE 0 END), 0) AS adjacent_hits,
         COALESCE(SUM(CASE WHEN status = 'SCORED' THEN points_earned ELSE 0 END), 0) AS total_points
       FROM predictions`
    )
    .get() as Record<string, unknown>;
  const scored = Number(row.scored);
  const exact = Number(row.exact_hits);
  return {
    total: Number(row.total),
    scored,
    exactHits: exact,
    adjacentHits: Number(row.adjacent_hits),
    totalPoints: Number(row.total_points),
    exactAccuracyPct: scored > 0 ? Math.round((exact / scored) * 100) : 0,
  };
}

