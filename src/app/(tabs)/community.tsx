import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Chip, EmptyState, FilterBar, SampleNote, TeamBadge } from '@/components/ui';
import { getTeam } from '@/data/leagues';
import type { Team } from '@/data/types';
import { createPost, listPosts, upvote } from '@/lib/community';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';
import { timeAgo, useAsync } from '@/lib/useAsync';
import { usePrefs, useTeamFilter } from '@/state/prefs';

export default function Community() {
  const t = useTheme();
  const params = useLocalSearchParams<{ group?: string }>();
  const filter = useTeamFilter();
  const favorites = usePrefs((p) => p.favorites);
  const displayName = usePrefs((p) => p.displayName);
  const groups = favorites.map((f) => getTeam(f)).filter((x): x is Team => !!x);
  const [group, setGroup] = useState<string>('');
  const [text, setText] = useState('');
  const [voted, setVoted] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (params.group) setGroup(params.group);
  }, [params.group]);

  const scopeIds = group ? [group] : filter;
  const { data: posts, reload, loading } = useAsync(() => listPosts(scopeIds), [scopeIds?.join(',')]);
  const target = group || groups[0]?.id;

  async function submit() {
    if (!target || !text.trim()) return;
    try {
      await createPost(target, text, displayName);
      setText('');
      await reload();
    } catch (e) {
      Alert.alert('Could not post', (e as Error).message);
    }
  }

  async function vote(id: string) {
    if (voted[id]) return;
    setVoted({ ...voted, [id]: true });
    try {
      await upvote(id);
    } catch {
      setVoted((v) => ({ ...v, [id]: false }));
    }
  }

  if (filter && filter.length === 0) return (<View style={{ flex: 1, backgroundColor: t.bg }}><FilterBar /><EmptyState title="No fan groups yet" /></View>);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FilterBar />
      <FlatList
        data={posts ?? []}
        keyExtractor={(p) => p.id}
        refreshing={loading}
        onRefresh={reload}
        ListHeaderComponent={
          <View>
            <FlatList horizontal data={[{ id: '', nick: 'All groups' } as Team, ...groups]} keyExtractor={(g) => g.id || 'all'}
              contentContainerStyle={{ gap: 8, padding: 16 }} showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => <Chip label={item.id ? `${item.nick} fans` : item.nick} on={group === item.id} onPress={() => setGroup(item.id)} />} />
            {target && (
              <View style={[s.compose, { backgroundColor: t.card }]}>
                <TextInput value={text} onChangeText={setText} placeholder={`Say something to ${getTeam(target)?.nick} fans`} placeholderTextColor={t.muted}
                  multiline maxLength={500} style={[s.input, { color: t.ink, borderColor: t.line, backgroundColor: t.bg }]} />
                <View style={{ alignItems: 'flex-end', marginTop: 8 }}><Button label="Post" onPress={submit} /></View>
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const team = getTeam(item.groupId);
          return (
            <View style={[s.post, { borderColor: t.line }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {team && <TeamBadge team={team} size={26} />}
                <Text style={{ color: t.ink, fontWeight: '700' }}>{item.author}</Text>
                <Text style={{ color: t.muted, fontSize: 13 }}>in {team?.nick} fans · {timeAgo(item.createdAt)}</Text>
              </View>
              <Text style={{ color: t.ink, fontSize: 16, marginVertical: 6 }}>{item.body}</Text>
              <View style={{ flexDirection: 'row', gap: 18 }}>
                <Pressable onPress={() => vote(item.id)} accessibilityRole="button" style={{ minHeight: 32, justifyContent: 'center' }}>
                  <Text style={{ color: voted[item.id] ? t.primary : t.muted, fontWeight: '700' }}>▲ {item.upvotes + (voted[item.id] ? 1 : 0)}</Text>
                </Pressable>
                <Text style={{ color: t.muted, fontWeight: '600', alignSelf: 'center' }}>{item.replies} replies</Text>
              </View>
            </View>
          );
        }}
        ListFooterComponent={!supabase ? <SampleNote text="Sample posts. Your own posts stay on this device until the backend is connected." /> : undefined}
      />
    </View>
  );
}

const s = StyleSheet.create({
  compose: { marginHorizontal: 16, marginBottom: 8, borderRadius: 14, padding: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 16, minHeight: 64, textAlignVertical: 'top' },
  post: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
});
