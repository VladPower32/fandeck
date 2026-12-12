-- Brings a database created from an older schema.sql up to date. Run it in the SQL
-- Editor; running it again is harmless. Cards, points and history stay as they are.
-- A database created from the current schema.sql does not need it.
--
-- 1. Duplicates give Scântei: Common 5, Rare 15, Epic 50, Legendary 150. They make
--    missing cards: Common 20, Rare 60, Epic 200, Legendary 600.
-- 2. A Legendary is certain at the latest in the 10th pack since the last one.
-- 3. Fans can trade duplicates, one for one, within the same rarity.
-- 4. Each artist has a ranking of fans.
-- 5. The video quests end; the daily login and sharing now give 10 and 40 points.
-- 6. Fans choose favourite artists and get their news on Home.
-- 7. A fan's first pack is free, and the daily pack is refilled every day.
-- 8. Reward codes can be marked as used, and collections have a public page.
-- 9. Every artist has a link to share, /a/<slug>, and two special cards: one for coming
--    through the link, one for the first check-in at a concert.
-- 10. Rewards also ask for concerts: merch 1, tickets 3, meet & greet 7.
-- 11. Concerts have a date and a place, added from the artist dashboard. Fans can only
--     check in on the day of a concert, once. They can have a link to buy tickets.
-- 12. The seat upgrade becomes an upgrade to the Golden Circle.
-- 13. The dashboard counts the fans who open a concert's ticket page.
-- 14. A concert can have a location, and then fans must be there to check in.
-- 15. Quests fill the balance up to 500 points. The daily login no longer extends the
--     streak. The ranking only counts cards: 1, 3, 10 or 30 each, by rarity.
-- 16. Rewards no longer cost points. They ask for concerts and for a Rare, an Epic, a
--     Legendary or all the cards of the artist.
-- 17. A third daily quest, worth 50 points: a vote between two cards.

-- A new type can only be used after it has been committed.
alter type public.quest_type add value if not exists 'card_vote';
commit;

begin;

alter table public.profiles
add column if not exists sparks int not null default 0 check (sparks >= 0),
add column if not exists share_code text unique,
add column if not exists news_seen_at timestamptz;
alter table public.packs add column if not exists restocked_on date;
alter table public.reward_redemptions add column if not exists used_at timestamptz;

alter table public.artists add column if not exists slug text unique;
alter table public.cards add column if not exists special text
check (special in ('link', 'concert'));

update public.artists
set slug = lower(translate(replace(name, ' ', '-'), 'ăâîșțĂÂÎȘȚ', 'aaistAAIST'))
where slug is null;

insert into public.cards (artist_id, title, rarity, special)
select a.id, a.name || kind.ending, 'epic', kind.special
from public.artists a
cross join (values (' în studio', 'link'), (' live', 'concert')) as kind (ending, special)
where not exists (
  select 1 from public.cards c where c.artist_id = a.id and c.special = kind.special
);

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'rewards' and column_name = 'requires_concerts'
  ) then
    alter table public.rewards
    add column requires_concerts int check (requires_concerts > 0);
    update public.rewards
    set requires_concerts = case kind when 'merch' then 1 when 'ticket' then 3 else 7 end;
    alter table public.rewards drop constraint if exists rewards_check;
    alter table public.rewards add constraint rewards_check check (
      num_nonnulls(requires_card_id, requires_rarity, cost_points, requires_concerts) > 0
    );
  end if;
end;
$$;

update public.rewards set title = 'Upgrade la Golden Circle'
where title = 'Upgrade la loc în fața scenei';

alter table public.rewards
add column if not exists requires_all_cards boolean not null default false;
update public.rewards
set title = replace(title, '20% reducere', '10% reducere'), stock = least(stock, 80)
where title like '20\% reducere la merch %';
update public.rewards set requires_rarity = 'epic', stock = least(stock, 12)
where title = 'Upgrade la Golden Circle';
update public.rewards set requires_rarity = 'legendary', stock = least(stock, 5)
where title = 'Intrare la repetiții';
update public.rewards
set requires_all_cards = true, requires_card_id = null, stock = least(stock, 2)
where kind = 'meet_greet';
alter table public.rewards drop column if exists cost_points;
alter table public.rewards drop constraint if exists rewards_check;
alter table public.rewards add constraint rewards_check check (
  requires_concerts is not null or requires_rarity is not null
  or requires_card_id is not null or requires_all_cards
);

update public.packs set restocked_on = (now() at time zone 'Europe/Bucharest')::date
where name = 'Pachet zilnic' and restocked_on is null;

update public.quests set active = false where type = 'youtube_watch';
update public.quests set points = 10 where type = 'daily_login' and points = 60;
update public.quests set points = 40 where type = 'share' and points = 20;

-- What each fan chose in the daily vote between two cards.
create table if not exists public.card_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  card_id uuid not null references public.cards (id) on delete cascade,
  primary key (user_id, day)
);

alter table public.card_votes enable row level security;
revoke all on public.card_votes from public, anon, authenticated;
grant select, insert, update, delete on public.card_votes to service_role;

insert into public.quests (type, title, points)
select 'card_vote', 'Votează cardul zilei', 50
where not exists (select 1 from public.quests where type = 'card_vote');

-- The artists whose news a fan gets on Home.
create table if not exists public.favorite_artists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  artist_id uuid not null references public.artists (id) on delete cascade,
  primary key (user_id, artist_id)
);
create index if not exists favorite_artists_artist_idx on public.favorite_artists (artist_id);

-- Fans who came through the link that an artist shares.
create table if not exists public.artist_referrals (
  user_id uuid not null references public.profiles (id) on delete cascade,
  artist_id uuid not null references public.artists (id) on delete cascade,
  source text not null check (source in ('instagram', 'youtube', 'tiktok', 'other')),
  joined_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);
create index if not exists artist_referrals_artist_idx on public.artist_referrals (artist_id);

-- At most one concert per artist and day, since a check-in is recorded for that day.
create table if not exists public.concerts (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists (id) on delete cascade,
  city text not null check (char_length(city) between 1 and 40),
  venue text not null check (char_length(venue) between 1 and 60),
  starts_at timestamptz not null,
  ticket_url text check (ticket_url ~ '^https://') -- where fans buy tickets
);
alter table public.concerts
add column if not exists ticket_url text check (ticket_url ~ '^https://');
create unique index if not exists concerts_artist_day_idx
on public.concerts (artist_id, ((starts_at at time zone 'Europe/Bucharest')::date));

-- Where a concert is, saved from the dashboard while at the venue. Fans then have to be
-- there to check in. Kept apart from concerts, because browsers may not read it.
create table if not exists public.concert_locations (
  concert_id uuid primary key references public.concerts (id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180)
);

-- Fans who opened a concert's ticket page, once per concert. Whether they bought a ticket
-- is known only to the shop.
create table if not exists public.ticket_clicks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  concert_id uuid not null references public.concerts (id) on delete cascade,
  clicked_at timestamptz not null default now(),
  primary key (user_id, concert_id)
);
create index if not exists ticket_clicks_concert_idx on public.ticket_clicks (concert_id);

-- Published from the artist dashboard.
create table if not exists public.artist_news (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists (id) on delete cascade,
  kind text not null check (kind in ('song', 'album', 'concert', 'other')),
  title text not null check (char_length(title) between 1 and 80),
  url text check (url ~ '^https://'),
  published_at timestamptz not null default now()
);
create index if not exists artist_news_artist_idx on public.artist_news (artist_id, published_at desc);

alter table public.favorite_artists enable row level security;
alter table public.artist_news enable row level security;
alter table public.artist_referrals enable row level security;
alter table public.concerts enable row level security;
alter table public.ticket_clicks enable row level security;
revoke all on public.ticket_clicks from public, anon, authenticated;
grant select, insert, update, delete on public.ticket_clicks to service_role;
alter table public.concert_locations enable row level security;
revoke all on public.concert_locations from public, anon, authenticated;
grant select, insert, update, delete on public.concert_locations to service_role;
revoke all on public.concerts from public, anon, authenticated;
grant select, insert, update, delete on public.concerts to service_role;
grant select on public.concerts to anon, authenticated;
drop policy if exists "Catalog is readable" on public.concerts;
create policy "Catalog is readable" on public.concerts for select to anon, authenticated using (true);
revoke all on public.artist_referrals from public, anon, authenticated;
grant select, insert, update, delete on public.artist_referrals to service_role;
revoke all on public.favorite_artists, public.artist_news from public, anon, authenticated;
grant select, insert, update, delete on public.favorite_artists, public.artist_news to service_role;
grant select on public.favorite_artists to authenticated;
grant select on public.artist_news to anon, authenticated;
drop policy if exists "Fans read their own favourites" on public.favorite_artists;
create policy "Fans read their own favourites" on public.favorite_artists
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Catalog is readable" on public.artist_news;
create policy "Catalog is readable" on public.artist_news for select to anon, authenticated using (true);

-- A fan's very first pack is free, as long as it is one with cards from every artist.
create or replace function public.has_free_pack(p_user_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (select 1 from public.pack_openings where user_id = p_user_id);
$$;

revoke execute on function public.has_free_pack(uuid) from public, anon, authenticated;
grant execute on function public.has_free_pack(uuid) to service_role;

create or replace function public.packs_until_legendary(p_user_id uuid)
returns int
language sql
stable
set search_path = ''
as $$
  select greatest(1, 10 - count(*))::int
  from public.pack_openings o
  where o.user_id = p_user_id
    and o.opened_at > coalesce(
      (
        select max(lucky.opened_at)
        from public.pack_openings lucky
        join public.user_cards uc on uc.pack_opening_id = lucky.id
        join public.cards c on c.id = uc.card_id
        where lucky.user_id = p_user_id and c.rarity = 'legendary'
      ),
      '-infinity'
    );
$$;

revoke execute on function public.packs_until_legendary(uuid)
from public, anon, authenticated;
grant execute on function public.packs_until_legendary(uuid) to service_role;

create or replace function public.open_pack(p_user_id uuid, p_pack_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_profile public.profiles;
  v_pack public.packs;
  v_card public.cards;
  v_card_id uuid;
  v_opening_id uuid;
  v_user_card_id uuid;
  v_sparks int;
  v_total_sparks int := 0;
  v_needs_legendary boolean;
  v_cost int;
  v_today date := (now() at time zone 'Europe/Bucharest')::date;
  v_cards jsonb := '[]';
begin
  select * into v_profile from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;

  select * into v_pack from public.packs where id = p_pack_id for no key update;
  if not found then raise exception 'pack_not_found'; end if;
  if v_pack.ends_at <= now() then raise exception 'pack_expired'; end if;
  if v_pack.restocked_on < v_today then
    update public.packs set remaining = total_supply, restocked_on = v_today
    where id = p_pack_id
    returning * into v_pack;
  end if;
  if v_pack.remaining = 0 then raise exception 'pack_sold_out'; end if;

  v_cost := case
    when v_pack.artist_id is null and public.has_free_pack(p_user_id) then 0
    else v_pack.cost_points
  end;
  if v_profile.points < v_cost then raise exception 'not_enough_points'; end if;

  v_needs_legendary := public.packs_until_legendary(p_user_id) = 1;

  update public.packs set remaining = remaining - 1 where id = p_pack_id;
  update public.profiles set points = points - v_cost where id = p_user_id;

  insert into public.pack_openings (user_id, pack_id, points_spent)
  values (p_user_id, p_pack_id, v_cost)
  returning id into v_opening_id;

  -- Lock every card that could drop, in a fixed order. This keeps serials and
  -- supply exact and prevents deadlocks between simultaneous openings.
  perform 1
  from public.cards
  where v_pack.artist_id is null or artist_id = v_pack.artist_id
  order by id
  for no key update;

  for i in 1..v_pack.cards_per_pack loop
    -- Draw a rarity by weight among those still in stock, then a card within it.
    -- The last card is the guaranteed Legendary when one is due, or else honours
    -- demo_force_rarity, as long as that rarity is still in stock.
    with available as (
      select c.id, c.rarity
      from public.cards c
      where (v_pack.artist_id is null or c.artist_id = v_pack.artist_id)
        and c.special is null
        and (c.max_supply is null or c.minted < c.max_supply)
    ),
    drawn as (
      select r.rarity
      from (select distinct rarity from available) r
      order by
        (i = v_pack.cards_per_pack and v_needs_legendary and r.rarity = 'legendary') desc,
        (i = v_pack.cards_per_pack and r.rarity = v_profile.demo_force_rarity) is true desc,
        -ln(1 - random()) / case r.rarity
          when 'common' then 70
          when 'rare' then 20
          when 'epic' then 8
          when 'legendary' then 2
        end
      limit 1
    )
    select a.id into v_card_id
    from available a
    join drawn d on d.rarity = a.rarity
    order by random()
    limit 1;

    if v_card_id is null then raise exception 'no_cards_available'; end if;

    update public.cards set minted = minted + 1 where id = v_card_id returning * into v_card;

    if v_card.rarity = 'legendary' then v_needs_legendary := false; end if;

    -- Also finds a copy that came out earlier in this same pack.
    if exists (
      select 1 from public.user_cards where user_id = p_user_id and card_id = v_card.id
    ) then
      v_sparks := case v_card.rarity
        when 'common' then 5
        when 'rare' then 15
        when 'epic' then 50
        when 'legendary' then 150
      end;
    else
      v_sparks := 0;
    end if;
    v_total_sparks := v_total_sparks + v_sparks;

    insert into public.user_cards (user_id, card_id, serial, pack_opening_id)
    values (p_user_id, v_card.id, v_card.minted, v_opening_id)
    returning id into v_user_card_id;

    v_cards := v_cards || jsonb_build_object(
      'user_card_id', v_user_card_id,
      'card_id', v_card.id,
      'artist_id', v_card.artist_id,
      'title', v_card.title,
      'rarity', v_card.rarity,
      'image_url', v_card.image_url,
      'serial', v_card.minted,
      'max_supply', v_card.max_supply,
      'sparks', v_sparks
    );
  end loop;

  update public.profiles set sparks = sparks + v_total_sparks where id = p_user_id;

  return jsonb_build_object(
    'pack_opening_id', v_opening_id,
    'points', v_profile.points - v_cost,
    'sparks', v_profile.sparks + v_total_sparks,
    'remaining', v_pack.remaining - 1,
    'cards', v_cards
  );
end;
$$;

-- Gives an artist's special card, unless the fan already has it. Returns its title and
-- serial, or null when there is nothing to give.
create or replace function public.give_special_card(p_user_id uuid, p_artist_id uuid, p_special text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_card public.cards;
begin
  select * into v_card from public.cards
  where artist_id = p_artist_id and special = p_special
    and (max_supply is null or minted < max_supply)
  order by id limit 1
  for no key update;
  if not found or exists (
    select 1 from public.user_cards where user_id = p_user_id and card_id = v_card.id
  ) then
    return null;
  end if;

  update public.cards set minted = minted + 1 where id = v_card.id returning * into v_card;
  insert into public.user_cards (user_id, card_id, serial)
  values (p_user_id, v_card.id, v_card.minted);
  return jsonb_build_object('title', v_card.title, 'serial', v_card.minted);
end;
$$;

-- For a fan who came through the artist's link: follows the artist, remembers where the
-- fan came from the first time, and gives the special card once.
-- Errors: profile_not_found, artist_not_found
create or replace function public.claim_artist_link(p_user_id uuid, p_slug text, p_source text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_artist_id uuid;
begin
  perform 1 from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;
  select id into v_artist_id from public.artists where slug = p_slug;
  if not found then raise exception 'artist_not_found'; end if;

  insert into public.artist_referrals (user_id, artist_id, source)
  values (p_user_id, v_artist_id, p_source)
  on conflict do nothing;
  insert into public.favorite_artists (user_id, artist_id)
  values (p_user_id, v_artist_id)
  on conflict do nothing;
  return public.give_special_card(p_user_id, v_artist_id, 'link');
end;
$$;

-- How many of an artist's concerts the fan has checked in at.
create or replace function public.concerts_attended(p_user_id uuid, p_artist_id uuid)
returns int
language sql
stable
set search_path = ''
as $$
  select count(*)::int
  from public.quest_completions qc
  join public.quests q on q.id = qc.quest_id
  where qc.user_id = p_user_id
    and q.artist_id = p_artist_id
    and q.type = 'concert_checkin';
$$;

-- The day of the concert where fans can check in now: from the morning of that day until
-- 8 hours after the start. Null without one.
create or replace function public.open_concert_day(p_artist_id uuid)
returns date
language sql
stable
set search_path = ''
as $$
  select (c.starts_at at time zone 'Europe/Bucharest')::date
  from public.concerts c
  where c.artist_id = p_artist_id
    and (c.starts_at at time zone 'Europe/Bucharest')::date
      <= (now() at time zone 'Europe/Bucharest')::date
    and now() < c.starts_at + interval '8 hours'
  order by c.starts_at
  limit 1;
$$;

create or replace function public.complete_quest(
  p_user_id uuid,
  p_quest_id uuid,
  p_seconds_watched int default null,
  p_checkin_code text default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_profile public.profiles;
  v_quest public.quests;
  v_today date := (now() at time zone 'Europe/Bucharest')::date;
  v_day date := v_today;
  v_max_points constant int := 500; -- the app shows the same limit; see src/lib/points.ts
  v_earned int;
begin
  select * into v_profile from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;

  select * into v_quest from public.quests where id = p_quest_id;
  if not found then raise exception 'quest_not_found'; end if;
  if not v_quest.active then raise exception 'quest_inactive'; end if;

  if v_quest.type = 'youtube_watch'
    and coalesce(p_seconds_watched, 0) < v_quest.min_seconds then
    raise exception 'not_watched_enough';
  end if;

  if v_quest.type = 'concert_checkin'
    and upper(trim(coalesce(p_checkin_code, ''))) <> upper(trim(v_quest.checkin_code)) then
    raise exception 'invalid_checkin_code';
  end if;

  -- The vote itself is saved by vote_card, which then calls this function.
  if v_quest.type = 'card_vote' and not exists (
    select 1 from public.card_votes where user_id = p_user_id and day = v_today
  ) then
    raise exception 'vote_missing';
  end if;

  if v_quest.type = 'concert_checkin' then
    v_day := public.open_concert_day(v_quest.artist_id);
    if v_day is null then raise exception 'no_concert_now'; end if;
  end if;

  insert into public.quest_completions (user_id, quest_id, day, seconds_watched)
  values (
    p_user_id,
    p_quest_id,
    v_day,
    case when v_quest.type = 'youtube_watch' then p_seconds_watched end
  )
  on conflict (user_id, quest_id, day) do nothing;
  if not found then raise exception 'already_completed'; end if;

  -- Never above the limit. A fan who already had more keeps it, but earns nothing.
  v_earned := least(v_quest.points, greatest(v_max_points - v_profile.points, 0));
  update public.profiles set points = points + v_earned where id = p_user_id;

  -- The day's first quest other than the daily login extends the streak, or restarts it
  -- after a gap. last_active_date is the last day that counted for the streak.
  if v_quest.type <> 'daily_login' then
    update public.profiles
    set
      streak_days = case
        when last_active_date = v_today then streak_days
        when last_active_date = v_today - 1 then streak_days + 1
        else 1
      end,
      last_active_date = v_today
    where id = p_user_id;
  end if;
  select * into v_profile from public.profiles where id = p_user_id;

  return jsonb_build_object(
    'points_earned', v_earned,
    'points', v_profile.points,
    'is_capped', v_earned < v_quest.points,
    -- The stored streak is only reset by the next quest that counts, so hide a broken one.
    'streak_days', case
      when v_profile.last_active_date >= v_today - 1 then v_profile.streak_days
      else 0
    end,
    'special_card', case when v_quest.type = 'concert_checkin' then
      public.give_special_card(p_user_id, v_quest.artist_id, 'concert')
    end
  );
end;
$$;

create or replace function public.redeem_reward(p_user_id uuid, p_reward_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_reward public.rewards;
  v_code text;
begin
  perform 1 from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;

  select * into v_reward from public.rewards where id = p_reward_id for no key update;
  if not found then raise exception 'reward_not_found'; end if;

  if exists (
    select 1 from public.reward_redemptions
    where user_id = p_user_id and reward_id = p_reward_id
  ) then
    raise exception 'already_redeemed';
  end if;

  if v_reward.stock = 0 then raise exception 'out_of_stock'; end if;

  if public.concerts_attended(p_user_id, v_reward.artist_id)
    < coalesce(v_reward.requires_concerts, 0) then
    raise exception 'not_enough_concerts';
  end if;

  if v_reward.requires_card_id is not null and not exists (
    select 1 from public.user_cards
    where user_id = p_user_id and card_id = v_reward.requires_card_id
  ) then
    raise exception 'missing_required_card';
  end if;

  if v_reward.requires_rarity is not null and not exists (
    select 1
    from public.user_cards uc
    join public.cards c on c.id = uc.card_id
    where uc.user_id = p_user_id
      and c.artist_id = v_reward.artist_id
      and c.special is null
      and c.rarity >= v_reward.requires_rarity
  ) then
    raise exception 'missing_required_rarity';
  end if;

  if v_reward.requires_all_cards and exists (
    select 1 from public.cards c
    where c.artist_id = v_reward.artist_id
      and c.special is null
      and not exists (
        select 1 from public.user_cards uc
        where uc.user_id = p_user_id and uc.card_id = c.id
      )
  ) then
    raise exception 'missing_required_cards';
  end if;

  update public.rewards set stock = stock - 1 where id = p_reward_id;

  v_code := 'FAN-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 10));
  insert into public.reward_redemptions (user_id, reward_id, code)
  values (p_user_id, p_reward_id, v_code);

  return jsonb_build_object(
    'code', v_code,
    'stock', v_reward.stock - 1
  );
end;
$$;

revoke execute on function
  public.give_special_card(uuid, uuid, text),
  public.claim_artist_link(uuid, text, text),
  public.concerts_attended(uuid, uuid),
  public.open_concert_day(uuid)
from public, anon, authenticated;
grant execute on function
  public.give_special_card(uuid, uuid, text),
  public.claim_artist_link(uuid, text, text),
  public.concerts_attended(uuid, uuid),
  public.open_concert_day(uuid)
to service_role;

-- Makes a card the fan misses out of Scântei: Common 20, Rare 60, Epic 200, Legendary 600.
-- The app shows the same costs; see src/lib/sparks.ts.
-- Errors: profile_not_found, card_not_found, already_owned, card_sold_out, not_enough_sparks
create or replace function public.craft_card(p_user_id uuid, p_card_id uuid)
returns int
language plpgsql
set search_path = ''
as $$
declare
  v_sparks int;
  v_card public.cards;
  v_cost int;
begin
  select sparks into v_sparks from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;

  select * into v_card from public.cards where id = p_card_id for no key update;
  if not found then raise exception 'card_not_found'; end if;
  if v_card.special is not null then raise exception 'card_is_special'; end if;
  if exists (
    select 1 from public.user_cards where user_id = p_user_id and card_id = p_card_id
  ) then
    raise exception 'already_owned';
  end if;
  if v_card.minted >= v_card.max_supply then raise exception 'card_sold_out'; end if;

  v_cost := case v_card.rarity
    when 'common' then 20
    when 'rare' then 60
    when 'epic' then 200
    when 'legendary' then 600
  end;
  if v_sparks < v_cost then raise exception 'not_enough_sparks'; end if;

  update public.profiles set sparks = sparks - v_cost where id = p_user_id;
  update public.cards set minted = minted + 1 where id = p_card_id returning * into v_card;
  insert into public.user_cards (user_id, card_id, serial)
  values (p_user_id, p_card_id, v_card.minted);
  return v_card.minted;
end;
$$;

revoke execute on function public.craft_card(uuid, uuid) from public, anon, authenticated;
grant execute on function public.craft_card(uuid, uuid) to service_role;

-- The two cards of today's vote, from different artists. Everyone gets the same ones.
create or replace function public.daily_vote_cards()
returns uuid[]
language sql
stable
set search_path = ''
as $$
  with today as (
    select (now() at time zone 'Europe/Bucharest')::date::text as day
  ),
  one_each as (
    select distinct on (c.artist_id) c.id, c.artist_id
    from public.cards c, today
    where c.special is null
    order by c.artist_id, md5(c.id::text || today.day)
  )
  select array(
    select o.id from one_each o, today order by md5(o.artist_id::text || today.day) limit 2
  );
$$;

-- Votes for one of today's two cards and completes the quest. vote_share is the percentage
-- of fans who chose the same card, or null for the first vote of the day.
-- Errors: profile_not_found, vote_closed, already_completed, and those of complete_quest
create or replace function public.vote_card(p_user_id uuid, p_card_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Bucharest')::date;
  v_quest_id uuid;
  v_result jsonb;
  v_share int;
begin
  perform 1 from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;
  select id into v_quest_id from public.quests where type = 'card_vote' and active limit 1;
  if v_quest_id is null or p_card_id is null
    or not (p_card_id = any (public.daily_vote_cards())) then
    raise exception 'vote_closed';
  end if;

  insert into public.card_votes (user_id, day, card_id)
  values (p_user_id, v_today, p_card_id)
  on conflict do nothing;
  if not found then raise exception 'already_completed'; end if;

  v_result := public.complete_quest(p_user_id, v_quest_id);
  select case when count(*) > 1 then
    round(100.0 * count(*) filter (where card_id = p_card_id) / count(*))
  end
  into v_share
  from public.card_votes where day = v_today;
  return v_result || jsonb_build_object('vote_share', v_share);
end;
$$;

revoke execute on function public.daily_vote_cards(), public.vote_card(uuid, uuid)
from public, anon, authenticated;
grant execute on function public.daily_vote_cards(), public.vote_card(uuid, uuid)
to service_role;

-- A fan gives one copy of card_id for one copy of wanted_card_id. Open until accepted;
-- withdrawn offers are deleted. Only the server reads it, since offers show other fans.
create table if not exists public.trade_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  card_id uuid not null references public.cards (id),
  wanted_card_id uuid not null references public.cards (id),
  created_at timestamptz not null default now(),
  accepted_by uuid references public.profiles (id) on delete cascade, -- null = open
  accepted_at timestamptz,
  check (card_id <> wanted_card_id)
);
create index if not exists trade_offers_open_idx on public.trade_offers (user_id, card_id)
where accepted_by is null;

alter table public.trade_offers enable row level security;
revoke all on public.trade_offers from public, anon, authenticated;
grant select, insert, update, delete on public.trade_offers to service_role;

-- Copies a fan can give away: all but one, minus those promised in open offers.
create or replace function public.spare_copies(p_user_id uuid, p_card_id uuid)
returns int
language sql
stable
set search_path = ''
as $$
  select (
    (select count(*) from public.user_cards where user_id = p_user_id and card_id = p_card_id)
    - 1
    - (
      select count(*) from public.trade_offers
      where user_id = p_user_id and card_id = p_card_id and accepted_by is null
    )
  )::int;
$$;

-- Errors: profile_not_found, card_not_found, same_card, different_rarity,
--         no_spare_copy, too_many_offers
create or replace function public.create_trade(p_user_id uuid, p_card_id uuid, p_wanted_card_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_rarity public.card_rarity;
  v_wanted_rarity public.card_rarity;
  v_id uuid;
begin
  perform 1 from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;

  if p_card_id = p_wanted_card_id then raise exception 'same_card'; end if;
  select rarity into v_rarity from public.cards where id = p_card_id;
  if not found then raise exception 'card_not_found'; end if;
  select rarity into v_wanted_rarity from public.cards where id = p_wanted_card_id;
  if not found then raise exception 'card_not_found'; end if;
  if exists (
    select 1 from public.cards
    where id in (p_card_id, p_wanted_card_id) and special is not null
  ) then
    raise exception 'card_is_special';
  end if;
  if v_rarity <> v_wanted_rarity then raise exception 'different_rarity'; end if;

  if public.spare_copies(p_user_id, p_card_id) < 1 then raise exception 'no_spare_copy'; end if;
  if (
    select count(*) from public.trade_offers where user_id = p_user_id and accepted_by is null
  ) >= 5 then
    raise exception 'too_many_offers';
  end if;

  insert into public.trade_offers (user_id, card_id, wanted_card_id)
  values (p_user_id, p_card_id, p_wanted_card_id)
  returning id into v_id;
  return v_id;
end;
$$;

-- Swaps the newest copies of both fans. Each keeps at least one copy of their card.
-- Errors: profile_not_found, trade_unavailable, own_trade, no_spare_copy
create or replace function public.accept_trade(p_user_id uuid, p_trade_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_trade public.trade_offers;
  v_given uuid;
  v_received uuid;
begin
  select * into v_trade from public.trade_offers where id = p_trade_id;
  if not found then raise exception 'trade_unavailable'; end if;
  if v_trade.user_id = p_user_id then raise exception 'own_trade'; end if;

  -- Both fans, in a fixed order, so that simultaneous trades cannot deadlock.
  perform 1 from public.profiles
  where id in (p_user_id, v_trade.user_id)
  order by id
  for no key update;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'profile_not_found';
  end if;

  -- Read again: it may have been accepted or withdrawn while waiting.
  select * into v_trade from public.trade_offers
  where id = p_trade_id and accepted_by is null
  for update;
  if not found then raise exception 'trade_unavailable'; end if;

  if public.spare_copies(p_user_id, v_trade.wanted_card_id) < 1 then
    raise exception 'no_spare_copy';
  end if;
  -- The offer itself already holds one copy back, so zero is enough here.
  if public.spare_copies(v_trade.user_id, v_trade.card_id) < 0 then
    raise exception 'trade_unavailable';
  end if;

  select id into v_received from public.user_cards
  where user_id = v_trade.user_id and card_id = v_trade.card_id
  order by serial desc limit 1;
  select id into v_given from public.user_cards
  where user_id = p_user_id and card_id = v_trade.wanted_card_id
  order by serial desc limit 1;

  update public.user_cards set user_id = p_user_id, obtained_at = now() where id = v_received;
  update public.user_cards set user_id = v_trade.user_id, obtained_at = now() where id = v_given;
  update public.trade_offers set accepted_by = p_user_id, accepted_at = now() where id = p_trade_id;
end;
$$;

-- Errors: trade_unavailable
create or replace function public.cancel_trade(p_user_id uuid, p_trade_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.trade_offers
  where id = p_trade_id and user_id = p_user_id and accepted_by is null;
  if not found then raise exception 'trade_unavailable'; end if;
end;
$$;

-- For the artist dashboard: the fans who came through the artist's link, by source, and
-- how many of them opened a ticket page or checked in at a concert after that.
create or replace function public.artist_link_results(p_artist_id uuid)
returns table (source text, fans int, to_tickets int, at_concert int)
language sql
stable
set search_path = ''
as $$
  select
    r.source,
    count(*)::int,
    count(*) filter (where exists (
      select 1
      from public.ticket_clicks t
      join public.concerts c on c.id = t.concert_id
      where t.user_id = r.user_id and c.artist_id = p_artist_id and t.clicked_at >= r.joined_at
    ))::int,
    count(*) filter (where exists (
      select 1
      from public.quest_completions qc
      join public.quests q on q.id = qc.quest_id
      where qc.user_id = r.user_id
        and q.artist_id = p_artist_id
        and q.type = 'concert_checkin'
        and qc.completed_at >= r.joined_at
    ))::int
  from public.artist_referrals r
  where r.artist_id = p_artist_id
  group by r.source
  order by count(*) desc, r.source;
$$;

-- For the artist dashboard: the concerts since 30 days ago, with the fans who opened the
-- ticket page and the check-ins.
create or replace function public.artist_concert_results(p_artist_id uuid)
returns table (id uuid, city text, starts_at timestamptz, to_tickets int, checkins int)
language sql
stable
set search_path = ''
as $$
  select
    c.id, c.city, c.starts_at,
    (select count(*) from public.ticket_clicks t where t.concert_id = c.id)::int,
    (
      select count(*)
      from public.quest_completions qc
      join public.quests q on q.id = qc.quest_id
      where q.artist_id = p_artist_id
        and q.type = 'concert_checkin'
        and qc.day = (c.starts_at at time zone 'Europe/Bucharest')::date
    )::int
  from public.concerts c
  where c.artist_id = p_artist_id and c.starts_at > now() - interval '30 days'
  order by c.starts_at;
$$;

-- The top 10 fans of an artist, plus the asking fan's own row when they are further
-- down. Only the different cards owned count: Common 1, Rare 3, special 5, Epic 10,
-- Legendary 30. "points" is this score, not the fan's balance.
create or replace function public.artist_ranking(p_artist_id uuid, p_user_id uuid)
returns table (place int, username text, points int, is_me boolean)
language sql
stable
set search_path = ''
as $$
  with earned as (
    select owned.user_id, case
      when owned.special is not null then 5
      when owned.rarity = 'common' then 1
      when owned.rarity = 'rare' then 3
      when owned.rarity = 'epic' then 10
      else 30
    end as points
    from (
      select distinct uc.user_id, c.id, c.rarity, c.special
      from public.user_cards uc
      join public.cards c on c.id = uc.card_id
      where c.artist_id = p_artist_id
    ) owned
  ),
  ranked as (
    select
      e.user_id,
      sum(e.points)::int as points,
      (row_number() over (order by sum(e.points) desc, e.user_id))::int as place
    from earned e
    group by e.user_id
  )
  select r.place, p.username, r.points, r.user_id = p_user_id
  from ranked r
  join public.profiles p on p.id = r.user_id
  where r.place <= 10 or r.user_id = p_user_id
  order by r.place;
$$;

revoke execute on function
  public.spare_copies(uuid, uuid),
  public.create_trade(uuid, uuid, uuid),
  public.accept_trade(uuid, uuid),
  public.cancel_trade(uuid, uuid),
  public.artist_ranking(uuid, uuid),
  public.artist_link_results(uuid),
  public.artist_concert_results(uuid)
from public, anon, authenticated;
grant execute on function
  public.spare_copies(uuid, uuid),
  public.create_trade(uuid, uuid, uuid),
  public.accept_trade(uuid, uuid),
  public.cancel_trade(uuid, uuid),
  public.artist_ranking(uuid, uuid),
  public.artist_link_results(uuid),
  public.artist_concert_results(uuid)
to service_role;

commit;
