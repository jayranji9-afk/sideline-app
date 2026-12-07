# Sideline

A multi-sport fan app: fans pick favorite teams from any sport, and every screen follows them.

- **Home:** scores (live first), top stories and what's up next.
- **Watch:** a full-screen vertical video feed.
- **Community:** a fan group for every team, with posts and upvotes.
- **Ask AI:** a sports assistant that knows the fan's teams.
- **My teams:** favorites, per-team game alerts and a display name.

It runs on iPhone, Android and the web from one codebase (Expo + React Native + TypeScript).
It's built as a white-label platform: a league or media company plugs in its own data and video.

## What works today, and what's sample

| Part | Status |
|---|---|
| Team picker for the NFL, College, NBA, WNBA, MLB, NHL, MLS, Premier League and F1, plus 12 follow-only sports | Works |
| Filter by favorites everywhere, the "My teams / All sports" toggle and single-team focus | Works |
| Scores, stories and clips | **Sample data** until a feed is connected (step 4) |
| Vertical video playback | Works for any clip with a `videoUrl`. Sample clips show a branded placeholder. |
| Community posts and votes | On-device only until Supabase is connected (step 3), then shared between all fans |
| Ask AI | Turns on once Supabase and the Anthropic key are set (step 3) |
| Alerts | Saved per team. Push delivery is on the roadmap. |
| Team colours | Generated placeholders. Use official colours and logos only with the rights holder's permission. |

## 1. Run it locally

```bash
npm install
npx expo start         # press w for web, or scan the QR code with Expo Go on your phone
npm run typecheck
```

## 2. Accounts you'll need (all have free tiers)

| Service | What it's for | Cost to start |
|---|---|---|
| [Expo](https://expo.dev) | Builds and app store submission | Free tier |
| [Supabase](https://supabase.com) | Database, fan sign-in and the AI function | Free tier |
| [Anthropic Console](https://console.anthropic.com) | The sports AI | Pay per use |
| [Mux](https://mux.com) (or similar) | Video hosting | Free delivery minutes, then usage-based |
| Apple Developer / Google Play | Publishing the apps | $99 a year / $25 once |

## 3. Connect the backend (Supabase)

```bash
npm i -g supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push                                   # creates the tables in supabase/migrations
supabase secrets set ANTHROPIC_API_KEY=<your key>  # never put this key in the app
supabase functions deploy ask-ai
```

In the Supabase dashboard, turn on **Anonymous sign-ins** (Authentication > Providers).
Then copy `.env.example` to `.env.local` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

The AI function uses Claude Opus 5.5 by default, at low effort, to keep chat fast and cheap.
Set `ANTHROPIC_MODEL` as a secret to change it.

## 4. Plug in real data

The app reads all sports data through one interface, `SportsDataProvider`, in `src/data/types.ts`.

- **No feed:** sample data, generated in `src/data/sample.ts`.
- **A real feed:** set `EXPO_PUBLIC_FEED_URL` to a small backend you run. It calls the vendor or the partner league's feed, maps it to the app's `Game`, `Story` and `Clip` types, and serves `GET /games`, `/stories` and `/clips?teams=a,b`. Vendor keys stay on that server.

Options: a pilot partner's own feed (best), SportsDataIO, Sportradar, or another licensed provider.
For video, upload clips to Mux and put each clip's playback URL into the `clips` table.

## 5. Ship to the app stores

```bash
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform ios
npx eas-cli@latest submit --platform android
```

Change `ios.bundleIdentifier` and `android.package` in `app.json` to the brand's own before the first build.

## Project layout

```
src/app/            screens (Expo Router): tabs, team picker, team page
src/components/     shared UI: badges, game cards, the favorites filter bar
src/data/           team catalog, data types, sample data, feed provider
src/lib/            Supabase client, community and AI calls, theme
src/state/prefs.ts  favorites, filters, alerts (saved on the device)
supabase/           database schema and the ask-ai Edge Function
```

## Roadmap to a sellable pilot

1. Push alerts: add `expo-notifications`, save each fan's push token to `profiles`, and send alerts from a scheduled function when a game starts, someone scores, or a game ends.
2. Real sign-in (Apple, Google, email), linked to the anonymous account.
3. Moderation: report button, auto-hide after reports, and an admin view.
4. A partner admin dashboard: branding, uploading clips, pinning stories.
5. White-label theming: brand colours, logo and app name from one config file per customer.
6. Analytics: daily users, video views and community activity, to show partners the results.
