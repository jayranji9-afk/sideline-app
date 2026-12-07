import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { EmptyState, FilterBar, GameCard, SampleNote, SectionHeader, TeamBadge, DISPLAY } from '@/components/ui';
import { getLeague, getTeam } from '@/data/leagues';
import { provider, usingSampleData } from '@/data/provider';
import { useTheme } from '@/lib/theme';
import { timeAgo, useAsync } from '@/lib/useAsync';
import { useTeamFilter } from '@/state/prefs';

const ORDER = { live: 0, final: 1, scheduled: 2 } as const;

export default function Home() {
  const t = useTheme();
  const filter = useTeamFilter();
  const { data, loading, reload } = useAsync(async () => {
    const [games, stories] = await Promise.all([provider.getGames(filter), provider.getStories(filter)]);
    return { games: [...games].sort((a, b) => ORDER[a.status] - ORDER[b.status]), stories: stories.slice(0, 15) };
  }, filter?.join(',') ?? 'all');

  const games = data?.games ?? [];
  const stories = data?.stories ?? [];
  const upcoming = games.filter((g) => g.status === 'scheduled').slice(0, 6);
  const hero = stories[0];
  const heroTeam = hero ? getTeam(hero.teamIds[0]) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <FilterBar />
      {filter && filter.length === 0 ? (
        <EmptyState title="No teams yet" />
      ) : (
        <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}>
          <View style={{ padding: 16, paddingBottom: 8 }}>
            <SectionHeader title="Scores" right={<Text style={{ color: t.muted, fontSize: 13 }}>{games.filter((g) => g.status === 'live').length} live</Text>} />
          </View>
          <FlatList horizontal data={games} keyExtractor={(g) => g.id} renderItem={({ item }) => <GameCard game={item} />}
            contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }} showsHorizontalScrollIndicator={false}
            ListEmptyComponent={<Text style={{ color: t.muted }}>No games for this pick right now.</Text>} />

          <View style={{ padding: 16 }}>
            {hero && heroTeam && (
              <Pressable onPress={() => router.push({ pathname: '/team/[id]', params: { id: heroTeam.id } })}>
                <LinearGradient colors={[heroTeam.primary, heroTeam.secondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={{ borderRadius: 16, padding: 18, minHeight: 200, justifyContent: 'flex-end', overflow: 'hidden' }}>
                  <Text style={{ position: 'absolute', right: -6, top: -20, fontSize: 140, fontWeight: '900', color: 'rgba(255,255,255,0.18)' }}>{heroTeam.abbr}</Text>
                  <Text style={{ color: '#fff', fontSize: 28, ...DISPLAY }}>{hero.title}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.9)', marginTop: 6 }}>{getLeague(hero.leagueId)?.name} · {timeAgo(hero.publishedAt)}</Text>
                </LinearGradient>
              </Pressable>
            )}

            <View style={{ marginTop: 20 }}><SectionHeader title="Top stories" /></View>
            {stories.slice(1).map((s) => {
              const team = getTeam(s.teamIds[0]);
              return (
                <Pressable key={s.id} onPress={() => team && router.push({ pathname: '/team/[id]', params: { id: team.id } })}
                  style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: t.line }}>
                  {team && <TeamBadge team={team} size={44} />}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.ink, fontWeight: '600', fontSize: 16 }}>{s.title}</Text>
                    <Text style={{ color: t.muted, fontSize: 13 }}>{getLeague(s.leagueId)?.name} · {timeAgo(s.publishedAt)}</Text>
                  </View>
                </Pressable>
              );
            })}

            {upcoming.length > 0 && (
              <View style={{ marginTop: 22 }}>
                <SectionHeader title="Up next" />
                {upcoming.map((g) => {
                  const home = getTeam(g.homeId)!, away = getTeam(g.awayId)!;
                  return (
                    <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
                      <TeamBadge team={away} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: t.ink }}>{away.nick} at {home.nick}</Text>
                        <Text style={{ color: t.muted, fontSize: 13 }}>{getLeague(g.leagueId)?.name}</Text>
                      </View>
                      <Text style={{ color: t.muted, fontWeight: '700' }}>{g.detail}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
          {usingSampleData && <SampleNote />}
        </ScrollView>
      )}
    </View>
  );
}
