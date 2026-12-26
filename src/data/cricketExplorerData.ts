export interface ExplorerFixtureItem {
  id: string;
  series: string;
  title: string;
  format: string;
  dates: string;
  venue: string;
  status: 'LIVE' | 'UPCOMING' | 'COMPLETED' | 'DRAW';
  statusNote: string;
  teamA: string;
  teamACode: string;
  teamB: string;
  teamBCode: string;
  scoreSummary?: string;
  sourceLabel: string;
  sourceUrl?: string;
  targetView?: 'match' | 'facts';
}

export const SERIES_FIXTURES_AUS_NZ: ExplorerFixtureItem[] = [
  {
    id: 'aus-nz-1st-test-2026',
    series: 'New Zealand tour of Australia 2026–27 · Trans-Tasman Trophy',
    title: 'Australia vs New Zealand, 1st Test',
    format: 'Test Match',
    dates: 'Dec 9 – 13, 2026',
    venue: 'Perth Stadium, Perth',
    status: 'DRAW',
    statusNote: 'Match Drawn',
    teamA: 'Australia',
    teamACode: 'AUS',
    teamB: 'New Zealand',
    teamBCode: 'NZ',
    sourceLabel: 'Series record',
    sourceUrl: 'https://www.icc-cricket.com',
  },
  {
    id: 'aus-nz-2nd-test-2026',
    series: 'New Zealand tour of Australia 2026–27 · Trans-Tasman Trophy',
    title: 'Australia vs New Zealand, 2nd Test',
    format: 'Test Match',
    dates: 'Dec 17 – 21, 2026',
    venue: 'Adelaide Oval, Adelaide',
    status: 'COMPLETED',
    statusNote: 'New Zealand won by 77 runs',
    teamA: 'Australia',
    teamACode: 'AUS',
    teamB: 'New Zealand',
    teamBCode: 'NZ',
    scoreSummary: 'NZ 384 & 329/8 d · AUS 363 & 273',
    sourceLabel: 'Cricbuzz #151228',
    sourceUrl:
      'https://www.cricbuzz.com/cricket-match-facts/151228/aus-vs-nz-2nd-test-new-zealand-tour-of-australia-2026-27',
    targetView: 'facts',
  },
  {
    id: 'aus-nz-3rd-test-2026',
    series: 'New Zealand tour of Australia 2026–27 · Trans-Tasman Trophy',
    title: 'Australia vs New Zealand, 3rd Test (Boxing Day Test)',
    format: 'Test Match',
    dates: 'Dec 26 – 30, 2026',
    venue: 'Melbourne Cricket Ground (MCG), Melbourne',
    status: 'UPCOMING',
    statusNote: 'Scheduled · Boxing Day Test',
    teamA: 'Australia',
    teamACode: 'AUS',
    teamB: 'New Zealand',
    teamBCode: 'NZ',
    sourceLabel: 'ICC / CA Schedule',
    sourceUrl: 'https://www.cricket.com.au',
  },
  {
    id: 'aus-nz-4th-test-2027',
    series: 'New Zealand tour of Australia 2026–27 · Trans-Tasman Trophy',
    title: "Australia vs New Zealand, 4th Test (New Year's Test)",
    format: 'Test Match',
    dates: 'Jan 3 – 8, 2027',
    venue: 'Sydney Cricket Ground (SCG), Sydney',
    status: 'UPCOMING',
    statusNote: "Scheduled · New Year's Test",
    teamA: 'Australia',
    teamACode: 'AUS',
    teamB: 'New Zealand',
    teamBCode: 'NZ',
    sourceLabel: 'ICC / CA Schedule',
    sourceUrl: 'https://www.icc-cricket.com',
  },
];
