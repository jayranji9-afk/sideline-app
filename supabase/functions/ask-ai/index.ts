// Supabase Edge Function: the sports AI behind the "Ask AI" tab.
// Deploy: supabase functions deploy ask-ai
// Secret: supabase secrets set ANTHROPIC_API_KEY=...   (optional: ANTHROPIC_MODEL)
import Anthropic from 'npm:@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
const MODEL = Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-opus-5-5';

const SYSTEM = `You are Sideline AI, the assistant inside a multi-sport fan app.
Be friendly, concrete and brief: under 120 words unless the fan asks for more.
You help with game previews, rules explained simply, stats talk and fantasy advice.
The app sends you the fan's favorite teams and the games it is showing them. Use that data for scores and schedules.
If the app says its data is sample data, say "in the app's sample data" when you quote a score or time.
For anything you cannot confirm from that data or your own knowledge, say so rather than guessing.
Never encourage harassment of players, officials or other fans.`;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Body {
  messages: { role: 'user' | 'assistant'; content: string }[];
  context?: { favorites?: string[]; games?: string[]; sampleData?: boolean };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { messages, context } = (await req.json()) as Body;
    const turns = (messages ?? []).slice(-12).map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) }));
    if (!turns.length || turns[0].role !== 'user') return json({ error: 'messages must start with a user turn' }, 400);

    const appData = [
      `Favorite teams: ${(context?.favorites ?? []).join(', ') || 'none yet'}.`,
      `Games in the app${context?.sampleData ? ' (SAMPLE DATA, not real results)' : ''}:`,
      ...(context?.games ?? []).slice(0, 25).map((g) => `- ${g}`),
    ].join('\n');

    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [
        // App data rides along with the first question so the stable system prompt stays cacheable.
        { role: 'user', content: `${appData}\n\n${turns[0].content}` },
        ...turns.slice(1),
      ],
    });

    if (response.stop_reason === 'refusal') return json({ reply: "I can't help with that one. Ask me about a game, a rule or your teams." });
    const reply = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
    return json({ reply: reply || 'Sorry, I could not answer that one.' });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ reply: 'Lots of questions right now. Try again in a minute.' }, 200);
    if (e instanceof Anthropic.APIError) return json({ error: `AI service error ${e.status}` }, 502);
    return json({ error: 'Bad request' }, 400);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
