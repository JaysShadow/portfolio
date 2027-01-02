-- Quiz Night: the score of every finished game, for the season table.
-- Already applied to the live project. HOST_KEY_HASH stands for the real value, which is kept out of this public repository.
create table public.quiz_scores (
  game text primary key,
  at timestamptz not null default now(),
  rows jsonb not null,
  k text not null,
  constraint quiz_scores_game check (game ~ '^[0-9]{13}-[A-Z0-9]{4,6}$'),
  constraint quiz_scores_rows check (jsonb_typeof(rows) = 'array' and jsonb_array_length(rows) between 2 and 60 and length(rows::text) < 8000)
);
create index quiz_scores_at on public.quiz_scores (at);
alter table public.quiz_scores enable row level security;
revoke all on public.quiz_scores from anon, authenticated;
grant insert (game, rows, k) on public.quiz_scores to anon;
grant select (game, at, rows) on public.quiz_scores to anon;
create policy "host saves a finished game" on public.quiz_scores for insert to anon with check (k = 'HOST_KEY_HASH');
create policy "only the host can read scores" on public.quiz_scores for select to anon using (coalesce((select current_setting('request.headers', true))::json ->> 'x-client-info', '') = 'quiz/HOST_KEY_HASH');
