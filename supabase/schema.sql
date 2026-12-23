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
  invite_verified boolean not null default false,
  invite_code_used text,
  created_at timestamptz not null default now()
);

-- 兼容旧库平滑升级
alter table public.profiles add column if not exists invite_verified boolean not null default false;
alter table public.profiles add column if not exists invite_code_used text;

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

-- 防止前端用户直接篡改 invite_verified 字段（仅服务端 security definer 函数可修改）
create or replace function public.protect_profile_invite_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.invite_verified := false;
      new.invite_code_used := null;
    elsif tg_op = 'UPDATE' then
      new.invite_verified := old.invite_verified;
      new.invite_code_used := old.invite_code_used;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_invite_fields on public.profiles;
create trigger trg_protect_profile_invite_fields
  before insert or update on public.profiles
  for each row execute procedure public.protect_profile_invite_fields();

-- 辅助函数：判断当前登录用户是否已通过邀请码验证
create or replace function public.is_invite_verified()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and invite_verified = true
  );
$$;

grant execute on function public.is_invite_verified() to authenticated;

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

-- 登录后核销邀请码（供 Google OAuth 首次登录后调用）
create or replace function public.redeem_invite_code(input_code text, input_nickname text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_code text;
  v_verified boolean;
  v_nick text;
  v_updated integer;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return false;
  end if;

  select invite_verified into v_verified
  from public.profiles
  where id = v_uid;

  if coalesce(v_verified, false) then
    return true;
  end if;

  v_code := upper(trim(coalesce(input_code, '')));
  if v_code = '' then
    return false;
  end if;

  update public.invite_codes
  set used_count = used_count + 1
  where upper(code) = v_code
    and used_count < max_uses;

  get diagnostics v_updated = row_count;
  if v_updated = 0 then
    return false;
  end if;

  v_nick := nullif(trim(coalesce(input_nickname, '')), '');

  insert into public.profiles (id, nickname, invite_verified, invite_code_used)
  values (v_uid, coalesce(v_nick, '跑者'), true, v_code)
  on conflict (id) do update
    set invite_verified = true,
        invite_code_used = v_code,
        nickname = coalesce(v_nick, public.profiles.nickname);

  return true;
end;
$$;

grant execute on function public.redeem_invite_code(text, text) to authenticated;

-- 新用户建档（邮箱注册若携带有效邀请码则直接放行；Google OAuth 登录默认未验证，需登录后补填邀请码）
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_nick text;
  v_verified boolean := false;
  v_used_code text := null;
  v_updated integer := 0;
begin
  v_code := upper(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')));
  v_nick := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    '跑者'
  );

  if v_code <> '' then
    update public.invite_codes
    set used_count = used_count + 1
    where upper(code) = v_code and used_count < max_uses;

    get diagnostics v_updated = row_count;
    if v_updated > 0 then
      v_verified := true;
      v_used_code := v_code;
    end if;
  end if;

  insert into public.profiles (id, nickname, invite_verified, invite_code_used)
  values (new.id, v_nick, v_verified, v_used_code)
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
  using (auth.uid() = user_id and public.is_invite_verified());

drop policy if exists "runs_insert_own" on public.runs;
create policy "runs_insert_own"
  on public.runs for insert
  with check (auth.uid() = user_id and public.is_invite_verified());

drop policy if exists "runs_update_own" on public.runs;
create policy "runs_update_own"
  on public.runs for update
  using (auth.uid() = user_id and public.is_invite_verified())
  with check (auth.uid() = user_id and public.is_invite_verified());

drop policy if exists "runs_delete_own" on public.runs;
create policy "runs_delete_own"
  on public.runs for delete
  using (auth.uid() = user_id and public.is_invite_verified());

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
    and public.is_invite_verified()
  );

drop policy if exists "run_photos_insert_own" on storage.objects;
create policy "run_photos_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'run-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_invite_verified()
  );

drop policy if exists "run_photos_delete_own" on storage.objects;
create policy "run_photos_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'run-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_invite_verified()
  );
