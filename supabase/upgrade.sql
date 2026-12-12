-- Brings a database created from an older schema.sql up to date. Run it in the SQL
-- Editor; running it again is harmless. Cards, points and history stay as they are.
-- A database created from the current schema.sql does not need it.
--
-- 1. Duplicates give Scântei: Common 5, Rare 15, Epic 50, Legendary 150. They make
--    missing cards: Common 20, Rare 60, Epic 200, Legendary 600.
-- 2. A Legendary is certain at the latest in the 10th pack since the last one.
-- 3. Fans can trade duplicates, one for one, within the same rarity.
-- 4. Each artist has a ranking of fans.

begin;

alter table public.profiles
add column if not exists sparks int not null default 0 check (sparks >= 0);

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
  v_cards jsonb := '[]';
begin
  select * into v_profile from public.profiles where id = p_user_id for no key update;
  if not found then raise exception 'profile_not_found'; end if;

  select * into v_pack from public.packs where id = p_pack_id for no key update;
  if not found then raise exception 'pack_not_found'; end if;
  if v_pack.ends_at <= now() then raise exception 'pack_expired'; end if;
  if v_pack.remaining = 0 then raise exception 'pack_sold_out'; end if;
  if v_profile.points < v_pack.cost_points then raise exception 'not_enough_points'; end if;

  v_needs_legendary := public.packs_until_legendary(p_user_id) = 1;

  update public.packs set remaining = remaining - 1 where id = p_pack_id;
  update public.profiles set points = points - v_pack.cost_points where id = p_user_id;

  insert into public.pack_openings (user_id, pack_id, points_spent)
  values (p_user_id, p_pack_id, v_pack.cost_points)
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
    'points', v_profile.points - v_pack.cost_points,
    'sparks', v_profile.sparks + v_total_sparks,
    'remaining', v_pack.remaining - 1,
    'cards', v_cards
  );
end;
$$;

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

-- The top 10 fans of an artist, by points earned from that artist's quests in the last
-- 30 days, plus the asking fan's own row when they are further down.
create or replace function public.artist_ranking(p_artist_id uuid, p_user_id uuid)
returns table (place int, username text, points int, is_me boolean)
language sql
stable
set search_path = ''
as $$
  with ranked as (
    select
      qc.user_id,
      sum(q.points)::int as points,
      (row_number() over (order by sum(q.points) desc, qc.user_id))::int as place
    from public.quest_completions qc
    join public.quests q on q.id = qc.quest_id
    where q.artist_id = p_artist_id
      and qc.day > (now() at time zone 'Europe/Bucharest')::date - 30
    group by qc.user_id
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
  public.artist_ranking(uuid, uuid)
from public, anon, authenticated;
grant execute on function
  public.spare_copies(uuid, uuid),
  public.create_trade(uuid, uuid, uuid),
  public.accept_trade(uuid, uuid),
  public.cancel_trade(uuid, uuid),
  public.artist_ranking(uuid, uuid)
to service_role;

commit;
