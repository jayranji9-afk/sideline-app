import { useColorScheme } from 'react-native';

const light = {
  bg: '#FFFFFF',
  card: '#F1F3F7',
  ink: '#0D1015',
  muted: '#5B6472',
  line: '#E1E5EC',
  primary: '#2347FF',
  onPrimary: '#FFFFFF',
  live: '#FF3B2F',
};

const dark: typeof light = {
  bg: '#0D1015',
  card: '#171B23',
  ink: '#F2F4F8',
  muted: '#9AA3B2',
  line: '#262C37',
  primary: '#7088FF',
  onPrimary: '#0D1015',
  live: '#FF5A4F',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
