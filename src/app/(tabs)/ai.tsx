import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Chip } from '@/components/ui';
import { getTeam } from '@/data/leagues';
import { provider, usingSampleData } from '@/data/provider';
import { askAI, buildContext, type ChatTurn } from '@/lib/ai';
import { useTheme } from '@/lib/theme';
import { expandFavorites, usePrefs } from '@/state/prefs';

export default function AskAI() {
  const t = useTheme();
  const favorites = usePrefs((p) => p.favorites);
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList<ChatTurn>>(null);

  const firstTeam = favorites.map((f) => getTeam(f)).find(Boolean);
  const suggestions = [
    firstTeam ? `Preview the next ${firstTeam.nick} game` : 'What games are on tonight?',
    'Which of my teams is playing best?',
    'Explain the offside rule simply',
    'Give me a fantasy start/sit tip',
  ];

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const history: ChatTurn[] = [...chat, { role: 'user', content: question }];
    setChat(history);
    setInput('');
    setBusy(true);
    try {
      const games = await provider.getGames(expandFavorites(favorites));
      const reply = await askAI(history, buildContext(favorites, games, usingSampleData));
      setChat([...history, { role: 'assistant', content: reply }]);
    } catch {
      setChat([...history, { role: 'assistant', content: 'Something went wrong reaching the assistant. Try again in a moment.' }]);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => list.current?.scrollToEnd({ animated: true }));
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        ref={list}
        data={busy ? [...chat, { role: 'assistant', content: 'Thinking…' } as ChatTurn] : chat}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListHeaderComponent={
          <Text style={[s.bubble, s.bot, { backgroundColor: t.card, color: t.ink }]}>
            I follow {favorites.length} of your teams. Ask me about a matchup, a rule, or who to start this week.
          </Text>
        }
        renderItem={({ item }) => (
          <Text style={[s.bubble, item.role === 'user' ? [s.me, { backgroundColor: t.primary, color: t.onPrimary }] : [s.bot, { backgroundColor: t.card, color: t.ink }]]}>
            {item.content}
          </Text>
        )}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8 }} style={{ flexGrow: 0 }}>
        {suggestions.map((q) => <Chip key={q} label={q} onPress={() => ask(q)} />)}
      </ScrollView>
      <View style={[s.bar, { borderColor: t.line }]}>
        <TextInput value={input} onChangeText={setInput} onSubmitEditing={() => ask(input)} returnKeyType="send"
          placeholder="Ask about any team or sport" placeholderTextColor={t.muted}
          style={[s.input, { backgroundColor: t.card, color: t.ink, borderColor: t.line }]} />
        <Button label="Ask" onPress={() => ask(input)} />
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  bubble: { maxWidth: '86%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, fontSize: 16, overflow: 'hidden' },
  me: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bot: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  bar: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, fontSize: 16, minHeight: 44 },
});
