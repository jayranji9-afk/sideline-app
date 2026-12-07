import AsyncStorage from '@react-native-async-storage/async-storage';

import { getTeam, TEAMS } from '@/data/leagues';
import type { Post } from '@/data/types';
import { ensureSession, supabase } from './supabase';

/** Fan groups are keyed by team id. */
const LOCAL_KEY = 'sideline-local-posts';

const AUTHORS = ['blitzqueen', 'courtside_al', 'dinger_dan', 'zamboni_zoe', 'nutmeg_nick', 'pitlane_pat', 'tailgate_tim', 'sixthman'];
const PROMPTS = [
  (n: string) => `Game-day thread: who's watching the ${n} tonight? Predictions below.`,
  (n: string) => `Anyone else think the ${n} need to change things up on defense?`,
  (n: string) => `Hot take: this ${n} roster is the best we've had in years.`,
];

/** Starter posts so a new group never looks empty. Shown only without a backend. */
function samplePosts(groupIds: string[]): Post[] {
  return groupIds.flatMap((g, i) => {
    const t = getTeam(g);
    if (!t) return [];
    return PROMPTS.slice(0, 2).map((p, j) => ({
      id: `sample-${g}-${j}`,
      groupId: g,
      author: AUTHORS[(i + j) % AUTHORS.length],
      body: p(t.nick),
      upvotes: 12 + ((i * 37 + j * 11) % 300),
      replies: (i * 7 + j * 5) % 60,
      createdAt: new Date(Date.now() - (i + j + 1) * 3600_000).toISOString(),
    }));
  });
}

async function readLocal(): Promise<Post[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(LOCAL_KEY)) ?? '[]') as Post[];
  } catch {
    return [];
  }
}

export async function listPosts(groupIds: string[] | undefined): Promise<Post[]> {
  const groups = groupIds ?? TEAMS.slice(0, 40).map((t) => t.id);
  if (supabase) {
    let q = supabase.from('posts_with_counts').select('*').order('created_at', { ascending: false }).limit(100);
    if (groupIds) q = q.in('group_id', groups);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: String(r.id),
      groupId: r.group_id as string,
      author: (r.author_name as string) || 'fan',
      body: r.body as string,
      upvotes: Number(r.upvotes ?? 0),
      replies: Number(r.replies ?? 0),
      createdAt: r.created_at as string,
    }));
  }
  const local = (await readLocal()).filter((p) => groups.includes(p.groupId));
  return [...local, ...samplePosts(groups)];
}

export async function createPost(groupId: string, body: string, author: string): Promise<void> {
  const text = body.trim().slice(0, 500);
  if (!text) return;
  if (supabase) {
    await ensureSession();
    const { error } = await supabase.from('posts').insert({ group_id: groupId, body: text, author_name: author || 'fan' });
    if (error) throw error;
    return;
  }
  const local = await readLocal();
  local.unshift({ id: `local-${Date.now()}`, groupId, author: author || 'you', body: text, upvotes: 0, replies: 0, createdAt: new Date().toISOString() });
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(local.slice(0, 200)));
}

export async function upvote(postId: string): Promise<void> {
  if (!supabase || postId.startsWith('sample-') || postId.startsWith('local-')) return;
  const userId = await ensureSession();
  const { error } = await supabase.from('votes').upsert({ post_id: Number(postId), user_id: userId });
  if (error) throw error;
}
