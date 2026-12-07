import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Chip, LeagueBadge, TeamBadge, DISPLAY } from '@/components/ui';
import { LEAGUES, leagueFavId, SPORT_FILTERS } from '@/data/leagues';
import type { League, Team } from '@/data/types';
import { useTheme } from '@/lib/theme';
import { usePrefs } from '@/state/prefs';

type Row = { key: string; team?: Team; league?: League };

export default function PickTeams() {
  const t = useTheme();
  const { favorites, toggleFavorite, finishOnboarding } = usePrefs();
  const [sport, setSport] = useState('All');
  const [q, setQ] = useState('');

  const sections = useMemo(() => {
    const query = q.trim().toLowerCase();
    return LEAGUES.filter((l) => sport === 'All' || l.sport === sport)
      .map((l) => {
        const leagueMatch = !query || l.name.toLowerCase().includes(query) || l.sport.toLowerCase().includes(query);
        const rows = l.hasTeams
          ? l.teams.filter((team) => leagueMatch || team.name.toLowerCase().includes(query)).map((team): Row => ({ key: team.id, team }))
          : leagueMatch ? [{ key: leagueFavId(l.id), league: l } as Row] : [];
        return { league: l, data: rows };
      })
      .filter((s) => s.data.length > 0);
  }, [sport, q]);

  const done = () => {
    finishOnboarding();
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack.Screen options={{ title: `Pick your teams (${favorites.length})`, headerRight: () => <Button label="Done" onPress={done} /> }} />
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TextInput value={q} onChangeText={setQ} placeholder="Search any team, school or sport" placeholderTextColor={t.muted}
          style={[s.search, { backgroundColor: t.card, color: t.ink, borderColor: t.line }]} autoCorrect={false} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, padding: 16 }}>
        {SPORT_FILTERS.map((name) => <Chip key={name} label={name} on={sport === name} onPress={() => setSport(name)} />)}
      </ScrollView>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.key}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        ListEmptyComponent={<Text style={{ color: t.muted }}>No match. Try a city, nickname or sport.</Text>}
        renderSectionHeader={({ section }) => (
          <View style={s.lh}>
            <Text style={{ color: t.ink, fontSize: 22, ...DISPLAY }}>{section.league.name}</Text>
            {section.league.hasTeams && (
              <Pressable onPress={() => toggleFavorite(leagueFavId(section.league.id))} style={{ minHeight: 36, justifyContent: 'center' }}>
                <Text style={{ color: t.primary, fontWeight: '700' }}>
                  {favorites.includes(leagueFavId(section.league.id)) ? 'Following all ✓' : `Follow all ${section.league.name}`}
                </Text>
              </Pressable>
            )}
          </View>
        )}
        renderItem={({ item }) => {
          const on = favorites.includes(item.key);
          return (
            <Pressable onPress={() => toggleFavorite(item.key)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[s.row, { borderColor: t.line }]}>
              {item.team ? <TeamBadge team={item.team} /> : <LeagueBadge name={item.league?.name ?? ''} />}
              <Text style={{ flex: 1, color: t.ink, fontSize: 16 }}>{item.team?.name ?? item.league?.name}</Text>
              <Ionicons name={on ? 'star' : 'star-outline'} size={24} color={on ? t.primary : t.muted} />
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 46, fontSize: 16 },
  lh: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderBottomWidth: 1 },
});
