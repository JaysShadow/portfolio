-- Quiz Night: the host page reports which questions a finished game used, so that new ones can be added.
-- Already applied to the live project. HOST_KEY_HASH stands for the real value, which is kept out of this public repository.
create table public.quiz_used (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  ids text[] not null,
  k text not null,
  done_at timestamptz,
  constraint quiz_used_ids check (cardinality(ids) between 1 and 400 and array_to_string(ids, ',', '?') ~ '^[0-9a-f]{10}(,[0-9a-f]{10})*$')
);
create index quiz_used_open on public.quiz_used (id) where done_at is null;
alter table public.quiz_used enable row level security;
revoke all on public.quiz_used from anon, authenticated;
grant insert (ids, k) on public.quiz_used to anon;
create policy "host reports used questions" on public.quiz_used for insert to anon with check (k = 'HOST_KEY_HASH');
