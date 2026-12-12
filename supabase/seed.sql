-- FanDeck demo data. Run in the Supabase SQL Editor, after schema.sql.
--
-- 1. Create the demo account first: Authentication -> Users -> Add user,
--    email demo@fandeck.test, a password of your choice, "Auto Confirm User" on.
-- 2. Run this file. Run it again on the day of the demo, and after rehearsals:
--    the streak and the 30 days of history are relative to the day it runs.
--
-- WARNING: every run erases ALL cards, openings, completions and redemptions, for
-- every account, then rebuilds the catalog. Accounts, usernames and points are kept.
--
-- The 200 "sim_fan" accounts are simulated and cannot log in.

begin;

do $$
begin
  if not exists (select 1 from auth.users where email = 'demo@fandeck.test') then
    raise exception 'Create the user demo@fandeck.test first (Authentication -> Users -> Add user).';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reset
-- ---------------------------------------------------------------------------

truncate
  public.trade_offers, public.reward_redemptions, public.user_cards, public.pack_openings,
  public.quest_completions, public.rewards, public.quests, public.packs,
  public.cards, public.artists;

delete from auth.users where email like 'sim\_fan\_%@sim.fandeck.test';

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------

insert into public.artists (name, genre, color) values
  ('Nova Rece', 'trap', '#4CC9F0'),
  ('Mira Vânt', 'pop', '#F72585'),
  ('Dax Bloc', 'hip-hop', '#F77F00'),
  ('Lumi', 'electro', '#9B5DE5');

-- Per artist: 4 common, 2 rare, 1 epic, 1 legendary.
insert into public.cards (artist_id, title, rarity, max_supply)
select
  a.id,
  c.title,
  c.rarity::public.card_rarity,
  case c.rarity when 'rare' then 500 when 'epic' then 250 when 'legendary' then 50 end
from (values
  ('Nova Rece', 'Prima Ninsoare', 'common'),
  ('Nova Rece', 'Stație Goală', 'common'),
  ('Nova Rece', 'Garaj 3 AM', 'common'),
  ('Nova Rece', 'Hanorac Gri', 'common'),
  ('Nova Rece', 'Neon Înghețat', 'rare'),
  ('Nova Rece', 'Backstage Polar', 'rare'),
  ('Nova Rece', 'Supernova pe Scenă', 'epic'),
  ('Nova Rece', 'Zero Absolut', 'legendary'),
  ('Mira Vânt', 'Zmeu Roșu', 'common'),
  ('Mira Vânt', 'Geam Deschis', 'common'),
  ('Mira Vânt', 'Vară Târzie', 'common'),
  ('Mira Vânt', 'Polaroid', 'common'),
  ('Mira Vânt', 'Rochie de Furtună', 'rare'),
  ('Mira Vânt', 'Refren în Ploaie', 'rare'),
  ('Mira Vânt', 'Ochiul Furtunii', 'epic'),
  ('Mira Vânt', 'Vântul Meu', 'legendary'),
  ('Dax Bloc', 'Scara B', 'common'),
  ('Dax Bloc', 'Cypher în Curte', 'common'),
  ('Dax Bloc', 'Lift Defect', 'common'),
  ('Dax Bloc', 'Microfon Vechi', 'common'),
  ('Dax Bloc', 'Graffiti Auriu', 'rare'),
  ('Dax Bloc', 'Ultimul Etaj', 'rare'),
  ('Dax Bloc', 'Regele Cartierului', 'epic'),
  ('Dax Bloc', 'Blocul de Aur', 'legendary'),
  ('Lumi', 'Bec Pâlpâind', 'common'),
  ('Lumi', 'Primul Sintetizator', 'common'),
  ('Lumi', 'Linie Violet', 'common'),
  ('Lumi', 'Cablu Jack', 'common'),
  ('Lumi', 'Laser Verde', 'rare'),
  ('Lumi', 'Puls 128', 'rare'),
  ('Lumi', 'Aurora Digitală', 'epic'),
  ('Lumi', 'Lumină Totală', 'legendary')
) as c (artist, title, rarity)
join public.artists a on a.name = c.artist;

insert into public.packs (name, artist_id, cost_points, total_supply, remaining) values
  ('Pachet zilnic', null, 100, 1000, 640),
  ('Ediție de concert Nova Rece', (select id from public.artists where name = 'Nova Rece'), 250, 500, 87);

insert into public.rewards (artist_id, title, kind, requires_card_id, requires_rarity, cost_points, stock)
select
  a.id,
  r.title,
  r.kind::public.reward_kind,
  (select c.id from public.cards c where c.artist_id = a.id and c.title = r.card),
  r.rarity::public.card_rarity,
  r.cost,
  r.stock
from public.artists a
cross join (values
  ('20% reducere la merch Nova Rece', 'merch', null, 'rare', null::int, 160),
  ('Upgrade la loc în fața scenei', 'ticket', null, null, 1500, 25),
  ('Meet & greet cu Nova Rece', 'meet_greet', 'Zero Absolut', null, null, 5)
) as r (title, kind, card, rarity, cost, stock)
where a.name = 'Nova Rece';

-- The clip is Big Buck Bunny (Blender Foundation, Creative Commons Attribution),
-- a stand-in until the organisers provide the real ones.
insert into public.quests (artist_id, type, title, points, youtube_video_id, min_seconds, checkin_code)
select id, 'youtube_watch'::public.quest_type, 'Urmărește clipul ' || name, 50, 'aqz-KE-bpKQ', 60, null
from public.artists
union all
select
  id, 'concert_checkin', 'Check-in la concertul ' || name, 150, null, null,
  case name
    when 'Nova Rece' then 'NOVA2026'
    when 'Mira Vânt' then 'MIRA2026'
    when 'Dax Bloc' then 'DAX2026'
    when 'Lumi' then 'LUMI2026'
  end
from public.artists
union all
select null, 'daily_login', 'Intră zilnic în aplicație', 10, null, null, null
union all
select null, 'share', 'Distribuie colecția ta', 20, null, null, null;

-- ---------------------------------------------------------------------------
-- Simulated fans and their last 30 days
-- ---------------------------------------------------------------------------

-- The trigger on auth.users creates the profiles. The empty token columns are
-- required: Supabase Auth cannot read users that have null there.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  'sim_fan_' || lpad(n::text, 3, '0') || '@sim.fandeck.test', '', now(),
  '{"provider": "email", "providers": ["email"]}', '{}',
  now() - interval '31 days', now() - interval '31 days', '', '', '', ''
from generate_series(1, 200) n;

create temp table sim_fans on commit drop as
select
  u.id,
  row_number() over (order by u.email) as n,
  0.3 + random() as activity
from auth.users u
where u.email like 'sim\_fan\_%@sim.fandeck.test';

create temp table seed_days on commit drop as
select
  n as days_ago,
  (now() at time zone 'Europe/Bucharest')::date - n as day
from generate_series(1, 30) n;

-- Video views: popularity differs per artist and grows towards today.
insert into public.quest_completions (user_id, quest_id, day, seconds_watched, completed_at)
select
  f.id, q.id, d.day, 60 + floor(random() * 240)::int,
  (d.day + time '10:00' + random() * interval '13 hours') at time zone 'Europe/Bucharest'
from sim_fans f
cross join seed_days d
cross join public.quests q
join public.artists a on a.id = q.artist_id
where q.type = 'youtube_watch'
  and random() < f.activity * (1.3 - d.days_ago / 30.0) * case a.name
    when 'Nova Rece' then 0.20
    when 'Mira Vânt' then 0.14
    when 'Dax Bloc' then 0.10
    else 0.07
  end;

-- Check-ins: each artist had one concert.
insert into public.quest_completions (user_id, quest_id, day, completed_at)
select
  f.id, q.id, d.day,
  (d.day + time '19:00' + random() * interval '3 hours') at time zone 'Europe/Bucharest'
from (values
  ('Nova Rece', 7, 0.55),
  ('Mira Vânt', 14, 0.40),
  ('Dax Bloc', 20, 0.30),
  ('Lumi', 25, 0.20)
) as concert (artist, days_ago, attendance)
join public.artists a on a.name = concert.artist
join public.quests q on q.artist_id = a.id and q.type = 'concert_checkin'
join seed_days d on d.days_ago = concert.days_ago
cross join sim_fans f
-- activity averages 0.8, so 1.25 keeps the attendance rates above. Depending on f
-- also makes Postgres roll random() per fan rather than once per concert.
where random() < concert.attendance * f.activity * 1.25;

update public.profiles p
set
  username = 'sim_fan_' || lpad(f.n::text, 3, '0'),
  points = floor(random() * 900)::int,
  streak_days = 1 + floor(random() * 6)::int,
  last_active_date = (
    select max(qc.day) from public.quest_completions qc where qc.user_id = p.id
  )
from sim_fans f
where p.id = f.id;

-- ---------------------------------------------------------------------------
-- demo_fan: 340 points, 12-day streak up to yesterday, today's quests still open
-- ---------------------------------------------------------------------------

update public.profiles
set
  username = 'demo_fan',
  points = 340,
  sparks = 60, -- enough to make one Rare card on stage
  streak_days = 12,
  last_active_date = (now() at time zone 'Europe/Bucharest')::date - 1,
  demo_force_rarity = 'epic'
where id = (select id from auth.users where email = 'demo@fandeck.test');

insert into public.quest_completions (user_id, quest_id, day, completed_at)
select p.id, q.id, d.day, (d.day + time '18:00') at time zone 'Europe/Bucharest'
from public.profiles p
cross join public.quests q
cross join seed_days d
where p.username = 'demo_fan' and q.type = 'daily_login' and d.days_ago <= 12;

-- ---------------------------------------------------------------------------
-- Pack openings, matching the supply already sold: 360 daily and 413 concert packs
-- ---------------------------------------------------------------------------

-- The first 3 daily packs belong to demo_fan (9 cards), the rest to simulated fans.
create temp table seed_openings on commit drop as
select
  gen_random_uuid() as id,
  o.n,
  o.pack_id,
  o.artist_id,
  o.cost_points,
  o.is_demo,
  case
    when o.is_demo then (select id from public.profiles where username = 'demo_fan')
    else f.id
  end as user_id,
  case
    when o.is_demo then now() - interval '2 days' * o.n
    -- Concert packs went on sale at the Nova Rece concert, 7 days ago.
    when o.artist_id is not null then now() - interval '1 hour' - random() * interval '6 days'
    else now() - interval '1 hour' - random() * interval '29 days'
  end as opened_at
from (
  select
    p.id as pack_id, p.artist_id, p.cost_points, s.n,
    p.artist_id is null and s.n <= 3 as is_demo,
    1 + floor(random() * 200)::int as fan_n
  from public.packs p
  cross join lateral generate_series(1, p.total_supply - p.remaining) as s (n)
) o
join sim_fans f on f.n = o.fan_n;

insert into public.pack_openings (id, user_id, pack_id, points_spent, opened_at)
select id, user_id, pack_id, cost_points, opened_at from seed_openings;

-- Simulated cards follow the real drop rates (70/20/8/2). Walking through 0..99 in
-- steps of 37 gives those exact shares, so no card can exceed its max_supply.
create temp table seed_cards on commit drop as
with slots as (
  select
    o.id as opening_id, o.user_id, o.opened_at,
    ((o.n * 3 + slot) * 37) % 100 as roll,
    coalesce(
      o.artist_id,
      (array(select id from public.artists order by name))[1 + floor(random() * 4)::int]
    ) as artist_id,
    random() as pick
  from seed_openings o
  cross join generate_series(0, 2) slot
  where not o.is_demo
),
pool as (
  select
    id, artist_id, rarity,
    row_number() over (partition by artist_id, rarity order by title) as n,
    count(*) over (partition by artist_id, rarity) as size
  from public.cards
)
select s.opening_id, s.user_id, s.opened_at, pool.id as card_id
from slots s
join pool
  on pool.artist_id = s.artist_id
  and pool.rarity = (case
    when s.roll < 70 then 'common'
    when s.roll < 90 then 'rare'
    when s.roll < 98 then 'epic'
    else 'legendary'
  end)::public.card_rarity
  and pool.n = 1 + floor(s.pick * pool.size)::int;

-- demo_fan's 9 cards: Scara B twice, ready to trade on stage, and exactly one Rare, from
-- Nova Rece, so the merch discount is already unlocked and the Epic opened on stage is the first one.
insert into seed_cards (opening_id, user_id, opened_at, card_id)
select o.id, o.user_id, o.opened_at, c.id
from (values
  (3, 'Prima Ninsoare'), (3, 'Zmeu Roșu'), (3, 'Scara B'),
  (2, 'Garaj 3 AM'), (2, 'Scara B'), (2, 'Polaroid'),
  (1, 'Cypher în Curte'), (1, 'Bec Pâlpâind'), (1, 'Neon Înghețat')
) as d (opening, title)
join seed_openings o on o.is_demo and o.n = d.opening
join public.cards c on c.title = d.title;

-- Serials follow the order in which the cards were obtained.
insert into public.user_cards (user_id, card_id, serial, pack_opening_id, obtained_at)
select
  user_id, card_id,
  row_number() over (partition by card_id order by opened_at, opening_id, random()),
  opening_id, opened_at
from seed_cards;

update public.cards c
set minted = (select count(*) from public.user_cards uc where uc.card_id = c.id);

-- Open trade offers from simulated fans who have the card twice. demo_fan can accept
-- the first two with the second Scara B.
insert into public.trade_offers (user_id, card_id, wanted_card_id)
select owner.user_id, given.id, wanted.id
from (values
  ('Microfon Vechi', 'Scara B'),
  ('Hanorac Gri', 'Scara B'),
  ('Cablu Jack', 'Prima Ninsoare'),
  ('Vară Târzie', 'Polaroid'),
  ('Laser Verde', 'Neon Înghețat'),
  ('Ultimul Etaj', 'Backstage Polar')
) as t (given, wanted)
join public.cards given on given.title = t.given
join public.cards wanted on wanted.title = t.wanted
cross join lateral (
  select uc.user_id
  from public.user_cards uc
  join sim_fans f on f.id = uc.user_id
  where uc.card_id = given.id
  group by uc.user_id
  having count(*) > 1
  order by count(*) desc, uc.user_id
  limit 1
) owner;

-- ---------------------------------------------------------------------------
-- Redemptions by simulated fans. demo_fan has none, so they can redeem live.
-- ---------------------------------------------------------------------------

insert into public.reward_redemptions (user_id, reward_id, code, redeemed_at)
select
  e.user_id, e.reward_id,
  'FAN-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 10)),
  now() - random() * interval '1 hour'
from (
  select
    f.id as user_id, r.id as reward_id, r.kind,
    row_number() over (partition by r.id order by random()) as n
  from sim_fans f
  cross join public.rewards r
  where (r.requires_rarity is null or exists (
      select 1 from public.user_cards uc
      join public.cards c on c.id = uc.card_id
      where uc.user_id = f.id and c.artist_id = r.artist_id and c.rarity >= r.requires_rarity
    ))
    and (r.requires_card_id is null or exists (
      select 1 from public.user_cards uc
      where uc.user_id = f.id and uc.card_id = r.requires_card_id
    ))
) e
where e.n <= case e.kind when 'merch' then 40 when 'ticket' then 15 else 3 end;

commit;
