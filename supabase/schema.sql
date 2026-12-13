-- Schema for exchange-backlinks.com — paste into the Supabase SQL editor.
-- Idempotent throughout (IF NOT EXISTS / CREATE OR REPLACE) so it's always
-- safe to paste-and-run the whole file, regardless of what's already there.
--
-- Access model: RLS is enabled on every table with NO policies, so the
-- anon/publishable key can read nothing. All reads and writes go through the
-- server-side secret key in the Next.js route handlers.

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  verified_at timestamptz,
  last_email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- Weekday digest cadence — separate from last_email_sent_at, which only
-- throttles the verification-email resend.
alter table public.members add column if not exists last_digest_sent_at timestamptz;

-- Soft-disable: set when a member confirms /unsubscribe. Digests stop and all
-- of the member's sites are excluded from matching, but nothing is deleted —
-- clearing this column would fully restore participation.
alter table public.members add column if not exists unsubscribed_at timestamptz;

-- Acquisition attribution, captured once when the member first signs up:
-- { referrer, landing_path, utm_source, utm_medium, utm_campaign } from the
-- visitor's first page view on the site. Null for members who joined before
-- this was tracked.
alter table public.members add column if not exists signup_source jsonb;

-- Self-reported "how did you find us?" answer, asked once after the member
-- adds their first site. Values live in apps/web/lib/heard-from.ts.
alter table public.members add column if not exists heard_from text;
alter table public.members drop constraint if exists members_heard_from_check;
alter table public.members add constraint members_heard_from_check check (
  heard_from in (
    'google', 'chatgpt', 'perplexity', 'claude', 'other_ai',
    'community', 'friend', 'other'
  )
);

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  -- Normalized before insert (lowercase, no protocol/www/path); globally
  -- unique — a domain belongs to exactly one member, ever.
  domain text not null unique check (domain = lower(domain)),
  niche text not null,
  keywords text[] not null,
  description text not null,
  domain_rating int,
  created_at timestamptz not null default now()
);

create index if not exists sites_member_id_idx on public.sites (member_id);

-- A double-blind relay thread between two sites, created the first time the
-- digest matches them. Mail sent TO alias_a is forwarded to site_a's owner;
-- alias_b forwards to site_b's owner — so the alias shown to A in a listing
-- about B is alias_b, and messages A sends there arrive at B's real inbox.
-- site_a_id is always the smaller uuid so a pair maps to exactly one row.
create table if not exists public.relay_threads (
  id uuid primary key default gen_random_uuid(),
  site_a_id uuid not null references public.sites (id) on delete cascade,
  site_b_id uuid not null references public.sites (id) on delete cascade,
  alias_a text not null unique,
  alias_b text not null unique,
  niche text not null,
  created_at timestamptz not null default now(),
  check (site_a_id < site_b_id),
  unique (site_a_id, site_b_id)
);

create index if not exists relay_threads_site_a_idx on public.relay_threads (site_a_id);
create index if not exists relay_threads_site_b_idx on public.relay_threads (site_b_id);

-- Mail clients and servers often lowercase the local part of an address, so
-- inbound lookups are case-insensitive. These indexes back that lookup and
-- guarantee no two aliases differ only by case. New aliases are generated
-- lowercase; older ones are mixed-case base64url.
create unique index if not exists relay_threads_alias_a_lower_idx on public.relay_threads (lower(alias_a));
create unique index if not exists relay_threads_alias_b_lower_idx on public.relay_threads (lower(alias_b));

-- Case-insensitive alias lookup for /api/relay/inbound. Returns the thread
-- the alias belongs to (at most one row) and which side it addresses.
create or replace function public.find_relay_thread(p_alias text)
returns table (
  id uuid,
  site_a_id uuid,
  site_b_id uuid,
  niche text,
  alias_is_a boolean
)
language sql
stable
set search_path = ''
as $body$
  select t.id, t.site_a_id, t.site_b_id, t.niche, true
  from public.relay_threads t
  where lower(t.alias_a) = lower(p_alias)
  union all
  select t.id, t.site_a_id, t.site_b_id, t.niche, false
  from public.relay_threads t
  where lower(t.alias_b) = lower(p_alias)
  limit 1;
$body$;

-- One row per inbound email the mail worker hands to /api/relay/inbound, so
-- relay contacts can be measured over time (Cloudflare's Email Routing
-- analytics only keep ~30 days). Only metadata is stored, never the subject
-- or body.
create table if not exists public.relay_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid references public.relay_threads (id) on delete set null,
  -- The recipient address as received (alias@RELAY_DOMAIN, or any other
  -- address routed to the worker).
  to_address text not null,
  from_email text not null,
  -- Which side of the thread sent it: 'a' = site_a's owner. Null when the
  -- thread or sender couldn't be resolved.
  sender_side text check (sender_side in ('a', 'b')),
  outcome text not null check (outcome in (
    'forwarded',
    'send_failed',
    'unknown_recipient',
    'unknown_alias',
    'site_gone',
    'member_gone',
    'recipient_unsubscribed',
    'sender_mismatch',
    'over_cap'
  )),
  created_at timestamptz not null default now()
);

create index if not exists relay_messages_created_at_idx on public.relay_messages (created_at);
create index if not exists relay_messages_thread_idx on public.relay_messages (thread_id);

-- "Did your swap work out?" follow-ups: one per thread, sent to the member
-- who made first contact, ~2 weeks after that first relayed message. This is
-- the only signal we get on whether contacts turn into real link swaps,
-- since the conversation moves off-platform after the first relay.
create table if not exists public.exchange_followups (
  thread_id uuid primary key references public.relay_threads (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  sent_at timestamptz not null default now(),
  answer text check (answer in ('swapped', 'talking', 'no_swap')),
  answered_at timestamptz
);

create index if not exists exchange_followups_member_idx on public.exchange_followups (member_id, sent_at);

-- Threads due a follow-up: first forwarded contact older than p_min_age, no
-- follow-up yet, initiator still subscribed and not asked about another
-- thread in the last 7 days. At most one row per member, oldest first.
create or replace function public.due_exchange_followups(p_min_age interval, p_limit int)
returns table (
  thread_id uuid,
  member_id uuid,
  email text,
  niche text,
  first_contact_at timestamptz
)
language sql
stable
set search_path = ''
as $body$
  with first_contact as (
    select distinct on (m.thread_id) m.thread_id, m.sender_side, m.created_at
    from public.relay_messages m
    where m.outcome = 'forwarded'
      and m.thread_id is not null
      and m.sender_side is not null
    order by m.thread_id, m.created_at
  ),
  due as (
    select distinct on (mem.id)
      fc.thread_id, mem.id as member_id, mem.email, t.niche,
      fc.created_at as first_contact_at
    from first_contact fc
    join public.relay_threads t on t.id = fc.thread_id
    join public.sites s
      on s.id = case when fc.sender_side = 'a' then t.site_a_id else t.site_b_id end
    join public.members mem on mem.id = s.member_id
    where fc.created_at < now() - p_min_age
      and mem.unsubscribed_at is null
      and not exists (
        select 1 from public.exchange_followups f where f.thread_id = fc.thread_id
      )
      and not exists (
        select 1 from public.exchange_followups f
        where f.member_id = mem.id and f.sent_at > now() - interval '7 days'
      )
    order by mem.id, fc.created_at
  )
  select * from due order by first_contact_at limit p_limit;
$body$;

-- One row per calendar day, tracking total Resend sends (digests + relay
-- forwards) so both stay under the account-wide 90/day cap.
create table if not exists public.email_usage (
  day date primary key,
  sent int not null default 0
);

alter table public.members enable row level security;
alter table public.sites enable row level security;
alter table public.relay_threads enable row level security;
alter table public.email_usage enable row level security;
alter table public.relay_messages enable row level security;
alter table public.exchange_followups enable row level security;
-- No policies on purpose: all access goes through the server-side secret key.

-- Atomically reserves one send against today's usage row, returning whether
-- the reservation succeeded (false once `sent` would exceed p_cap). Digests
-- reserve against the 80/day cap and relay forwards against the 90/day cap,
-- so once digests push the shared counter past 80 only relay sends can still
-- reserve the remaining headroom — a single counter enforces both caps.
create or replace function public.try_reserve_email_send(p_cap int)
returns boolean
language plpgsql
as $body$
declare
  v_sent int;
begin
  insert into public.email_usage (day, sent)
  values (current_date, 0)
  on conflict (day) do nothing;

  update public.email_usage
  set sent = sent + 1
  where day = current_date and sent < p_cap
  returning sent into v_sent;

  return v_sent is not null;
end;
$body$;

create or replace function public.get_email_usage_today()
returns int
language sql
stable
as $body$
  select coalesce(sent, 0) from public.email_usage where day = current_date;
$body$;

-- Batched counterpart to try_reserve_email_send: reserves up to p_count sends
-- in one round trip and returns how many were actually granted (less than
-- p_count once the cap is nearly hit, 0 once it's exhausted). Lets a digest
-- run claim its whole batch's worth of budget in a single call instead of
-- one round trip per email — each Supabase/Resend call inside a Cloudflare
-- Worker invocation counts against its per-request subrequest limit, so a
-- one-RPC-per-email loop silently truncated every run well before the
-- 80/day digest cap was ever reached.
create or replace function public.try_reserve_email_sends(p_cap int, p_count int)
returns int
language plpgsql
as $body$
declare
  v_sent int;
  v_granted int;
begin
  insert into public.email_usage (day, sent)
  values (current_date, 0)
  on conflict (day) do nothing;

  select sent into v_sent from public.email_usage where day = current_date for update;
  v_granted := greatest(least(p_count, p_cap - v_sent), 0);

  if v_granted > 0 then
    update public.email_usage set sent = sent + v_granted where day = current_date;
  end if;

  return v_granted;
end;
$body$;
