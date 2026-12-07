-- Sideline: community, favorites and alert preferences.
-- Fan groups are keyed by the app's team ids (for example 'nfl-kansas-city-chiefs').

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 24),
  favorites text[] not null default '{}',
  alerts jsonb not null default '{}'::jsonb,
  expo_push_token text,
  created_at timestamptz not null default now()
);

create table public.posts (
  id bigint generated always as identity primary key,
  group_id text not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_name text not null default 'fan' check (char_length(author_name) <= 24),
  body text not null check (char_length(body) between 1 and 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index posts_group_created on public.posts (group_id, created_at desc);

create table public.replies (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  author_name text not null default 'fan',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.votes (
  post_id bigint not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (post_id, user_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Clips the partner uploads (video hosted on Mux or similar).
create table public.clips (
  id bigint generated always as identity primary key,
  team_id text not null,
  title text not null,
  video_url text not null,
  poster_url text,
  duration_sec int,
  published_at timestamptz not null default now()
);

create view public.posts_with_counts with (security_invoker = true) as
  select p.*,
    (select count(*) from public.votes v where v.post_id = p.id) as upvotes,
    (select count(*) from public.replies r where r.post_id = p.id) as replies
  from public.posts p
  where not p.hidden;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.replies enable row level security;
alter table public.votes enable row level security;
alter table public.reports enable row level security;
alter table public.clips enable row level security;

create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "read posts" on public.posts for select using (not hidden);
create policy "write own posts" on public.posts for insert with check (auth.uid() = user_id);
create policy "delete own posts" on public.posts for delete using (auth.uid() = user_id);

create policy "read replies" on public.replies for select using (true);
create policy "write own replies" on public.replies for insert with check (auth.uid() = user_id);

create policy "read votes" on public.votes for select using (true);
create policy "vote as self" on public.votes for insert with check (auth.uid() = user_id);
create policy "unvote as self" on public.votes for delete using (auth.uid() = user_id);

create policy "report as self" on public.reports for insert with check (auth.uid() = user_id);

create policy "read clips" on public.clips for select using (true);
-- Clips are written by the partner's admin tools with the service role key, which bypasses RLS.
