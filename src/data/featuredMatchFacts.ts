export interface MatchFactsBatter {
  name: string;
  dismissal: string;
  runs: number | null;
  balls: number | null;
  fours?: number;
  sixes?: number;
  strikeRate?: string;
}

export interface MatchFactsBowler {
  name: string;
  overs: string;
  maidens?: number;
  runs: number | null;
  wickets: number;
  economy?: string;
}

export interface MatchFactsInnings {
  id: 'nz-1' | 'aus-1' | 'nz-2' | 'aus-2';
  tabLabel: string;
  team: string;
  teamCode: 'NZ' | 'AUS';
  bowlingCode: 'NZ' | 'AUS';
  scoreDisplay: string;
  overs: string;
  note: string;
  extras?: string;
  totalRuns: number;
  batting: MatchFactsBatter[];
  bowling: MatchFactsBowler[];
  fallOfWickets?: string[];
}

export interface FeaturedMatchFacts {
  cricbuzzMatchId: string;
  sourceUrl: string;
  series: string;
  matchLabel: string;
  title: string;
  format: string;
  dates: string;
  venue: string;
  toss: string;
  result: string;
  seriesStatus: string;
  playerOfMatch: string;
  target: number;
  teamA: { name: string; code: 'AUS'; totalRuns: number; playingXI: string[] };
  teamB: { name: string; code: 'NZ'; totalRuns: number; playingXI: string[] };
  officials: Array<{ role: string; name: string }>;
  innings: MatchFactsInnings[];
}

export const AUS_VS_NZ_2ND_TEST: FeaturedMatchFacts = {
  cricbuzzMatchId: '151228',
  sourceUrl:
    'https://www.cricbuzz.com/cricket-match-facts/151228/aus-vs-nz-2nd-test-new-zealand-tour-of-australia-2026-27',
  series: 'New Zealand tour of Australia 2026–27 · Trans-Tasman Trophy',
  matchLabel: '2nd Test · ICC World Test Championship',
  title: 'Australia vs New Zealand, 2nd Test',
  format: 'Test Match',
  dates: 'December 17 – 21, 2026',
  venue: 'Adelaide Oval, Adelaide',
  toss: 'New Zealand won the toss and elected to bat first',
  result: 'New Zealand won by 77 runs',
  seriesStatus: 'New Zealand lead 4-match series 1–0',
  playerOfMatch: 'Nathan Smith',
  target: 351,
  teamA: {
    name: 'Australia',
    code: 'AUS',
    totalRuns: 636, // 363 + 273
    playingXI: [
      'Matt Renshaw',
      'Travis Head',
      'Jack Clayton',
      'Steve Smith (c)',
      'Cameron Green',
      'Josh Inglis',
      'Alex Carey (wk)',
      'Michael Neser',
      'Mitchell Starc',
      'Scott Boland',
      'Mitchell Swepson',
    ],
  },
  teamB: {
    name: 'New Zealand',
    code: 'NZ',
    totalRuns: 713, // 384 + 329
    playingXI: [
      'Tom Latham (c)',
      'Devon Conway',
      'Henry Nicholls',
      'Rachin Ravindra',
      'Daryl Mitchell',
      'Tom Blundell (wk)',
      'Glenn Phillips',
      'Nathan Smith',
      'Jacob Duffy',
      'Matthew Fisher',
      'Michael Rae',
    ],
  },
  officials: [
    { role: 'On-Field Umpire', name: 'Adrian Holdstock (South Africa)' },
    { role: 'On-Field Umpire', name: 'Sharfuddoula Saikat (Bangladesh)' },
    { role: 'Third / TV Umpire', name: 'Richard Kettleborough (England)' },
    { role: 'Match Referee', name: 'Richie Richardson (West Indies)' },
  ],
  innings: [
    {
      id: 'nz-1',
      tabLabel: 'NZ 1st · 384',
      team: 'New Zealand',
      teamCode: 'NZ',
      bowlingCode: 'AUS',
      scoreDisplay: '384 all out',
      overs: '131.3 ov',
      note: 'Run Rate 2.92',
      extras: '12 (b 8, w 3, nb 1)',
      totalRuns: 384,
      batting: [
        { name: 'Tom Latham (c)', dismissal: 'lbw b M. Starc', runs: 82, balls: 183, fours: 11, sixes: 0, strikeRate: '44.81' },
        { name: 'Devon Conway', dismissal: 'c A. Carey b S. Boland', runs: 61, balls: 128, fours: 6, sixes: 0, strikeRate: '47.66' },
        { name: 'Henry Nicholls', dismissal: 'c A. Carey b M. Starc', runs: 12, balls: 25, fours: 2, sixes: 0, strikeRate: '48.00' },
        { name: 'Rachin Ravindra', dismissal: 'c J. Clayton b M. Swepson', runs: 49, balls: 63, fours: 5, sixes: 1, strikeRate: '77.78' },
        { name: 'Daryl Mitchell', dismissal: 'c S. Smith b M. Starc', runs: 24, balls: 95, fours: 2, sixes: 0, strikeRate: '25.26' },
        { name: 'Tom Blundell (wk)', dismissal: 'b M. Neser', runs: 6, balls: 45, fours: 0, sixes: 0, strikeRate: '13.33' },
        { name: 'Glenn Phillips', dismissal: 'c A. Carey b S. Boland', runs: 28, balls: 46, fours: 5, sixes: 0, strikeRate: '60.87' },
        { name: 'Nathan Smith', dismissal: 'c S. Boland b C. Green', runs: 47, balls: 90, fours: 5, sixes: 0, strikeRate: '52.22' },
        { name: 'Jacob Duffy', dismissal: 'c M. Neser b M. Swepson', runs: 63, balls: 102, fours: 9, sixes: 1, strikeRate: '61.76' },
        { name: 'Matthew Fisher', dismissal: 'lbw b M. Swepson', runs: 0, balls: 7, fours: 0, sixes: 0, strikeRate: '0.00' },
        { name: 'Michael Rae', dismissal: 'not out', runs: 0, balls: 6, fours: 0, sixes: 0, strikeRate: '0.00' },
      ],
      bowling: [
        { name: 'Mitchell Starc', overs: '28.0', maidens: 7, runs: 73, wickets: 3, economy: '2.61' },
        { name: 'Scott Boland', overs: '24.0', maidens: 8, runs: 47, wickets: 2, economy: '1.96' },
        { name: 'Michael Neser', overs: '23.0', maidens: 6, runs: 63, wickets: 1, economy: '2.74' },
        { name: 'Mitchell Swepson', overs: '28.3', maidens: 6, runs: 93, wickets: 3, economy: '3.26' },
        { name: 'Cameron Green', overs: '16.0', maidens: 1, runs: 56, wickets: 1, economy: '3.50' },
        { name: 'Matt Renshaw', overs: '11.0', maidens: 1, runs: 40, wickets: 0, economy: '3.64' },
        { name: 'Travis Head', overs: '1.0', maidens: 0, runs: 4, wickets: 0, economy: '4.00' },
      ],
      fallOfWickets: [
        '1-134 (Conway, 47.1)',
        '2-161 (Latham, 55.1)',
        '3-166 (Nicholls, 57.1)',
        '4-234 (Ravindra, 76.1)',
        '5-240 (Mitchell, 87.3)',
        '6-261 (Blundell, 94.2)',
        '7-283 (Phillips, 103.6)',
        '8-366 (N. Smith, 126.4)',
        '9-369 (Fisher, 129.2)',
        '10-384 (Duffy, 131.3)',
      ],
    },
    {
      id: 'aus-1',
      tabLabel: 'AUS 1st · 363',
      team: 'Australia',
      teamCode: 'AUS',
      bowlingCode: 'NZ',
      scoreDisplay: '363 all out',
      overs: '116.5 ov',
      note: 'Trailed by 21 runs',
      extras: '10 (b 5, lb 3, w 1, nb 3)',
      totalRuns: 363,
      batting: [
        { name: 'Matt Renshaw', dismissal: 'c D. Mitchell b N. Smith', runs: 3, balls: 27, fours: 0, sixes: 0, strikeRate: '11.11' },
        { name: 'Travis Head', dismissal: 'b N. Smith', runs: 151, balls: 227, fours: 16, sixes: 2, strikeRate: '66.52' },
        { name: 'Jack Clayton', dismissal: 'c T. Latham b N. Smith', runs: 11, balls: 48, fours: 1, sixes: 0, strikeRate: '22.92' },
        { name: 'Steve Smith (c)', dismissal: 'c T. Blundell b M. Fisher', runs: 42, balls: 97, fours: 4, sixes: 0, strikeRate: '43.30' },
        { name: 'Cameron Green', dismissal: 'c D. Mitchell b N. Smith', runs: 24, balls: 49, fours: 4, sixes: 0, strikeRate: '48.98' },
        { name: 'Josh Inglis', dismissal: 'c N. Smith b M. Rae', runs: 99, balls: 170, fours: 13, sixes: 2, strikeRate: '58.24' },
        { name: 'Alex Carey (wk)', dismissal: 'c T. Latham b M. Fisher', runs: 13, balls: 28, fours: 2, sixes: 0, strikeRate: '46.42' },
        { name: 'Mitchell Starc', dismissal: 'c T. Latham b M. Fisher', runs: 0, balls: 11, fours: 0, sixes: 0, strikeRate: '0.00' },
        { name: 'Michael Neser', dismissal: 'not out', runs: 9, balls: 17, fours: 1, sixes: 0, strikeRate: '52.94' },
        { name: 'Scott Boland', dismissal: 'b N. Smith', runs: 0, balls: 1, fours: 0, sixes: 0, strikeRate: '0.00' },
        { name: 'Mitchell Swepson', dismissal: 'c T. Latham b N. Smith', runs: 0, balls: 2, fours: 0, sixes: 0, strikeRate: '0.00' },
      ],
      bowling: [
        { name: 'Jacob Duffy', overs: '21.5', maidens: 4, runs: 74, wickets: 0, economy: '3.38' },
        { name: 'Matthew Fisher', overs: '24.0', maidens: 7, runs: 68, wickets: 3, economy: '2.83' },
        { name: 'Michael Rae', overs: '20.0', maidens: 3, runs: 72, wickets: 1, economy: '3.60' },
        { name: 'Nathan Smith', overs: '31.0', maidens: 5, runs: 95, wickets: 6, economy: '3.06' },
        { name: 'Rachin Ravindra', overs: '20.0', maidens: 4, runs: 46, wickets: 0, economy: '2.30' },
      ],
    },
    {
      id: 'nz-2',
      tabLabel: 'NZ 2nd · 329/8d',
      team: 'New Zealand',
      teamCode: 'NZ',
      bowlingCode: 'AUS',
      scoreDisplay: '329/8 dec',
      overs: '90.5 ov',
      note: 'Run Rate 3.62 · Set target 351',
      extras: '13 (b 2, lb 4, w 3, nb 4)',
      totalRuns: 329,
      batting: [
        { name: 'Tom Latham (c)', dismissal: 'c A. Carey b M. Neser', runs: 16, balls: 27, fours: 1, sixes: 0, strikeRate: '59.26' },
        { name: 'Devon Conway', dismissal: 'c M. Renshaw b C. Green', runs: 86, balls: 174, fours: 12, sixes: 0, strikeRate: '49.43' },
        { name: 'Henry Nicholls', dismissal: 'c A. Carey b S. Boland', runs: 23, balls: 31, fours: 4, sixes: 0, strikeRate: '74.19' },
        { name: 'Rachin Ravindra', dismissal: 'c sub (J. Weatherald) b S. Boland', runs: 29, balls: 45, fours: 3, sixes: 0, strikeRate: '64.44' },
        { name: 'Daryl Mitchell', dismissal: 'run out (sub J. Weatherald)', runs: 21, balls: 51, fours: 1, sixes: 1, strikeRate: '41.17' },
        { name: 'Tom Blundell (wk)', dismissal: 'c C. Green b S. Boland', runs: 11, balls: 38, fours: 1, sixes: 0, strikeRate: '28.94' },
        { name: 'Glenn Phillips', dismissal: 'c S. Boland b M. Neser', runs: 65, balls: 99, fours: 7, sixes: 0, strikeRate: '65.65' },
        { name: 'Nathan Smith', dismissal: 'lbw b M. Neser', runs: 38, balls: 57, fours: 2, sixes: 0, strikeRate: '66.66' },
        { name: 'Jacob Duffy', dismissal: 'not out', runs: 28, balls: 22, fours: 4, sixes: 0, strikeRate: '127.27' },
        { name: 'Matthew Fisher', dismissal: 'not out', runs: 2, balls: 3, fours: 0, sixes: 0, strikeRate: '66.66' },
      ],
      bowling: [
        { name: 'Mitchell Starc', overs: '15.0', maidens: 2, runs: 68, wickets: 0, economy: '4.53' },
        { name: 'Scott Boland', overs: '20.0', maidens: 5, runs: 54, wickets: 3, economy: '2.70' },
        { name: 'Michael Neser', overs: '18.0', maidens: 4, runs: 60, wickets: 3, economy: '3.33' },
        { name: 'Mitchell Swepson', overs: '18.0', maidens: 2, runs: 68, wickets: 0, economy: '3.77' },
        { name: 'Cameron Green', overs: '11.5', maidens: 0, runs: 48, wickets: 1, economy: '4.05' },
        { name: 'Matt Renshaw', overs: '5.0', maidens: 0, runs: 18, wickets: 0, economy: '3.60' },
        { name: 'Travis Head', overs: '3.0', maidens: 0, runs: 6, wickets: 0, economy: '2.00' },
      ],
    },
    {
      id: 'aus-2',
      tabLabel: 'AUS 2nd · 273',
      team: 'Australia',
      teamCode: 'AUS',
      bowlingCode: 'NZ',
      scoreDisplay: '273 all out',
      overs: '88.1 ov',
      note: 'Target 351 · Lost by 77 runs',
      totalRuns: 273,
      batting: [
        { name: 'Matt Renshaw', dismissal: 'c M. Fisher b R. Ravindra', runs: 47, balls: 121 },
        { name: 'Travis Head', dismissal: 'b M. Fisher', runs: 55, balls: 68 },
        { name: 'Jack Clayton', dismissal: 'lbw b M. Fisher', runs: 3, balls: 12 },
        { name: 'Steve Smith (c)', dismissal: 'b M. Rae', runs: 61, balls: 109 },
        { name: 'Cameron Green', dismissal: 'run out (G. Phillips)', runs: 40, balls: 71 },
        { name: 'Josh Inglis', dismissal: 'c T. Blundell b M. Fisher', runs: 23, balls: 37 },
        { name: 'Alex Carey (wk)', dismissal: 'c sub (W. Young) b R. Ravindra', runs: 13, balls: 26 },
        { name: 'Michael Neser', dismissal: 'not out', runs: 8, balls: 49 },
        { name: 'Scott Boland', dismissal: 'b M. Fisher', runs: 0, balls: 1 },
        { name: 'Mitchell Starc', dismissal: 'c D. Conway b M. Rae', runs: 0, balls: 2 },
        { name: 'Mitchell Swepson', dismissal: 'c R. Ravindra', runs: null, balls: null },
      ],
      bowling: [
        { name: 'Matthew Fisher', overs: '18.0', maidens: 4, runs: 48, wickets: 4 },
        { name: 'Rachin Ravindra', overs: '13.1', maidens: 3, runs: 28, wickets: 3 },
        { name: 'Michael Rae', overs: '17.0', runs: 52, wickets: 2 },
        { name: 'Nathan Smith', overs: '20.0', runs: 63, wickets: 0 },
        { name: 'Jacob Duffy', overs: '13.0', runs: 40, wickets: 0 },
        { name: 'Glenn Phillips', overs: '7.0', runs: null, wickets: 0 },
      ],
    },
  ],
};
