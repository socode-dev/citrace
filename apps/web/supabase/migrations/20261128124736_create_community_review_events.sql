create table public.community_review_events (
  id uuid primary key default gen_random_uuid(),

  dataset_id text not null
    check (dataset_id = 'oyo-2026'),

  dataset_version text not null
    check (char_length(dataset_version) between 1 and 100),

  candidate_id text not null
    check (char_length(candidate_id) between 1 and 128),

  decision text not null
    check (decision in ('confirmed', 'incorrect', 'uncertain')),

  note text
    check (note is null or char_length(note) <= 500),

  created_at timestamptz not null default now()
);

create index community_review_events_lookup_idx
  on public.community_review_events (
    dataset_id,
    dataset_version,
    candidate_id,
    created_at desc
  );

alter table public.community_review_events
  enable row level security;

-- Set the table's access explicitly. Policies alone do not grant table access.
revoke all on table public.community_review_events
  from anon, authenticated;

grant select, insert on table public.community_review_events
  to anon, authenticated;

create policy "public can read community review events"
  on public.community_review_events
  for select
  to anon, authenticated
  using (true);

create policy "public can submit community review events"
  on public.community_review_events
  for insert
  to anon, authenticated
  with check (dataset_id = 'oyo-2026');