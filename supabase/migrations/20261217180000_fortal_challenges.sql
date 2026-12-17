create table if not exists public.fortal_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null,
  duration_days integer not null check (duration_days in (7,15,30)),
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.fortal_challenge_participants (
  challenge_id uuid not null references public.fortal_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

create table if not exists public.fortal_challenge_checkins (
  challenge_id uuid not null references public.fortal_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null,
  created_at timestamptz not null default now(),
  primary key (challenge_id, user_id, checkin_date)
);

alter table public.fortal_challenges enable row level security;
alter table public.fortal_challenge_participants enable row level security;
alter table public.fortal_challenge_checkins enable row level security;

create policy "active challenges readable by authenticated users"
  on public.fortal_challenges for select to authenticated
  using (active = true);

create policy "challenge participants readable by authenticated users"
  on public.fortal_challenge_participants for select to authenticated
  using (true);

create policy "users join challenges"
  on public.fortal_challenge_participants for insert to authenticated
  with check (auth.uid() = user_id);

create policy "users leave challenges"
  on public.fortal_challenge_participants for delete to authenticated
  using (auth.uid() = user_id);

create policy "challenge checkins readable by authenticated users"
  on public.fortal_challenge_checkins for select to authenticated
  using (true);

create policy "users create own challenge checkins"
  on public.fortal_challenge_checkins for insert to authenticated
  with check (auth.uid() = user_id);

insert into public.fortal_challenges (title, description, category, duration_days)
values
  ('Move 7', 'Registre uma atividade segura por 7 dias e mantenha o ritmo.', 'Condicionamento', 7),
  ('Consistência 15', 'Construa uma rotina sustentável durante 15 dias.', 'Bem-estar', 15),
  ('Fortal 30', 'Complete check-ins por 30 dias e celebre sua evolução.', 'Musculação', 30)
on conflict do nothing;

create table if not exists public.fortal_communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  visibility text not null default 'public' check (visibility in ('public','private')),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.fortal_community_members (
  community_id uuid not null references public.fortal_communities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table if not exists public.fortal_community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.fortal_communities(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.fortal_communities enable row level security;
alter table public.fortal_community_members enable row level security;
alter table public.fortal_community_posts enable row level security;

create policy "communities readable by authenticated users"
  on public.fortal_communities for select to authenticated
  using (true);

create policy "users create communities"
  on public.fortal_communities for insert to authenticated
  with check (auth.uid() = owner_id);

create policy "community memberships readable by authenticated users"
  on public.fortal_community_members for select to authenticated
  using (true);

create policy "users join communities"
  on public.fortal_community_members for insert to authenticated
  with check (auth.uid() = user_id);

create policy "users leave communities"
  on public.fortal_community_members for delete to authenticated
  using (auth.uid() = user_id);

create policy "public community posts readable"
  on public.fortal_community_posts for select to authenticated
  using (
    exists (
      select 1 from public.fortal_communities c
      where c.id = community_id and c.visibility = 'public'
    )
    or exists (
      select 1 from public.fortal_community_members m
      where m.community_id = community_id and m.user_id = auth.uid()
    )
  );

create policy "members publish community posts"
  on public.fortal_community_posts for insert to authenticated
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.fortal_community_members m
      where m.community_id = community_id and m.user_id = auth.uid()
    )
  );
