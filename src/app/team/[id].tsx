import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Button, GameCard, SectionHeader, DISPLAY } from '@/components/ui';
import { getLeague, getTeam } from '@/data/leagues';
import { provider } from '@/data/provider';
import { useTheme } from '@/lib/theme';
import { timeAgo, useAsync } from '@/lib/useAsync';
import { usePrefs } from '@/state/prefs';

export default function TeamScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const team = getTeam(id);
  const following = usePrefs((p) => p.favorites.includes(id));
  const toggleFavorite = usePrefs((p) => p.toggleFavorite);
  const setFocusTeam = usePrefs((p) => p.setFocusTeam);
  const { data } = useAsync(async () => {
    const [games, stories, clips] = await Promise.all([provider.getGames([id]), provider.getStories([id]), provider.getClips([id])]);
    return { games, stories, clips };
  }, [id]);

  if (!team) return <Text style={{ padding: 16, color: t.ink }}>Team not found.</Text>;
  const league = getLeague(team.leagueId);

  return (
    <ScrollView style={{ backgroundColor: t.bg }}>
      <Stack.Screen options={{ title: team.nick }} />
      <LinearGradient colors={[team.primary, team.secondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, overflow: 'hidden' }}>
        <Text style={{ position: 'absolute', right: -8, bottom: -30, fontSize: 130, fontWeight: '900', color: 'rgba(255,255,255,0.18)' }}>{team.abbr}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.85)' }}>{league?.name} · {league?.sport}</Text>
        <Text style={{ color: '#fff', fontSize: 36, ...DISPLAY, marginBottom: 12 }}>{team.name}</Text>
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label={following ? 'Following ✓' : 'Follow'} onPress={() => toggleFavorite(team.id)} ghost />
        </View>
      </LinearGradient>
      <View style={{ padding: 16 }}>
        <SectionHeader title="Games" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(data?.games ?? []).map((g) => <GameCard key={g.id} game={g} />)}
          {data && data.games.length === 0 && <Text style={{ color: t.muted }}>The season schedule loads from the data feed.</Text>}
        </View>
        <View style={{ marginTop: 18 }}><SectionHeader title="Stories" /></View>
        {(data?.stories ?? []).map((s) => (
          <View key={s.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
            <Text style={{ color: t.ink, fontWeight: '600' }}>{s.title}</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>{timeAgo(s.publishedAt)}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          <Button label={`Watch ${data?.clips.length ?? 0} clips`} onPress={() => { setFocusTeam(team.id); router.navigate('/watch'); }} />
          <Button label="Fan group" ghost onPress={() => router.navigate({ pathname: '/community', params: { group: team.id } })} />
        </View>
      </View>
    </ScrollView>
  );
}
