-- =====================================================================
-- ФК УКУ: початкова схема бази даних (етап 1 + заготовки для наступних етапів)
-- Запуск: Supabase → SQL Editor → вставити весь файл → Run.
-- Файл можна безпечно запускати лише один раз на порожньому проєкті.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Рівні доступу (права) — окремо від ролей-ярликів
--    admin  — повне керування (Адмін, Президент)
--    member — участь і голосування (Гравці, Тренер)
--    viewer — лише перегляд (Вболівальник)
-- ---------------------------------------------------------------------
create type public.access_level as enum ('viewer', 'member', 'admin');

-- ---------------------------------------------------------------------
-- 2. Налаштування клубу (один рядок)
-- ---------------------------------------------------------------------
create table public.app_settings (
  id               boolean primary key default true check (id),
  team_name        text not null default 'ФК УКУ',
  emblem_url       text,
  telegram_chat_id bigint,          -- для майбутнього Telegram-бота
  updated_at       timestamptz not null default now()
);
insert into public.app_settings (id) values (true);

-- ---------------------------------------------------------------------
-- 3. Учасники клубу (профіль прив'язаний до auth.users)
-- ---------------------------------------------------------------------
create table public.members (
  id                uuid primary key references auth.users (id) on delete cascade,
  telegram_id       bigint not null unique,
  telegram_username text,
  first_name        text not null default '',
  last_name         text not null default '',
  nickname          text,
  birth_date        date,
  photo_url         text,
  phone             text,
  jersey_number     smallint check (jersey_number between 0 and 99),
  bio               text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. Ролі-ярлики. Кожна роль дає певний рівень доступу.
--    Ефективний доступ учасника = найвищий рівень серед його ролей.
-- ---------------------------------------------------------------------
create table public.roles (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  access_level public.access_level not null default 'member',
  sort_order   int not null default 100,
  is_system    boolean not null default false,  -- системні ролі не можна видалити
  created_at   timestamptz not null default now()
);

insert into public.roles (name, access_level, sort_order, is_system) values
  ('Адмін',         'admin',  1, true),
  ('Президент',     'admin',  2, true),
  ('Тренер',        'member', 3, true),
  ('Воротар',       'member', 4, true),
  ('Польовий',      'member', 5, true),
  ('Вболівальник',  'viewer', 6, true);

create table public.member_roles (
  member_id   uuid not null references public.members (id) on delete cascade,
  role_id     uuid not null references public.roles (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (member_id, role_id)
);

-- ---------------------------------------------------------------------
-- 5. Запрошення (реєстрація лише за посиланням)
-- ---------------------------------------------------------------------
create table public.invites (
  id            uuid primary key default gen_random_uuid(),
  token         text not null unique default replace(gen_random_uuid()::text, '-', ''),
  note          text,
  default_role_id uuid references public.roles (id) on delete set null,
  max_uses      int not null default 30 check (max_uses > 0),
  uses          int not null default 0,
  expires_at    timestamptz not null default now() + interval '14 days',
  revoked       boolean not null default false,
  created_by    uuid references public.members (id) on delete set null,
  created_at    timestamptz not null default now()
);

-- =====================================================================
-- МАЙБУТНІ ЕТАПИ (таблиці створюються зараз, інтерфейс з'явиться пізніше)
-- =====================================================================

-- Сезони
create table public.seasons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,                 -- напр. «2026/27»
  starts_on   date,
  ends_on     date,
  is_current  boolean not null default false,
  created_at  timestamptz not null default now()
);
create unique index seasons_one_current on public.seasons (is_current) where is_current;

-- Події календаря: тренування, ігри, свята (весілля тощо), інше
create type public.event_type as enum ('training', 'game', 'celebration', 'other');

create table public.events (
  id            uuid primary key default gen_random_uuid(),
  type          public.event_type not null default 'other',
  title         text not null,
  description   text,
  starts_at     timestamptz not null,
  ends_at       timestamptz,
  location      text,
  season_id     uuid references public.seasons (id) on delete set null,
  rsvp_enabled  boolean not null default false,   -- голосування «буду / не буду»
  bag_carrier_slots smallint not null default 0,  -- скільки пакетоносців потрібно
  created_by    uuid references public.members (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index events_starts_at_idx on public.events (starts_at);

-- Відповіді «буду / не буду / можливо»
create type public.rsvp_status as enum ('going', 'not_going', 'maybe');

create table public.event_rsvps (
  event_id   uuid not null references public.events (id) on delete cascade,
  member_id  uuid not null references public.members (id) on delete cascade,
  status     public.rsvp_status not null,
  updated_at timestamptz not null default now(),
  primary key (event_id, member_id)
);

-- Фактична відвідуваність (позначає адмін)
create table public.event_attendance (
  event_id   uuid not null references public.events (id) on delete cascade,
  member_id  uuid not null references public.members (id) on delete cascade,
  attended   boolean not null default true,
  primary key (event_id, member_id)
);

-- Пакетоносці (хто приносить пакет зі смаколиками)
create table public.bag_carriers (
  event_id      uuid not null references public.events (id) on delete cascade,
  member_id     uuid not null references public.members (id) on delete cascade,
  self_assigned boolean not null default false,
  assigned_by   uuid references public.members (id) on delete set null,
  notified_at   timestamptz,                    -- коли надіслано нагадування
  created_at    timestamptz not null default now(),
  primary key (event_id, member_id)
);

-- Команди ліги (суперники й ми самі) — для турнірної таблиці
create table public.teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  logo_url   text,
  is_us      boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index teams_one_us on public.teams (is_us) where is_us;
insert into public.teams (name, is_us) values ('ФК УКУ', true);

-- Матчі (наші й чужі, для таблиці сезону)
create table public.matches (
  id            uuid primary key default gen_random_uuid(),
  season_id     uuid references public.seasons (id) on delete set null,
  event_id      uuid references public.events (id) on delete set null,  -- лише для наших ігор
  home_team_id  uuid not null references public.teams (id),
  away_team_id  uuid not null references public.teams (id),
  home_score    smallint check (home_score >= 0),
  away_score    smallint check (away_score >= 0),
  played_at     timestamptz,
  round         text,
  created_at    timestamptz not null default now(),
  check (home_team_id <> away_team_id)
);

-- Наш склад на матч
create table public.match_lineups (
  match_id      uuid not null references public.matches (id) on delete cascade,
  member_id     uuid not null references public.members (id) on delete cascade,
  is_goalkeeper boolean not null default false,
  clean_sheet   boolean not null default false,   -- «сухий» матч (редагує адмін)
  primary key (match_id, member_id)
);

-- Результативні дії (лише наших гравців)
create type public.match_action as enum ('goal', 'assist', 'yellow_card', 'red_card', 'own_goal');

create table public.match_actions (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  member_id  uuid not null references public.members (id) on delete cascade,
  action     public.match_action not null,
  minute     smallint,
  created_at timestamptz not null default now()
);
create index match_actions_member_idx on public.match_actions (member_id);

-- Голосування «Джміль матчу»
create type public.poll_status as enum ('open', 'closed');

create table public.mvp_polls (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null unique references public.matches (id) on delete cascade,
  opens_at   timestamptz not null default now(),
  closes_at  timestamptz not null,
  status     public.poll_status not null default 'open',
  created_at timestamptz not null default now()
);

create table public.mvp_votes (
  poll_id      uuid not null references public.mvp_polls (id) on delete cascade,
  voter_id     uuid not null references public.members (id) on delete cascade,
  candidate_id uuid not null references public.members (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (poll_id, voter_id),
  check (voter_id <> candidate_id)
);

-- Підсумки голосування: місце 1 = «Джміль матчу», очки 3/2/1.
-- При рівній кількості голосів кілька людей отримують одне місце.
create table public.mvp_results (
  poll_id   uuid not null references public.mvp_polls (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  votes     int not null,
  place     smallint not null check (place between 1 and 3),
  points    smallint not null,
  primary key (poll_id, member_id)
);

-- =====================================================================
-- ДОПОМІЖНІ ФУНКЦІЇ
-- =====================================================================

-- Рівень доступу поточного користувача (null, якщо не учасник або неактивний)
create or replace function public.my_access()
returns public.access_level
language sql stable security definer set search_path = public
as $$
  select r.access_level
  from public.member_roles mr
  join public.roles r on r.id = mr.role_id
  join public.members m on m.id = mr.member_id
  where mr.member_id = auth.uid() and m.is_active
  order by r.access_level desc
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.my_access() = 'admin', false); $$;

create or replace function public.is_participant()   -- гравець, тренер або адмін
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.my_access() >= 'member', false); $$;

create or replace function public.is_club_member()   -- будь-хто з клубу, включно з уболівальниками
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.members where id = auth.uid() and is_active); $$;

-- Ефективний рівень доступу для кожного учасника (для інтерфейсу)
create or replace view public.member_access
with (security_invoker = true) as
select m.id as member_id,
       coalesce((select r.access_level
                 from public.member_roles mr
                 join public.roles r on r.id = mr.role_id
                 where mr.member_id = m.id
                 order by r.access_level desc
                 limit 1),
                'viewer'::public.access_level) as access_level
from public.members m;

-- Автоматичне оновлення updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger members_touch before update on public.members
  for each row execute function public.touch_updated_at();
create trigger events_touch before update on public.events
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.app_settings
  for each row execute function public.touch_updated_at();

-- Захист: не можна забрати роль «Адмін» в останнього адміна
create or replace function public.protect_last_admin()
returns trigger language plpgsql security definer set search_path = public as $$
declare remaining int;
begin
  select count(distinct mr.member_id) into remaining
  from public.member_roles mr
  join public.roles r on r.id = mr.role_id
  join public.members m on m.id = mr.member_id
  where r.access_level = 'admin' and m.is_active
    and not (mr.member_id = old.member_id and mr.role_id = old.role_id);
  if remaining = 0 then
    raise exception 'Не можна забрати права в останнього адміністратора';
  end if;
  return old;
end; $$;

create trigger member_roles_protect_last_admin
  before delete on public.member_roles
  for each row
  when (pg_trigger_depth() = 0)
  execute function public.protect_last_admin();

-- Захист системних ролей від видалення
create or replace function public.protect_system_roles()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' and old.is_system then
    raise exception 'Системну роль «%» не можна видалити', old.name;
  end if;
  if tg_op = 'UPDATE' and old.is_system
     and (new.access_level <> old.access_level or new.is_system <> old.is_system) then
    raise exception 'Права системної ролі «%» змінювати не можна', old.name;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end; $$;

create trigger roles_protect_system before update or delete on public.roles
  for each row execute function public.protect_system_roles();

-- Таблиця рейтингу сезону за «Джмелем»
create or replace view public.season_mvp_standings
with (security_invoker = true) as
select ma.season_id, r.member_id,
       sum(r.points)::int                      as points,
       count(*) filter (where r.place = 1)::int as bumblebee_awards
from public.mvp_results r
join public.mvp_polls p on p.id = r.poll_id
join public.matches ma on ma.id = p.match_id
group by ma.season_id, r.member_id;

-- =====================================================================
-- ПРАВА ДОСТУПУ (Row Level Security)
-- =====================================================================
-- Явні дозволи для Data API (RLS нижче все одно обмежує доступ до рядків)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.app_settings to anon;
grant execute on all functions in schema public to anon, authenticated;

alter table public.app_settings     enable row level security;
alter table public.members          enable row level security;
alter table public.roles            enable row level security;
alter table public.member_roles     enable row level security;
alter table public.invites          enable row level security;
alter table public.seasons          enable row level security;
alter table public.events           enable row level security;
alter table public.event_rsvps      enable row level security;
alter table public.event_attendance enable row level security;
alter table public.bag_carriers     enable row level security;
alter table public.teams            enable row level security;
alter table public.matches          enable row level security;
alter table public.match_lineups    enable row level security;
alter table public.match_actions    enable row level security;
alter table public.mvp_polls        enable row level security;
alter table public.mvp_votes        enable row level security;
alter table public.mvp_results      enable row level security;

-- Назву й емблему бачать усі (навіть до входу — для сторінки логіну)
create policy "settings: читати всім" on public.app_settings for select using (true);
create policy "settings: змінює адмін" on public.app_settings for update
  using (public.is_admin()) with check (public.is_admin());

-- Учасники
create policy "members: читати клубу" on public.members for select
  using (public.is_club_member());
create policy "members: редагувати себе" on public.members for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy "members: адмін редагує всіх" on public.members for update
  using (public.is_admin()) with check (public.is_admin());
create policy "members: адмін видаляє" on public.members for delete
  using (public.is_admin());
-- Створення учасників відбувається лише на сервері (через секретний ключ)

-- Користувач може змінювати лише ці поля свого профілю
revoke update on public.members from authenticated, anon;
grant update (first_name, last_name, nickname, birth_date, photo_url, phone,
              jersey_number, bio, is_active)
  on public.members to authenticated;

-- Звичайний учасник не може сам себе деактивувати
-- (без security definer, щоб current_user показував справжню роль запиту)
create or replace function public.guard_member_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.is_active is distinct from old.is_active
     and current_user = 'authenticated' and not public.is_admin() then
    raise exception 'Лише адміністратор може змінювати статус учасника';
  end if;
  return new;
end; $$;
create trigger members_guard before update on public.members
  for each row execute function public.guard_member_update();

-- Ролі
create policy "roles: читати клубу" on public.roles for select using (public.is_club_member());
create policy "roles: керує адмін" on public.roles for all
  using (public.is_admin()) with check (public.is_admin());

create policy "member_roles: читати клубу" on public.member_roles for select
  using (public.is_club_member());
create policy "member_roles: керує адмін" on public.member_roles for all
  using (public.is_admin()) with check (public.is_admin());

-- Запрошення: бачить і створює лише адмін (перевірка токена — на сервері)
create policy "invites: керує адмін" on public.invites for all
  using (public.is_admin()) with check (public.is_admin());

-- Загальне правило для майбутніх таблиць: читає клуб, змінює адмін
do $$
declare t text;
begin
  foreach t in array array['seasons','events','event_attendance','teams','matches',
                           'match_lineups','match_actions','mvp_polls','mvp_results']
  loop
    execute format('create policy "%1$s: читати клубу" on public.%1$I for select using (public.is_club_member())', t);
    execute format('create policy "%1$s: керує адмін" on public.%1$I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Голосування «буду / не буду»: учасник відповідає за себе
create policy "rsvps: читати клубу" on public.event_rsvps for select using (public.is_club_member());
create policy "rsvps: своя відповідь" on public.event_rsvps for all
  using (member_id = auth.uid() and public.is_participant())
  with check (member_id = auth.uid() and public.is_participant());
create policy "rsvps: адмін" on public.event_rsvps for all
  using (public.is_admin()) with check (public.is_admin());

-- Пакетоносці: гравець може записати себе, адмін — будь-кого
create policy "bag: читати клубу" on public.bag_carriers for select using (public.is_club_member());
create policy "bag: записати себе" on public.bag_carriers for insert
  with check (member_id = auth.uid() and self_assigned and public.is_participant());
create policy "bag: зняти себе" on public.bag_carriers for delete
  using (member_id = auth.uid() and public.is_participant());
create policy "bag: адмін" on public.bag_carriers for all
  using (public.is_admin()) with check (public.is_admin());

-- Голоси за Джміля: кожен бачить свій голос, адмін — усі
create policy "votes: свій голос" on public.mvp_votes for select using (voter_id = auth.uid());
create policy "votes: адмін бачить" on public.mvp_votes for select using (public.is_admin());
create policy "votes: проголосувати" on public.mvp_votes for insert
  with check (
    voter_id = auth.uid() and public.is_participant()
    and exists (select 1 from public.mvp_polls p
                where p.id = poll_id and p.status = 'open' and now() < p.closes_at)
  );

-- =====================================================================
-- СХОВИЩЕ ФАЙЛІВ (фото учасників і емблема)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('branding', 'branding', true)
on conflict (id) do nothing;

create policy "avatars: читати всім" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "avatars: своя папка" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: оновити своє" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: видалити своє" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: адмін" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and public.is_admin())
  with check (bucket_id = 'avatars' and public.is_admin());

create policy "branding: читати всім" on storage.objects for select
  using (bucket_id = 'branding');
create policy "branding: керує адмін" on storage.objects for all to authenticated
  using (bucket_id = 'branding' and public.is_admin())
  with check (bucket_id = 'branding' and public.is_admin());
