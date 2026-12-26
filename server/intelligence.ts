import { getDeliveriesSince, getMatchHighlightsFromDb } from './db.js';
import type { DeliveryEvent, MatchStateSnapshot } from './types.js';

export function computeMatchAnalytics(snapshot: MatchStateSnapshot) {
  const deliveries = getDeliveriesSince(snapshot.matchId, 0, 1000);
  const innDeliveries = deliveries.filter((d) => d.innings === snapshot.innings);

  // Run progression curve (cumulative runs & wickets per completed over)
  const overMap = new Map<string, { innings: number; over: number; runs: number; wickets: number; dots: number; fours: number; sixes: number; balls: number; endScore: number; endRunRate: number }>();

  for (const d of deliveries) {
    const key = `${d.innings}-${d.over}`;
    let entry = overMap.get(key);
    if (!entry) {
      entry = {
        innings: d.innings,
        over: d.over + 1,
        runs: 0,
        wickets: 0,
        dots: 0,
        fours: 0,
        sixes: 0,
        balls: 0,
        endScore: d.totalScore,
        endRunRate: d.runRate,
      };
      overMap.set(key, entry);
    }
    entry.runs += d.runs;
    if (d.wicket) entry.wickets += 1;
    if (!d.extraType) {
      entry.balls += 1;
      if (d.runs === 0 && !d.wicket) entry.dots += 1;
    }
    if (d.batterRuns === 4) entry.fours += 1;
    if (d.batterRuns === 6) entry.sixes += 1;
    entry.endScore = d.totalScore;
    entry.endRunRate = d.runRate;
  }

  const allOvers = Array.from(overMap.values()).sort((a, b) => a.innings - b.innings || a.over - b.over);
  const firstInningsOvers = allOvers.filter((o) => o.innings === 1);
  const secondInningsOvers = allOvers.filter((o) => o.innings === 2);

  // Current innings phase breakdown: Powerplay (1-6), Middle (7-15), Death (16-20)
  const buildPhase = (label: string, from: number, to: number) => {
    const subset = innDeliveries.filter((d) => {
      const ov1 = d.over + 1;
      return ov1 >= from && ov1 <= to;
    });
    const legal = subset.filter((d) => !d.extraType).length;
    const runs = subset.reduce((s, d) => s + d.runs, 0);
    const wickets = subset.filter((d) => d.wicket).length;
    const dots = subset.filter((d) => !d.extraType && d.runs === 0 && !d.wicket).length;
    const boundaries = subset.filter((d) => d.batterRuns === 4 || d.batterRuns === 6).length;
    return {
      label,
      range: `${from}–${to}`,
      runs,
      wickets,
      legalBalls: legal,
      runRate: legal > 0 ? Number(((runs * 6) / legal).toFixed(2)) : 0,
      dotPct: legal > 0 ? Math.round((dots / legal) * 100) : 0,
      boundaries,
    };
  };

  const legalCurrent = innDeliveries.filter((d) => !d.extraType).length;
  const dotCurrent = innDeliveries.filter((d) => !d.extraType && d.runs === 0 && !d.wicket).length;
  const foursCurrent = innDeliveries.filter((d) => d.batterRuns === 4).length;
  const sixesCurrent = innDeliveries.filter((d) => d.batterRuns === 6).length;
  const boundaryRuns = foursCurrent * 4 + sixesCurrent * 6;

  // Analytical momentum meter (strictly derived from real live metrics, NOT a guaranteed prediction)
  const recent12 = innDeliveries.slice(-12);
  const recentRuns = recent12.reduce((s, d) => s + d.runs, 0);
  const recentWickets = recent12.filter((d) => d.wicket).length;
  const recentLegal = Math.max(1, recent12.filter((d) => !d.extraType).length);
  const recentRR = (recentRuns * 6) / recentLegal;

  let battingMomentumScore = 50;
  if (recent12.length > 0) {
    battingMomentumScore += (recentRR - 7.5) * 4.2;
    battingMomentumScore -= recentWickets * 11;
    if (snapshot.currentPartnership.runs >= 30) battingMomentumScore += 7;
    if (snapshot.requiredRunRate !== null) {
      battingMomentumScore += (snapshot.runRate - snapshot.requiredRunRate) * 4.5;
    }
  }
  const battingPct = Math.max(12, Math.min(88, Math.round(battingMomentumScore)));
  const bowlingPct = 100 - battingPct;

  const leaderTeam =
    Math.abs(battingPct - bowlingPct) <= 6
      ? 'Balanced'
      : battingPct > bowlingPct
      ? snapshot.battingTeam
      : snapshot.bowlingTeam;

  // Projected innings score (analytical linear/resource estimate)
  const ballsRemaining = Math.max(0, snapshot.maxOvers * 6 - snapshot.legalBalls);
  const wicketsInHand = Math.max(0, 10 - snapshot.wickets);
  const projectedFinalScore =
    snapshot.legalBalls >= 6
      ? Math.round(
          snapshot.score +
            (ballsRemaining / 6) *
              Math.max(4.5, snapshot.runRate * (0.72 + (wicketsInHand / 10) * 0.34))
        )
      : null;

  return {
    matchId: snapshot.matchId,
    innings: snapshot.innings,
    status: snapshot.status,
    insufficientData: deliveries.length === 0,
    totals: {
      score: snapshot.score,
      wickets: snapshot.wickets,
      overs: snapshot.overs,
      runRate: snapshot.runRate,
      requiredRunRate: snapshot.requiredRunRate,
      target: snapshot.target,
      fours: foursCurrent,
      sixes: sixesCurrent,
      boundaryRuns,
      boundaryRunPct: snapshot.score > 0 ? Math.round((boundaryRuns / snapshot.score) * 100) : 0,
      dotBalls: dotCurrent,
      legalBalls: legalCurrent,
      dotBallPct: legalCurrent > 0 ? Math.round((dotCurrent / legalCurrent) * 100) : 0,
    },
    phases: [
      buildPhase('Powerplay', 1, 6),
      buildPhase('Middle Overs', 7, 15),
      buildPhase('Death Overs', 16, Math.max(16, snapshot.maxOvers)),
    ],
    overComparison: {
      firstInnings: firstInningsOvers,
      secondInnings: secondInningsOvers,
    },
    wicketTimeline: snapshot.fallOfWickets,
    partnership: snapshot.currentPartnership,
    battingComparison: snapshot.battingScorecard.filter((b) => b.balls > 0 || b.runs > 0).slice(0, 8),
    bowlingComparison: snapshot.bowlingStats.filter((b) => b.legalBalls > 0 || b.runsConceded > 0).slice(0, 6),
    momentum: {
      battingTeam: snapshot.battingTeam,
      battingTeamCode: snapshot.battingTeamCode,
      bowlingTeam: snapshot.bowlingTeam,
      bowlingTeamCode: snapshot.bowlingTeamCode,
      battingPct,
      bowlingPct,
      leaderTeam,
      recentRunRate: Number(recentRR.toFixed(2)),
      recentWickets,
      disclaimer:
        'Analytical indicator computed from recent run rate, wickets, partnership, and required rate — not a guaranteed prediction.',
    },
    projectedFinalScore,
  };
}

export function buildDerivedHighlights(snapshot: MatchStateSnapshot, inningsFilter?: number, overFilter?: number) {
  // Combine persisted highlights with computed ones from deliveries so existing history always shows highlights immediately
  const persisted = getMatchHighlightsFromDb(snapshot.matchId, inningsFilter, overFilter);
  if (persisted.length > 0) return persisted;

  let deliveries = getDeliveriesSince(snapshot.matchId, 0, 500);
  if (inningsFilter !== undefined && Number.isFinite(inningsFilter)) {
    deliveries = deliveries.filter((d) => d.innings === inningsFilter);
  }
  if (overFilter !== undefined && Number.isFinite(overFilter)) {
    deliveries = deliveries.filter((d) => d.over === overFilter);
  }

  const out: Array<{
    id: number;
    matchId: string;
    seq: number;
    innings: number;
    overNumber: number;
    kind: string;
    title: string;
    summary: string;
    createdAt: string;
  }> = [];

  for (const d of deliveries) {
    if (d.wicket) {
      out.push({
        id: d.seq * 10 + 1,
        matchId: d.matchId,
        seq: d.seq,
        innings: d.innings,
        overNumber: d.over,
        kind: 'WICKET',
        title: `Wicket! ${d.batterName} departs`,
        summary: `${d.overDisplay} · ${d.bowlerName} to ${d.batterName}. ${d.commentary}`,
        createdAt: d.timestamp,
      });
    } else if (d.batterRuns === 6) {
      out.push({
        id: d.seq * 10 + 2,
        matchId: d.matchId,
        seq: d.seq,
        innings: d.innings,
        overNumber: d.over,
        kind: 'SIX',
        title: `Maximum by ${d.batterName}`,
        summary: `${d.overDisplay} · 6 runs off ${d.bowlerName}. ${d.commentary}`,
        createdAt: d.timestamp,
      });
    } else if (d.batterRuns === 4) {
      out.push({
        id: d.seq * 10 + 3,
        matchId: d.matchId,
        seq: d.seq,
        innings: d.innings,
        overNumber: d.over,
        kind: 'BOUNDARY',
        title: `Boundary by ${d.batterName}`,
        summary: `${d.overDisplay} · 4 runs off ${d.bowlerName}. ${d.commentary}`,
        createdAt: d.timestamp,
      });
    }
  }

  return out.reverse().slice(0, 60);
}

export function classifyHighlightForDelivery(d: DeliveryEvent): { kind: string; title: string; summary: string } | null {
  if (d.wicket) {
    return {
      kind: 'WICKET',
      title: `Wicket! ${d.batterName} out`,
      summary: `${d.overDisplay} · ${d.bowlerName} dismisses ${d.batterName}. Score ${d.totalScore}/${d.totalWickets}.`,
    };
  }
  if (d.batterRuns === 6) {
    return {
      kind: 'SIX',
      title: `Six by ${d.batterName}`,
      summary: `${d.overDisplay} · ${d.batterName} clears the ropes off ${d.bowlerName} (${d.totalScore}/${d.totalWickets}).`,
    };
  }
  if (d.batterRuns === 4) {
    return {
      kind: 'BOUNDARY',
      title: `Four by ${d.batterName}`,
      summary: `${d.overDisplay} · Crisp boundary off ${d.bowlerName} (${d.totalScore}/${d.totalWickets}).`,
    };
  }
  return null;
}
