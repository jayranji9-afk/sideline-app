import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, View} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, FilterBar, TeamBadge, DISPLAY } from '@/components/ui';
import { getLeague, getTeam } from '@/data/leagues';
import { provider, usingSampleData } from '@/data/provider';
import type { Clip } from '@/data/types';
import { compact, useAsync } from '@/lib/useAsync';
import { usePrefs, useTeamFilter } from '@/state/prefs';

export default function Watch() {
  const insets = useSafeAreaInsets();
  const filter = useTeamFilter();
  const { data } = useAsync(() => provider.getClips(filter), filter?.join(',') ?? 'all');
  const clips = (data ?? []).slice(0, 60);
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState<string | null>(null);

  const onViewable = useCallback(({ viewableItems }: { viewableItems: { item: Clip; isViewable: boolean }[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.item) setActive(first.item.id);
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: '#05070A' }}>
      <FilterBar />
      {filter && filter.length === 0 ? (
        <EmptyState title="No clips yet" />
      ) : (
        <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
          {height > 0 && (
            <FlatList
              data={clips}
              keyExtractor={(c) => c.id}
              pagingEnabled
              snapToInterval={height}
              decelerationRate="fast"
              showsVerticalScrollIndicator={false}
              getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
              onViewableItemsChanged={onViewable}
              viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
              windowSize={3}
              renderItem={({ item }) => <ClipPanel clip={item} height={height} active={item.id === active} />}
            />
          )}
        </View>
      )}
    </View>
  );
}

function ClipPanel({ clip, height, active }: { clip: Clip; height: number; active: boolean }) {
  const team = getTeam(clip.teamId)!;
  const liked = usePrefs((p) => !!p.liked[clip.id]);
  const toggleLike = usePrefs((p) => p.toggleLike);
  const [paused, setPaused] = useState(false);
  const share = useCallback(() => {
    void Share.share({ message: `${clip.title} on Sideline` });
  }, [clip.title]);

  return (
    <Pressable onPress={() => setPaused((p) => !p)} style={{ height, overflow: 'hidden' }}>
      {clip.videoUrl ? (
        <ClipVideo url={clip.videoUrl} playing={active && !paused} />
      ) : (
        <LinearGradient colors={[team.primary, team.secondary, '#05070A']} locations={[0, 0.62, 1]} style={StyleSheet.absoluteFill}>
          <Text style={s.watermark}>{team.abbr}</Text>
        </LinearGradient>
      )}
      {usingSampleData && <Text style={s.label}>Sample clip · 0:{String(clip.durationSec).padStart(2, '0')}</Text>}
      {paused && (
        <View style={s.play}><Ionicons name="play" size={36} color="#fff" /></View>
      )}

      <View style={s.actions}>
        <Action icon={liked ? 'heart' : 'heart-outline'} color={liked ? '#FF3B2F' : '#fff'} label={compact(clip.likes + (liked ? 1 : 0))} onPress={() => toggleLike(clip.id)} />
        <Action icon="chatbubble-outline" label={compact(clip.comments)} onPress={() => router.push({ pathname: '/community', params: { group: team.id } })} />
        <Action icon="arrow-redo-outline" label="Share" onPress={share} />
      </View>

      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.75)']} style={s.overlay}>
        <Pressable onPress={() => router.push({ pathname: '/team/[id]', params: { id: team.id } })} style={s.tag}>
          <TeamBadge team={team} size={22} />
          <Text style={{ color: '#fff', fontWeight: '700' }}>{team.nick} · {getLeague(team.leagueId)?.name}</Text>
        </Pressable>
        <Text style={{ color: '#fff', fontSize: 26, ...DISPLAY }}>{clip.title}</Text>
      </LinearGradient>
    </Pressable>
  );
}

function ClipVideo({ url, playing }: { url: string; playing: boolean }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
  });
  useEffect(() => {
    if (playing) player.play();
    else player.pause();
  }, [playing, player]);
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

function Action({ icon, label, onPress, color = '#fff' }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ alignItems: 'center', minWidth: 48 }}>
      <Ionicons name={icon} size={30} color={color} />
      <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  watermark: { position: 'absolute', alignSelf: 'center', top: '22%', fontSize: 200, fontWeight: '900', color: 'rgba(255,255,255,0.16)' },
  label: { position: 'absolute', top: 12, left: 12, color: '#fff', fontSize: 12, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  play: { position: 'absolute', alignSelf: 'center', top: '42%', width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  actions: { position: 'absolute', right: 10, bottom: 28, gap: 16, zIndex: 2 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 60, paddingBottom: 22, paddingLeft: 16, paddingRight: 80 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 999, paddingVertical: 3, paddingLeft: 3, paddingRight: 10, marginBottom: 8 },
});
