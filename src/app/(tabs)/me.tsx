import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, EmptyState, LeagueBadge, TeamBadge } from '@/components/ui';
import { getLeague, getTeam, isLeagueFav } from '@/data/leagues';
import { useTheme } from '@/lib/theme';
import { usePrefs } from '@/state/prefs';

export default function Me() {
  const t = useTheme();
  const { favorites, alerts, toggleAlert, toggleFavorite, displayName, setDisplayName } = usePrefs();

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Button label="Edit teams" onPress={() => router.push('/pick-teams')} />
      </View>
      {favorites.length === 0 && <EmptyState title="No teams yet" />}
      {favorites.map((id) => {
        const league = isLeagueFav(id) ? getLeague(id.slice(3)) : undefined;
        const team = league ? undefined : getTeam(id);
        if (!league && !team) return null;
        return (
          <View key={id} style={[s.row, { borderColor: t.line }]}>
            {team ? <TeamBadge team={team} /> : <LeagueBadge name={league!.name} />}
            <Pressable style={{ flex: 1 }} disabled={!team} onPress={() => team && router.push({ pathname: '/team/[id]', params: { id: team.id } })}>
              <Text style={{ color: t.ink, fontWeight: '700' }}>{team ? team.name : `${league!.name} (all)`}</Text>
              <Text style={{ color: t.muted, fontSize: 13 }}>{team ? getLeague(team.leagueId)?.name : league!.sport}</Text>
            </Pressable>
            <Pressable onPress={() => toggleAlert(id)} accessibilityLabel="Game alerts" accessibilityState={{ checked: !!alerts[id] }} style={s.icon}>
              <Ionicons name={alerts[id] ? 'notifications' : 'notifications-outline'} size={22} color={alerts[id] ? t.primary : t.muted} />
            </Pressable>
            <Pressable onPress={() => toggleFavorite(id)} accessibilityLabel="Remove" style={s.icon}>
              <Ionicons name="close" size={22} color={t.muted} />
            </Pressable>
          </View>
        );
      })}
      <Text style={{ color: t.muted, marginTop: 20, marginBottom: 6 }}>Display name in community</Text>
      <TextInput value={displayName} onChangeText={setDisplayName} maxLength={24} placeholder="e.g. gridiron_gal" placeholderTextColor={t.muted}
        style={{ borderWidth: 1, borderColor: t.line, borderRadius: 10, padding: 12, fontSize: 16, color: t.ink }} />
      <Text style={{ color: t.muted, fontSize: 13, marginTop: 16 }}>
        The bell turns on game start, scoring and final alerts for that team. Push delivery needs the notification service described in the README.
      </Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
