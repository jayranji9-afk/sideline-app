import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useTheme } from '@/lib/theme';
import { usePrefs } from '@/state/prefs';

export default function RootLayout() {
  const t = useTheme();

  // First launch: open the team picker once saved preferences have loaded.
  useEffect(() => {
    const check = () => {
      if (usePrefs.getState().needsOnboarding) router.push('/pick-teams');
    };
    if (usePrefs.persist.hasHydrated()) check();
    return usePrefs.persist.onFinishHydration(check);
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerTintColor: t.primary, headerStyle: { backgroundColor: t.bg }, headerTitleStyle: { color: t.ink }, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pick-teams" options={{ presentation: 'modal', title: 'Pick your teams' }} />
        <Stack.Screen name="team/[id]" options={{ title: '' }} />
      </Stack>
    </>
  );
}
