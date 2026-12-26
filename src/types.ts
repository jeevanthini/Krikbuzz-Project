export type UserRole = 'FAN' | 'ADMIN';
export type PredictionBucket = '0-5' | '6-10' | '11+';

export interface PublicUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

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
  overNumber: number;
  runs: number;
  wickets: number;
  balls: string[];
}

export interface DeliveryEvent {
  type: 'ball';
  seq: number;
  matchId: string;
  innings: number;
  over: number;
  ball: number;
  overDisplay: string;
  runs: number;
  batterRuns: number;
  extraType: 'WD' | 'NB' | null;
  wicket: boolean;
  dismissalText: string | null;
  batterName: string;
  bowlerName: string;
  label: string;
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
  currentOverNumber: number;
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
  overNumber: number;
  bucket: PredictionBucket;
  actualRuns: number | null;
  pointsEarned: number | null;
  status: 'PENDING' | 'SCORED';
  createdAt: string;
}

export interface PredictionsResponse {
  matchId: string;
  innings: number;
  currentOverNumber: number;
  currentOverLegalBalls: number;
  targetOverNumber: number;
  targetOverLocked: boolean;
  predictions: PredictionRecord[];
  totalPoints: number;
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

export interface MatchCatalogEntry {
  matchId: string;
  title: string;
  series: string;
  format: string;
  status: 'LIVE' | 'UPCOMING' | 'COMPLETED' | 'DRAW';
  statusNote: string;
  venue: string;
  date: string;
  teamA: string;
  teamACode: string;
  teamB: string;
  teamBCode: string;
  battingTeamCode: string;
  scoreSummary: string;
  secondarySummary: string;
  innings: number;
  isSimulated: boolean;
  sourceUrl?: string;
  playerOfMatch?: string;
}

export interface ExplorerTeamSummary {
  code: string;
  name: string;
  recordedMatches: number;
  recordedRuns: number;
  squadCount: number;
  squadSample: string[];
  recentMatchLabel: string;
  dataSource: string;
}

export interface ExplorerPlayerRecord {
  id: string;
  name: string;
  teamCode: string;
  team: string;
  roleLabel: string;
  matchLabel: string;
  sourceType: 'LIVE_SIMULATION' | 'VERIFIED_TEST';
  runs: number | null;
  balls: number | null;
  wickets: number | null;
  overs: string | null;
  runsConceded: number | null;
}

export interface AnalyticsOverPoint {
  innings: number;
  over: number;
  runs: number;
  wickets: number;
  dots: number;
  fours: number;
  sixes: number;
  balls: number;
  endScore: number;
  endRunRate: number;
}

export interface AnalyticsPhase {
  label: string;
  range: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  dotPct: number;
  boundaries: number;
}

export interface MatchAnalyticsResponse {
  matchId: string;
  innings: number;
  status: 'LIVE' | 'INNINGS_BREAK' | 'COMPLETED';
  insufficientData: boolean;
  totals: {
    score: number;
    wickets: number;
    overs: string;
    runRate: number;
    requiredRunRate: number | null;
    target: number | null;
    fours: number;
    sixes: number;
    boundaryRuns: number;
    boundaryRunPct: number;
    dotBalls: number;
    legalBalls: number;
    dotBallPct: number;
  };
  phases: AnalyticsPhase[];
  overComparison: {
    firstInnings: AnalyticsOverPoint[];
    secondInnings: AnalyticsOverPoint[];
  };
  wicketTimeline: FallOfWicket[];
  partnership: {
    runs: number;
    balls: number;
    batter1: string;
    batter2: string;
  };
  battingComparison: BatterStats[];
  bowlingComparison: BowlerStats[];
  momentum: {
    battingTeam: string;
    battingTeamCode: string;
    bowlingTeam: string;
    bowlingTeamCode: string;
    battingPct: number;
    bowlingPct: number;
    leaderTeam: string;
    recentRunRate: number;
    recentWickets: number;
    disclaimer: string;
  };
  projectedFinalScore: number | null;
}

export interface MatchIntelligenceResponse {
  matchId: string;
  situation: string;
  momentumSummary: string;
  winProbabilityNote: string;
  estimatedBattingWinPct: number;
  projectedScoreNote: string;
  turningPoints: string[];
  battingInsight: string;
  bowlingInsight: string;
  insufficientData: boolean;
  isEstimate: boolean;
  source: 'ai' | 'analytical-fallback';
  generatedAt: string;
}

export interface MatchHighlightItem {
  id: number;
  matchId: string;
  seq: number;
  innings: number;
  overNumber: number;
  kind: string;
  title: string;
  summary: string;
  createdAt: string;
}

export interface PlayerCentreBatter extends BatterStats {
  id: string;
  team: string;
  teamCode: string;
  innings: number;
}

export interface PlayerCentreBowler extends BowlerStats {
  id: string;
  team: string;
  teamCode: string;
  innings: number;
  recentBalls: string[];
}

export interface MatchReactionsResponse {
  matchId: string;
  deliverySeq: number | null;
  counts: Record<string, number>;
  total: number;
  allowedEmojis: string[];
  perDelivery: Record<number, Record<string, number>>;
}

export interface NotificationItem {
  id: number;
  userId: number | null;
  matchId: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AchievementItem {
  id: string;
  name: string;
  description: string;
  category: string;
  thresholdNote: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface UserPreferences {
  userId: number;
  favoriteTeams: string[];
  favoritePlayers: string[];
  recentMatches: string[];
  updatedAt: string;
}

export interface UserDashboardResponse {
  user: PublicUser;
  preferences: UserPreferences;
  stats: {
    totalPoints: number;
    rank: number | null;
    totalPredictions: number;
    scoredPredictions: number;
    exactHits: number;
    accuracyPct: number;
  };
  fanLevel: {
    level: number;
    label: string;
    nextAt: number | null;
  };
  achievements: AchievementItem[];
  recentPredictions: PredictionRecord[];
  recentNotifications: NotificationItem[];
}

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  category: string;
  correctIndex?: number;
  explanation?: string;
}

export interface DailyQuizResponse {
  quizDate: string;
  alreadySubmitted: boolean;
  submission: { score: number; totalQuestions: number; submittedAt: string } | null;
  questions: QuizQuestionItem[];
}

export interface QuizLeaderboardEntry {
  rank: number;
  userId: number;
  fullName: string;
  totalScore: number;
  totalQuestions: number;
  quizzesPlayed: number;
}

export interface QuizSubmitResponse {
  quizDate: string;
  score: number;
  totalQuestions: number;
  breakdown: Array<{
    id: string;
    chosenIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
  newlyUnlocked: string[];
  leaderboard: QuizLeaderboardEntry[];
}

export interface SearchResultItem {
  type: 'MATCH' | 'TEAM' | 'PLAYER';
  id: string;
  title: string;
  subtitle: string;
  status?: string;
  targetView: AppView;
}

export interface ModerationLogItem {
  id: number;
  matchId: string;
  userName: string;
  content: string;
  reason: string;
  checkedBy: string;
  createdAt: string;
}

export interface AdminOverviewResponse {
  snapshot: MatchStateSnapshot;
  connectedClients: number;
  users: AdminUserSummary[];
  leaderboard: LeaderboardEntry[];
  moderationLogs?: ModerationLogItem[];
  predictionStats?: {
    total: number;
    scored: number;
    exactHits: number;
    adjacentHits: number;
    totalPoints: number;
    exactAccuracyPct: number;
  };
  reactionTotal?: number;
  notificationTotal?: number;
  systemHealth?: {
    status: string;
    uptimeSec: number;
    memoryMb: number;
    nodeVersion: string;
  };
}

export type AppView =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'matches'
  | 'match'
  | 'analytics'
  | 'player-centre'
  | 'facts'
  | 'teams'
  | 'players'
  | 'schedule'
  | 'predictions'
  | 'leaderboard'
  | 'fanhub'
  | 'chat'
  | 'ask'
  | 'profile'
  | 'admin';
