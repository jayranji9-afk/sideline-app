import { LEAGUES, TEAMS } from './leagues';
import type { Clip, Game, SportsDataProvider, Story, Team } from './types';

/**
 * Deterministic sample data so the app works with no paid feed.
 * Every screen labels this content as sample data.
 */
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const UPCOMING = ['Tonight 7:30 PM', 'Tonight 8:15 PM', 'Tomorrow 1:00 PM', 'Tomorrow 7:00 PM', 'Wed 7:10 PM', 'Thu 8:20 PM', 'Sat 3:30 PM', 'Sun 4:25 PM'];

function build() {
  const r = rng(20261207);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const clock = (mins: number) => `${1 + Math.floor(r() * mins)}:${String(Math.floor(r() * 60)).padStart(2, '0')}`;
  const live: Record<string, () => string> = {
    football: () => `Q${2 + Math.floor(r() * 3)} · ${clock(14)}`,
    basketball: () => `Q${2 + Math.floor(r() * 3)} · ${clock(11)}`,
    baseball: () => `${pick(['Top', 'Bot'])} ${4 + Math.floor(r() * 5)}th`,
    hockey: () => `${pick(['2nd', '3rd'])} · ${clock(19)}`,
    soccer: () => `${50 + Math.floor(r() * 40)}'`,
  };
  const score: Record<string, (final: boolean) => number> = {
    football: (f) => Math.round((f ? 10 : 3) + r() * (f ? 28 : 18)),
    basketball: (f) => Math.round((f ? 88 : 60) + r() * 30),
    baseball: (f) => Math.round(r() * (f ? 9 : 6)),
    hockey: (f) => Math.round(r() * (f ? 5 : 3)),
    soccer: (f) => Math.round(r() * (f ? 3.6 : 2.4)),
  };

  const games: Game[] = [];
  for (const league of LEAGUES) {
    if (!score[league.kind]) continue;
    const order = [...league.teams].sort(() => r() - 0.5);
    for (let i = 0; i + 1 < order.length; i += 2) {
      const status = pick(['final', 'final', 'live', 'scheduled', 'scheduled'] as const);
      const g: Game = { id: `g${games.length}`, leagueId: league.id, homeId: order[i].id, awayId: order[i + 1].id, status, detail: '', startsAt: new Date().toISOString() };
      if (status === 'scheduled') g.detail = pick(UPCOMING);
      else {
        const final = status === 'final';
        g.homeScore = score[league.kind](final);
        g.awayScore = score[league.kind](final);
        if (final && g.homeScore === g.awayScore && league.kind !== 'soccer') g.homeScore++;
        g.detail = final ? (g.homeScore === g.awayScore ? 'FT · Draw' : 'Final') : live[league.kind]();
      }
      games.push(g);
    }
  }

  const byId = new Map(TEAMS.map((t) => [t.id, t]));
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
  const stories: Story[] = [];
  for (const g of games) {
    if (g.status !== 'final') continue;
    const home = byId.get(g.homeId)!, away = byId.get(g.awayId)!;
    const hs = g.homeScore!, as = g.awayScore!;
    const [w, l] = hs >= as ? [home, away] : [away, home];
    const title = hs === as
      ? `${home.nick} and ${away.nick} split the points, ${hs}-${as}`
      : `${w.nick} ${pick(['hold off', 'beat', 'top', 'outlast', 'get past'])} ${l.nick} ${Math.max(hs, as)}-${Math.min(hs, as)}`;
    stories.push({ id: `s${stories.length}`, teamIds: [home.id, away.id], leagueId: g.leagueId, title, publishedAt: hoursAgo(1 + Math.floor(r() * 11)) });
  }
  const templates = [
    (t: Team) => `What to watch: ${t.nick} injury report before the weekend`,
    (t: Team) => `Five takeaways from a big ${t.nick} week`,
    (t: Team) => `${t.nick} lock in a new deal for a key starter`,
    (t: Team) => `Power rankings: where the ${t.nick} sit right now`,
  ];
  for (const t of TEAMS) stories.push({ id: `s${stories.length}`, teamIds: [t.id], leagueId: t.leagueId, title: pick(templates)(t), publishedAt: hoursAgo(1 + Math.floor(r() * 20)) });
  stories.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const clipTitles = [
    (t: Team) => `Every angle of the ${t.nick} game-winner`,
    (t: Team) => `Mic'd up: a day at ${t.nick} practice`,
    (t: Team) => `Fan cam: the ${t.nick} crowd goes wild`,
    (t: Team) => `60-second recap: ${t.nick} and the week ahead`,
  ];
  const clips: Clip[] = TEAMS.map((t, i) => ({
    id: `c${i}`,
    teamId: t.id,
    title: pick(clipTitles)(t),
    durationSec: 15 + Math.floor(r() * 44),
    likes: 200 + Math.floor(r() * 48000),
    comments: 5 + Math.floor(r() * 900),
  }));
  return { games, stories, clips };
}

const DATA = build();
const forTeams = (ids?: string[]) => (teamIds: string[]) => !ids || teamIds.some((id) => ids.includes(id));

export const sampleProvider: SportsDataProvider = {
  name: 'sample',
  async getGames(ids) {
    const keep = forTeams(ids);
    return DATA.games.filter((g) => keep([g.homeId, g.awayId]));
  },
  async getStories(ids) {
    const keep = forTeams(ids);
    return DATA.stories.filter((s) => keep(s.teamIds));
  },
  async getClips(ids) {
    const keep = forTeams(ids);
    return DATA.clips.filter((c) => keep([c.teamId]));
  },
};
