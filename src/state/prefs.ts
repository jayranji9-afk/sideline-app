import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useMemo } from 'react';

import { getLeague, getTeam, isLeagueFav } from '@/data/leagues';

export type Scope = 'mine' | 'all';

interface Prefs {
  favorites: string[];
  /** True until the fan has finished the team picker once. */
  needsOnboarding: boolean;
  scope: Scope;
  /** A single favorite team the fan tapped in the rail, narrowing every tab. */
  focusTeam: string | null;
  alerts: Record<string, boolean>;
  liked: Record<string, boolean>;
  displayName: string;
  toggleFavorite: (id: string) => void;
  finishOnboarding: () => void;
  setScope: (s: Scope) => void;
  setFocusTeam: (id: string | null) => void;
  toggleAlert: (id: string) => void;
  toggleLike: (id: string) => void;
  setDisplayName: (name: string) => void;
}

export const usePrefs = create<Prefs>()(
  persist(
    (set, get) => ({
      favorites: [],
      needsOnboarding: true,
      scope: 'mine',
      focusTeam: null,
      alerts: {},
      liked: {},
      displayName: '',
      toggleFavorite: (id) => {
        const favs = get().favorites;
        const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
        set({ favorites: next, focusTeam: next.includes(get().focusTeam ?? '') ? get().focusTeam : null });
      },
      finishOnboarding: () => set({ needsOnboarding: false }),
      setScope: (scope) => set({ scope, focusTeam: null }),
      setFocusTeam: (focusTeam) => set({ focusTeam }),
      toggleAlert: (id) => set({ alerts: { ...get().alerts, [id]: !get().alerts[id] } }),
      toggleLike: (id) => set({ liked: { ...get().liked, [id]: !get().liked[id] } }),
      setDisplayName: (displayName) => set({ displayName: displayName.slice(0, 24) }),
    }),
    { name: 'sideline-prefs', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/**
 * The team ids every tab filters by, or undefined for "everything".
 * Following a whole league ("lg:nfl") includes all of that league's teams.
 */
export function useTeamFilter(): string[] | undefined {
  const favorites = usePrefs((p) => p.favorites);
  const scope = usePrefs((p) => p.scope);
  const focusTeam = usePrefs((p) => p.focusTeam);
  return useMemo(() => {
    if (focusTeam) return [focusTeam];
    if (scope === 'all') return undefined;
    return expandFavorites(favorites);
  }, [favorites, scope, focusTeam]);
}

export function expandFavorites(favorites: string[]): string[] {
  const ids = new Set<string>();
  for (const f of favorites) {
    if (isLeagueFav(f)) for (const t of getLeague(f.slice(3))?.teams ?? []) ids.add(t.id);
    else if (getTeam(f)) ids.add(f);
  }
  return [...ids];
}
