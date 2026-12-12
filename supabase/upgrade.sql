-- Brings a database created from an older schema.sql up to date. Run it in the SQL
-- Editor; running it again is harmless. It only replaces functions: no data changes.
-- A database created from the current schema.sql does not need it.
--
-- 1. Duplicates give points back: Common 5, Rare 15, Epic 50, Legendary 150.
-- 2. A Legendary is certain at the latest in the 10th pack since the last one.

begin;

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
  v_refund int;
  v_total_refund int := 0;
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
      v_refund := case v_card.rarity
        when 'common' then 5
        when 'rare' then 15
        when 'epic' then 50
        when 'legendary' then 150
      end;
    else
      v_refund := 0;
    end if;
    v_total_refund := v_total_refund + v_refund;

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
      'refund', v_refund
    );
  end loop;

  update public.profiles set points = points + v_total_refund where id = p_user_id;

  return jsonb_build_object(
    'pack_opening_id', v_opening_id,
    'points', v_profile.points - v_pack.cost_points + v_total_refund,
    'remaining', v_pack.remaining - 1,
    'cards', v_cards
  );
end;
$$;

commit;
