import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getLeague, getTeam } from '@/data/leagues';
import type { Game, Team } from '@/data/types';
import { usePrefs } from '@/state/prefs';
import { useTheme } from '@/lib/theme';

export const DISPLAY = { fontWeight: '800' as const, letterSpacing: -0.5 };

export function TeamBadge({ team, size = 32 }: { team: Team; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: team.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.34 }}>{team.abbr}</Text>
    </View>
  );
}

export function LeagueBadge({ name, size = 32 }: { name: string; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: size * 0.3 }}>{name.slice(0, 3).toUpperCase()}</Text>
    </View>
  );
}

export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.sh}>
      <Text style={[styles.h2, { color: t.ink }]}>{title}</Text>
      {right}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={[styles.chip, { backgroundColor: on ? t.primary : t.card }]}>
      <Text style={{ color: on ? t.onPrimary : t.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, ghost }: { label: string; onPress: () => void; ghost?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.btn, { backgroundColor: ghost ? t.card : t.primary, opacity: pressed ? 0.8 : 1 }]}>
      <Text style={{ color: ghost ? t.ink : t.onPrimary, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function SampleNote({ text = 'Sample data. Real scores, clips and stories connect at rollout.' }: { text?: string }) {
  const t = useTheme();
  return <Text style={{ color: t.muted, fontSize: 13, padding: 16 }}>{text}</Text>;
}

export function EmptyState({ title }: { title: string }) {
  const t = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: t.card }]}>
      <Text style={[styles.h2, { color: t.ink, textAlign: 'center' }]}>{title}</Text>
      <Text style={{ color: t.muted, textAlign: 'center', marginVertical: 8 }}>Follow teams from any sport and every tab filters to them.</Text>
      <Button label="Pick teams" onPress={() => router.push('/pick-teams')} />
    </View>
  );
}

/** Header controls shared by Home, Watch and Community: "My teams / All sports" and the favorites rail. */
export function FilterBar() {
  const t = useTheme();
  const { favorites, scope, focusTeam, setScope, setFocusTeam } = usePrefs();
  const teams = favorites.map((f) => getTeam(f)).filter((x): x is Team => !!x);
  return (
    <View style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line, backgroundColor: t.bg }}>
      <View style={[styles.seg, { backgroundColor: t.card }]}>
        {(['mine', 'all'] as const).map((s) => (
          <Pressable key={s} onPress={() => setScope(s)} accessibilityRole="button" accessibilityState={{ selected: scope === s }}
            style={[styles.segBtn, scope === s && { backgroundColor: t.ink }]}>
            <Text style={{ color: scope === s ? t.bg : t.muted, fontWeight: '700' }}>{s === 'mine' ? 'My teams' : 'All sports'}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        <RailItem label={scope === 'all' ? 'Everything' : 'My teams'} on={!focusTeam} onPress={() => setFocusTeam(null)}>
          <View style={[styles.allBadge, { backgroundColor: t.ink }]}><Text style={{ color: t.bg, fontWeight: '800' }}>ALL</Text></View>
        </RailItem>
        {teams.map((team) => (
          <RailItem key={team.id} label={team.nick} on={focusTeam === team.id} onPress={() => setFocusTeam(team.id)}>
            <TeamBadge team={team} size={46} />
          </RailItem>
        ))}
        <RailItem label="Add team" onPress={() => router.push('/pick-teams')}>
          <View style={[styles.allBadge, { borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.primary }]}>
            <Ionicons name="add" size={26} color={t.primary} />
          </View>
        </RailItem>
      </ScrollView>
    </View>
  );
}

function RailItem({ label, on, onPress, children }: { label: string; on?: boolean; onPress: () => void; children: ReactNode }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.railItem}>
      <View style={[styles.ring, { borderColor: on ? t.primary : 'transparent' }]}>{children}</View>
      <Text numberOfLines={1} style={{ fontSize: 12, color: on ? t.ink : t.muted, fontWeight: on ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

export function GameCard({ game, width = 200 }: { game: Game; width?: number }) {
  const t = useTheme();
  const favorites = usePrefs((p) => p.favorites);
  const home = getTeam(game.homeId)!, away = getTeam(game.awayId)!;
  const final = game.status === 'final';
  const winner = final && game.homeScore !== game.awayScore ? ((game.homeScore ?? 0) > (game.awayScore ?? 0) ? home.id : away.id) : null;
  const row = (team: Team, score?: number) => (
    <View style={styles.tr} key={team.id}>
      <TeamBadge team={team} size={26} />
      <Text numberOfLines={1} style={{ flex: 1, color: t.ink, fontWeight: winner === team.id ? '800' : '500' }}>
        {team.nick}{favorites.includes(team.id) ? ' ★' : ''}
      </Text>
      <Text style={{ fontSize: 22, fontWeight: '800', color: winner && winner !== team.id ? t.muted : t.ink, fontVariant: ['tabular-nums'] }}>{score ?? ''}</Text>
    </View>
  );
  const open = favorites.includes(away.id) ? away.id : home.id;
  return (
    <Pressable onPress={() => router.push({ pathname: '/team/[id]', params: { id: open } })} style={[styles.gc, { width, backgroundColor: t.card }]}>
      <View style={styles.gh}>
        <Text style={{ color: t.muted, fontWeight: '600', fontSize: 13 }}>{getLeague(game.leagueId)?.name}</Text>
        <Text style={{ color: game.status === 'live' ? t.live : t.muted, fontWeight: '700', fontSize: 13 }}>
          {game.status === 'live' ? '● ' : ''}{game.detail}
        </Text>
      </View>
      {row(away, game.awayScore)}
      {row(home, game.homeScore)}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  sh: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  h2: { fontSize: 26, ...DISPLAY },
  chip: { paddingHorizontal: 14, minHeight: 36, borderRadius: 999, justifyContent: 'center' },
  btn: { paddingHorizontal: 18, minHeight: 44, borderRadius: 999, justifyContent: 'center', alignItems: 'center' },
  empty: { margin: 16, padding: 24, borderRadius: 16, alignItems: 'center' },
  seg: { flexDirection: 'row', alignSelf: 'flex-end', borderRadius: 999, padding: 3, marginHorizontal: 16, marginTop: 8 },
  segBtn: { paddingHorizontal: 12, minHeight: 34, borderRadius: 999, justifyContent: 'center' },
  rail: { gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  railItem: { width: 60, alignItems: 'center', gap: 3 },
  ring: { borderWidth: 2, borderRadius: 999, padding: 2 },
  allBadge: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  gc: { borderRadius: 14, padding: 12 },
  gh: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  tr: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
});
