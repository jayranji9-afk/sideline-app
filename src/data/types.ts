export type SportKind = 'football' | 'basketball' | 'baseball' | 'hockey' | 'soccer' | 'motorsport' | 'other';

export interface League {
  id: string;
  name: string;
  /** Group shown in the team picker, e.g. "Football" or "College". */
  sport: string;
  kind: SportKind;
  /** False for follow-only sports (golf, tennis, UFC…) that have no team list. */
  hasTeams: boolean;
  teams: Team[];
}

export interface Team {
  id: string;
  leagueId: string;
  name: string;
  /** Short display name: "Chiefs", "Arsenal". */
  nick: string;
  abbr: string;
  /** Brand colours. Placeholders until a licensed feed supplies real ones. */
  primary: string;
  secondary: string;
}

export type GameStatus = 'scheduled' | 'live' | 'final';

export interface Game {
  id: string;
  leagueId: string;
  homeId: string;
  awayId: string;
  status: GameStatus;
  homeScore?: number;
  awayScore?: number;
  /** "Q3 · 6:41", "Final", "Sat 3:30 PM". */
  detail: string;
  startsAt: string;
}

export interface Story {
  id: string;
  teamIds: string[];
  leagueId: string;
  title: string;
  publishedAt: string;
  url?: string;
}

export interface Clip {
  id: string;
  teamId: string;
  title: string;
  durationSec: number;
  likes: number;
  comments: number;
  /** HLS/MP4 URL (for example from Mux). Without one, the feed shows a branded placeholder. */
  videoUrl?: string;
  posterUrl?: string;
}

export interface Post {
  id: string;
  groupId: string;
  author: string;
  body: string;
  upvotes: number;
  replies: number;
  createdAt: string;
}

/** Anything that supplies scores, news and clips. Swap the sample provider for a licensed feed. */
export interface SportsDataProvider {
  readonly name: string;
  getGames(teamIds?: string[]): Promise<Game[]>;
  getStories(teamIds?: string[]): Promise<Story[]>;
  getClips(teamIds?: string[]): Promise<Clip[]>;
}
