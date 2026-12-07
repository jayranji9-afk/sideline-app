import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { useTheme } from '@/lib/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: Icon }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline' },
  { name: 'watch', title: 'Watch', icon: 'play-circle-outline' },
  { name: 'community', title: 'Community', icon: 'people-outline' },
  { name: 'ai', title: 'Ask AI', icon: 'sparkles-outline' },
  { name: 'me', title: 'My teams', icon: 'person-outline' },
];

export default function TabLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line },
        headerStyle: { backgroundColor: t.bg },
        headerTitleStyle: { color: t.ink, fontWeight: '800', fontSize: 24 },
        headerShadowVisible: false,
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            headerTitle: tab.name === 'index' ? 'Sideline' : tab.title,
            headerShown: tab.name !== 'watch',
            tabBarIcon: ({ color, size }) => <Ionicons name={tab.icon} size={size} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
