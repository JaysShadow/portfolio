-- Recommendations for the portfolio site.
-- Visitors never touch this table directly: the submit-recommendation function inserts with the service role,
-- and the site reads only approved rows through the recommendations_public view.

create table if not exists public.recommendations (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 2 and 80),
  title         text not null check (char_length(title) between 1 and 80),
  company       text not null check (char_length(company) between 1 and 80),
  relation      text not null check (char_length(relation) between 1 and 60),
  text          text not null check (char_length(text) between 60 and 1200),
  email         text not null check (char_length(email) <= 120),
  linkedin      text check (linkedin is null or linkedin ~* '^https://([a-z]+\.)?linkedin\.com/'),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderate_token uuid not null default gen_random_uuid(),
  moderated_at  timestamptz
);

create index if not exists recommendations_status_created_idx on public.recommendations (status, created_at desc);

-- Lock the table: RLS on, no policies, so anon and authenticated users can do nothing with it.
alter table public.recommendations enable row level security;
revoke all on public.recommendations from anon, authenticated;

-- What the site may read: approved rows only, without email or tokens.
create or replace view public.recommendations_public
with (security_invoker = false) as
  select name, title, company, relation, text, linkedin, created_at
  from public.recommendations
  where status = 'approved';

revoke all on public.recommendations_public from anon, authenticated;
grant select on public.recommendations_public to anon, authenticated;
