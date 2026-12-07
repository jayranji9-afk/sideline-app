import type { League, SportKind, Team } from './types';

/**
 * Team catalog. Names are factual; colours are generated placeholders until a
 * licensed data feed provides official brand colours and logos.
 * A "|" splits a city from a multi-word nickname ("Boston|Red Sox").
 */
const RAW: { id: string; name: string; sport: string; kind: SportKind; full?: boolean; teams: string }[] = [
  { id: 'nfl', name: 'NFL', sport: 'Football', kind: 'football', teams: 'Arizona Cardinals,Atlanta Falcons,Baltimore Ravens,Buffalo Bills,Carolina Panthers,Chicago Bears,Cincinnati Bengals,Cleveland Browns,Dallas Cowboys,Denver Broncos,Detroit Lions,Green Bay Packers,Houston Texans,Indianapolis Colts,Jacksonville Jaguars,Kansas City Chiefs,Las Vegas Raiders,Los Angeles Chargers,Los Angeles Rams,Miami Dolphins,Minnesota Vikings,New England Patriots,New Orleans Saints,New York Giants,New York Jets,Philadelphia Eagles,Pittsburgh Steelers,San Francisco 49ers,Seattle Seahawks,Tampa Bay Buccaneers,Tennessee Titans,Washington Commanders' },
  { id: 'ncaa', name: 'College', sport: 'College', kind: 'football', full: true, teams: 'Alabama,Arizona,Auburn,Baylor,Clemson,Duke,Florida,Georgia,Gonzaga,Houston,Kansas,Kentucky,LSU,Michigan,Michigan State,North Carolina,Notre Dame,Ohio State,Oklahoma,Oregon,Penn State,Purdue,Tennessee,Texas,Texas A&M,UCLA,UConn,USC,Villanova,Wisconsin' },
  { id: 'nba', name: 'NBA', sport: 'Basketball', kind: 'basketball', teams: 'Atlanta Hawks,Boston Celtics,Brooklyn Nets,Charlotte Hornets,Chicago Bulls,Cleveland Cavaliers,Dallas Mavericks,Denver Nuggets,Detroit Pistons,Golden State Warriors,Houston Rockets,Indiana Pacers,LA Clippers,Los Angeles Lakers,Memphis Grizzlies,Miami Heat,Milwaukee Bucks,Minnesota Timberwolves,New Orleans Pelicans,New York Knicks,Oklahoma City Thunder,Orlando Magic,Philadelphia 76ers,Phoenix Suns,Portland|Trail Blazers,Sacramento Kings,San Antonio Spurs,Toronto Raptors,Utah Jazz,Washington Wizards' },
  { id: 'wnba', name: 'WNBA', sport: 'Basketball', kind: 'basketball', teams: 'Atlanta Dream,Chicago Sky,Connecticut Sun,Dallas Wings,Golden State Valkyries,Indiana Fever,Las Vegas Aces,Los Angeles Sparks,Minnesota Lynx,New York Liberty,Phoenix Mercury,Portland Fire,Seattle Storm,Toronto Tempo,Washington Mystics' },
  { id: 'mlb', name: 'MLB', sport: 'Baseball', kind: 'baseball', teams: 'Arizona Diamondbacks,Athletics,Atlanta Braves,Baltimore Orioles,Boston|Red Sox,Chicago Cubs,Chicago|White Sox,Cincinnati Reds,Cleveland Guardians,Colorado Rockies,Detroit Tigers,Houston Astros,Kansas City Royals,Los Angeles Angels,Los Angeles Dodgers,Miami Marlins,Milwaukee Brewers,Minnesota Twins,New York Mets,New York Yankees,Philadelphia Phillies,Pittsburgh Pirates,San Diego Padres,San Francisco Giants,Seattle Mariners,St. Louis Cardinals,Tampa Bay Rays,Texas Rangers,Toronto|Blue Jays,Washington Nationals' },
  { id: 'nhl', name: 'NHL', sport: 'Hockey', kind: 'hockey', teams: 'Anaheim Ducks,Boston Bruins,Buffalo Sabres,Calgary Flames,Carolina Hurricanes,Chicago Blackhawks,Colorado Avalanche,Columbus|Blue Jackets,Dallas Stars,Detroit|Red Wings,Edmonton Oilers,Florida Panthers,Los Angeles Kings,Minnesota Wild,Montreal Canadiens,Nashville Predators,New Jersey Devils,New York Islanders,New York Rangers,Ottawa Senators,Philadelphia Flyers,Pittsburgh Penguins,San Jose Sharks,Seattle Kraken,St. Louis Blues,Tampa Bay Lightning,Toronto|Maple Leafs,Utah Mammoth,Vancouver Canucks,Vegas|Golden Knights,Washington Capitals,Winnipeg Jets' },
  { id: 'mls', name: 'MLS', sport: 'Soccer', kind: 'soccer', full: true, teams: 'Atlanta United,Austin FC,Charlotte FC,Chicago Fire,FC Cincinnati,Colorado Rapids,Columbus Crew,D.C. United,FC Dallas,Houston Dynamo,Sporting Kansas City,LA Galaxy,LAFC,Inter Miami,Minnesota United,CF Montreal,Nashville SC,New England Revolution,New York City FC,New York Red Bulls,Orlando City,Philadelphia Union,Portland Timbers,Real Salt Lake,San Diego FC,San Jose Earthquakes,Seattle Sounders,St. Louis City SC,Toronto FC,Vancouver Whitecaps' },
  { id: 'epl', name: 'Premier League', sport: 'Soccer', kind: 'soccer', full: true, teams: 'Arsenal,Aston Villa,Bournemouth,Brentford,Brighton,Burnley,Chelsea,Crystal Palace,Everton,Fulham,Leeds United,Liverpool,Manchester City,Manchester United,Newcastle United,Nottingham Forest,Sunderland,Tottenham Hotspur,West Ham United,Wolves' },
  { id: 'f1', name: 'Formula 1', sport: 'Motorsport', kind: 'motorsport', full: true, teams: 'Alpine,Aston Martin,Audi,Cadillac,Ferrari,Haas,McLaren,Mercedes,Racing Bulls,Red Bull Racing,Williams' },
];

/** Sports followed as a whole, with no team list. */
const FOLLOW_ONLY = ['PGA Tour', 'LPGA Tour', 'ATP Tour', 'WTA Tour', 'UFC', 'Boxing', 'NASCAR Cup', 'IndyCar', 'Pro Lacrosse', 'Rugby', 'Cricket', 'Olympics'];

export function hash(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function hsl(h: number, s: number, l: number) {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function buildTeam(leagueId: string, raw: string, full: boolean): Team {
  const parts = raw.split('|');
  const name = parts.join(' ');
  const nick = parts.length > 1 ? parts[1] : full ? name : name.split(' ').pop()!;
  const words = name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean);
  const abbr = full
    ? (words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join('') : words[0].slice(0, 3)).toUpperCase()
    : nick.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
  const h = hash(name) % 360;
  return { id: `${leagueId}-${slug(name)}`, leagueId, name, nick, abbr, primary: hsl(h, 68, 38), secondary: hsl((h + 50) % 360, 72, 22) };
}

export const LEAGUES: League[] = [
  ...RAW.map((l) => ({
    id: l.id,
    name: l.name,
    sport: l.sport,
    kind: l.kind,
    hasTeams: true,
    teams: l.teams.split(',').map((t) => buildTeam(l.id, t, !!l.full)),
  })),
  ...FOLLOW_ONLY.map((name) => ({ id: slug(name), name, sport: 'More', kind: 'other' as const, hasTeams: false, teams: [] })),
];

export const SPORT_FILTERS = ['All', 'Football', 'College', 'Basketball', 'Baseball', 'Hockey', 'Soccer', 'Motorsport', 'More'];

export const TEAMS: Team[] = LEAGUES.flatMap((l) => l.teams);
const TEAM_BY_ID = new Map(TEAMS.map((t) => [t.id, t]));
const LEAGUE_BY_ID = new Map(LEAGUES.map((l) => [l.id, l]));

export const getTeam = (id: string) => TEAM_BY_ID.get(id);
export const getLeague = (id: string) => LEAGUE_BY_ID.get(id);

/** Favorites hold team ids and league ids ("lg:nfl") in one list. */
export const leagueFavId = (leagueId: string) => `lg:${leagueId}`;
export const isLeagueFav = (id: string) => id.startsWith('lg:');
