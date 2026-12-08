create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  cavos_user_id text not null unique,
  role text not null check (role in ('runner', 'cafe')),
  name text not null,
  stellar_address text not null unique,
  created_at timestamptz not null default now()
);

create table public.drops (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.profiles (id),
  route_point smallint not null check (route_point between 1 and 3),
  prize numeric(12, 2) not null check (prize > 0),
  retained numeric(14, 7) not null check (retained > 0),
  status text not null default 'published'
    check (status in ('published', 'closed', 'paid')),
  escrow_contract_id text not null unique,
  winner_id uuid references public.profiles (id),
  published_at timestamptz not null default now(),
  closed_at timestamptz,
  paid_at timestamptz
);

create index drops_cafe_id_idx on public.drops (cafe_id);
create index drops_winner_id_idx on public.drops (winner_id);

create table public.arrivals (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid not null references public.drops (id) on delete cascade,
  runner_id uuid not null references public.profiles (id),
  arrived_at timestamptz not null default now(),
  unique (drop_id, runner_id)
);

create index arrivals_runner_id_idx on public.arrivals (runner_id);

create table public.events (
  id bigint generated always as identity primary key,
  drop_id uuid references public.drops (id) on delete cascade,
  kind text not null,
  message text not null,
  tx_hash text,
  created_at timestamptz not null default now()
);

create index events_drop_id_idx on public.events (drop_id);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  public_code text not null unique,
  drop_id uuid not null unique references public.drops (id),
  runner_id uuid not null references public.profiles (id),
  vc_id text not null,
  tx_hash text,
  issued_at timestamptz not null default now()
);

create index certificates_runner_id_idx on public.certificates (runner_id);

alter table public.profiles enable row level security;
alter table public.drops enable row level security;
alter table public.arrivals enable row level security;
alter table public.events enable row level security;
alter table public.certificates enable row level security;

grant select on public.profiles, public.drops, public.arrivals, public.events,
  public.certificates to anon, authenticated;

create policy "Public read" on public.profiles for select to anon, authenticated using (true);
create policy "Public read" on public.drops for select to anon, authenticated using (true);
create policy "Public read" on public.arrivals for select to anon, authenticated using (true);
create policy "Public read" on public.events for select to anon, authenticated using (true);
create policy "Public read" on public.certificates for select to anon, authenticated using (true);

alter publication supabase_realtime add table public.drops, public.arrivals, public.events;
