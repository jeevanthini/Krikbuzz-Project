export type UserRole = 'FAN' | 'ADMIN';

export interface PublicUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type PredictionBucket = '0-5' | '6-10' | '11+';

export interface BatterStats {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissal: string;
  onStrike: boolean;
  battingOrder: number;
}

export interface BowlerStats {
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  isCurrent: boolean;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overs: string;
  batterName: string;
}

export interface OverSummary {
  innings: number;
  overNumber: number; // 0-indexed (0 = 1st over)
  runs: number;
  wickets: number;
  balls: string[];
}

export interface DeliveryEvent {
  type: 'ball';
  seq: number;
  matchId: string;
  innings: number;
  over: number; // 0-indexed over number
  ball: number; // legal ball number within over (1..6, or current legal count for extras)
  overDisplay: string;
  runs: number; // total runs added on this delivery (including extra run)
  batterRuns: number;
  extraType: 'WD' | 'NB' | null;
  wicket: boolean;
  dismissalText: string | null;
  batterName: string;
  bowlerName: string;
  label: string; // "0", "1", "4", "6", "W", "WD", "NB"
  commentary: string;
  commentarySource: 'ai' | 'fallback' | 'pending';
  totalScore: number;
  totalWickets: number;
  oversStr: string;
  runRate: number;
  timestamp: string;
}

export interface MatchStateSnapshot {
  matchId: string;
  title: string;
  venue: string;
  format: string;
  maxOvers: number;
  status: 'LIVE' | 'INNINGS_BREAK' | 'COMPLETED';
  statusNote: string;
  innings: number;
  teamA: string;
  teamACode: string;
  teamB: string;
  teamBCode: string;
  battingTeam: string;
  battingTeamCode: string;
  bowlingTeam: string;
  bowlingTeamCode: string;
  score: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  requiredRunRate: number | null;
  firstInningsSummary: {
    team: string;
    teamCode: string;
    score: number;
    wickets: number;
    overs: string;
  } | null;
  lastSeq: number;
  currentOverNumber: number; // 0-indexed over currently being bowled
  currentOverLegalBalls: number;
  currentOverRuns: number;
  recentBalls: DeliveryEvent[];
  currentPartnership: {
    runs: number;
    balls: number;
    batter1: string;
    batter2: string;
  };
  battingScorecard: BatterStats[];
  bowlingStats: BowlerStats[];
  firstInningsBatting: BatterStats[];
  firstInningsBowling: BowlerStats[];
  fallOfWickets: FallOfWicket[];
  overSummaries: OverSummary[];
  extras: {
    total: number;
    wides: number;
    noBalls: number;
  };
  simulatorRunning: boolean;
  simulatorIntervalMs: number;
  updatedAt: string;
}

export interface PredictionRecord {
  id: number;
  userId: number;
  matchId: string;
  innings: number;
  overNumber: number; // 0-indexed (UI displays overNumber + 1)
  bucket: PredictionBucket;
  actualRuns: number | null;
  pointsEarned: number | null;
  status: 'PENDING' | 'SCORED';
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: number;
  fullName: string;
  totalPoints: number;
  correctPredictions: number;
  totalPredictions: number;
}

export interface ChatMessageRecord {
  id: number;
  matchId: string;
  userId: number;
  userName: string;
  userRole: UserRole;
  content: string;
  createdAt: string;
}

export interface AdminUserSummary extends PublicUser {
  totalPoints: number;
  totalPredictions: number;
  chatCount: number;
}
