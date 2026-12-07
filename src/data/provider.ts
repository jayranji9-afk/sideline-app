import { sampleProvider } from './sample';
import type { Clip, Game, SportsDataProvider, Story } from './types';

/**
 * Reads normalized data from your own backend (see README, "Plugging in real data").
 * Vendor keys (SportsDataIO, Sportradar, a partner league's feed) stay on the server;
 * the server maps the vendor's format to the types in ./types and serves:
 *   GET {base}/games?teams=a,b   -> Game[]
 *   GET {base}/stories?teams=a,b -> Story[]
 *   GET {base}/clips?teams=a,b   -> Clip[]
 */
function httpProvider(base: string): SportsDataProvider {
  async function get<T>(path: string, ids?: string[]): Promise<T> {
    const q = ids?.length ? `?teams=${encodeURIComponent(ids.join(','))}` : '';
    const res = await fetch(`${base.replace(/\/$/, '')}/${path}${q}`);
    if (!res.ok) throw new Error(`Feed request failed: ${res.status}`);
    return (await res.json()) as T;
  }
  return {
    name: 'feed',
    getGames: (ids) => get<Game[]>('games', ids),
    getStories: (ids) => get<Story[]>('stories', ids),
    getClips: (ids) => get<Clip[]>('clips', ids),
  };
}

const feedUrl = process.env.EXPO_PUBLIC_FEED_URL;

export const provider: SportsDataProvider = feedUrl ? httpProvider(feedUrl) : sampleProvider;
export const usingSampleData = !feedUrl;
