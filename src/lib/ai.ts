import { getLeague, getTeam, isLeagueFav } from '@/data/leagues';
import type { Game } from '@/data/types';
import { supabase } from './supabase';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

/** A compact description of what the app shows the fan, sent along so answers match the screen. */
export function buildContext(favorites: string[], games: Game[], sample: boolean) {
  const favs = favorites.map((f) => (isLeagueFav(f) ? `${getLeague(f.slice(3))?.name} (whole league)` : getTeam(f)?.name)).filter(Boolean);
  const lines = games.slice(0, 25).map((g) => {
    const h = getTeam(g.homeId)?.name, a = getTeam(g.awayId)?.name;
    return g.status === 'scheduled' ? `${a} at ${h}, ${g.detail}` : `${a} ${g.awayScore} at ${h} ${g.homeScore} (${g.detail})`;
  });
  return { favorites: favs, games: lines, sampleData: sample };
}

/**
 * Asks the sports AI. The Anthropic key lives only in the Supabase Edge Function
 * (supabase/functions/ask-ai), never in the app.
 */
export async function askAI(history: ChatTurn[], context: ReturnType<typeof buildContext>): Promise<string> {
  if (!supabase) {
    return 'The AI assistant turns on once the backend is connected (see the README, step 3). Until then I can only show this message.';
  }
  const { data, error } = await supabase.functions.invoke('ask-ai', { body: { messages: history, context } });
  if (error) throw error;
  return (data as { reply?: string })?.reply ?? 'Sorry, I could not answer that one.';
}
