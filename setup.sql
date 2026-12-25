-- Citenest: run this once in Supabase → SQL Editor → New query → Run.
-- Safe to run again.

-- 1. Share links (anyone with the link can read; only you can change yours)
create table if not exists shared_papers (
  id uuid primary key,
  owner uuid not null references auth.users on delete cascade,
  title text,
  html text,
  data jsonb,
  updated_at timestamptz default now()
);
alter table shared_papers enable row level security;
drop policy if exists "anyone can read shared papers" on shared_papers;
create policy "anyone can read shared papers" on shared_papers for select using (true);
drop policy if exists "owners manage their shared papers" on shared_papers;
create policy "owners manage their shared papers" on shared_papers for all to authenticated
  using (auth.uid() = owner) with check (auth.uid() = owner);
grant select on shared_papers to anon, authenticated;
grant insert, update, delete on shared_papers to authenticated;

-- 2. Feedback (anyone can send, nobody can read it from the site; you read it in the Table Editor)
create table if not exists feedback (
  id bigint generated always as identity primary key,
  message text not null,
  email text,
  page text,
  user_id uuid,
  created_at timestamptz default now()
);
alter table feedback enable row level security;
drop policy if exists "anyone can send feedback" on feedback;
create policy "anyone can send feedback" on feedback for insert to anon, authenticated
  with check (char_length(message) <= 5000);
grant insert on feedback to anon, authenticated;

-- 3. AI usage counter (only the AI server function can read or change it)
create table if not exists ai_usage (
  user_id uuid primary key references auth.users on delete cascade,
  used int not null default 0,
  pro boolean not null default false,
  updated_at timestamptz default now()
);
alter table ai_usage enable row level security;

-- 4. Let people delete their own saved papers (Privacy page button)
grant delete on user_data to authenticated;

-- 5. Share by email (added Dec 2026). Safe to run again.
alter table shared_papers add column if not exists link_public boolean not null default true;
alter table shared_papers add column if not exists owner_email text;

create table if not exists paper_invites (
  id bigint generated always as identity primary key,
  paper_id uuid not null references shared_papers(id) on delete cascade,
  owner uuid not null references auth.users on delete cascade,
  owner_email text,
  to_email text not null check (to_email = lower(to_email)),
  created_at timestamptz default now(),
  unique (paper_id, to_email)
);
alter table paper_invites enable row level security;

-- is the logged-in person invited to this paper? (security definer avoids policy loops)
create or replace function public.cn_invited(pid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from paper_invites
    where paper_id = pid and to_email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.cn_invited(uuid) to anon, authenticated;

create or replace function public.cn_owns(pid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from shared_papers where id = pid and owner = auth.uid());
$$;
grant execute on function public.cn_owns(uuid) to authenticated;

drop policy if exists "anyone can read shared papers" on shared_papers;
drop policy if exists "read shared papers" on shared_papers;
create policy "read shared papers" on shared_papers for select
  using (link_public or auth.uid() = owner or public.cn_invited(id));

drop policy if exists "owners manage invites" on paper_invites;
create policy "owners manage invites" on paper_invites for all to authenticated
  using (auth.uid() = owner) with check (auth.uid() = owner and public.cn_owns(paper_id));
drop policy if exists "people see invites sent to them" on paper_invites;
create policy "people see invites sent to them" on paper_invites for select to authenticated
  using (to_email = lower(coalesce(auth.jwt() ->> 'email', '')));
grant select, insert, update, delete on paper_invites to authenticated;

-- 6. Daily AI counter (only used if you set a DAILY_LIMIT secret). Safe to run again.
alter table ai_usage add column if not exists day text;
alter table ai_usage add column if not exists today int not null default 0;

-- 7. Live co-editing (Google Docs style). Safe to run again.
alter table paper_invites add column if not exists role text not null default 'edit' check (role in ('edit','view'));

create or replace function public.cn_can_edit(pid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from shared_papers where id = pid and owner = auth.uid())
      or exists (select 1 from paper_invites where paper_id = pid and role = 'edit'
                 and to_email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.cn_can_edit(uuid) to authenticated;

create table if not exists paper_live (
  id uuid primary key references shared_papers(id) on delete cascade,
  state text,
  updated_at timestamptz default now()
);
alter table paper_live enable row level security;
drop policy if exists "editors read live state" on paper_live;
create policy "editors read live state" on paper_live for select to authenticated using (public.cn_can_edit(id));
drop policy if exists "editors write live state" on paper_live;
create policy "editors write live state" on paper_live for insert to authenticated with check (public.cn_can_edit(id));
drop policy if exists "editors update live state" on paper_live;
create policy "editors update live state" on paper_live for update to authenticated using (public.cn_can_edit(id)) with check (public.cn_can_edit(id));
grant select, insert, update on paper_live to authenticated;

-- 8. Profiles, finding people, project board, safety, classes
create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  icon text not null default 'owl',
  level text not null default 'hs' check (level in ('ms','hs','college','grad','research','teacher')),
  subjects text[] not null default '{}',
  bio text not null default '' check (char_length(bio) <= 400),
  looking text not null default '' check (char_length(looking) <= 200),
  discoverable boolean not null default false,
  over13 boolean not null default false,
  updated_at timestamptz not null default now()
);
create table if not exists public.blocks(
  blocker uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
create table if not exists public.posts(
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  body text not null default '' check (char_length(body) <= 1000),
  subjects text[] not null default '{}',
  k12 boolean not null default true,
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.collab_requests(
  id bigint generated always as identity primary key,
  from_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  to_id uuid not null references auth.users(id) on delete cascade,
  post_id bigint references public.posts(id) on delete set null,
  message text not null default '' check (char_length(message) <= 300),
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now()
);
create table if not exists public.reports(
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  target_user uuid references auth.users(id) on delete cascade,
  target_post bigint references public.posts(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);
create table if not exists public.classes(
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);
create table if not exists public.class_members(
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create table if not exists public.submissions(
  id bigint generated always as identity primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_name text not null default '',
  title text not null default '',
  paper jsonb not null,
  submitted_at timestamptz not null default now(),
  check (pg_column_size(paper) < 8000000)
);

-- helper checks (security definer so policies don't loop)
create or replace function public.cn_k12(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select level in ('ms','hs') from profiles where id = uid), true) $$;
create or replace function public.cn_over13(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select over13 from profiles where id = uid), false) $$;
create or replace function public.cn_blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a)) $$;
create or replace function public.cn_class_teacher(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from classes where id = cid and teacher_id = auth.uid()) $$;
create or replace function public.cn_in_class(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from class_members where class_id = cid and user_id = auth.uid()) $$;
create or replace function public.cn_teaches(t uuid, s uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from classes c join class_members m on m.class_id = c.id where c.teacher_id = t and m.user_id = s) $$;
create or replace function public.cn_connected(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from collab_requests r where r.status = 'accepted' and ((r.from_id = a and r.to_id = b) or (r.from_id = b and r.to_id = a))) $$;
-- who can see whose profile:
-- yourself, your teacher/students, people you've connected with, and otherwise only
-- people in the same age group (K-12 sees K-12, adults see adults), never under-13s, never blocked.
create or replace function public.cn_can_see(viewer uuid, target uuid) returns boolean language sql stable security definer set search_path = public as $$
  select viewer = target
    or public.cn_teaches(viewer, target) or public.cn_teaches(target, viewer)
    or public.cn_connected(viewer, target)
    or (public.cn_over13(viewer) and public.cn_over13(target)
        and not public.cn_blocked(viewer, target)
        and public.cn_k12(viewer) = public.cn_k12(target)
        and (exists(select 1 from profiles where id = target and discoverable)
             or exists(select 1 from posts where author_id = target and open))) $$;

create or replace function public.cn_posts_k12() returns trigger language plpgsql security definer set search_path = public as $$
begin new.k12 := public.cn_k12(new.author_id); return new; end $$;
drop trigger if exists cn_posts_k12 on public.posts;
create trigger cn_posts_k12 before insert or update on public.posts for each row execute function public.cn_posts_k12();

-- after two people accept a collab request, either can look up the other's email to share a paper
create or replace function public.cn_collab_email(target uuid) returns text language sql stable security definer set search_path = public as $$
  select case when public.cn_connected(auth.uid(), target) then (select email from auth.users where id = target) end $$;
-- students join a class with its code
create or replace function public.cn_join_class(join_code text) returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select id into cid from classes where code = upper(trim(join_code));
  if cid is null then raise exception 'No class with that code'; end if;
  insert into class_members(class_id, user_id) values (cid, auth.uid()) on conflict do nothing;
  return cid;
end $$;
grant execute on function public.cn_collab_email(uuid), public.cn_join_class(text), public.cn_can_see(uuid,uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.blocks enable row level security;
alter table public.posts enable row level security;
alter table public.collab_requests enable row level security;
alter table public.reports enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.submissions enable row level security;

drop policy if exists "see allowed profiles" on profiles;
create policy "see allowed profiles" on profiles for select to authenticated using (public.cn_can_see(auth.uid(), id));
drop policy if exists "make own profile" on profiles;
create policy "make own profile" on profiles for insert to authenticated with check (id = auth.uid() and (over13 or not discoverable));
drop policy if exists "edit own profile" on profiles;
create policy "edit own profile" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and (over13 or not discoverable));
drop policy if exists "delete own profile" on profiles;
create policy "delete own profile" on profiles for delete to authenticated using (id = auth.uid());

drop policy if exists "own blocks" on blocks;
create policy "own blocks" on blocks for all to authenticated using (blocker = auth.uid()) with check (blocker = auth.uid());

drop policy if exists "see posts in your group" on posts;
create policy "see posts in your group" on posts for select to authenticated using (
  author_id = auth.uid() or (open and public.cn_over13(auth.uid()) and k12 = public.cn_k12(auth.uid()) and not public.cn_blocked(auth.uid(), author_id)));
drop policy if exists "write own posts" on posts;
create policy "write own posts" on posts for insert to authenticated with check (author_id = auth.uid() and public.cn_over13(auth.uid()));
drop policy if exists "edit own posts" on posts;
create policy "edit own posts" on posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists "delete own posts" on posts;
create policy "delete own posts" on posts for delete to authenticated using (author_id = auth.uid());

drop policy if exists "see own requests" on collab_requests;
create policy "see own requests" on collab_requests for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
drop policy if exists "send requests" on collab_requests;
create policy "send requests" on collab_requests for insert to authenticated with check (
  from_id = auth.uid() and to_id <> auth.uid() and status = 'pending' and not public.cn_blocked(auth.uid(), to_id)
  and public.cn_can_see(auth.uid(), to_id));
drop policy if exists "answer requests" on collab_requests;
create policy "answer requests" on collab_requests for update to authenticated using (to_id = auth.uid()) with check (to_id = auth.uid());
drop policy if exists "cancel requests" on collab_requests;
create policy "cancel requests" on collab_requests for delete to authenticated using (from_id = auth.uid() or to_id = auth.uid());

drop policy if exists "file reports" on reports;
create policy "file reports" on reports for insert to authenticated with check (reporter = auth.uid());

drop policy if exists "see my classes" on classes;
create policy "see my classes" on classes for select to authenticated using (teacher_id = auth.uid() or public.cn_in_class(id));
drop policy if exists "teachers make classes" on classes;
create policy "teachers make classes" on classes for insert to authenticated with check (teacher_id = auth.uid() and exists(select 1 from profiles where id = auth.uid() and level = 'teacher'));
drop policy if exists "teachers edit classes" on classes;
create policy "teachers edit classes" on classes for update to authenticated using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
drop policy if exists "teachers delete classes" on classes;
create policy "teachers delete classes" on classes for delete to authenticated using (teacher_id = auth.uid());

drop policy if exists "see class members" on class_members;
create policy "see class members" on class_members for select to authenticated using (user_id = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "leave or remove" on class_members;
create policy "leave or remove" on class_members for delete to authenticated using (user_id = auth.uid() or public.cn_class_teacher(class_id));

drop policy if exists "see submissions" on submissions;
create policy "see submissions" on submissions for select to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "turn in" on submissions;
create policy "turn in" on submissions for insert to authenticated with check (student_id = auth.uid() and public.cn_in_class(class_id));
drop policy if exists "unsubmit" on submissions;
create policy "unsubmit" on submissions for delete to authenticated using (student_id = auth.uid());

grant select, insert, update, delete on profiles, blocks, posts, collab_requests, classes, class_members, submissions to authenticated;
grant insert on reports to authenticated;

-- 9. Class assignments with due dates, and email reminder sign-ups
create table if not exists public.assignments(
  id bigint generated always as identity primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  due date,
  created_at timestamptz not null default now()
);
alter table public.submissions add column if not exists assignment_id bigint references public.assignments(id) on delete set null;
alter table public.assignments enable row level security;
drop policy if exists "see class assignments" on assignments;
create policy "see class assignments" on assignments for select to authenticated using (public.cn_class_teacher(class_id) or public.cn_in_class(class_id));
drop policy if exists "teachers add assignments" on assignments;
create policy "teachers add assignments" on assignments for insert to authenticated with check (public.cn_class_teacher(class_id));
drop policy if exists "teachers edit assignments" on assignments;
create policy "teachers edit assignments" on assignments for update to authenticated using (public.cn_class_teacher(class_id)) with check (public.cn_class_teacher(class_id));
drop policy if exists "teachers delete assignments" on assignments;
create policy "teachers delete assignments" on assignments for delete to authenticated using (public.cn_class_teacher(class_id));
grant select, insert, update, delete on assignments to authenticated;

create table if not exists public.reminder_prefs(
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  email_on boolean not null default true,
  last_sent date
);
alter table public.reminder_prefs enable row level security;
drop policy if exists "own reminder prefs" on reminder_prefs;
create policy "own reminder prefs" on reminder_prefs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on reminder_prefs to authenticated;

-- 10. Peer review: people who can only suggest edits. Safe to run again.
alter table paper_invites drop constraint if exists paper_invites_role_check;
alter table paper_invites add constraint paper_invites_role_check check (role in ('edit','view','suggest'));
create or replace function public.cn_can_edit(pid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from shared_papers where id = pid and owner = auth.uid())
      or exists (select 1 from paper_invites where paper_id = pid and role in ('edit','suggest')
                 and to_email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.cn_can_edit(uuid) to authenticated;

-- 11. Creator badges and the analytics page. Safe to run again.
create table if not exists public.site_admins(email text primary key);
insert into public.site_admins(email) values ('scm.learn21@gmail.com'), ('jerryqiu2021@gmail.com') on conflict do nothing;
alter table public.site_admins enable row level security;
create or replace function public.cn_is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from site_admins where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.cn_is_admin() to anon, authenticated;

alter table public.profiles add column if not exists creator boolean not null default false;
create or replace function public.cn_keep_creator() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.creator := exists (select 1 from auth.users u join site_admins a on lower(u.email) = a.email where u.id = new.id);
  return new;
end $$;
drop trigger if exists cn_keep_creator on public.profiles;
create trigger cn_keep_creator before insert or update on public.profiles for each row execute function public.cn_keep_creator();
update public.profiles set updated_at = updated_at where id in (select u.id from auth.users u join site_admins a on lower(u.email) = a.email);

create table if not exists public.site_events(
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('view','signup','paper','export','share')),
  path text check (char_length(path) <= 80),
  ref text check (char_length(ref) <= 120),
  visitor text check (char_length(visitor) <= 40),
  device text check (device in ('phone','tablet','desktop')),
  country text check (char_length(country) <= 60),
  signed_in boolean not null default false
);
create index if not exists site_events_at on public.site_events(at);
alter table public.site_events enable row level security;
drop policy if exists "anyone logs visits" on public.site_events;
create policy "anyone logs visits" on public.site_events for insert to anon, authenticated with check (true);
drop policy if exists "creators read visits" on public.site_events;
create policy "creators read visits" on public.site_events for select to authenticated using (public.cn_is_admin());
grant insert on public.site_events to anon, authenticated;
grant select on public.site_events to authenticated;

create or replace function public.cn_admin_stats() returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.cn_is_admin() then raise exception 'not allowed'; end if;
  return json_build_object(
    'users',    (select count(*) from auth.users),
    'users7',   (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'shared',   (select count(*) from shared_papers),
    'synced',   (select count(*) from user_data),
    'feedback', (select count(*) from feedback));
end $$;
grant execute on function public.cn_admin_stats() to authenticated;

-- 12. Class rules: teachers lock templates, citation style, writing modes, pasting and tools. Safe to run again.
alter table public.classes add column if not exists settings jsonb not null default '{}'::jsonb;
alter table public.assignments add column if not exists settings jsonb not null default '{}'::jsonb;
grant update on public.classes to authenticated;
grant update on public.assignments to authenticated;

-- 13. Classroom upgrade: due times, instructions, points, rubrics, grading, comments, announcements. Safe to run again.
alter table public.assignments add column if not exists due_time text;
alter table public.assignments add column if not exists instructions text not null default '';
alter table public.assignments add column if not exists points int;
alter table public.assignments add column if not exists rubric jsonb not null default '[]'::jsonb;
alter table public.classes add column if not exists section text not null default '';
alter table public.classes add column if not exists theme text;
alter table public.classes add column if not exists posts jsonb not null default '[]'::jsonb;
alter table public.submissions add column if not exists stats jsonb not null default '{}'::jsonb;
alter table public.submissions add column if not exists grade numeric;
alter table public.submissions add column if not exists feedback text not null default '';
alter table public.submissions add column if not exists marks jsonb not null default '{}'::jsonb;
alter table public.submissions add column if not exists returned_at timestamptz;
drop policy if exists "teachers grade" on submissions;
create policy "teachers grade" on submissions for update to authenticated using (public.cn_class_teacher(class_id)) with check (public.cn_class_teacher(class_id));
grant update on public.submissions to authenticated;

-- 14. Student class page + assignment attachments: questions, class sources, word goals, attachments, file uploads. Safe to run again.
alter table public.classes add column if not exists sources jsonb not null default '[]'::jsonb;
alter table public.assignments add column if not exists word_min int;
alter table public.assignments add column if not exists word_max int;
alter table public.assignments add column if not exists attachments jsonb not null default '[]'::jsonb;
create table if not exists public.class_questions(
  id bigint generated always as identity primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  assignment_id bigint references public.assignments(id) on delete set null,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_name text not null default '',
  body text not null check (char_length(body) between 1 and 2000),
  answer text,
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.class_questions enable row level security;
drop policy if exists "students ask in their class" on class_questions;
create policy "students ask in their class" on class_questions for insert to authenticated with check (student_id = auth.uid() and public.cn_in_class(class_id));
drop policy if exists "see your own or ones you teach" on class_questions;
create policy "see your own or ones you teach" on class_questions for select to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "teachers answer" on class_questions;
create policy "teachers answer" on class_questions for update to authenticated using (public.cn_class_teacher(class_id)) with check (public.cn_class_teacher(class_id));
drop policy if exists "delete your own or ones you teach" on class_questions;
create policy "delete your own or ones you teach" on class_questions for delete to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
grant select, insert, update, delete on public.class_questions to authenticated;
-- files teachers attach to assignments (private: only the teacher and students in that class can open them)
insert into storage.buckets (id, name, public, file_size_limit) values ('class-files', 'class-files', false, 26214400) on conflict (id) do nothing;
drop policy if exists "class files: class can read" on storage.objects;
create policy "class files: class can read" on storage.objects for select to authenticated using (bucket_id = 'class-files' and (public.cn_class_teacher(((storage.foldername(name))[1])::uuid) or public.cn_in_class(((storage.foldername(name))[1])::uuid)));
drop policy if exists "class files: teacher uploads" on storage.objects;
create policy "class files: teacher uploads" on storage.objects for insert to authenticated with check (bucket_id = 'class-files' and public.cn_class_teacher(((storage.foldername(name))[1])::uuid));
drop policy if exists "class files: teacher deletes" on storage.objects;
create policy "class files: teacher deletes" on storage.objects for delete to authenticated using (bucket_id = 'class-files' and public.cn_class_teacher(((storage.foldername(name))[1])::uuid));

-- 15. Detailed analytics: sessions, time on page, every feature, writing, errors, speed, and a full stats summary for creators. Safe to run again.
alter table public.site_events drop constraint if exists site_events_kind_check;
alter table public.site_events add constraint site_events_kind_check check (kind ~ '^[a-z_]{1,24}$');
alter table public.site_events add column if not exists session text check (char_length(session) <= 40);
alter table public.site_events add column if not exists dur int;
alter table public.site_events add column if not exists meta jsonb check (meta is null or pg_column_size(meta) < 2000);
alter table public.site_events add column if not exists browser text check (char_length(browser) <= 20);
alter table public.site_events add column if not exists os text check (char_length(os) <= 20);
alter table public.site_events add column if not exists screen text check (char_length(screen) <= 30);
alter table public.site_events add column if not exists lang text check (char_length(lang) <= 16);
alter table public.site_events add column if not exists src text check (char_length(src) <= 80);
alter table public.site_events add column if not exists role text check (char_length(role) <= 16);
alter table public.site_events add column if not exists theme text check (char_length(theme) <= 16);
create index if not exists site_events_kind_at on public.site_events(kind, at);
create index if not exists site_events_visitor on public.site_events(visitor);

create or replace function public.cn_admin_stats2() returns json
language plpgsql security definer set search_path = public as $$
declare r json;
begin
  if not public.cn_is_admin() then raise exception 'not allowed'; end if;
  select json_build_object(
    'users',      (select count(*) from auth.users),
    'users7',     (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'confirmed',  (select count(*) from auth.users where email_confirmed_at is not null),
    'active7',    (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'active30',   (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'signup_days',(select coalesce(json_object_agg(d, n), '{}'::json) from (select to_char(created_at at time zone 'America/New_York', 'YYYY-MM-DD') d, count(*) n from auth.users where created_at > now() - interval '120 days' group by 1) x),
    'providers',  (select coalesce(json_object_agg(provider, n), '{}'::json) from (select provider, count(distinct user_id) n from auth.identities group by 1) x),
    'levels',     (select coalesce(json_object_agg(level, n), '{}'::json) from (select level, count(*) n from profiles group by 1) x),
    'profiles',   (select count(*) from profiles),
    'discoverable',(select count(*) from profiles where discoverable),
    'synced',     (select count(*) from user_data),
    'papers',     (select coalesce(sum(jsonb_array_length(data->'papers')), 0) from user_data where jsonb_typeof(data->'papers') = 'array'),
    'sources',    (select coalesce(sum(case when jsonb_typeof(p->'sources') = 'array' then jsonb_array_length(p->'sources') else 0 end), 0) from user_data, jsonb_array_elements(case when jsonb_typeof(data->'papers') = 'array' then data->'papers' else '[]'::jsonb end) p),
    'paper_modes',(select coalesce(json_object_agg(m, n), '{}'::json) from (select coalesce(p->>'mode', 'docs') m, count(*) n from user_data, jsonb_array_elements(case when jsonb_typeof(data->'papers') = 'array' then data->'papers' else '[]'::jsonb end) p group by 1) x),
    'paper_fmts', (select coalesce(json_object_agg(m, n), '{}'::json) from (select coalesce(nullif(p->>'fmt', ''), 'none') m, count(*) n from user_data, jsonb_array_elements(case when jsonb_typeof(data->'papers') = 'array' then data->'papers' else '[]'::jsonb end) p group by 1) x),
    'shared',     (select count(*) from shared_papers),
    'feedback',   (select count(*) from feedback),
    'classes',    (select count(*) from classes),
    'teachers',   (select count(distinct teacher_id) from classes),
    'students',   (select count(distinct user_id) from class_members),
    'assignments',(select count(*) from assignments),
    'submissions',(select count(*) from submissions),
    'graded',     (select count(*) from submissions where grade is not null),
    'returned',   (select count(*) from submissions where returned_at is not null),
    'flagged',    (select count(*) from submissions where coalesce((stats->>'red')::int, 0) > 0),
    'questions',  (select count(*) from class_questions),
    'answered',   (select count(*) from class_questions where answer is not null),
    'class_sizes',(select coalesce(json_agg(n order by n desc), '[]'::json) from (select count(*) n from class_members group by class_id) x)
  ) into r;
  return r;
end $$;
grant execute on function public.cn_admin_stats2() to authenticated;

-- 16. Teacher tools round 1: engagement tracking, test mode alerts, nudges, group projects. Safe to run again.
create table if not exists public.class_events(
  id bigint generated always as identity primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  assignment_id bigint references public.assignments(id) on delete cascade,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_name text not null default '' check (char_length(student_name) <= 80),
  kind text not null check (kind ~ '^[a-z_]{1,20}$'),
  dur int,
  body text check (char_length(body) <= 500),
  status text check (status in ('pending','approved','denied')),
  created_at timestamptz not null default now()
);
create index if not exists class_events_asg on public.class_events(assignment_id, created_at);
create index if not exists class_events_student on public.class_events(student_id, kind);
alter table public.class_events enable row level security;
drop policy if exists "students log their own, teachers log for their class" on class_events;
create policy "students log their own, teachers log for their class" on class_events for insert to authenticated
  with check ((student_id = auth.uid() and public.cn_in_class(class_id)) or public.cn_class_teacher(class_id));
drop policy if exists "see your own or your class" on class_events;
create policy "see your own or your class" on class_events for select to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "teachers answer hand raises" on class_events;
create policy "teachers answer hand raises" on class_events for update to authenticated using (public.cn_class_teacher(class_id)) with check (public.cn_class_teacher(class_id));
drop policy if exists "teachers clean up" on class_events;
create policy "teachers clean up" on class_events for delete to authenticated using (public.cn_class_teacher(class_id));
grant select, insert, update, delete on public.class_events to authenticated;

-- groups: one shared doc per group that only its members (and the teacher) can edit
alter table public.assignments add column if not exists groups jsonb not null default '[]'::jsonb;
alter table public.shared_papers add column if not exists group_members uuid[] not null default '{}';
alter table public.shared_papers add column if not exists class_id uuid references public.classes(id) on delete cascade;
create or replace function public.cn_can_edit(pid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from shared_papers where id = pid and owner = auth.uid())
      or exists (select 1 from shared_papers where id = pid and auth.uid() = any(group_members))
      or exists (select 1 from paper_invites where paper_id = pid and role in ('edit','suggest')
                 and to_email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.cn_can_edit(uuid) to authenticated;
-- one turn-in covers the whole group, and everyone in the group can see the grade
alter table public.submissions add column if not exists group_id text;
alter table public.submissions add column if not exists group_members uuid[] not null default '{}';
drop policy if exists "group members see their group's work" on submissions;
create policy "group members see their group's work" on submissions for select to authenticated using (auth.uid() = any(group_members));

-- 17. Teacher tools round 2: co-teachers and TAs, roster invites, drafts and scheduled posts,
--     live drafts (peek, live comments, projector), messages, private notes. Safe to run again.

-- co-teachers ('co': full teacher) and TAs ('ta': can see and grade, can't change assignments or the class)
create table if not exists public.class_staff(
  class_id uuid not null references public.classes(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 200),
  user_id uuid references auth.users(id) on delete cascade,
  role text not null default 'ta' check (role in ('co','ta')),
  added_at timestamptz not null default now(),
  primary key (class_id, email)
);
alter table public.class_staff enable row level security;
create or replace function public.cn_class_teacher(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from classes where id = cid and teacher_id = auth.uid())
      or exists(select 1 from class_staff where class_id = cid and user_id = auth.uid()) $$;
create or replace function public.cn_class_lead(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from classes where id = cid and teacher_id = auth.uid())
      or exists(select 1 from class_staff where class_id = cid and user_id = auth.uid() and role = 'co') $$;
create or replace function public.cn_class_owner(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from classes where id = cid and teacher_id = auth.uid()) $$;
create or replace function public.cn_teaches(t uuid, s uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from classes c join class_members m on m.class_id = c.id where c.teacher_id = t and m.user_id = s)
      or exists(select 1 from class_staff st join class_members m on m.class_id = st.class_id where st.user_id = t and m.user_id = s)
      or exists(select 1 from class_staff st join classes c on c.id = st.class_id where st.user_id = t and c.teacher_id = s)
      or exists(select 1 from class_staff st join classes c on c.id = st.class_id where st.user_id = s and c.teacher_id = t) $$;
drop policy if exists "staff: class teachers see" on class_staff;
create policy "staff: class teachers see" on class_staff for select to authenticated using (public.cn_class_teacher(class_id) or lower(email) = lower(coalesce(auth.jwt() ->> 'email','')));
drop policy if exists "staff: owner adds" on class_staff;
create policy "staff: owner adds" on class_staff for insert to authenticated with check (public.cn_class_owner(class_id));
drop policy if exists "staff: owner changes" on class_staff;
create policy "staff: owner changes" on class_staff for update to authenticated using (public.cn_class_owner(class_id)) with check (public.cn_class_owner(class_id));
drop policy if exists "staff: owner removes or you leave" on class_staff;
create policy "staff: owner removes or you leave" on class_staff for delete to authenticated using (public.cn_class_owner(class_id) or user_id = auth.uid());
grant select, insert, update, delete on public.class_staff to authenticated;
-- co-teachers and TAs can see the class; only the owner and co-teachers change it
drop policy if exists "see my classes" on classes;
create policy "see my classes" on classes for select to authenticated using (teacher_id = auth.uid() or public.cn_in_class(id) or public.cn_class_teacher(id));
drop policy if exists "teachers edit classes" on classes;
create policy "teachers edit classes" on classes for update to authenticated using (public.cn_class_lead(id)) with check (public.cn_class_lead(id));
drop policy if exists "teachers add assignments" on assignments;
create policy "teachers add assignments" on assignments for insert to authenticated with check (public.cn_class_lead(class_id));
drop policy if exists "teachers edit assignments" on assignments;
create policy "teachers edit assignments" on assignments for update to authenticated using (public.cn_class_lead(class_id)) with check (public.cn_class_lead(class_id));
drop policy if exists "teachers delete assignments" on assignments;
create policy "teachers delete assignments" on assignments for delete to authenticated using (public.cn_class_lead(class_id));

-- roster invites (Google Classroom import or pasted emails): the student joins automatically when they sign in with that email
create table if not exists public.class_invites(
  class_id uuid not null references public.classes(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 200),
  name text not null default '' check (char_length(name) <= 80),
  added_at timestamptz not null default now(),
  primary key (class_id, email)
);
alter table public.class_invites enable row level security;
drop policy if exists "invites: teachers manage" on class_invites;
create policy "invites: teachers manage" on class_invites for all to authenticated using (public.cn_class_lead(class_id)) with check (public.cn_class_lead(class_id));
grant select, insert, update, delete on public.class_invites to authenticated;
create or replace function public.cn_claim_invites() returns int language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email','')); n int := 0;
begin
  if em = '' or auth.uid() is null then return 0; end if;
  insert into class_members(class_id, user_id) select class_id, auth.uid() from class_invites where lower(email) = em on conflict do nothing;
  get diagnostics n = row_count;
  delete from class_invites where lower(email) = em;
  update class_staff set user_id = auth.uid() where lower(email) = em and user_id is null;
  return n;
end $$;
grant execute on function public.cn_claim_invites() to authenticated;

-- drafts and scheduled posts: students don't see an assignment until it's posted
alter table public.assignments add column if not exists draft boolean not null default false;
alter table public.assignments add column if not exists post_at timestamptz;
drop policy if exists "see class assignments" on assignments;
create policy "see class assignments" on assignments for select to authenticated using (
  public.cn_class_teacher(class_id) or (public.cn_in_class(class_id) and not draft and (post_at is null or post_at <= now())));

-- what a student is writing right now (for peeking, live comments and the projector view)
create table if not exists public.live_drafts(
  assignment_id bigint not null references public.assignments(id) on delete cascade,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  student_name text not null default '' check (char_length(student_name) <= 80),
  html text not null default '' check (char_length(html) <= 400000),
  words int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (assignment_id, student_id)
);
alter table public.live_drafts enable row level security;
drop policy if exists "drafts: student writes own" on live_drafts;
create policy "drafts: student writes own" on live_drafts for insert to authenticated with check (student_id = auth.uid() and public.cn_in_class(class_id));
drop policy if exists "drafts: student updates own" on live_drafts;
create policy "drafts: student updates own" on live_drafts for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid() and public.cn_in_class(class_id));
drop policy if exists "drafts: see own or teach" on live_drafts;
create policy "drafts: see own or teach" on live_drafts for select to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "drafts: delete own" on live_drafts;
create policy "drafts: delete own" on live_drafts for delete to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
grant select, insert, update, delete on public.live_drafts to authenticated;

-- teacher-only notes about a student (IEP/504 notes, reminders). Students can never read these.
create table if not exists public.student_notes(
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 4000),
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
alter table public.student_notes enable row level security;
drop policy if exists "notes: teachers only" on student_notes;
create policy "notes: teachers only" on student_notes for all to authenticated using (public.cn_class_teacher(class_id)) with check (public.cn_class_teacher(class_id));
grant select, insert, update, delete on public.student_notes to authenticated;

-- messages and live comments use class_events (kinds msg, msg_s, lcom), so nothing new to set up for them.

-- 18. Round 3: accommodations, peer review, comment bank, school dashboard. Safe to run again.

-- accommodations per student per class (extra time, dyslexia font, read aloud). The student can see their own.
create table if not exists public.student_accom(
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  extra_time numeric not null default 1 check (extra_time between 1 and 4),
  dys boolean not null default false,
  tts boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
alter table public.student_accom enable row level security;
drop policy if exists "accom: see own or teach" on student_accom;
create policy "accom: see own or teach" on student_accom for select to authenticated using (student_id = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "accom: teachers set" on student_accom;
create policy "accom: teachers set" on student_accom for all to authenticated using (public.cn_class_teacher(class_id)) with check (public.cn_class_teacher(class_id));
grant select, insert, update, delete on public.student_accom to authenticated;

-- peer review: who reviews which turned-in paper
create table if not exists public.peer_reviews(
  id bigint generated always as identity primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  assignment_id bigint not null references public.assignments(id) on delete cascade,
  sub_id bigint not null references public.submissions(id) on delete cascade,
  author uuid not null references auth.users(id) on delete cascade,
  reviewer uuid not null references auth.users(id) on delete cascade,
  anon boolean not null default true,
  scores jsonb not null default '[]'::jsonb,
  glow text not null default '' check (char_length(glow) <= 2000),
  grow text not null default '' check (char_length(grow) <= 2000),
  done_at timestamptz,
  created_at timestamptz not null default now(),
  unique (sub_id, reviewer)
);
alter table public.peer_reviews enable row level security;
drop policy if exists "peer: reviewer or teacher sees" on peer_reviews;
create policy "peer: reviewer or teacher sees" on peer_reviews for select to authenticated using (reviewer = auth.uid() or public.cn_class_teacher(class_id));
drop policy if exists "peer: teacher assigns" on peer_reviews;
create policy "peer: teacher assigns" on peer_reviews for insert to authenticated with check (public.cn_class_teacher(class_id));
drop policy if exists "peer: teacher removes" on peer_reviews;
create policy "peer: teacher removes" on peer_reviews for delete to authenticated using (public.cn_class_teacher(class_id));
drop policy if exists "peer: reviewer writes" on peer_reviews;
create policy "peer: reviewer writes" on peer_reviews for update to authenticated using (reviewer = auth.uid()) with check (reviewer = auth.uid());
grant select, insert, update, delete on public.peer_reviews to authenticated;
-- a reviewer can read the one paper they were given
drop policy if exists "peer reviewers read their paper" on submissions;
create policy "peer reviewers read their paper" on submissions for select to authenticated using (exists(select 1 from peer_reviews pr where pr.sub_id = submissions.id and pr.reviewer = auth.uid()));
-- the writer sees feedback on their own papers; the reviewer's name only if the review isn't anonymous
create or replace function public.cn_peer_for_me(aid bigint) returns table(sub_id bigint, reviewer_name text, scores jsonb, glow text, grow text, done_at timestamptz)
language sql stable security definer set search_path = public as $$
  select pr.sub_id, case when pr.anon then '' else coalesce(p.name,'') end, pr.scores, pr.glow, pr.grow, pr.done_at
  from peer_reviews pr left join profiles p on p.id = pr.reviewer
  where pr.assignment_id = aid and pr.done_at is not null
    and (pr.author = auth.uid() or exists(select 1 from submissions s where s.id = pr.sub_id and auth.uid() = any(s.group_members)))
$$;
grant execute on function public.cn_peer_for_me(bigint) to authenticated;

-- saved feedback teachers reuse
create table if not exists public.comment_bank(
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  tag text not null default '' check (char_length(tag) <= 40),
  created_at timestamptz not null default now()
);
alter table public.comment_bank enable row level security;
drop policy if exists "bank: your own" on comment_bank;
create policy "bank: your own" on comment_bank for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
grant select, insert, update, delete on public.comment_bank to authenticated;

-- schools: an admin sees every teacher at their school (matched by email domain)
create table if not exists public.schools(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  domain text not null unique check (domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  seats int not null default 0 check (seats between 0 and 100000),
  plan text not null default 'pilot' check (plan in ('pilot','school','district')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table if not exists public.school_admins(
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (school_id, user_id)
);
alter table public.schools enable row level security;
alter table public.school_admins enable row level security;
create or replace function public.cn_school_admin(sid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from school_admins where school_id = sid and user_id = auth.uid()) or public.cn_is_admin() $$;
drop policy if exists "schools: admins see" on schools;
create policy "schools: admins see" on schools for select to authenticated using (public.cn_school_admin(id));
drop policy if exists "schools: admins edit" on schools;
create policy "schools: admins edit" on schools for update to authenticated using (public.cn_school_admin(id)) with check (public.cn_school_admin(id));
drop policy if exists "school admins: see" on school_admins;
create policy "school admins: see" on school_admins for select to authenticated using (user_id = auth.uid() or public.cn_school_admin(school_id));
drop policy if exists "school admins: add" on school_admins;
create policy "school admins: add" on school_admins for insert to authenticated with check (public.cn_school_admin(school_id));
drop policy if exists "school admins: remove" on school_admins;
create policy "school admins: remove" on school_admins for delete to authenticated using (public.cn_school_admin(school_id));
grant select, update on public.schools to authenticated;
grant select, insert, delete on public.school_admins to authenticated;
-- a teacher sets up their school for their own email domain (first one becomes admin). Gmail-style domains are refused.
create or replace function public.cn_school_create(nm text) returns uuid language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email','')); dom text; sid uuid;
begin
  if auth.uid() is null or position('@' in em) = 0 then raise exception 'Sign in first'; end if;
  dom := split_part(em, '@', 2);
  if dom in ('gmail.com','googlemail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','aol.com','proton.me','protonmail.com','live.com','msn.com') then
    raise exception 'Use your school email to set up a school'; end if;
  if exists(select 1 from schools where domain = dom) then raise exception 'Your school is already set up. Ask its admin to add you.'; end if;
  insert into schools(name, domain) values (left(trim(nm),120), dom) returning id into sid;
  insert into school_admins(school_id, user_id) values (sid, auth.uid());
  return sid;
end $$;
grant execute on function public.cn_school_create(text) to authenticated;
-- the numbers on the school dashboard
create or replace function public.cn_school_stats(sid uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dom text; out jsonb;
begin
  if not public.cn_school_admin(sid) then raise exception 'Not an admin of this school'; end if;
  select domain into dom from schools where id = sid;
  with t as (
    select u.id, coalesce(p.name,'') as name, u.email, u.last_sign_in_at
    from auth.users u left join profiles p on p.id = u.id
    where lower(u.email) like '%@' || dom
      and (p.level = 'teacher' or exists(select 1 from classes c where c.teacher_id = u.id))
  ), tc as (
    select t.*, (select count(*) from classes c where c.teacher_id = t.id) as classes,
      (select count(distinct m.user_id) from classes c join class_members m on m.class_id = c.id where c.teacher_id = t.id) as students,
      (select count(*) from assignments a join classes c on c.id = a.class_id where c.teacher_id = t.id) as assignments,
      (select count(*) from submissions s join classes c on c.id = s.class_id where c.teacher_id = t.id and s.submitted_at > now() - interval '30 days') as subs30,
      (select max(s.submitted_at) from submissions s join classes c on c.id = s.class_id where c.teacher_id = t.id) as last_sub
    from t
  )
  select jsonb_build_object(
    'school', (select to_jsonb(s) from schools s where s.id = sid),
    'teachers', coalesce((select jsonb_agg(to_jsonb(tc) - 'email' || jsonb_build_object('email', tc.email) order by tc.subs30 desc) from tc), '[]'::jsonb),
    'students', (select count(distinct m.user_id) from class_members m join classes c on c.id = m.class_id where c.teacher_id in (select id from t)),
    'active7', (select count(distinct s.student_id) from submissions s join classes c on c.id = s.class_id where c.teacher_id in (select id from t) and s.submitted_at > now() - interval '7 days'),
    'subs30', (select count(*) from submissions s join classes c on c.id = s.class_id where c.teacher_id in (select id from t) and s.submitted_at > now() - interval '30 days'),
    'weeks', coalesce((select jsonb_agg(jsonb_build_object('w', w, 'n', n) order by w) from (
        select date_trunc('week', s.submitted_at)::date as w, count(*) as n from submissions s join classes c on c.id = s.class_id
        where c.teacher_id in (select id from t) and s.submitted_at > now() - interval '12 weeks' group by 1) x), '[]'::jsonb),
    'admins', coalesce((select jsonb_agg(jsonb_build_object('id', a.user_id, 'name', coalesce(p.name,''), 'email', u.email)) from school_admins a join auth.users u on u.id = a.user_id left join profiles p on p.id = a.user_id where a.school_id = sid), '[]'::jsonb)
  ) into out;
  return out;
end $$;
grant execute on function public.cn_school_stats(uuid) to authenticated;
-- an admin adds another admin by email (they must already have a Citenest account)
create or replace function public.cn_school_add_admin(sid uuid, em text) returns boolean language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.cn_school_admin(sid) then raise exception 'Not an admin of this school'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(em));
  if uid is null then raise exception 'No Citenest account with that email yet'; end if;
  insert into school_admins(school_id, user_id) values (sid, uid) on conflict do nothing;
  return true;
end $$;
grant execute on function public.cn_school_add_admin(uuid, text) to authenticated;
-- which school am I an admin of
create or replace function public.cn_my_schools() returns setof schools language sql stable security definer set search_path = public as $$
  select s.* from schools s join school_admins a on a.school_id = s.id where a.user_id = auth.uid() $$;
grant execute on function public.cn_my_schools() to authenticated;
-- teachers get their students' sign-in emails (to match Google Classroom, Canvas or Schoology gradebooks)
create or replace function public.cn_class_emails(cid uuid) returns table(user_id uuid, email text) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.cn_class_teacher(cid) then raise exception 'Not a teacher of this class'; end if;
  return query select m.user_id, lower(u.email)::text from class_members m join auth.users u on u.id = m.user_id where m.class_id = cid;
end $$;
grant execute on function public.cn_class_emails(uuid) to authenticated;

-- 19. School pilot requests from citenest.org/schools (anyone can send one; only site creators can read them). Safe to run again.
create table if not exists public.school_leads(
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text not null default '' check (char_length(role) <= 60),
  school text not null check (char_length(school) between 1 and 160),
  district text not null default '' check (char_length(district) <= 160),
  state text not null default '' check (char_length(state) <= 60),
  size text not null default '' check (char_length(size) <= 40),
  timing text not null default '' check (char_length(timing) <= 40),
  message text not null default '' check (char_length(message) <= 2000),
  page text not null default '' check (char_length(page) <= 120),
  created_at timestamptz not null default now()
);
alter table public.school_leads enable row level security;
drop policy if exists "anyone can request a pilot" on school_leads;
create policy "anyone can request a pilot" on school_leads for insert to anon, authenticated with check (true);
drop policy if exists "creators read pilot requests" on school_leads;
create policy "creators read pilot requests" on school_leads for select to authenticated using (public.cn_is_admin());
grant insert on public.school_leads to anon, authenticated;
grant select on public.school_leads to authenticated;

-- 20. Replies and "resolved" on teacher comments. The student who wrote the paper and the class's teachers can reply to a comment or mark it resolved. Safe to run again.
create or replace function public.cn_comment_act(p_sub bigint, p_ci int, p_txt text default null, p_resolve boolean default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.submissions; m jsonb; c jsonb; is_t boolean;
begin
  select * into s from public.submissions where id = p_sub;
  if not found then raise exception 'Paper not found'; end if;
  is_t := public.cn_class_teacher(s.class_id);
  if not (s.student_id = auth.uid() or is_t) then raise exception 'Not allowed'; end if;
  m := coalesce(s.marks, '{}'::jsonb);
  if jsonb_typeof(m->'c') is distinct from 'array' or p_ci < 0 or p_ci >= jsonb_array_length(m->'c') then raise exception 'Comment not found'; end if;
  c := m->'c'->p_ci;
  if p_txt is not null and length(trim(p_txt)) > 0 then
    if jsonb_array_length(coalesce(c->'r', '[]'::jsonb)) >= 50 then raise exception 'Too many replies'; end if;
    c := jsonb_set(c, '{r}', coalesce(c->'r', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'u', auth.uid(), 'who', case when is_t then 't' else 's' end,
      't', (extract(epoch from now()) * 1000)::bigint, 'txt', left(trim(p_txt), 2000))));
  end if;
  if p_resolve is not null then c := jsonb_set(c, '{done}', to_jsonb(p_resolve)); end if;
  m := jsonb_set(m, array['c', p_ci::text], c);
  update public.submissions set marks = m where id = p_sub;
  return m;
end $$;
revoke all on function public.cn_comment_act(bigint, int, text, boolean) from public;
grant execute on function public.cn_comment_act(bigint, int, text, boolean) to authenticated;

-- 21. Analytics viewers: people who can see the Analytics page and nothing else creators can. Safe to run again.
--     Add someone:    insert into public.site_analysts(email) values (lower('their@email.here')) on conflict do nothing;
--     Remove someone: delete from public.site_analysts where email = lower('their@email.here');
create table if not exists public.site_analysts(email text primary key, added_at timestamptz not null default now());
alter table public.site_analysts enable row level security;
revoke all on public.site_analysts from anon, authenticated;
create or replace function public.cn_can_analytics() returns boolean
language sql security definer stable set search_path = public as $$
  select public.cn_is_admin() or exists (select 1 from site_analysts where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.cn_can_analytics() to anon, authenticated;
drop policy if exists "creators read visits" on public.site_events;
create policy "creators read visits" on public.site_events for select to authenticated using (public.cn_can_analytics());
create or replace function public.cn_admin_stats() returns json
language plpgsql security definer set search_path = public as $$
begin
  if not public.cn_can_analytics() then raise exception 'not allowed'; end if;
  return json_build_object(
    'users',    (select count(*) from auth.users),
    'users7',   (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'shared',   (select count(*) from shared_papers),
    'synced',   (select count(*) from user_data),
    'feedback', (select count(*) from feedback));
end $$;
create or replace function public.cn_admin_stats2() returns json
language plpgsql security definer set search_path = public as $$
declare r json;
begin
  if not public.cn_can_analytics() then raise exception 'not allowed'; end if;
  select json_build_object(
    'users',      (select count(*) from auth.users),
    'users7',     (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'confirmed',  (select count(*) from auth.users where email_confirmed_at is not null),
    'active7',    (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'active30',   (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'signup_days',(select coalesce(json_object_agg(d, n), '{}'::json) from (select to_char(created_at at time zone 'America/New_York', 'YYYY-MM-DD') d, count(*) n from auth.users where created_at > now() - interval '120 days' group by 1) x),
    'providers',  (select coalesce(json_object_agg(provider, n), '{}'::json) from (select provider, count(distinct user_id) n from auth.identities group by 1) x),
    'levels',     (select coalesce(json_object_agg(level, n), '{}'::json) from (select level, count(*) n from profiles group by 1) x),
    'profiles',   (select count(*) from profiles),
    'discoverable',(select count(*) from profiles where discoverable),
    'synced',     (select count(*) from user_data),
    'papers',     (select coalesce(sum(jsonb_array_length(data->'papers')), 0) from user_data where jsonb_typeof(data->'papers') = 'array'),
    'sources',    (select coalesce(sum(case when jsonb_typeof(p->'sources') = 'array' then jsonb_array_length(p->'sources') else 0 end), 0) from user_data, jsonb_array_elements(case when jsonb_typeof(data->'papers') = 'array' then data->'papers' else '[]'::jsonb end) p),
    'paper_modes',(select coalesce(json_object_agg(m, n), '{}'::json) from (select coalesce(p->>'mode', 'docs') m, count(*) n from user_data, jsonb_array_elements(case when jsonb_typeof(data->'papers') = 'array' then data->'papers' else '[]'::jsonb end) p group by 1) x),
    'paper_fmts', (select coalesce(json_object_agg(m, n), '{}'::json) from (select coalesce(nullif(p->>'fmt', ''), 'none') m, count(*) n from user_data, jsonb_array_elements(case when jsonb_typeof(data->'papers') = 'array' then data->'papers' else '[]'::jsonb end) p group by 1) x),
    'shared',     (select count(*) from shared_papers),
    'feedback',   (select count(*) from feedback),
    'classes',    (select count(*) from classes),
    'teachers',   (select count(distinct teacher_id) from classes),
    'students',   (select count(distinct user_id) from class_members),
    'assignments',(select count(*) from assignments),
    'submissions',(select count(*) from submissions),
    'graded',     (select count(*) from submissions where grade is not null),
    'returned',   (select count(*) from submissions where returned_at is not null),
    'flagged',    (select count(*) from submissions where coalesce((stats->>'red')::int, 0) > 0),
    'questions',  (select count(*) from class_questions),
    'answered',   (select count(*) from class_questions where answer is not null),
    'class_sizes',(select coalesce(json_agg(n order by n desc), '[]'::json) from (select count(*) n from class_members group by class_id) x)
  ) into r;
  return r;
end $$;

-- 22. Team labels (like "Marketing head") shown next to someone's name. Only settable here, not by the person. Safe to run again.
--     Set one:   update public.site_analysts set title = 'Marketing head' where email = lower('their@email.here');
--     (they need a row in site_analysts first; see step 21)
alter table public.site_analysts add column if not exists title text check (char_length(title) <= 40);
alter table public.profiles add column if not exists staff_title text;
create or replace function public.cn_keep_staff_title() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.staff_title := (select a.title from auth.users u join site_analysts a on lower(u.email) = a.email where u.id = new.id);
  return new;
end $$;
drop trigger if exists cn_keep_staff_title on public.profiles;
create trigger cn_keep_staff_title before insert or update on public.profiles for each row execute function public.cn_keep_staff_title();
create or replace function public.cn_sync_staff_title() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update profiles set updated_at = updated_at where id in (select u.id from auth.users u where lower(u.email) in (coalesce(new.email, ''), coalesce(old.email, '')));
  return null;
end $$;
drop trigger if exists cn_sync_staff_title on public.site_analysts;
create trigger cn_sync_staff_title after insert or update or delete on public.site_analysts for each row execute function public.cn_sync_staff_title();
update public.profiles set updated_at = updated_at where id in (select u.id from auth.users u join site_analysts a on lower(u.email) = a.email);

-- 23. Don't count the team's own visits in Analytics (creators + analytics viewers). Safe to run again.
create or replace function public.cn_skip_team_events() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.cn_can_analytics() then return null; end if;
  return new;
end $$;
drop trigger if exists cn_skip_team_events on public.site_events;
create trigger cn_skip_team_events before insert on public.site_events for each row execute function public.cn_skip_team_events();

-- 24. Schools come from the official directory only (no made-up schools). Safe to run again.
alter table public.schools add column if not exists dir_id text;
alter table public.schools add column if not exists kind text;
alter table public.schools add column if not exists city text;
alter table public.schools add column if not exists state text;
create unique index if not exists schools_dir_id on public.schools(dir_id) where dir_id is not null;
create or replace function public.cn_school_create2(dir_id text, nm text, knd text, cty text, st text) returns uuid language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email','')); dom text; sid uuid; d text := upper(trim(dir_id));
begin
  if auth.uid() is null or position('@' in em) = 0 then raise exception 'Sign in first'; end if;
  if d !~ '^(NCES|PSS|IPEDS):[A-Z0-9]{6,12}$' then raise exception 'Pick your school from the list'; end if;
  if knd not in ('hs','college') then raise exception 'Pick high school or college'; end if;
  if length(trim(coalesce(nm,''))) < 3 then raise exception 'Pick your school from the list'; end if;
  dom := split_part(em, '@', 2);
  if dom in ('gmail.com','googlemail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','aol.com','proton.me','protonmail.com','live.com','msn.com') then
    raise exception 'Use your school email to set up a school'; end if;
  if exists(select 1 from schools s where s.dir_id = lower(d)) then raise exception 'This school is already set up on Citenest. Ask its admin to add you.'; end if;
  if exists(select 1 from schools s where s.domain = dom) then raise exception 'Your school email is already linked to a school. Ask its admin to add you.'; end if;
  insert into schools(name, domain, dir_id, kind, city, state) values (left(trim(nm),120), dom, lower(d), knd, left(trim(coalesce(cty,'')),60), upper(left(trim(coalesce(st,'')),2))) returning id into sid;
  insert into school_admins(school_id, user_id) values (sid, auth.uid());
  return sid;
end $$;
grant execute on function public.cn_school_create2(text, text, text, text, text) to authenticated;
-- the old free-typed school setup is turned off
revoke execute on function public.cn_school_create(text) from authenticated, anon, public;

-- 25. Join your school (no one sets up schools; admin access is approved by the Citenest team). Safe to run again.
alter table public.schools alter column domain drop not null;
create table if not exists public.school_members(
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (school_id, user_id)
);
alter table public.school_members enable row level security;
drop policy if exists "see my school memberships" on public.school_members;
create policy "see my school memberships" on public.school_members for select to authenticated using (user_id = auth.uid());
create table if not exists public.school_admin_requests(
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  note text check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  created_at timestamptz not null default now()
);
alter table public.school_admin_requests enable row level security;
drop policy if exists "see my admin requests" on public.school_admin_requests;
create policy "see my admin requests" on public.school_admin_requests for select to authenticated using (user_id = auth.uid());

-- join (the school record comes from the official directory the first time anyone joins it)
create or replace function public.cn_school_join(dir_id text, nm text, knd text, cty text, st text) returns uuid language plpgsql security definer set search_path = public as $$
declare d text := lower(trim(dir_id)); sid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if upper(d) !~ '^(NCES|PSS|IPEDS):[A-Z0-9]{6,12}$' then raise exception 'Pick your school from the list'; end if;
  if knd not in ('hs','college') then raise exception 'Pick high school or college'; end if;
  select id into sid from schools s where s.dir_id = d;
  if sid is null then
    if length(trim(coalesce(nm,''))) < 3 then raise exception 'Pick your school from the list'; end if;
    insert into schools(name, dir_id, kind, city, state) values (left(trim(nm),120), d, knd, left(trim(coalesce(cty,'')),60), upper(left(trim(coalesce(st,'')),2))) returning id into sid;
  end if;
  delete from school_members where user_id = auth.uid() and school_id <> sid;
  insert into school_members(school_id, user_id) values (sid, auth.uid()) on conflict do nothing;
  return sid;
end $$;
grant execute on function public.cn_school_join(text, text, text, text, text) to authenticated;
create or replace function public.cn_school_leave() returns void language sql security definer set search_path = public as $$
  delete from school_members where user_id = auth.uid() $$;
grant execute on function public.cn_school_leave() to authenticated;
create or replace function public.cn_my_school() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', s.id, 'name', s.name, 'city', s.city, 'state', s.state, 'kind', s.kind,
    'members', (select count(*) from school_members m2 where m2.school_id = s.id),
    'admin', exists(select 1 from school_admins a where a.school_id = s.id and a.user_id = auth.uid()),
    'requested', exists(select 1 from school_admin_requests r where r.school_id = s.id and r.user_id = auth.uid() and r.status = 'pending'))
  from school_members m join schools s on s.id = m.school_id where m.user_id = auth.uid() limit 1 $$;
grant execute on function public.cn_my_school() to authenticated;

-- ask to be an admin; the Citenest team approves
create or replace function public.cn_school_request_admin(sid uuid, note text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from school_members where school_id = sid and user_id = auth.uid()) then raise exception 'Join the school first'; end if;
  if exists(select 1 from school_admin_requests where school_id = sid and user_id = auth.uid() and status = 'pending') then return; end if;
  insert into school_admin_requests(school_id, user_id, note) values (sid, auth.uid(), left(coalesce(note,''),500));
end $$;
grant execute on function public.cn_school_request_admin(uuid, text) to authenticated;
create or replace function public.cn_school_admin_queue() returns table(id bigint, school text, city text, state text, name text, email text, note text, created_at timestamptz) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.cn_is_admin() then raise exception 'not allowed'; end if;
  return query select r.id, s.name, s.city, s.state, coalesce(p.name,''), u.email::text, r.note, r.created_at
    from school_admin_requests r join schools s on s.id = r.school_id join auth.users u on u.id = r.user_id left join profiles p on p.id = r.user_id
    where r.status = 'pending' order by r.created_at;
end $$;
grant execute on function public.cn_school_admin_queue() to authenticated;
create or replace function public.cn_school_admin_decide(rid bigint, ok boolean) returns void language plpgsql security definer set search_path = public as $$
declare r record; dom text;
begin
  if not public.cn_is_admin() then raise exception 'not allowed'; end if;
  select * into r from school_admin_requests where id = rid and status = 'pending';
  if r is null then return; end if;
  update school_admin_requests set status = case when ok then 'approved' else 'declined' end where id = rid;
  if ok then
    insert into school_admins(school_id, user_id) values (r.school_id, r.user_id) on conflict do nothing;
    select split_part(lower(email), '@', 2) into dom from auth.users where id = r.user_id;
    if dom is not null and dom not in ('gmail.com','googlemail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','aol.com','proton.me','protonmail.com','live.com','msn.com')
       and not exists(select 1 from schools where domain = dom) then
      update schools set domain = dom where id = r.school_id and domain is null;
    end if;
  end if;
end $$;
grant execute on function public.cn_school_admin_decide(bigint, boolean) to authenticated;

-- people with Citenest team emails see the dashboard of the school they join
create or replace function public.cn_my_schools() returns setof schools language sql stable security definer set search_path = public as $$
  select s.* from schools s where exists(select 1 from school_admins a where a.school_id = s.id and a.user_id = auth.uid())
    or (public.cn_is_admin() and exists(select 1 from school_members m where m.school_id = s.id and m.user_id = auth.uid())) $$;
grant execute on function public.cn_my_schools() to authenticated;
-- nobody else can set up a school by themselves anymore
do $$ begin
  begin revoke execute on function public.cn_school_create(text) from authenticated, anon, public; exception when undefined_function then null; end;
  begin revoke execute on function public.cn_school_create2(text, text, text, text, text) from authenticated, anon, public; exception when undefined_function then null; end;
end $$;

-- 26. Student vs teacher when joining a school. Students join right away; teachers need approval. Safe to run again.
alter table public.school_members add column if not exists role text not null default 'student' check (role in ('student','teacher'));
alter table public.school_members add column if not exists status text not null default 'ok' check (status in ('ok','pending','declined'));
alter table public.school_members add column if not exists note text check (char_length(note) <= 300);
alter table public.profiles add column if not exists teacher_at text;
create or replace function public.cn_keep_teacher_at() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.teacher_at := (select s.name from school_members m join schools s on s.id = m.school_id where m.user_id = new.id and m.role = 'teacher' and m.status = 'ok' limit 1);
  return new;
end $$;
drop trigger if exists cn_keep_teacher_at on public.profiles;
create trigger cn_keep_teacher_at before insert or update on public.profiles for each row execute function public.cn_keep_teacher_at();

drop function if exists public.cn_school_join(text, text, text, text, text);
create or replace function public.cn_school_join(dir_id text, nm text, knd text, cty text, st text, rl text, nt text) returns uuid language plpgsql security definer set search_path = public as $$
declare d text := lower(trim(dir_id)); sid uuid; r text := case when rl = 'teacher' then 'teacher' else 'student' end;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if upper(d) !~ '^(NCES|PSS|IPEDS):[A-Z0-9]{6,12}$' then raise exception 'Pick your school from the list'; end if;
  if knd not in ('hs','college') then raise exception 'Pick high school or college'; end if;
  select id into sid from schools s where s.dir_id = d;
  if sid is null then
    if length(trim(coalesce(nm,''))) < 3 then raise exception 'Pick your school from the list'; end if;
    insert into schools(name, dir_id, kind, city, state) values (left(trim(nm),120), d, knd, left(trim(coalesce(cty,'')),60), upper(left(trim(coalesce(st,'')),2))) returning id into sid;
  end if;
  delete from school_members where user_id = auth.uid() and school_id <> sid;
  insert into school_members(school_id, user_id, role, status, note) values (sid, auth.uid(), r, case when r = 'teacher' then 'pending' else 'ok' end, left(coalesce(nt,''),300))
    on conflict (school_id, user_id) do update set role = excluded.role, note = excluded.note,
      status = case when excluded.role = 'student' then 'ok' when school_members.role = 'teacher' and school_members.status = 'ok' then 'ok' else 'pending' end;
  update profiles set updated_at = updated_at where id = auth.uid();
  return sid;
end $$;
grant execute on function public.cn_school_join(text, text, text, text, text, text, text) to authenticated;

create or replace function public.cn_school_leave() returns void language plpgsql security definer set search_path = public as $$
begin delete from school_members where user_id = auth.uid(); update profiles set updated_at = updated_at where id = auth.uid(); end $$;
grant execute on function public.cn_school_leave() to authenticated;

create or replace function public.cn_my_school() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', s.id, 'name', s.name, 'city', s.city, 'state', s.state, 'kind', s.kind, 'role', m.role, 'status', m.status,
    'members', (select count(*) from school_members m2 where m2.school_id = s.id),
    'has_admin', exists(select 1 from school_admins a where a.school_id = s.id),
    'admin', exists(select 1 from school_admins a where a.school_id = s.id and a.user_id = auth.uid()),
    'requested', exists(select 1 from school_admin_requests r where r.school_id = s.id and r.user_id = auth.uid() and r.status = 'pending'))
  from school_members m join schools s on s.id = m.school_id where m.user_id = auth.uid() limit 1 $$;
grant execute on function public.cn_my_school() to authenticated;

-- teachers waiting: only that school's admins approve them (the Citenest team approves the admins)
drop function if exists public.cn_teacher_queue();
create or replace function public.cn_teacher_queue() returns table(school_id uuid, user_id uuid, school text, name text, email text, note text, joined_at timestamptz) language sql stable security definer set search_path = public as $$
  select m.school_id, m.user_id, s.name, coalesce(p.name,''), u.email::text, m.note, m.joined_at
  from school_members m join schools s on s.id = m.school_id join auth.users u on u.id = m.user_id left join profiles p on p.id = m.user_id
  where m.role = 'teacher' and m.status = 'pending'
    and exists(select 1 from school_admins a where a.school_id = m.school_id and a.user_id = auth.uid())
  order by m.joined_at $$;
grant execute on function public.cn_teacher_queue() to authenticated;
create or replace function public.cn_teacher_decide(sid uuid, uid uuid, ok boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.cn_school_admin(sid) then raise exception 'not allowed'; end if;
  update school_members set status = case when ok then 'ok' else 'declined' end where school_id = sid and user_id = uid and role = 'teacher';
  update profiles set updated_at = updated_at where id = uid;
end $$;
grant execute on function public.cn_teacher_decide(uuid, uuid, boolean) to authenticated;

-- only approved teachers can ask to be a school admin
create or replace function public.cn_school_request_admin(sid uuid, note text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from school_members where school_id = sid and user_id = auth.uid() and role = 'teacher' and status <> 'declined') then raise exception 'Join your school as a teacher first'; end if;
  if exists(select 1 from school_admin_requests where school_id = sid and user_id = auth.uid() and status = 'pending') then return; end if;
  insert into school_admin_requests(school_id, user_id, note) values (sid, auth.uid(), left(coalesce(note,''),500));
end $$;
grant execute on function public.cn_school_request_admin(uuid, text) to authenticated;
-- approving an admin also verifies them as a teacher there
create or replace function public.cn_school_admin_decide(rid bigint, ok boolean) returns void language plpgsql security definer set search_path = public as $$
declare r record; dom text;
begin
  if not public.cn_is_admin() then raise exception 'not allowed'; end if;
  select * into r from school_admin_requests where id = rid and status = 'pending';
  if r is null then return; end if;
  update school_admin_requests set status = case when ok then 'approved' else 'declined' end where id = rid;
  if ok then
    insert into school_admins(school_id, user_id) values (r.school_id, r.user_id) on conflict do nothing;
    update school_members set role = 'teacher', status = 'ok' where school_id = r.school_id and user_id = r.user_id;
    update profiles set updated_at = updated_at where id = r.user_id;
    select split_part(lower(email), '@', 2) into dom from auth.users where id = r.user_id;
    if dom is not null and dom not in ('gmail.com','googlemail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','aol.com','proton.me','protonmail.com','live.com','msn.com')
       and not exists(select 1 from schools where domain = dom) then
      update schools set domain = dom where id = r.school_id and domain is null;
    end if;
  end if;
end $$;
grant execute on function public.cn_school_admin_decide(bigint, boolean) to authenticated;

-- 27. Professor accounts, TAs, and school roles that match your account type. Safe to run again.
alter table public.profiles drop constraint if exists profiles_level_check;
alter table public.profiles add constraint profiles_level_check check (level in ('ms','hs','college','grad','research','teacher','professor'));
drop policy if exists "teachers make classes" on classes;
create policy "teachers make classes" on classes for insert to authenticated with check (teacher_id = auth.uid() and exists(select 1 from profiles where id = auth.uid() and level in ('teacher','professor')));
alter table public.school_members drop constraint if exists school_members_role_check;
alter table public.school_members add constraint school_members_role_check check (role in ('student','teacher','ta'));
alter table public.profiles add column if not exists teach_role text;
create or replace function public.cn_keep_teacher_at() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select s.name, m.role, s.kind into r from school_members m join schools s on s.id = m.school_id where m.user_id = new.id and m.role in ('teacher','ta') and m.status = 'ok' limit 1;
  new.teacher_at := r.name;
  new.teach_role := case when r.role = 'ta' then 'ta' when r.role = 'teacher' and r.kind = 'college' then 'professor' when r.role = 'teacher' then 'teacher' else null end;
  return new;
end $$;
drop function if exists public.cn_school_join(text, text, text, text, text, text, text);
create or replace function public.cn_school_join(dir_id text, nm text, knd text, cty text, st text, rl text, nt text) returns uuid language plpgsql security definer set search_path = public as $$
declare d text := lower(trim(dir_id)); sid uuid; lv text; r text := case when rl in ('teacher','ta') then rl else 'student' end;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if upper(d) !~ '^(NCES|PSS|IPEDS):[A-Z0-9]{6,12}$' then raise exception 'Pick your school from the list'; end if;
  if knd not in ('hs','college') then raise exception 'Pick high school or college'; end if;
  select level into lv from profiles where id = auth.uid();
  if lv in ('ms','hs') and (knd <> 'hs' or r <> 'student') then raise exception 'High school accounts can join a high school as a student'; end if;
  if lv in ('college','grad') and (knd <> 'college' or r = 'teacher') then raise exception 'College accounts can join a college as a student or a TA'; end if;
  if r = 'ta' and knd <> 'college' then raise exception 'TAs are for colleges'; end if;
  select id into sid from schools s where s.dir_id = d;
  if sid is null then
    if length(trim(coalesce(nm,''))) < 3 then raise exception 'Pick your school from the list'; end if;
    insert into schools(name, dir_id, kind, city, state) values (left(trim(nm),120), d, knd, left(trim(coalesce(cty,'')),60), upper(left(trim(coalesce(st,'')),2))) returning id into sid;
  end if;
  delete from school_members where user_id = auth.uid() and school_id <> sid;
  insert into school_members(school_id, user_id, role, status, note) values (sid, auth.uid(), r, case when r = 'student' then 'ok' else 'pending' end, left(coalesce(nt,''),300))
    on conflict (school_id, user_id) do update set role = excluded.role, note = excluded.note,
      status = case when excluded.role = 'student' then 'ok' when school_members.role = excluded.role and school_members.status = 'ok' then 'ok' else 'pending' end;
  update profiles set updated_at = updated_at where id = auth.uid();
  return sid;
end $$;
grant execute on function public.cn_school_join(text, text, text, text, text, text, text) to authenticated;
drop function if exists public.cn_teacher_queue();
create or replace function public.cn_teacher_queue() returns table(school_id uuid, user_id uuid, school text, name text, email text, note text, joined_at timestamptz, role text) language sql stable security definer set search_path = public as $$
  select m.school_id, m.user_id, s.name, coalesce(p.name,''), u.email::text, m.note, m.joined_at, m.role
  from school_members m join schools s on s.id = m.school_id join auth.users u on u.id = m.user_id left join profiles p on p.id = m.user_id
  where m.role in ('teacher','ta') and m.status = 'pending'
    and exists(select 1 from school_admins a where a.school_id = m.school_id and a.user_id = auth.uid())
  order by m.joined_at $$;
grant execute on function public.cn_teacher_queue() to authenticated;
create or replace function public.cn_teacher_decide(sid uuid, uid uuid, ok boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.cn_school_admin(sid) then raise exception 'not allowed'; end if;
  update school_members set status = case when ok then 'ok' else 'declined' end where school_id = sid and user_id = uid and role in ('teacher','ta');
  update profiles set updated_at = updated_at where id = uid;
end $$;
grant execute on function public.cn_teacher_decide(uuid, uuid, boolean) to authenticated;
update public.profiles set updated_at = updated_at where id in (select user_id from school_members where role in ('teacher','ta') and status = 'ok');

-- 28. Keep the promises on /privacy/: visit counts go after 13 months, feedback and school form messages after 2 years, trash after 30 days.
--     Runs every night. Safe to run again. If you see a notice that pg_cron is off, turn it on in
--     Supabase → Database → Extensions → pg_cron, then run this step again.
create or replace function public.cn_old_trash(t jsonb) returns boolean language sql stable set search_path = '' as $$
  select case when jsonb_typeof(t -> 'deletedAt') = 'number' then (t ->> 'deletedAt')::numeric < extract(epoch from now() - interval '30 days') * 1000 else false end $$;
revoke all on function public.cn_old_trash(jsonb) from public, anon, authenticated;
create or replace function public.cn_purge_old() returns void language sql security definer set search_path = public as $$
  delete from site_events where at < now() - interval '13 months';
  delete from feedback where created_at < now() - interval '2 years';
  delete from school_leads where created_at < now() - interval '2 years';
  -- papers in the trash for over 30 days, for people who haven't opened Citenest since
  update user_data u set data = jsonb_set(u.data, '{trash}', coalesce((
      select jsonb_agg(t order by i) from jsonb_array_elements(case when jsonb_typeof(u.data -> 'trash') = 'array' then u.data -> 'trash' else '[]'::jsonb end) with ordinality e(t, i)
      where not cn_old_trash(t)), '[]'::jsonb))
    where exists (select 1 from jsonb_array_elements(case when jsonb_typeof(u.data -> 'trash') = 'array' then u.data -> 'trash' else '[]'::jsonb end) t where cn_old_trash(t));
$$;
revoke all on function public.cn_purge_old() from public, anon, authenticated;
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('citenest-purge', '17 4 * * *', 'select public.cn_purge_old()');
exception when others then raise notice 'Nightly cleanup is NOT scheduled: %', sqlerrm;
end $$;

-- 29. OPTIONAL, AND IT CAN'T BE UNDONE. Before December 24, 2026 visit counts had more kinds of events and more columns
--     (buttons, errors, words written, browser, screen, language, time zone, role). Nothing uses them now.
--     To erase it, take the two dashes off the lines below and run just those lines.
-- delete from public.site_events where kind not in ('view','signup','paper','export','share');
-- update public.site_events set country = null, session = null, dur = null, meta = null, browser = null, os = null, screen = null, lang = null, src = null, role = null, theme = null;

-- 30. Security fixes (December 24, 2026). Safe to run again.
--     Triggers below only limit people using the website; the SQL editor and Citenest's own functions still work normally.

-- 30a. Shared papers: nobody can list them. A public link only opens the one paper whose exact id you have.
alter table public.shared_papers alter column link_public set default false;
update public.shared_papers set link_public = false where class_id is not null and link_public;
drop policy if exists "anyone can read shared papers" on public.shared_papers;
drop policy if exists "read shared papers" on public.shared_papers;
create policy "read shared papers" on public.shared_papers for select to authenticated
  using (auth.uid() = owner or auth.uid() = any(group_members) or public.cn_invited(id) or (class_id is not null and public.cn_class_teacher(class_id)));
create or replace function public.cn_shared_paper(pid uuid) returns table(title text, html text, data jsonb, updated_at timestamptz, owner_email text)
language sql stable security definer set search_path = public as $$
  select s.title, s.html, s.data, s.updated_at, s.owner_email from shared_papers s
  where s.id = pid and (s.link_public or s.owner = auth.uid() or auth.uid() = any(s.group_members) or public.cn_invited(s.id)
    or (s.class_id is not null and public.cn_class_teacher(s.class_id))) $$;
-- the "shared by" email is always the real one
create or replace function public.cn_guard_shared() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  new.owner_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if tg_table_name = 'shared_papers' then
    if tg_op = 'UPDATE' then new.owner := old.owner; end if;
    if new.class_id is not null and not public.cn_class_teacher(new.class_id) then new.class_id := null; end if;
  end if;
  return new;
end $$;
drop trigger if exists cn_guard_shared on public.shared_papers;
create trigger cn_guard_shared before insert or update on public.shared_papers for each row execute function public.cn_guard_shared();
drop trigger if exists cn_guard_invites on public.paper_invites;
create trigger cn_guard_invites before insert or update on public.paper_invites for each row execute function public.cn_guard_shared();

-- 30b. Live editing rooms: only people who can edit that paper can join.
drop policy if exists "paper rooms: listen" on realtime.messages;
create policy "paper rooms: listen" on realtime.messages for select to authenticated using (
  case when realtime.topic() ~ '^cn-paper-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then public.cn_can_edit(substr(realtime.topic(), 10)::uuid) else false end);
drop policy if exists "paper rooms: send" on realtime.messages;
create policy "paper rooms: send" on realtime.messages for insert to authenticated with check (
  case when realtime.topic() ~ '^cn-paper-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then public.cn_can_edit(substr(realtime.topic(), 10)::uuid) else false end);

-- 30c. Turned-in papers: students can't set their own grade, comments or turn-in time, or invent a group.
create or replace function public.cn_guard_submission() returns trigger language plpgsql set search_path = public as $$
declare g uuid[];
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  if tg_op = 'UPDATE' then
    new.student_id := old.student_id; new.class_id := old.class_id; new.paper := old.paper; new.submitted_at := old.submitted_at;
    new.group_id := old.group_id; new.group_members := old.group_members; return new;
  end if;
  new.submitted_at := now(); new.grade := null; new.feedback := ''; new.marks := '{}'::jsonb; new.returned_at := null;
  if new.assignment_id is not null and not exists (select 1 from assignments a where a.id = new.assignment_id and a.class_id = new.class_id) then
    raise exception 'That assignment isn''t in this class'; end if;
  if new.group_id is not null then
    select array_agg((m->>'u')::uuid) into g from assignments a, jsonb_array_elements(a.groups) x, jsonb_array_elements(x->'members') m
      where a.id = new.assignment_id and x->>'id' = new.group_id;
  end if;
  if g is not null and auth.uid() = any(g) then new.group_members := g; else new.group_id := null; new.group_members := '{}'; end if;
  return new;
end $$;
drop trigger if exists cn_guard_submission on public.submissions;
create trigger cn_guard_submission before insert or update on public.submissions for each row execute function public.cn_guard_submission();

-- 30d. Peer review: only papers from that class, only students in that class, and reviewers can't switch papers.
create or replace function public.cn_guard_peer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' then
    new.class_id := old.class_id; new.assignment_id := old.assignment_id; new.sub_id := old.sub_id; new.author := old.author; new.reviewer := old.reviewer; new.anon := old.anon; return new;
  end if;
  select s.student_id into new.author from submissions s where s.id = new.sub_id and s.class_id = new.class_id and s.assignment_id = new.assignment_id;
  if new.author is null then raise exception 'That paper isn''t in this class'; end if;
  if not exists (select 1 from class_members m where m.class_id = new.class_id and m.user_id = new.reviewer) then raise exception 'The reviewer isn''t in this class'; end if;
  return new;
end $$;
drop trigger if exists cn_guard_peer on public.peer_reviews;
create trigger cn_guard_peer before insert or update on public.peer_reviews for each row execute function public.cn_guard_peer();

-- 30e. Collab requests: answering one can only change yes or no, never who it was from.
create or replace function public.cn_guard_request() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  new.from_id := old.from_id; new.to_id := old.to_id; new.message := old.message; new.created_at := old.created_at; return new;
end $$;
drop trigger if exists cn_guard_request on public.collab_requests;
create trigger cn_guard_request before update on public.collab_requests for each row execute function public.cn_guard_request();

-- 30f. Classes: the owner can't be swapped, staff are added by email only, and join codes are harder to guess (old codes still work).
create or replace function public.cn_guard_class() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') then new.teacher_id := old.teacher_id; new.created_at := old.created_at; end if; return new;
end $$;
drop trigger if exists cn_guard_class on public.classes;
create trigger cn_guard_class before update on public.classes for each row execute function public.cn_guard_class();
create or replace function public.cn_guard_staff() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  if tg_op = 'INSERT' then new.user_id := null; else new.user_id := old.user_id; new.email := old.email; new.class_id := old.class_id; end if; return new;
end $$;
drop trigger if exists cn_guard_staff on public.class_staff;
create trigger cn_guard_staff before insert or update on public.class_staff for each row execute function public.cn_guard_staff();
alter table public.classes alter column code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

-- 30g. Class activity: students can't approve their own requests or pretend to be the teacher.
create or replace function public.cn_guard_event() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  new.created_at := now();
  if public.cn_class_teacher(new.class_id) then return new; end if;
  if tg_table_name = 'class_questions' then new.answer := null; new.answered_at := null; return new; end if;
  if new.kind in ('msg','lcom','nudge') then raise exception 'Only teachers can send that'; end if;
  new.status := case when new.kind = 't_ask' then 'pending' end;
  return new;
end $$;
drop trigger if exists cn_guard_event on public.class_events;
create trigger cn_guard_event before insert on public.class_events for each row execute function public.cn_guard_event();
drop trigger if exists cn_guard_question on public.class_questions;
create trigger cn_guard_question before insert on public.class_questions for each row execute function public.cn_guard_event();

-- 30h. Schools: only the Citenest team changes a school's record (its email domain decides whose names show on the dashboard).
drop policy if exists "schools: admins edit" on public.schools;
create policy "schools: admins edit" on public.schools for update to authenticated using (public.cn_is_admin()) with check (public.cn_is_admin());

-- 30i. Helper checks only answer questions about yourself.
create or replace function public.cn_k12(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or uid = auth.uid() then coalesce((select level in ('ms','hs') from profiles where id = uid), true) end $$;
create or replace function public.cn_over13(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or uid = auth.uid() then coalesce((select over13 from profiles where id = uid), false) end $$;
create or replace function public.cn_blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select case when auth.uid() in (a, b) then exists(select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a)) end $$;
create or replace function public.cn_connected(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select case when auth.uid() in (a, b) then exists(select 1 from collab_requests r where r.status = 'accepted' and ((r.from_id = a and r.to_id = b) or (r.from_id = b and r.to_id = a))) end $$;
create or replace function public.cn_can_see(viewer uuid, target uuid) returns boolean language sql stable security definer set search_path = public as $$
  select viewer = auth.uid() and (viewer = target
    or public.cn_teaches(viewer, target) or public.cn_teaches(target, viewer)
    or public.cn_connected(viewer, target)
    or (not public.cn_blocked(viewer, target)
        and exists(select 1 from profiles v join profiles t on t.id = target
          where v.id = viewer and v.over13 and t.over13 and (v.level in ('ms','hs')) = (t.level in ('ms','hs'))
            and (t.discoverable or exists(select 1 from posts where author_id = target and open))))) $$;

-- 30j. Feedback: limit the size of every field and record the real sender.
create or replace function public.cn_guard_feedback() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  new.email := left(new.email, 200); new.page := left(new.page, 200); new.user_id := auth.uid(); new.created_at := now(); return new;
end $$;
drop trigger if exists cn_guard_feedback on public.feedback;
create trigger cn_guard_feedback before insert on public.feedback for each row execute function public.cn_guard_feedback();

-- 30k. Logged-out visitors can only call the functions they need.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as n, p.prorettype = 'trigger'::regtype as trg from pg_proc p join pg_namespace s on s.oid = p.pronamespace
           where s.nspname = 'public' and p.proname like 'cn\_%' loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.trg or f.n in ('cn_purge_old','cn_old_trash','cn_school_create','cn_school_create2') then execute format('revoke execute on function %s from authenticated', f.sig);
    else execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
grant execute on function public.cn_shared_paper(uuid), public.cn_is_admin(), public.cn_can_analytics() to anon;

-- 31. Checked teachers, safer age groups, and suggestions that can't touch the paper. Safe to run again.

-- 31a. A checked teacher is one a school admin or the Citenest team approved. Picking "Teacher" on your profile doesn't count.
create or replace function public.cn_teacher_checked(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from school_members where user_id = uid and role = 'teacher' and status = 'ok')
      or exists(select 1 from auth.users u join site_admins a on a.email = lower(u.email) where u.id = uid) $$;
create or replace function public.cn_teacher_ok() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.cn_teacher_checked(auth.uid()) $$;

-- only checked teachers make classes
drop policy if exists "teachers make classes" on public.classes;
create policy "teachers make classes" on public.classes for insert to authenticated with check (teacher_id = auth.uid() and public.cn_teacher_ok());

-- and only their classes take new students (people already in a class stay in it)
create or replace function public.cn_join_class(join_code text) returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid; tid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id, teacher_id into cid, tid from classes where code = upper(trim(join_code));
  if cid is null then raise exception 'No class with that code'; end if;
  if exists(select 1 from class_members where class_id = cid and user_id = auth.uid()) then return cid; end if;
  if not public.cn_teacher_checked(tid) then raise exception 'Citenest hasn’t checked this teacher yet, so new students can’t join. Ask them to finish the check on their School page.'; end if;
  insert into class_members(class_id, user_id) values (cid, auth.uid()) on conflict do nothing;
  return cid;
end $$;
create or replace function public.cn_claim_invites() returns int language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email','')); n int := 0;
begin
  if em = '' or auth.uid() is null then return 0; end if;
  insert into class_members(class_id, user_id) select i.class_id, auth.uid() from class_invites i join classes c on c.id = i.class_id
    where lower(i.email) = em and public.cn_teacher_checked(c.teacher_id) on conflict do nothing;
  get diagnostics n = row_count;
  delete from class_invites i using classes c where c.id = i.class_id and lower(i.email) = em and public.cn_teacher_checked(c.teacher_id);
  update class_staff set user_id = auth.uid() where lower(email) = em and user_id is null;
  return n;
end $$;

-- the Citenest team can check teachers too, so a school with no admin yet isn't stuck
create or replace function public.cn_teacher_queue() returns table(school_id uuid, user_id uuid, school text, name text, email text, note text, joined_at timestamptz, role text) language sql stable security definer set search_path = public as $$
  select m.school_id, m.user_id, s.name || coalesce(' (' || nullif(concat_ws(', ', nullif(s.city,''), nullif(s.state,'')), '') || ')', '') || case when s.dir_id like 'other:%' then ' · typed in, not from the school list' else '' end,
    coalesce(p.name,''), u.email::text, m.note, m.joined_at, m.role
  from school_members m join schools s on s.id = m.school_id join auth.users u on u.id = m.user_id left join profiles p on p.id = m.user_id
  where m.role in ('teacher','ta') and m.status = 'pending' and public.cn_school_admin(m.school_id)
  order by m.joined_at $$;

-- teachers whose school isn't in the list (middle schools, homeschool groups) type it in, and the Citenest team checks it
create or replace function public.cn_teacher_ask(nm text, cty text, st text, nt text) returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid; d text := 'other:' || auth.uid();
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if length(trim(coalesce(nm,''))) < 3 then raise exception 'Type your school’s name'; end if;
  if exists(select 1 from school_members where user_id = auth.uid() and role = 'teacher' and status = 'ok') then raise exception 'You’re already a checked teacher'; end if;
  select id into sid from schools where dir_id = d;
  if sid is null then
    insert into schools(name, dir_id, kind, city, state) values (left(trim(nm),120), d, 'hs', left(trim(coalesce(cty,'')),60), upper(left(trim(coalesce(st,'')),2))) returning id into sid;
  else
    update schools set name = left(trim(nm),120), city = left(trim(coalesce(cty,'')),60), state = upper(left(trim(coalesce(st,'')),2)) where id = sid;
  end if;
  delete from school_members where user_id = auth.uid();
  insert into school_members(school_id, user_id, role, status, note) values (sid, auth.uid(), 'teacher', 'pending', left(coalesce(nt,''),300));
  update profiles set updated_at = updated_at where id = auth.uid();
  return sid;
end $$;

-- a checked teacher can't relabel themselves as a student
create or replace function public.cn_keep_teacher_at() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select s.name, m.role, s.kind into r from school_members m join schools s on s.id = m.school_id where m.user_id = new.id and m.role in ('teacher','ta') and m.status = 'ok' limit 1;
  new.teacher_at := r.name;
  new.teach_role := case when r.role = 'ta' then 'ta' when r.role = 'teacher' and r.kind = 'college' then 'professor' when r.role = 'teacher' then 'teacher' else null end;
  if r.role = 'teacher' and coalesce(new.level,'') not in ('teacher','professor') then new.level := new.teach_role; end if;
  return new;
end $$;

-- 31b. Age groups. Saying "middle school" or "high school" isn't enough to see other students or be seen by them:
-- you also have to be in a class run by a checked middle or high school teacher. If the two don't match, you're in neither group.
create or replace function public.cn_side(uid uuid) returns text language sql stable security definer set search_path = public as $$
  select case when p.id is null or not p.over13 or p.level is null then 'none'
              when k.yes and p.level in ('ms','hs') then 'k12'
              when k.yes or p.level in ('ms','hs') then 'none'
              else 'adult' end
  from (select 1) one left join profiles p on p.id = uid
  cross join lateral (select not public.cn_teacher_checked(uid) and exists(select 1 from class_members m join classes c on c.id = m.class_id
      join school_members t on t.user_id = c.teacher_id and t.role = 'teacher' and t.status = 'ok' join schools s on s.id = t.school_id and s.kind = 'hs'
      where m.user_id = uid and c.teacher_id <> uid) as yes) k $$;
create or replace function public.cn_my_side() returns text language sql stable security definer set search_path = public as $$
  select public.cn_side(auth.uid()) $$;
create or replace function public.cn_can_see(viewer uuid, target uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(viewer = auth.uid() and (viewer = target
    or public.cn_teaches(viewer, target) or public.cn_teaches(target, viewer)
    or public.cn_connected(viewer, target)
    or (not public.cn_blocked(viewer, target)
        and exists(select 1 from profiles t where t.id = target and t.over13 and (t.discoverable or exists(select 1 from posts where author_id = target and open)))
        and public.cn_side(viewer) <> 'none' and public.cn_side(viewer) = public.cn_side(target))), false) $$;
drop policy if exists "see posts in your group" on public.posts;
create policy "see posts in your group" on public.posts for select to authenticated using (
  author_id = auth.uid() or (open and public.cn_over13(auth.uid()) and not public.cn_blocked(auth.uid(), author_id) and public.cn_can_see(auth.uid(), author_id)));
drop policy if exists "write own posts" on public.posts;
create policy "write own posts" on public.posts for insert to authenticated with check (author_id = auth.uid() and public.cn_my_side() <> 'none');

-- 31c. "Can suggest" no longer opens the live paper. Suggestions wait in their own table until someone who can edit uses them.
create or replace function public.cn_can_edit(pid uuid) returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from shared_papers where id = pid and (owner = auth.uid() or auth.uid() = any(group_members)))
      or exists (select 1 from paper_invites where paper_id = pid and role = 'edit' and to_email = lower(coalesce(auth.jwt() ->> 'email', ''))) $$;
create or replace function public.cn_can_suggest(pid uuid) returns boolean language sql security definer stable set search_path = public as $$
  select public.cn_can_edit(pid)
      or exists (select 1 from paper_invites where paper_id = pid and role = 'suggest' and to_email = lower(coalesce(auth.jwt() ->> 'email', ''))) $$;
create table if not exists public.paper_suggestions(
  id bigint generated always as identity primary key,
  paper_id uuid not null references public.shared_papers(id) on delete cascade,
  author uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null default '',
  quote text not null check (char_length(quote) between 1 and 2000),
  before text not null default '' check (char_length(before) <= 200),
  new_text text check (char_length(new_text) <= 4000),
  note text not null default '' check (char_length(note) <= 2000),
  status text not null default 'open' check (status in ('open','used','dismissed')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (new_text is not null or note <> '')
);
create index if not exists paper_suggestions_paper on public.paper_suggestions(paper_id, status);
alter table public.paper_suggestions enable row level security;
revoke all on public.paper_suggestions from anon;
grant select, insert, update, delete on public.paper_suggestions to authenticated;
create or replace function public.cn_guard_suggestion() returns trigger language plpgsql security definer set search_path = public as $$
declare st text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'authenticated' then return new; end if;
  if tg_op = 'INSERT' then
    new.author := auth.uid(); new.status := 'open'; new.created_at := now(); new.decided_at := null;
    new.author_name := left(coalesce(nullif((select name from profiles where id = auth.uid()), ''), split_part(auth.jwt() ->> 'email', '@', 1), 'Someone'), 60);
    if (select count(*) from paper_suggestions where paper_id = new.paper_id and author = auth.uid() and status = 'open') >= 200 then raise exception 'That’s a lot of suggestions. Wait for the writer to go through some first.'; end if;
  else
    st := new.status; new := old; new.status := st; new.decided_at := case when st = 'open' then null else now() end;
  end if;
  return new;
end $$;
drop trigger if exists cn_guard_suggestion on public.paper_suggestions;
create trigger cn_guard_suggestion before insert or update on public.paper_suggestions for each row execute function public.cn_guard_suggestion();
drop policy if exists "suggestions: add" on public.paper_suggestions;
create policy "suggestions: add" on public.paper_suggestions for insert to authenticated with check (author = auth.uid() and public.cn_can_suggest(paper_id));
drop policy if exists "suggestions: see" on public.paper_suggestions;
create policy "suggestions: see" on public.paper_suggestions for select to authenticated using (author = auth.uid() or public.cn_can_edit(paper_id));
drop policy if exists "suggestions: editors decide" on public.paper_suggestions;
create policy "suggestions: editors decide" on public.paper_suggestions for update to authenticated using (public.cn_can_edit(paper_id)) with check (public.cn_can_edit(paper_id));
drop policy if exists "suggestions: take back or clear" on public.paper_suggestions;
create policy "suggestions: take back or clear" on public.paper_suggestions for delete to authenticated using (author = auth.uid() or public.cn_can_edit(paper_id));

-- 31d. Who can call the new functions
revoke execute on function public.cn_teacher_checked(uuid), public.cn_side(uuid), public.cn_guard_suggestion() from public, anon, authenticated;
revoke execute on function public.cn_teacher_ok(), public.cn_my_side(), public.cn_can_suggest(uuid), public.cn_can_edit(uuid), public.cn_teacher_ask(text,text,text,text) from public, anon;
grant execute on function public.cn_teacher_ok(), public.cn_my_side(), public.cn_can_suggest(uuid), public.cn_can_edit(uuid), public.cn_teacher_ask(text,text,text,text) to authenticated;

-- 32. All the Era sites share these logins. A password set before the email was confirmed might belong to someone who can't open that inbox,
-- so it's erased when the email is confirmed. The person who opened the email then picks their own. Publish the sites' email-first sign-up before running this. Safe to run again.
create or replace function public.cn_clear_unproven_password() returns trigger language plpgsql security definer set search_path = '' as $$
begin new.encrypted_password := null; return new; end $$;
revoke execute on function public.cn_clear_unproven_password() from public, anon, authenticated;
drop trigger if exists cn_clear_unproven_password on auth.users;
create trigger cn_clear_unproven_password before update of email_confirmed_at on auth.users for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null) execute function public.cn_clear_unproven_password();

-- 33. People can delete their own account. One login covers every Era site, so this clears all of them. Safe to run again.
-- Classes and turned-in work belong to the class, so an account that still holds any can't be deleted here.
create or replace function public.cn_account_holds(uid uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'team', exists (select 1 from auth.users u where u.id = uid and (exists (select 1 from public.site_admins a where lower(a.email) = lower(u.email)) or exists (select 1 from public.site_analysts a where lower(a.email) = lower(u.email)))),
    'classes', (select count(*) from public.classes where teacher_id = uid),
    'work', exists (select 1 from public.submissions where student_id = uid or uid = any(group_members))
         or exists (select 1 from public.peer_reviews where author = uid or reviewer = uid)
         or exists (select 1 from public.class_events where student_id = uid)
         or exists (select 1 from public.class_questions where student_id = uid)
         or exists (select 1 from public.student_notes where student_id = uid)
         or exists (select 1 from public.student_accom where student_id = uid)) $$;
create or replace function public.cn_delete_check() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else public.cn_account_holds(auth.uid()) end $$;
-- Needs a code from their email in the last 10 minutes, so someone on a borrowed computer can't do it.
create or replace function public.cn_delete_my_account() returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mail text; h jsonb; proof numeric;
begin
  if me is null then raise exception 'Log in first'; end if;
  select max((x ->> 'timestamp')::numeric) into proof from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) x
    where jsonb_typeof(x) = 'object' and x ->> 'method' = 'otp';
  if proof is null or proof < extract(epoch from now()) - 600 then raise exception 'Enter a new code from your email first'; end if;
  select lower(email) into mail from auth.users where id = me for update;
  if not found then return true; end if;
  h := public.cn_account_holds(me);
  if (h ->> 'team')::boolean or (h ->> 'classes')::int > 0 or (h ->> 'work')::boolean then raise exception 'This account still holds class or team records'; end if;
  delete from public.paper_invites where lower(to_email) = mail;
  delete from public.class_staff where lower(email) = mail;
  update public.feedback set user_id = null, email = null where user_id = me;
  delete from auth.users where id = me;
  return true;
end $$;
revoke execute on function public.cn_account_holds(uuid) from public, anon, authenticated;
revoke execute on function public.cn_delete_check(), public.cn_delete_my_account() from public, anon;
grant execute on function public.cn_delete_check(), public.cn_delete_my_account() to authenticated;
-- Slatenest pictures: people could add their own but not remove them.
drop policy if exists "slatenest assets see own" on storage.objects;
create policy "slatenest assets see own" on storage.objects for select to authenticated using (bucket_id = 'slatenest-assets' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "slatenest assets delete own" on storage.objects;
create policy "slatenest assets delete own" on storage.objects for delete to authenticated using (bucket_id = 'slatenest-assets' and (storage.foldername(name))[1] = auth.uid()::text);
