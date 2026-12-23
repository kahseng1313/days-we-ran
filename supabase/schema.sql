-- =========================================================
-- 我们跑过的日子 (days-we-ran) — Supabase 初始化 SQL 脚本
-- 使用方式：在 Supabase Dashboard -> SQL Editor 中整段粘贴并运行
-- =========================================================

-- 1. 扩展
create extension if not exists pgcrypto;

-- 2. 用户资料表
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '跑者',
  group_name text not null default '晚风慢跑小队',
  monthly_goal_km numeric(6, 2) not null default 80,
  sync_token text not null unique default ('dwr_' || encode(gen_random_bytes(12), 'hex')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- 3. 邀请码表（控制仅少量朋友可注册）
create table if not exists public.invite_codes (
  code text primary key,
  note text,
  max_uses integer not null default 1,
  used_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.invite_codes enable row level security;

-- 禁止前端直接遍历邀请码，统一通过 RPC 函数校验
drop policy if exists "invite_codes_no_direct_select" on public.invite_codes;
create policy "invite_codes_no_direct_select"
  on public.invite_codes for select
  using (false);

-- 校验邀请码是否有效（注册前可匿名调用，不泄露其他邀请码）
create or replace function public.check_invite_code(input_code text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.invite_codes
    where upper(code) = upper(trim(input_code))
      and used_count < max_uses
  );
$$;

grant execute on function public.check_invite_code(text) to anon, authenticated;

-- 核销邀请码（注册成功后由服务端触发器或登录态调用）
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_nick text;
begin
  v_code := upper(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')));
  v_nick := coalesce(nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''), '跑者');

  if v_code <> '' then
    update public.invite_codes
    set used_count = used_count + 1
    where upper(code) = v_code and used_count < max_uses;
  end if;

  insert into public.profiles (id, nickname)
  values (new.id, v_nick)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 预置几个示例邀请码（可自行修改或新增）
insert into public.invite_codes (code, note, max_uses)
values
  ('RUN-2026-KL', '创始跑友圈（可共用 10 次）', 10),
  ('NIGHT-RUN-01', '好友邀请 1', 1),
  ('NIGHT-RUN-02', '好友邀请 2', 1),
  ('NIGHT-RUN-03', '好友邀请 3', 1)
on conflict (code) do nothing;

-- 4. 跑步记录核心表
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  run_date date not null,
  run_type text not null check (run_type in ('treadmill', 'outdoor')),
  distance_km numeric(6, 2) not null check (distance_km > 0),
  duration_sec integer not null check (duration_sec > 0),
  pace_sec_per_km integer not null check (pace_sec_per_km > 0),
  steps integer check (steps is null or steps >= 0),
  calories integer check (calories is null or calories >= 0),
  note text,
  source text not null default 'manual' check (source in ('ios_shortcut', 'photo_manual', 'gpx', 'manual')),
  photo_path text,
  photo_size_label text,
  gpx_track jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_runs_user_date on public.runs (user_id, run_date desc);

alter table public.runs enable row level security;

drop policy if exists "runs_select_own" on public.runs;
create policy "runs_select_own"
  on public.runs for select
  using (auth.uid() = user_id);

drop policy if exists "runs_insert_own" on public.runs;
create policy "runs_insert_own"
  on public.runs for insert
  with check (auth.uid() = user_id);

drop policy if exists "runs_update_own" on public.runs;
create policy "runs_update_own"
  on public.runs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "runs_delete_own" on public.runs;
create policy "runs_delete_own"
  on public.runs for delete
  using (auth.uid() = user_id);

-- 5. 私有图片存储桶 run-photos（每张压缩后约 100-200KB，1GB 免费额度可存 5,000+ 张）
insert into storage.buckets (id, name, public)
values ('run-photos', 'run-photos', false)
on conflict (id) do nothing;

drop policy if exists "run_photos_select_own" on storage.objects;
create policy "run_photos_select_own"
  on storage.objects for select
  using (
    bucket_id = 'run-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "run_photos_insert_own" on storage.objects;
create policy "run_photos_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'run-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "run_photos_delete_own" on storage.objects;
create policy "run_photos_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'run-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
