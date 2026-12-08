-- ================================================================
-- ⚔️ 랭커 도장깨기 1차 (2026-12-05) — Supabase SQL 편집기에서 한 번 실행한다
--
-- 무엇이 생기나
--   표  rc_dojo — 한 사람 한 줄. 도장 진행 · 하루 도전 횟수 · 통산 기록 · 업적 · 최근 시리즈 (화면: src/ranker-dojo.jsx)
--       state(jsonb) 모양은 src/ranker-dojo-data.js 의 rcEmpty() — 보통 30KB 아래
--
-- 권한 원칙
--   · 읽기 · 쓰기: 로그인한 본인 줄만 (user_id = auth.uid())
--   · 지우기: 정책이 없어 화면에서는 못 한다 (필요하면 관리자가 이 편집기에서)
--   · 로그인 안 한 접속(anon)은 아무것도 못 한다 — 게스트는 화면이 그 기기(localStorage)에만 둔다
--   · 기존 표(profiles · user_settings · global_* · club_* · coffee_gifts · game_*)의 정책 · 권한은 바꾸지 않는다
--
-- 1차는 경기 결과를 화면이 적는다(순위표 · 명예의 전당이 없어 남과 겨루지 않음). 2차(오늘의 도전 · 랭커 리그 순위)부터는
-- 엔진 서버만 쓰는 표를 따로 만든다 — 기획 v2 9절.
--
-- 순서: 이 SQL 을 먼저 실행해도 되고 화면 배포 뒤에 해도 된다 (표가 없으면 화면이 그 기기에만 저장하다가, 생기면 첫 저장 때 올린다)
-- 다시 실행해도 된다 (if not exists · drop ... if exists)
-- ================================================================

set lock_timeout = '5s';

-- ── 표 ──────────────────────────────────────────────────────────
create table if not exists public.rc_dojo (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  state       jsonb not null,
  updated_at  timestamptz not null default now(),
  constraint rc_dojo_state_size check (pg_column_size(state) <= 300000)    -- 화면이 줄여 담는다(최근 시리즈 30개) — 지나치게 큰 줄 막기
);

alter table public.rc_dojo enable row level security;

-- ── 정책 ────────────────────────────────────────────────────────
drop policy if exists rc_dojo_read on public.rc_dojo;
create policy rc_dojo_read on public.rc_dojo for select to authenticated
  using (user_id = auth.uid());

drop policy if exists rc_dojo_add on public.rc_dojo;
create policy rc_dojo_add on public.rc_dojo for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists rc_dojo_save on public.rc_dojo;
create policy rc_dojo_save on public.rc_dojo for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── 표 권한 — 이 프로젝트는 새 표에 권한이 자동으로 붙지 않는다 (커피 · 클럽 라운지 SQL 과 같은 방식) ──
revoke all on public.rc_dojo from anon, authenticated;
grant select on public.rc_dojo to authenticated;
grant insert (user_id, state, updated_at) on public.rc_dojo to authenticated;
grant update (state, updated_at) on public.rc_dojo to authenticated;
grant select on public.rc_dojo to service_role;                         -- 운영 점검 · 백업용 읽기

-- ── 실행 뒤 확인 ────────────────────────────────────────────────
-- 정책 3줄 (rc_dojo_add · rc_dojo_read · rc_dojo_save)
select policyname, cmd, roles from pg_policies where tablename = 'rc_dojo' order by policyname;
-- 권한 — authenticated: SELECT · INSERT(user_id · state · updated_at) · UPDATE(state · updated_at) / service_role: SELECT
select grantee, privilege_type, null as column_name from information_schema.role_table_grants
  where table_name = 'rc_dojo' and grantee in ('anon', 'authenticated', 'service_role')
union all
select grantee, privilege_type, column_name from information_schema.column_privileges
  where table_name = 'rc_dojo' and grantee = 'authenticated' and privilege_type in ('INSERT', 'UPDATE')
order by 1, 2, 3;
