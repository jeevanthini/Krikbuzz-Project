import {
  createNotification,
  db,
  getLeaderboard,
  getRecentDeliveries,
  saveHighlight,
  scorePredictionsForOver,
  seedPostMatchRecords,
  updateDeliveryCommentary,
} from './db.js';
import { generateBallCommentary } from './gemini.js';
import { classifyHighlightForDelivery } from './intelligence.js';
import type {
  BatterStats,
  BowlerStats,
  DeliveryEvent,
  FallOfWicket,
  MatchStateSnapshot,
  OverSummary,
} from './types.js';

export const DEMO_MATCH_ID = 'demo';

const INDIA_BATTERS = [
  'Rohit Sharma',
  'Yashasvi Jaiswal',
  'Virat Kohli',
  'Suryakumar Yadav',
  'Rishabh Pant',
  'Hardik Pandya',
  'Ravindra Jadeja',
  'Axar Patel',
  'Jasprit Bumrah',
  'Mohammed Shami',
  'Arshdeep Singh',
];

const AUSTRALIA_BATTERS = [
  'Travis Head',
  'Mitchell Marsh',
  'Steve Smith',
  'Glenn Maxwell',
  'Marcus Stoinis',
  'Josh Inglis',
  'Tim David',
  'Pat Cummins',
  'Mitchell Starc',
  'Adam Zampa',
  'Josh Hazlewood',
];

const INDIA_BOWLERS = ['Jasprit Bumrah', 'Arshdeep Singh', 'Mohammed Shami', 'Hardik Pandya', 'Ravindra Jadeja', 'Axar Patel'];
const AUSTRALIA_BOWLERS = ['Mitchell Starc', 'Josh Hazlewood', 'Pat Cummins', 'Adam Zampa', 'Glenn Maxwell', 'Marcus Stoinis'];

interface InternalState {
  batters: BatterStats[];
  bowlers: BowlerStats[];
  firstInningsBatting: BatterStats[];
  firstInningsBowling: BowlerStats[];
  firstInningsSummary: {
    team: string;
    teamCode: string;
    score: number;
    wickets: number;
    overs: string;
  } | null;
  fallOfWickets: FallOfWicket[];
  overSummaries: OverSummary[];
  strikerIdx: number;
  nonStrikerIdx: number;
  nextBatterIdx: number;
  currentBowlerIdx: number;
  currentOverRuns: number;
  currentOverWickets: number;
  currentOverLegalBalls: number;
  currentOverBalls: string[];
  partnershipRuns: number;
  partnershipBalls: number;
  extrasWides: number;
  extrasNoBalls: number;
  matchCycleResetAt: number | null;
}

type BroadcastFn = (matchId: string, payload: Record<string, unknown>) => void;

function formatOvers(legalBalls: number): string {
  const full = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${full}.${rem}`;
}

function calcRunRate(runs: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

function createInitialBatters(names: string[]): BatterStats[] {
  return names.map((name, idx) => ({
    name,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    strikeRate: 0,
    isOut: false,
    dismissal: 'yet to bat',
    onStrike: idx === 0,
    battingOrder: idx + 1,
  }));
}

function createInitialBowlers(names: string[]): BowlerStats[] {
  return names.map((name, idx) => ({
    name,
    legalBalls: 0,
    overs: '0.0',
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
    economy: 0,
    isCurrent: idx === 0,
  }));
}

function createFreshState(): InternalState {
  const batters = createInitialBatters(INDIA_BATTERS);
  batters[0].dismissal = 'not out';
  batters[1].dismissal = 'not out';
  return {
    batters,
    bowlers: createInitialBowlers(AUSTRALIA_BOWLERS),
    firstInningsBatting: [],
    firstInningsBowling: [],
    firstInningsSummary: null,
    fallOfWickets: [],
    overSummaries: [],
    strikerIdx: 0,
    nonStrikerIdx: 1,
    nextBatterIdx: 2,
    currentBowlerIdx: 0,
    currentOverRuns: 0,
    currentOverWickets: 0,
    currentOverLegalBalls: 0,
    currentOverBalls: [],
    partnershipRuns: 0,
    partnershipBalls: 0,
    extrasWides: 0,
    extrasNoBalls: 0,
    matchCycleResetAt: null,
  };
}

function fallbackCommentary(
  batter: string,
  bowler: string,
  runs: number,
  batterRuns: number,
  extraType: 'WD' | 'NB' | null,
  wicket: boolean,
  dismissal: string | null
): string {
  if (wicket) {
    return `Wicket! ${batter} departs (${dismissal || 'out'}) as ${bowler} strikes decisively.`;
  }
  if (extraType === 'WD') {
    return `Wide ball from ${bowler}, drifting outside the tramline for an extra run.`;
  }
  if (extraType === 'NB') {
    return `No-ball called against ${bowler}. ${batter} gains ${runs} total runs from the delivery.`;
  }
  if (batterRuns === 6) {
    return `Six! ${batter} launches ${bowler} high and clean beyond the rope.`;
  }
  if (batterRuns === 4) {
    return `Four! Crisp timing from ${batter}, threading the gap off ${bowler}.`;
  }
  if (batterRuns === 3) {
    return `Well placed by ${batter} into the deep; the batters sprint through for three.`;
  }
  if (batterRuns === 2) {
    return `${batter} works ${bowler} into space and pushes comfortably back for two.`;
  }
  if (batterRuns === 1) {
    return `Smart strike rotation as ${batter} tucks ${bowler} away for a single.`;
  }
  return `Dot ball. Tight line and length from ${bowler}, respected by ${batter}.`;
}

export class MatchSimulator {
  private timer: NodeJS.Timeout | null = null;
  private isTicking = false;
  private broadcast: BroadcastFn = () => {};

  setBroadcaster(fn: BroadcastFn): void {
    this.broadcast = fn;
  }

  initialize(): void {
    const existing = db.prepare('SELECT id FROM matches WHERE id = ?').get(DEMO_MATCH_ID) as { id: string } | undefined;
    if (!existing) {
      this.createDemoMatchRow();
      this.seedOpeningOvers();
    }
    seedPostMatchRecords(DEMO_MATCH_ID);
    this.syncTimerWithDb();
  }

  private createDemoMatchRow(): void {
    const state = createFreshState();
    db.prepare(
      `INSERT INTO matches (
        id, title, venue, format, max_overs, status, status_note, innings,
        team_a, team_a_code, team_b, team_b_code,
        score, wickets, legal_balls, target, first_innings_json, state_json,
        last_seq, simulator_running, simulator_interval_ms, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'LIVE', ?, 1, ?, ?, ?, ?, 0, 0, 0, NULL, NULL, ?, 0, 1, 3000, ?)`
    ).run(
      DEMO_MATCH_ID,
      'India vs Australia — 1st T20I',
      'Wankhede Stadium, Mumbai',
      'T20 International',
      20,
      'India batting first',
      'India',
      'IND',
      'Australia',
      'AUS',
      JSON.stringify(state),
      new Date().toISOString()
    );
  }

  private seedOpeningOvers(): void {
    // Seed 3 crisp opening overs (8, 12, 9 runs) so Manhattan chart, scorecard & leaderboard look authentic on first visit
    const scripted: Array<{ label: string; batterRuns: number; extraType: 'WD' | 'NB' | null; wicket: boolean }> = [
      // Over 1 (8 runs)
      { label: '0', batterRuns: 0, extraType: null, wicket: false },
      { label: '1', batterRuns: 1, extraType: null, wicket: false },
      { label: '4', batterRuns: 4, extraType: null, wicket: false },
      { label: '0', batterRuns: 0, extraType: null, wicket: false },
      { label: '2', batterRuns: 2, extraType: null, wicket: false },
      { label: '1', batterRuns: 1, extraType: null, wicket: false },
      // Over 2 (12 runs)
      { label: '4', batterRuns: 4, extraType: null, wicket: false },
      { label: '1', batterRuns: 1, extraType: null, wicket: false },
      { label: '6', batterRuns: 6, extraType: null, wicket: false },
      { label: '0', batterRuns: 0, extraType: null, wicket: false },
      { label: '1', batterRuns: 1, extraType: null, wicket: false },
      { label: '0', batterRuns: 0, extraType: null, wicket: false },
      // Over 3 (9 runs, 1 wicket)
      { label: '1', batterRuns: 1, extraType: null, wicket: false },
      { label: 'W', batterRuns: 0, extraType: null, wicket: true },
      { label: '0', batterRuns: 0, extraType: null, wicket: false },
      { label: '4', batterRuns: 4, extraType: null, wicket: false },
      { label: 'WD', batterRuns: 0, extraType: 'WD', wicket: false },
      { label: '2', batterRuns: 2, extraType: null, wicket: false },
      { label: '1', batterRuns: 1, extraType: null, wicket: false },
    ];
    for (const s of scripted) {
      this.applyDelivery(s, false);
    }
  }

  private getMatchRow(): Record<string, unknown> {
    const row = db.prepare('SELECT * FROM matches WHERE id = ?').get(DEMO_MATCH_ID) as Record<string, unknown> | undefined;
    if (!row) {
      this.createDemoMatchRow();
      return db.prepare('SELECT * FROM matches WHERE id = ?').get(DEMO_MATCH_ID) as Record<string, unknown>;
    }
    return row;
  }

  syncTimerWithDb(): void {
    const row = this.getMatchRow();
    const running = Number(row.simulator_running) === 1;
    const intervalMs = Math.max(1500, Math.min(10000, Number(row.simulator_interval_ms) || 3000));

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    if (running) {
      this.timer = setInterval(() => {
        this.tick();
      }, intervalMs);
    }
  }

  start(): MatchStateSnapshot {
    db.prepare('UPDATE matches SET simulator_running = 1, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      DEMO_MATCH_ID
    );
    this.syncTimerWithDb();
    const snap = this.getSnapshot();
    this.broadcast(DEMO_MATCH_ID, {
      type: 'simulator_status',
      running: true,
      intervalMs: snap.simulatorIntervalMs,
    });
    return snap;
  }

  stop(): MatchStateSnapshot {
    db.prepare('UPDATE matches SET simulator_running = 0, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      DEMO_MATCH_ID
    );
    this.syncTimerWithDb();
    const snap = this.getSnapshot();
    this.broadcast(DEMO_MATCH_ID, {
      type: 'simulator_status',
      running: false,
      intervalMs: snap.simulatorIntervalMs,
    });
    return snap;
  }

  setIntervalMs(ms: number): MatchStateSnapshot {
    const clamped = Math.max(1500, Math.min(10000, Math.round(ms)));
    db.prepare('UPDATE matches SET simulator_interval_ms = ?, updated_at = ? WHERE id = ?').run(
      clamped,
      new Date().toISOString(),
      DEMO_MATCH_ID
    );
    this.syncTimerWithDb();
    const snap = this.getSnapshot();
    this.broadcast(DEMO_MATCH_ID, {
      type: 'simulator_status',
      running: snap.simulatorRunning,
      intervalMs: clamped,
    });
    return snap;
  }

  resetMatch(): MatchStateSnapshot {
    db.prepare('DELETE FROM deliveries WHERE match_id = ?').run(DEMO_MATCH_ID);
    db.prepare('DELETE FROM predictions WHERE match_id = ?').run(DEMO_MATCH_ID);
    const state = createFreshState();
    db.prepare(
      `UPDATE matches SET
        status = 'LIVE',
        status_note = 'India batting first',
        innings = 1,
        score = 0,
        wickets = 0,
        legal_balls = 0,
        target = NULL,
        first_innings_json = NULL,
        state_json = ?,
        last_seq = 0,
        updated_at = ?
      WHERE id = ?`
    ).run(JSON.stringify(state), new Date().toISOString(), DEMO_MATCH_ID);

    const snap = this.getSnapshot();
    this.broadcast(DEMO_MATCH_ID, { type: 'match_reset', snapshot: snap });
    this.broadcast(DEMO_MATCH_ID, { type: 'leaderboard_update', leaderboard: getLeaderboard(DEMO_MATCH_ID) });
    return snap;
  }

  triggerSingleBall(customOutcome?: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD' | 'NB'): DeliveryEvent | null {
    if (customOutcome) {
      const mapped =
        customOutcome === 'W'
          ? { label: 'W', batterRuns: 0, extraType: null, wicket: true }
          : customOutcome === 'WD'
          ? { label: 'WD', batterRuns: 0, extraType: 'WD' as const, wicket: false }
          : customOutcome === 'NB'
          ? { label: 'NB', batterRuns: 1, extraType: 'NB' as const, wicket: false }
          : { label: customOutcome, batterRuns: Number(customOutcome), extraType: null, wicket: false };
      return this.applyDelivery(mapped, true);
    }
    return this.tick();
  }

  private rollOutcome(): { label: string; batterRuns: number; extraType: 'WD' | 'NB' | null; wicket: boolean } {
    const r = Math.random();
    if (r < 0.24) return { label: '0', batterRuns: 0, extraType: null, wicket: false };
    if (r < 0.56) return { label: '1', batterRuns: 1, extraType: null, wicket: false };
    if (r < 0.70) return { label: '2', batterRuns: 2, extraType: null, wicket: false };
    if (r < 0.73) return { label: '3', batterRuns: 3, extraType: null, wicket: false };
    if (r < 0.85) return { label: '4', batterRuns: 4, extraType: null, wicket: false };
    if (r < 0.91) return { label: '6', batterRuns: 6, extraType: null, wicket: false };
    if (r < 0.95) return { label: 'W', batterRuns: 0, extraType: null, wicket: true };
    if (r < 0.98) return { label: 'WD', batterRuns: 0, extraType: 'WD', wicket: false };
    return { label: 'NB', batterRuns: Math.random() < 0.45 ? 1 : 0, extraType: 'NB', wicket: false };
  }

  private tick(): DeliveryEvent | null {
    if (this.isTicking) return null;
    this.isTicking = true;
    try {
      const row = this.getMatchRow();
      const status = String(row.status);
      const state = JSON.parse(String(row.state_json)) as InternalState;

      if (status === 'COMPLETED') {
        if (state.matchCycleResetAt && Date.now() >= state.matchCycleResetAt) {
          this.resetMatch();
        }
        return null;
      }

      if (status === 'INNINGS_BREAK') {
        this.startSecondInnings();
        return null;
      }

      return this.applyDelivery(this.rollOutcome(), true);
    } finally {
      this.isTicking = false;
    }
  }

  private startSecondInnings(): void {
    const row = this.getMatchRow();
    const state = JSON.parse(String(row.state_json)) as InternalState;
    const firstScore = Number(row.score);
    const firstWickets = Number(row.wickets);
    const firstOvers = formatOvers(Number(row.legal_balls));

    const newBatters = createInitialBatters(AUSTRALIA_BATTERS);
    newBatters[0].dismissal = 'not out';
    newBatters[1].dismissal = 'not out';

    const nextState: InternalState = {
      batters: newBatters,
      bowlers: createInitialBowlers(INDIA_BOWLERS),
      firstInningsBatting: state.batters,
      firstInningsBowling: state.bowlers,
      firstInningsSummary: {
        team: String(row.team_a),
        teamCode: String(row.team_a_code),
        score: firstScore,
        wickets: firstWickets,
        overs: firstOvers,
      },
      fallOfWickets: [],
      overSummaries: state.overSummaries,
      strikerIdx: 0,
      nonStrikerIdx: 1,
      nextBatterIdx: 2,
      currentBowlerIdx: 0,
      currentOverRuns: 0,
      currentOverWickets: 0,
      currentOverLegalBalls: 0,
      currentOverBalls: [],
      partnershipRuns: 0,
      partnershipBalls: 0,
      extrasWides: 0,
      extrasNoBalls: 0,
      matchCycleResetAt: null,
    };

    const target = firstScore + 1;
    db.prepare(
      `UPDATE matches SET
        status = 'LIVE',
        status_note = ?,
        innings = 2,
        score = 0,
        wickets = 0,
        legal_balls = 0,
        target = ?,
        state_json = ?,
        updated_at = ?
      WHERE id = ?`
    ).run(
      `${String(row.team_b)} need ${target} runs to win`,
      target,
      JSON.stringify(nextState),
      new Date().toISOString(),
      DEMO_MATCH_ID
    );

    const snap = this.getSnapshot();
    this.broadcast(DEMO_MATCH_ID, { type: 'innings_change', snapshot: snap });
    try {
      const note = createNotification({
        matchId: DEMO_MATCH_ID,
        type: 'INNINGS_BREAK',
        title: '2nd Innings Underway',
        message: `${String(row.team_b)} need ${target} runs to win at ${String(row.venue)}.`,
      });
      this.broadcast(DEMO_MATCH_ID, { type: 'notification', notification: note });
    } catch {
      // non-blocking notification failure
    }
  }

  private applyDelivery(
    outcome: { label: string; batterRuns: number; extraType: 'WD' | 'NB' | null; wicket: boolean },
    emitLive: boolean
  ): DeliveryEvent {
    const row = this.getMatchRow();
    const state = JSON.parse(String(row.state_json)) as InternalState;
    const innings = Number(row.innings);
    const maxOvers = Number(row.max_overs);
    const target = row.target === null ? null : Number(row.target);

    let score = Number(row.score);
    let wickets = Number(row.wickets);
    let legalBalls = Number(row.legal_balls);
    const seq = Number(row.last_seq) + 1;

    const battingTeam = innings === 1 ? String(row.team_a) : String(row.team_b);
    const bowlingTeam = innings === 1 ? String(row.team_b) : String(row.team_a);

    const striker = state.batters[state.strikerIdx];
    const bowler = state.bowlers[state.currentBowlerIdx];
    const isLegal = outcome.extraType === null;

    const overNumber = Math.floor(legalBalls / 6);
    const extraRuns = outcome.extraType ? 1 : 0;
    const totalBallRuns = outcome.batterRuns + extraRuns;

    score += totalBallRuns;
    bowler.runsConceded += totalBallRuns;
    state.currentOverRuns += totalBallRuns;
    state.partnershipRuns += totalBallRuns;

    if (outcome.extraType === 'WD') state.extrasWides += 1;
    if (outcome.extraType === 'NB') state.extrasNoBalls += 1;

    if (isLegal) {
      legalBalls += 1;
      state.currentOverLegalBalls += 1;
      bowler.legalBalls += 1;
      striker.balls += 1;
      state.partnershipBalls += 1;
    } else if (outcome.extraType === 'NB') {
      striker.balls += 1;
    }

    if (outcome.batterRuns > 0) {
      striker.runs += outcome.batterRuns;
      if (outcome.batterRuns === 4) striker.fours += 1;
      if (outcome.batterRuns === 6) striker.sixes += 1;
    }
    striker.strikeRate = striker.balls > 0 ? Number(((striker.runs * 100) / striker.balls).toFixed(1)) : 0;

    let dismissalText: string | null = null;
    if (outcome.wicket && isLegal) {
      wickets += 1;
      bowler.wickets += 1;
      state.currentOverWickets += 1;
      striker.isOut = true;
      striker.onStrike = false;
      const fielderPool = innings === 1 ? AUSTRALIA_BATTERS : INDIA_BATTERS;
      const fielder = fielderPool[(seq * 3) % fielderPool.length];
      const modes = [`c ${fielder} b ${bowler.name}`, `b ${bowler.name}`, `lbw b ${bowler.name}`];
      dismissalText = modes[seq % modes.length];
      striker.dismissal = dismissalText;
      state.fallOfWickets.push({
        wicketNumber: wickets,
        score,
        overs: formatOvers(legalBalls),
        batterName: striker.name,
      });
    }

    bowler.overs = formatOvers(bowler.legalBalls);
    bowler.economy = bowler.legalBalls > 0 ? Number(((bowler.runsConceded * 6) / bowler.legalBalls).toFixed(2)) : 0;

    const ballInOver = isLegal ? state.currentOverLegalBalls : Math.max(1, state.currentOverLegalBalls);
    const overDisplay = `${overNumber}.${isLegal ? state.currentOverLegalBalls : state.currentOverLegalBalls}`;
    state.currentOverBalls.push(outcome.label);

    const runRate = calcRunRate(score, legalBalls);
    const oversStr = formatOvers(legalBalls);
    const initialCommentary = fallbackCommentary(
      striker.name,
      bowler.name,
      totalBallRuns,
      outcome.batterRuns,
      outcome.extraType,
      outcome.wicket && isLegal,
      dismissalText
    );
    const timestamp = new Date().toISOString();

    const delivery: DeliveryEvent = {
      type: 'ball',
      seq,
      matchId: DEMO_MATCH_ID,
      innings,
      over: overNumber,
      ball: ballInOver,
      overDisplay,
      runs: totalBallRuns,
      batterRuns: outcome.batterRuns,
      extraType: outcome.extraType,
      wicket: outcome.wicket && isLegal,
      dismissalText,
      batterName: striker.name,
      bowlerName: bowler.name,
      label: outcome.label,
      commentary: initialCommentary,
      commentarySource: emitLive ? 'pending' : 'fallback',
      totalScore: score,
      totalWickets: wickets,
      oversStr,
      runRate,
      timestamp,
    };

    // Bring in new batter if wicket fell and innings isn't over
    if (outcome.wicket && isLegal && wickets < 10 && state.nextBatterIdx < state.batters.length) {
      state.strikerIdx = state.nextBatterIdx;
      state.nextBatterIdx += 1;
      state.batters[state.strikerIdx].dismissal = 'not out';
      state.batters[state.strikerIdx].onStrike = true;
      state.partnershipRuns = 0;
      state.partnershipBalls = 0;
    }

    // Rotate strike on odd batter runs
    if (!outcome.wicket && outcome.batterRuns % 2 === 1) {
      const tmp = state.strikerIdx;
      state.strikerIdx = state.nonStrikerIdx;
      state.nonStrikerIdx = tmp;
    }

    let scoredPredictionsCount = 0;
    // Complete over logic
    if (isLegal && state.currentOverLegalBalls === 6) {
      if (state.currentOverRuns === 0) {
        bowler.maidens += 1;
      }
      state.overSummaries.push({
        innings,
        overNumber,
        runs: state.currentOverRuns,
        wickets: state.currentOverWickets,
        balls: [...state.currentOverBalls],
      });

      scoredPredictionsCount = scorePredictionsForOver(DEMO_MATCH_ID, innings, overNumber, state.currentOverRuns);

      // Reset over counters
      state.currentOverRuns = 0;
      state.currentOverWickets = 0;
      state.currentOverLegalBalls = 0;
      state.currentOverBalls = [];

      // Swap strike at end of over
      const tmp = state.strikerIdx;
      state.strikerIdx = state.nonStrikerIdx;
      state.nonStrikerIdx = tmp;

      // Rotate bowler (never same bowler back-to-back)
      state.bowlers[state.currentBowlerIdx].isCurrent = false;
      state.currentBowlerIdx = (state.currentBowlerIdx + 1) % state.bowlers.length;
      state.bowlers[state.currentBowlerIdx].isCurrent = true;
    }

    // Sync onStrike flags cleanly
    state.batters.forEach((b, idx) => {
      b.onStrike = !b.isOut && idx === state.strikerIdx;
    });

    // Determine match status transitions
    let nextStatus: 'LIVE' | 'INNINGS_BREAK' | 'COMPLETED' = 'LIVE';
    let statusNote =
      innings === 1
        ? `${battingTeam} batting first`
        : target
        ? `${battingTeam} need ${Math.max(0, target - score)} runs from ${Math.max(0, maxOvers * 6 - legalBalls)} balls`
        : `${battingTeam} chasing`;

    const inningsEnded = legalBalls >= maxOvers * 6 || wickets >= 10;
    if (innings === 1 && inningsEnded) {
      nextStatus = 'INNINGS_BREAK';
      statusNote = `Innings break — ${row.team_b} need ${score + 1} to win`;
    } else if (innings === 2 && target !== null && score >= target) {
      nextStatus = 'COMPLETED';
      statusNote = `${row.team_b} won by ${10 - wickets} wicket${10 - wickets === 1 ? '' : 's'}`;
      state.matchCycleResetAt = Date.now() + 25_000;
    } else if (innings === 2 && inningsEnded) {
      nextStatus = 'COMPLETED';
      if (target !== null && score === target - 1) {
        statusNote = 'Match tied!';
      } else if (target !== null) {
        const margin = target - 1 - score;
        statusNote = `${row.team_a} won by ${margin} run${margin === 1 ? '' : 's'}`;
      }
      state.matchCycleResetAt = Date.now() + 25_000;
    }

    // Persist delivery & match state atomically in SQLite
    db.prepare(
      `INSERT INTO deliveries (
        match_id, seq, innings, over_number, ball_number, over_display,
        runs, batter_runs, extra_type, wicket, dismissal_text,
        batter_name, bowler_name, label, commentary, commentary_source,
        total_score, total_wickets, overs_str, run_rate, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      DEMO_MATCH_ID,
      seq,
      innings,
      overNumber,
      ballInOver,
      overDisplay,
      totalBallRuns,
      outcome.batterRuns,
      outcome.extraType,
      delivery.wicket ? 1 : 0,
      dismissalText,
      delivery.batterName,
      delivery.bowlerName,
      delivery.label,
      delivery.commentary,
      delivery.commentarySource,
      score,
      wickets,
      oversStr,
      runRate,
      timestamp
    );

    db.prepare(
      `UPDATE matches SET
        status = ?, status_note = ?, score = ?, wickets = ?, legal_balls = ?,
        last_seq = ?, state_json = ?, updated_at = ?
      WHERE id = ?`
    ).run(nextStatus, statusNote, score, wickets, legalBalls, seq, JSON.stringify(state), timestamp, DEMO_MATCH_ID);

    if (emitLive) {
      // Broadcast immediately — NEVER wait for AI commentary!
      this.broadcast(DEMO_MATCH_ID, {
        ...delivery,
        snapshot: this.getSnapshot(),
      });

      if (scoredPredictionsCount > 0) {
        this.broadcast(DEMO_MATCH_ID, {
          type: 'leaderboard_update',
          leaderboard: getLeaderboard(DEMO_MATCH_ID),
        });
        try {
          const note = createNotification({
            matchId: DEMO_MATCH_ID,
            type: 'PREDICTION_SCORED',
            title: `Over ${overNumber + 1} Predictions Scored`,
            message: `${scoredPredictionsCount} prediction${scoredPredictionsCount === 1 ? '' : 's'} settled. Check the leaderboard!`,
          });
          this.broadcast(DEMO_MATCH_ID, { type: 'notification', notification: note });
        } catch {
          // non-blocking
        }
      }

      // Persist & broadcast automatic match highlight + key event notification non-blockingly
      try {
        const hl = classifyHighlightForDelivery(delivery);
        if (hl) {
          const savedHl = saveHighlight({
            matchId: DEMO_MATCH_ID,
            seq,
            innings,
            overNumber,
            ...hl,
          });
          if (savedHl) {
            this.broadcast(DEMO_MATCH_ID, { type: 'highlight', highlight: savedHl });
          }
          if (hl.kind === 'WICKET' || hl.kind === 'SIX') {
            const note = createNotification({
              matchId: DEMO_MATCH_ID,
              type: hl.kind,
              title: hl.title,
              message: hl.summary,
            });
            this.broadcast(DEMO_MATCH_ID, { type: 'notification', notification: note });
          }
        }
        if (nextStatus === 'COMPLETED') {
          const note = createNotification({
            matchId: DEMO_MATCH_ID,
            type: 'MATCH_RESULT',
            title: 'Match Complete',
            message: statusNote,
          });
          this.broadcast(DEMO_MATCH_ID, { type: 'notification', notification: note });
        }
      } catch {
        // never block live broadcasts on highlight/notification persistence
      }

      // Generate richer Gemini commentary asynchronously without blocking live feed
      void generateBallCommentary(delivery, battingTeam, bowlingTeam).then((res) => {
        updateDeliveryCommentary(DEMO_MATCH_ID, seq, res.text, res.source);
        this.broadcast(DEMO_MATCH_ID, {
          type: 'commentary_update',
          matchId: DEMO_MATCH_ID,
          seq,
          commentary: res.text,
          commentarySource: res.source,
        });
      });
    }

    return delivery;
  }

  getSnapshot(): MatchStateSnapshot {
    const row = this.getMatchRow();
    const state = JSON.parse(String(row.state_json)) as InternalState;
    const innings = Number(row.innings);
    const maxOvers = Number(row.max_overs);
    const score = Number(row.score);
    const wickets = Number(row.wickets);
    const legalBalls = Number(row.legal_balls);
    const target = row.target === null ? null : Number(row.target);
    const remainingBalls = Math.max(0, maxOvers * 6 - legalBalls);
    const requiredRunRate =
      innings === 2 && target !== null && remainingBalls > 0
        ? Number((((Math.max(0, target - score)) * 6) / remainingBalls).toFixed(2))
        : null;

    const batter1 = state.batters[state.strikerIdx]?.name || '';
    const batter2 = state.batters[state.nonStrikerIdx]?.name || '';

    const overSummaries = [...state.overSummaries];
    if (state.currentOverBalls.length > 0) {
      overSummaries.push({
        innings,
        overNumber: Math.floor(legalBalls / 6),
        runs: state.currentOverRuns,
        wickets: state.currentOverWickets,
        balls: [...state.currentOverBalls],
      });
    }

    return {
      matchId: DEMO_MATCH_ID,
      title: String(row.title),
      venue: String(row.venue),
      format: String(row.format),
      maxOvers,
      status: String(row.status) as MatchStateSnapshot['status'],
      statusNote: String(row.status_note),
      innings,
      teamA: String(row.team_a),
      teamACode: String(row.team_a_code),
      teamB: String(row.team_b),
      teamBCode: String(row.team_b_code),
      battingTeam: innings === 1 ? String(row.team_a) : String(row.team_b),
      battingTeamCode: innings === 1 ? String(row.team_a_code) : String(row.team_b_code),
      bowlingTeam: innings === 1 ? String(row.team_b) : String(row.team_a),
      bowlingTeamCode: innings === 1 ? String(row.team_b_code) : String(row.team_a_code),
      score,
      wickets,
      legalBalls,
      overs: formatOvers(legalBalls),
      runRate: calcRunRate(score, legalBalls),
      target,
      requiredRunRate,
      firstInningsSummary: state.firstInningsSummary,
      lastSeq: Number(row.last_seq),
      currentOverNumber: Math.floor(legalBalls / 6),
      currentOverLegalBalls: state.currentOverLegalBalls,
      currentOverRuns: state.currentOverRuns,
      recentBalls: getRecentDeliveries(DEMO_MATCH_ID, 40),
      currentPartnership: {
        runs: state.partnershipRuns,
        balls: state.partnershipBalls,
        batter1,
        batter2,
      },
      battingScorecard: state.batters,
      bowlingStats: state.bowlers,
      firstInningsBatting: state.firstInningsBatting,
      firstInningsBowling: state.firstInningsBowling,
      fallOfWickets: state.fallOfWickets,
      overSummaries,
      extras: {
        total: state.extrasWides + state.extrasNoBalls,
        wides: state.extrasWides,
        noBalls: state.extrasNoBalls,
      },
      simulatorRunning: Number(row.simulator_running) === 1,
      simulatorIntervalMs: Number(row.simulator_interval_ms) || 3000,
      updatedAt: String(row.updated_at),
    };
  }
}

export const matchSimulator = new MatchSimulator();
