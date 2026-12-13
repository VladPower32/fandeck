-- FanDeck demo data. Run in the Supabase SQL Editor, after schema.sql.
--
-- 1. Create the demo account first: Authentication -> Users -> Add user,
--    email demo@fandeck.test, a password of your choice, "Auto Confirm User" on.
-- 2. Run this file. Run it again on the day of the demo, and after rehearsals:
--    the streak and the 30 days of history are relative to the day it runs.
--
-- WARNING: every run erases ALL cards, openings, completions, redemptions, favourites,
-- news and concerts, for every account, then rebuilds the catalog. Accounts, usernames and points are kept.
--
-- The 480 sim_fan_…@sim.fandeck.test accounts are simulated, whatever their username,
-- and cannot log in. Say so when presenting the figures.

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
  public.quest_completions, public.favorite_artists, public.artist_news,
  public.artist_referrals, public.ticket_clicks, public.card_votes, public.concert_locations, public.concerts, public.rewards, public.quests, public.packs,
  public.cards, public.artists;

delete from auth.users where email like 'sim\_fan\_%@sim.fandeck.test';

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------

insert into public.artists (name, genre, color, slug) values
  ('Nova Rece', 'trap', '#4CC9F0', 'nova-rece'),
  ('Mira Vânt', 'pop', '#F72585', 'mira-vant'),
  ('Dax Bloc', 'hip-hop', '#F77F00', 'dax-bloc'),
  ('Lumi', 'electro', '#9B5DE5', 'lumi');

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

-- Special cards with the artist: for coming through their link and for the first concert.
insert into public.cards (artist_id, title, rarity, special)
select a.id, a.name || kind.ending, 'epic', kind.special
from public.artists a
cross join (values (' în studio', 'link'), (' live', 'concert')) as kind (ending, special);

insert into public.packs (name, artist_id, cost_points, total_supply, remaining, restocked_on) values
  ('Pachet zilnic', null, 100, 1000, 640, (now() at time zone 'Europe/Bucharest')::date),
  ('Ediție de concert Nova Rece', (select id from public.artists where name = 'Nova Rece'), 250, 500, 87, null);

-- The same steps for every artist: more concerts and rarer cards bring the fan closer.
insert into public.rewards (
  artist_id, title, kind, requires_rarity, requires_all_cards, requires_concerts, stock
)
select
  a.id,
  r.title || case when r.is_named then a.name else '' end,
  r.kind::public.reward_kind,
  r.rarity::public.card_rarity,
  r.needs_all_cards,
  r.concerts,
  r.stock
from public.artists a
cross join (values
  ('10% reducere la merch ', true, 'merch', 'rare', false, 1, 80),
  ('Upgrade la Golden Circle', false, 'ticket', 'epic', false, 3, 12),
  ('Intrare la repetiții', false, 'ticket', 'legendary', false, 5, 5),
  ('Meet & greet cu ', true, 'meet_greet', null, true, 7, 2)
) as r (title, is_named, kind, rarity, needs_all_cards, concerts, stock);

-- Logging in, voting and sharing pay for one daily pack a day.
insert into public.quests (artist_id, type, title, points, checkin_code)
select
  id, 'concert_checkin'::public.quest_type, 'Check-in la concertul ' || name, 150,
  case name
    when 'Nova Rece' then 'NOVA2026'
    when 'Mira Vânt' then 'MIRA2026'
    when 'Dax Bloc' then 'DAX2026'
    when 'Lumi' then 'LUMI2026'
  end
from public.artists
union all
select null, 'daily_login', 'Intră zilnic în aplicație', 10, null
union all
select null, 'card_vote', 'Votează cardul zilei', 50, null
union all
select null, 'share', 'Distribuie colecția ta', 40, null;

-- The concerts of the last month and the next ones. Nova Rece plays today, for the demo.
-- The artists are invented, so the ticket link only opens the shop's first page.
insert into public.concerts (artist_id, city, venue, starts_at, ticket_url)
select
  a.id, c.city, c.venue,
  ((now() at time zone 'Europe/Bucharest')::date + c.in_days + time '20:00')
    at time zone 'Europe/Bucharest',
  'https://www.iabilet.ro/'
from (values
  ('Lumi', -25, 'București', 'Hala Neon'),
  ('Nova Rece', -21, 'Iași', 'Clubul Subsol'),
  ('Dax Bloc', -20, 'București', 'Scena din Cartier'),
  ('Mira Vânt', -14, 'Cluj-Napoca', 'Sala Albastră'),
  ('Nova Rece', -12, 'Sibiu', 'Clubul Subsol'),
  ('Nova Rece', -7, 'Brașov', 'Hala de Gheață'),
  ('Nova Rece', -3, 'Cluj-Napoca', 'Sala Mare'),
  ('Nova Rece', 0, 'București', 'Hala Neon'),
  ('Lumi', 5, 'Timișoara', 'Clubul Subsol'),
  ('Mira Vânt', 9, 'Constanța', 'Scena de pe Dig'),
  ('Dax Bloc', 12, 'Cluj-Napoca', 'Sala Albastră'),
  ('Nova Rece', 16, 'Timișoara', 'Sala Mare'),
  ('Lumi', 23, 'București', 'Hala Neon')
) as c (artist, in_days, city, venue)
join public.artists a on a.name = c.artist;

insert into public.artist_news (artist_id, kind, title, published_at)
select a.id, n.kind, n.title, now() - n.age
from (values
  ('Nova Rece', 'song', 'Zăpadă pe Boxe', interval '3 hours'),
  ('Lumi', 'album', 'Orașul de Neon', interval '1 day'),
  ('Mira Vânt', 'concert', 'Turneul Vară Târzie', interval '2 days'),
  ('Dax Bloc', 'song', 'Etajul Zece', interval '4 days')
) as n (artist, kind, title, age)
join public.artists a on a.name = n.artist;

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
from generate_series(1, 480) n;

-- Everyone who comes to the concerts. The first 200 also use the rest of the app.
create temp table crowd on commit drop as
select
  u.id,
  row_number() over (order by u.email) as n,
  0.3 + random() as activity
from auth.users u
where u.email like 'sim\_fan\_%@sim.fandeck.test';

create temp table sim_fans on commit drop as
select * from crowd where n <= 200;

create temp table seed_days on commit drop as
select
  n as days_ago,
  (now() at time zone 'Europe/Bucharest')::date - n as day
from generate_series(1, 30) n;

-- Fans who came through an artist's link.
insert into public.artist_referrals (user_id, artist_id, source, joined_at)
select
  f.id, a.id,
  (array['instagram', 'instagram', 'instagram', 'youtube', 'youtube', 'tiktok', 'tiktok', 'other'])[1 + floor(random() * 8)::int],
  now() - interval '1 hour' - random() * interval '29 days'
from sim_fans f
cross join public.artists a
where random() < f.activity * 0.2;

-- Favourite artists, by popularity.
insert into public.favorite_artists (user_id, artist_id)
select f.id, a.id
from sim_fans f
cross join public.artists a
where random() < f.activity * case a.name
    when 'Nova Rece' then 0.75
    when 'Mira Vânt' then 0.55
    when 'Dax Bloc' then 0.45
    else 0.35
  end;

insert into public.favorite_artists (user_id, artist_id)
select user_id, artist_id from public.artist_referrals
on conflict do nothing;

-- Check-ins at the concerts of the last month.
insert into public.quest_completions (user_id, quest_id, day, completed_at)
select
  f.id, q.id, d.day,
  (d.day + time '19:00' + random() * interval '3 hours') at time zone 'Europe/Bucharest'
from (values
  ('Nova Rece', 7, 0.55),
  ('Nova Rece', 21, 0.35),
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

-- Two concerts for the invoices in the artist dashboard: a full one, and one under the
-- 50 fans of the guarantee.
insert into public.quest_completions (user_id, quest_id, day, completed_at)
select
  f.id, q.id, d.day,
  (d.day + time '19:00' + random() * interval '3 hours') at time zone 'Europe/Bucharest'
from (values (3, 400), (12, 30)) as concert (days_ago, fans)
join seed_days d on d.days_ago = concert.days_ago
cross join (select id, row_number() over (order by random()) as place from crowd) f
join public.artists a on a.name = 'Nova Rece'
join public.quests q on q.artist_id = a.id and q.type = 'concert_checkin'
where f.place <= concert.fans;

-- Most of the fans who only came to the concerts follow the artist too.
insert into public.favorite_artists (user_id, artist_id)
select f.id, a.id
from crowd f
join public.artists a on a.name = 'Nova Rece'
where f.n > 200 and random() < f.activity * 0.75;

-- Today's votes, so that the first real vote already has something to compare with.
insert into public.card_votes (user_id, day, card_id)
select
  f.id, (now() at time zone 'Europe/Bucharest')::date,
  (public.daily_vote_cards())[case when random() < 0.6 then 1 else 2 end]
from sim_fans f
where random() < f.activity * 0.5;

insert into public.quest_completions (user_id, quest_id, day, completed_at)
select v.user_id, q.id, v.day, now()
from public.card_votes v
cross join public.quests q
where q.type = 'card_vote';

-- Ticket pages opened: by most fans who then came, by some who did not, and by now also
-- for the next concerts. Nobody opens one in the future or after the concert.
insert into public.ticket_clicks (user_id, concert_id, clicked_at)
select
  f.id, c.id,
  least(c.starts_at, now()) - interval '1 hour' - random() * interval '5 days'
from crowd f
cross join public.concerts c
left join public.quests q on q.artist_id = c.artist_id and q.type = 'concert_checkin'
left join public.quest_completions qc
  on qc.user_id = f.id and qc.quest_id = q.id
  and qc.day = (c.starts_at at time zone 'Europe/Bucharest')::date
left join public.favorite_artists fav on fav.user_id = f.id and fav.artist_id = c.artist_id
where random() < case
    when qc.id is not null then 0.8
    when fav.user_id is not null then 0.25
    else 0.03
  end;

update public.profiles p
set
  -- 40 names with 12 endings give 480 different usernames.
  username = (array[
    'andreea', 'vlad', 'ioana', 'radu', 'bianca', 'mihai', 'teo', 'alexia', 'stefan', 'daria',
    'luca', 'ana', 'matei', 'ilinca', 'tudor', 'sonia', 'rares', 'mara', 'darius', 'iris',
    'david', 'carla', 'horia', 'eva', 'paul', 'delia', 'robert', 'miruna', 'cezar', 'alma',
    'filip', 'denisa', 'sorin', 'amalia', 'victor', 'irina', 'edi', 'corina', 'dragos', 'nora'
  ])[1 + (f.n::int - 1) % 40] || (array['_07', '.live', '_buc', '23', 'xo', '_ro', '.fan', '99', 'zz', '_ok', '.mp3', '_11'])[1 + (f.n::int - 1) / 40],
  points = floor(random() * 501)::int, -- the balance stops at 500
  streak_days = 1 + floor(random() * 6)::int,
  last_active_date = (
    select max(qc.day) from public.quest_completions qc where qc.user_id = p.id
  )
from crowd f
where p.id = f.id;

-- ---------------------------------------------------------------------------
-- demo_fan: 340 of 500 points, 12-day streak up to yesterday, today's quests still open
-- ---------------------------------------------------------------------------

update public.profiles
set
  username = 'demo_fan',
  points = 340,
  sparks = 60, -- enough to make one Rare card on stage
  streak_days = 12,
  last_active_date = (now() at time zone 'Europe/Bucharest')::date - 1,
  demo_force_rarity = 'epic',
  news_seen_at = null,
  share_code = null
where id = (select id from auth.users where email = 'demo@fandeck.test');

insert into public.favorite_artists (user_id, artist_id)
select p.id, a.id
from public.profiles p
join public.artists a on a.name in ('Nova Rece', 'Lumi')
where p.username = 'demo_fan';

insert into public.quest_completions (user_id, quest_id, day, completed_at)
select p.id, q.id, d.day, (d.day + time '18:00') at time zone 'Europe/Bucharest'
from public.profiles p
cross join public.quests q
cross join seed_days d
-- Sharing is what kept the streak: the daily login alone does not count for it.
where p.username = 'demo_fan' and q.type in ('daily_login', 'share') and d.days_ago <= 12;

-- Two Nova Rece concerts: the next check-in is the third, which a better seat asks for.
insert into public.quest_completions (user_id, quest_id, day, completed_at)
select p.id, q.id, d.day, (d.day + time '20:00') at time zone 'Europe/Bucharest'
from public.profiles p
cross join public.quests q
join public.artists a on a.id = q.artist_id
join seed_days d on d.days_ago in (7, 21)
where p.username = 'demo_fan' and q.type = 'concert_checkin' and a.name = 'Nova Rece';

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
  where special is null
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

-- demo_fan's 9 cards from packs: Scara B twice, ready to trade on stage, and exactly one Rare, from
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

-- Special cards: at the first check-in of each fan, and for coming through a link.
insert into seed_cards (opening_id, user_id, opened_at, card_id)
select null::uuid, first_visit.user_id, first_visit.at, c.id
from (
  select qc.user_id, q.artist_id, min(qc.completed_at) as at
  from public.quest_completions qc
  join public.quests q on q.id = qc.quest_id
  where q.type = 'concert_checkin'
  group by qc.user_id, q.artist_id
) first_visit
join public.cards c on c.artist_id = first_visit.artist_id and c.special = 'concert'
union all
select null::uuid, ar.user_id, ar.joined_at, c.id
from public.artist_referrals ar
join public.cards c on c.artist_id = ar.artist_id and c.special = 'link';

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
      where uc.user_id = f.id and c.artist_id = r.artist_id
        and c.special is null and c.rarity >= r.requires_rarity
    ))
    and public.concerts_attended(f.id, r.artist_id) >= coalesce(r.requires_concerts, 0)
    and (not r.requires_all_cards or not exists (
      select 1 from public.cards c
      where c.artist_id = r.artist_id and c.special is null
        and not exists (
          select 1 from public.user_cards uc where uc.user_id = f.id and uc.card_id = c.id
        )
    ))
) e
where e.n <= case e.kind when 'merch' then 40 when 'ticket' then 15 else 3 end;

commit;
