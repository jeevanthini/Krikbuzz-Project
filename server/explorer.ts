import { AUS_VS_NZ_2ND_TEST } from '../src/data/featuredMatchFacts.js';
import {
  SERIES_FIXTURES_AUS_NZ,
  type ExplorerFixtureItem,
} from '../src/data/cricketExplorerData.js';
import type { MatchStateSnapshot } from './types.js';

function cleanPlayerName(name: string): string {
  return name.replace(/\s*\((c|wk)\)/gi, '').trim();
}

export function buildExplorerTeams(live: MatchStateSnapshot) {
  const indLiveRuns =
    live.battingTeamCode === 'IND'
      ? live.score
      : live.firstInningsSummary?.teamCode === 'IND'
      ? live.firstInningsSummary.score
      : 0;
  const ausLiveRuns =
    live.battingTeamCode === 'AUS'
      ? live.score
      : live.firstInningsSummary?.teamCode === 'AUS'
      ? live.firstInningsSummary.score
      : 0;

  const indSquad = [
    ...live.battingScorecard.filter(() => live.battingTeamCode === 'IND').map((b) => b.name),
    ...live.firstInningsBatting.filter(() => live.firstInningsSummary?.teamCode === 'IND').map((b) => b.name),
    ...live.bowlingStats.filter(() => live.bowlingTeamCode === 'IND').map((b) => b.name),
  ];
  const ausLiveSquad = [
    ...live.battingScorecard.filter(() => live.battingTeamCode === 'AUS').map((b) => b.name),
    ...live.firstInningsBatting.filter(() => live.firstInningsSummary?.teamCode === 'AUS').map((b) => b.name),
    ...live.bowlingStats.filter(() => live.bowlingTeamCode === 'AUS').map((b) => b.name),
  ];

  const unique = (arr: string[]) => Array.from(new Set(arr.filter(Boolean)));

  const ausCombinedSquad = unique([...AUS_VS_NZ_2ND_TEST.teamA.playingXI, ...ausLiveSquad]);
  const nzSquad = unique(AUS_VS_NZ_2ND_TEST.teamB.playingXI);
  const indUniqueSquad = unique(indSquad);

  return [
    {
      code: 'IND',
      name: 'India',
      recordedMatches: 1,
      recordedRuns: indLiveRuns,
      squadCount: indUniqueSquad.length,
      squadSample: indUniqueSquad.slice(0, 8),
      recentMatchLabel: `${live.title} (${live.overs} ov)`,
      dataSource: 'Krikbuzz Live Simulation',
    },
    {
      code: 'AUS',
      name: 'Australia',
      recordedMatches: 2,
      recordedRuns: AUS_VS_NZ_2ND_TEST.teamA.totalRuns + ausLiveRuns,
      squadCount: ausCombinedSquad.length,
      squadSample: ausCombinedSquad.slice(0, 8),
      recentMatchLabel: AUS_VS_NZ_2ND_TEST.result,
      dataSource: 'Cricbuzz #151228 + Live Simulation',
    },
    {
      code: 'NZ',
      name: 'New Zealand',
      recordedMatches: 1,
      recordedRuns: AUS_VS_NZ_2ND_TEST.teamB.totalRuns,
      squadCount: nzSquad.length,
      squadSample: nzSquad.slice(0, 8),
      recentMatchLabel: AUS_VS_NZ_2ND_TEST.result,
      dataSource: 'Cricbuzz #151228',
    },
  ];
}

interface PlayerAgg {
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

export function buildExplorerPlayers(live: MatchStateSnapshot, teamFilter?: string, query?: string) {
  const map = new Map<string, PlayerAgg>();

  const upsert = (key: string, partial: Omit<PlayerAgg, 'id'>) => {
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { id: key, ...partial });
      return;
    }
    if (partial.runs !== null) {
      existing.runs = (existing.runs ?? 0) + partial.runs;
    }
    if (partial.balls !== null) {
      existing.balls = (existing.balls ?? 0) + partial.balls;
    }
    if (partial.wickets !== null) {
      existing.wickets = (existing.wickets ?? 0) + partial.wickets;
    }
    if (partial.runsConceded !== null) {
      existing.runsConceded = (existing.runsConceded ?? 0) + partial.runsConceded;
    }
    if (partial.overs && !existing.overs) {
      existing.overs = partial.overs;
    }
    if (partial.roleLabel === 'All-Rounder' || (existing.runs !== null && existing.wickets !== null)) {
      existing.roleLabel = 'All-Rounder';
    }
  };

  // Verified AUS vs NZ 2nd Test players
  const addTestXI = (players: string[], teamCode: 'AUS' | 'NZ', teamName: string) => {
    for (const raw of players) {
      const cleaned = cleanPlayerName(raw);
      const role = raw.includes('(wk)')
        ? 'Wicketkeeper'
        : raw.includes('(c)')
        ? 'Captain'
        : 'Squad Member';
      upsert(`test-${teamCode}-${cleaned.toLowerCase()}`, {
        name: cleaned,
        teamCode,
        team: teamName,
        roleLabel: role,
        matchLabel: 'AUS vs NZ 2nd Test',
        sourceType: 'VERIFIED_TEST',
        runs: null,
        balls: null,
        wickets: null,
        overs: null,
        runsConceded: null,
      });
    }
  };

  addTestXI(AUS_VS_NZ_2ND_TEST.teamA.playingXI, 'AUS', 'Australia');
  addTestXI(AUS_VS_NZ_2ND_TEST.teamB.playingXI, 'NZ', 'New Zealand');

  for (const inn of AUS_VS_NZ_2ND_TEST.innings) {
    const batTeamName = inn.teamCode === 'AUS' ? 'Australia' : 'New Zealand';
    const bowlTeamCode = inn.bowlingCode;
    const bowlTeamName = bowlTeamCode === 'AUS' ? 'Australia' : 'New Zealand';

    for (const b of inn.batting) {
      const cleaned = cleanPlayerName(b.name);
      upsert(`test-${inn.teamCode}-${cleaned.toLowerCase()}`, {
        name: cleaned,
        teamCode: inn.teamCode,
        team: batTeamName,
        roleLabel: 'Batter',
        matchLabel: 'AUS vs NZ 2nd Test',
        sourceType: 'VERIFIED_TEST',
        runs: b.runs,
        balls: b.balls,
        wickets: null,
        overs: null,
        runsConceded: null,
      });
    }
    for (const bw of inn.bowling) {
      const cleaned = cleanPlayerName(bw.name);
      upsert(`test-${bowlTeamCode}-${cleaned.toLowerCase()}`, {
        name: cleaned,
        teamCode: bowlTeamCode,
        team: bowlTeamName,
        roleLabel: 'Bowler',
        matchLabel: 'AUS vs NZ 2nd Test',
        sourceType: 'VERIFIED_TEST',
        runs: null,
        balls: null,
        wickets: bw.wickets,
        overs: bw.overs,
        runsConceded: bw.runs,
      });
    }
  }

  // Live IND vs AUS T20I simulation players
  const liveBatCode = live.battingTeamCode;
  const liveBatName = live.battingTeam;
  const liveBowlCode = live.bowlingTeamCode;
  const liveBowlName = live.bowlingTeam;

  for (const b of live.battingScorecard) {
    upsert(`live-${liveBatCode}-${b.name.toLowerCase()}`, {
      name: b.name,
      teamCode: liveBatCode,
      team: liveBatName,
      roleLabel: 'Batter',
      matchLabel: 'IND vs AUS T20I (Live)',
      sourceType: 'LIVE_SIMULATION',
      runs: b.runs,
      balls: b.balls,
      wickets: null,
      overs: null,
      runsConceded: null,
    });
  }
  for (const bw of live.bowlingStats) {
    upsert(`live-${liveBowlCode}-${bw.name.toLowerCase()}`, {
      name: bw.name,
      teamCode: liveBowlCode,
      team: liveBowlName,
      roleLabel: 'Bowler',
      matchLabel: 'IND vs AUS T20I (Live)',
      sourceType: 'LIVE_SIMULATION',
      runs: null,
      balls: null,
      wickets: bw.wickets,
      overs: bw.overs,
      runsConceded: bw.runsConceded,
    });
  }

  if (live.firstInningsSummary) {
    const fBatCode = live.firstInningsSummary.teamCode;
    const fBatName = live.firstInningsSummary.team;
    const fBowlCode = fBatCode === live.teamACode ? live.teamBCode : live.teamACode;
    const fBowlName = fBatCode === live.teamACode ? live.teamB : live.teamA;

    for (const b of live.firstInningsBatting) {
      upsert(`live-${fBatCode}-${b.name.toLowerCase()}`, {
        name: b.name,
        teamCode: fBatCode,
        team: fBatName,
        roleLabel: 'Batter',
        matchLabel: 'IND vs AUS T20I (Live)',
        sourceType: 'LIVE_SIMULATION',
        runs: b.runs,
        balls: b.balls,
        wickets: null,
        overs: null,
        runsConceded: null,
      });
    }
    for (const bw of live.firstInningsBowling) {
      upsert(`live-${fBowlCode}-${bw.name.toLowerCase()}`, {
        name: bw.name,
        teamCode: fBowlCode,
        team: fBowlName,
        roleLabel: 'Bowler',
        matchLabel: 'IND vs AUS T20I (Live)',
        sourceType: 'LIVE_SIMULATION',
        runs: null,
        balls: null,
        wickets: bw.wickets,
        overs: bw.overs,
        runsConceded: bw.runsConceded,
      });
    }
  }

  let players = Array.from(map.values()).sort(
    (a, b) =>
      (b.runs ?? -1) - (a.runs ?? -1) ||
      (b.wickets ?? -1) - (a.wickets ?? -1) ||
      a.name.localeCompare(b.name)
  );

  const availableTeams = Array.from(new Set(players.map((p) => p.teamCode))).sort();

  if (teamFilter && teamFilter !== 'ALL') {
    players = players.filter((p) => p.teamCode === teamFilter.toUpperCase());
  }
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    players = players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.team.toLowerCase().includes(q) ||
        p.roleLabel.toLowerCase().includes(q) ||
        p.matchLabel.toLowerCase().includes(q)
    );
  }

  return { players, availableTeams };
}

export function buildExplorerSchedule(live: MatchStateSnapshot, statusFilter?: string): ExplorerFixtureItem[] {
  const liveFixture: ExplorerFixtureItem = {
    id: live.matchId,
    series: 'Bilateral T20I Series · Live Simulation',
    title: live.title,
    format: live.format,
    dates: 'Live Now',
    venue: live.venue,
    status: live.status === 'COMPLETED' ? 'COMPLETED' : 'LIVE',
    statusNote: live.statusNote,
    teamA: live.teamA,
    teamACode: live.teamACode,
    teamB: live.teamB,
    teamBCode: live.teamBCode,
    scoreSummary: `${live.battingTeamCode} ${live.score}/${live.wickets} (${live.overs} ov)`,
    sourceLabel: 'Krikbuzz Live Engine',
    targetView: 'match',
  };

  const all = [liveFixture, ...SERIES_FIXTURES_AUS_NZ];
  if (statusFilter && statusFilter !== 'ALL') {
    const upper = statusFilter.toUpperCase();
    if (upper === 'COMPLETED') {
      return all.filter((f) => f.status === 'COMPLETED' || f.status === 'DRAW');
    }
    return all.filter((f) => f.status === upper);
  }
  return all;
}
