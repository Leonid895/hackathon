create table public.events (
 id uuid primary key default gen_random_uuid(),
 event_date date not null,
 end_date date,
 title text not null check(char_length(btrim(title)) between 3 and 180),
 city text not null check(char_length(btrim(city)) between 2 and 120),
 venue text not null default '' check(char_length(venue)<=180),
 description text not null check(char_length(btrim(description)) between 10 and 2000),
 highlight text not null default '' check(char_length(highlight)<=180),
 detail text not null default '' check(char_length(detail)<=240),
 source_url text not null default '' check(char_length(source_url)<=1000),
 source_label text not null default 'Подробнее' check(char_length(source_label)<=80),
 theme text not null default 'moscow' check(theme in ('moscow','sakhalin','kamchatka','kazan')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint events_dates_valid check(end_date is null or end_date>=event_date)
);
create index events_date_idx on public.events(event_date desc);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
grant select on public.events to anon, authenticated;
grant insert,update,delete on public.events to authenticated;
grant all on public.events to service_role;
create policy "Anyone can read events" on public.events for select to anon,authenticated using(true);
create policy "Admins can create events" on public.events for insert to authenticated with check(created_by=(select auth.uid()) and (select private.has_staff_role(array['admin']::public.app_role[])) and (select private.is_active_staff()));
create policy "Admins can update events" on public.events for update to authenticated using((select private.has_staff_role(array['admin']::public.app_role[])) and (select private.is_active_staff())) with check((select private.has_staff_role(array['admin']::public.app_role[])) and (select private.is_active_staff()));
create policy "Admins can delete events" on public.events for delete to authenticated using((select private.has_staff_role(array['admin']::public.app_role[])) and (select private.is_active_staff()));
create trigger events_set_updated_at before update on public.events for each row execute function private.set_updated_at();

insert into public.events(event_date,end_date,title,city,venue,description,highlight,detail,source_url,source_label,theme) values
('2024-03-13','2024-03-14','Молодой специалист — строитель будущего','Москва','Москва','Главный молодёжный строительный форум объединил студентов, школьников, преподавателей и представителей отрасли. В программе — встречи с экспертами, круглые столы, кинолектории, экскурсии на стройплощадки и ярмарка вакансий.','Профильные вузы и колледжи','Деловая программа и встречи с экспертами','https://forum-ms.ru/moscow','Страница форума','moscow'),
('2024-09-10','2024-09-11','Молодой специалист — строитель будущего','Южно-Сахалинск','Южно-Сахалинск','Региональная площадка для знакомства студентов с профессиями строительной отрасли. Участники общались с работодателями, обсуждали карьерные траектории и посещали строительные объекты.','Профориентационные встречи','Знакомство с профессиями отрасли','https://forum-ms.ru/','Сайт форума','sakhalin'),
('2024-10-15','2024-10-16','XX форум «Молодой специалист — строитель будущего»','Петропавловск-Камчатский','Дворец молодёжи и Камчатский дворец детского творчества','Юбилейный форум прошёл на двух городских площадках. В программе — мастер-классы, командные задания и встречи с представителями строительной отрасли.','Юбилейный форум','Мастер-классы и командные задания','https://forum-ms.ru/','Материалы форума','kamchatka'),
('2023-11-23','2023-11-24','X форум «Молодой специалист — строитель будущего»','Казань','Казань','На площадке встретились студенты профильных вузов и колледжей, преподаватели, эксперты и работодатели. Участники обсуждали развитие отрасли и знакомились с возможностями практики.','Студенты профильных учебных заведений','Деловая программа и мастер-классы','https://forum-ms.ru/kazan','Материалы форума','kazan');
