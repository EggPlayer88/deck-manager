/* ⚔️ 랭커 도장깨기 — 등수 갱신(재인증) 함수 (2026-12-07 · 콘텐츠 방)

   사용자 결정(12-07): 랭커 도장깨기는 게임 계정 인증을 받은 사람만, 덱은 자기 덱 아무거나 — 다만 인증 때 등수(game_accounts.prev.rank)로
   짐작되는 점수보다 덱이 지나치게 세면 막고 재인증을 받게 한다(사이트 ranker-dojo-data.js RC_CAP).
   지금 gv_submit 은 같은 닉네임 · 구단으로 다시 신청하면 '이미 이 닉네임으로 인증돼 있어요'로 막는다 →
   연결은 그대로 두고 새 캡처로 심사만 다시 받는 gv_reverify 를 더한다. 신청 줄의 checks 에 reverify: true 가 붙어
   관리자 심사 카드에 '📈 등수 갱신'으로 보인다. 승인은 지금 gv_review 그대로 — 연결의 prev(인증 등수)를 새 값으로 바꾼다.

   표 · 정책은 바꾸지 않는다(account_verify.sql 그대로). 여러 번 실행해도 된다.
   사용자가 Supabase SQL 편집기에서 실행 — 맨 아래 확인 2줄이 모두 true 면 끝. 사이트 배포 전에 실행해도 화면에는 영향 없음 */

create or replace function public.gv_reverify(p_shot text, p_checks jsonb default null)
returns public.game_verify_requests
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := public.gv_need_login();
  acc public.game_accounts;
  chk jsonb := case when p_checks is not null and jsonb_typeof(p_checks) = 'object' and octet_length(p_checks::text) <= 4000
                    then p_checks else '{}'::jsonb end;
  r public.game_verify_requests;
begin
  select * into acc from public.game_accounts where user_id = me;
  if not found then raise exception '게임 계정 인증을 먼저 받아 주세요'; end if;
  if p_shot is null or split_part(p_shot, '/', 1) <> me::text or p_shot !~ '^[0-9a-f-]+/[A-Za-z0-9._-]+$' then
    raise exception '캡처 경로가 올바르지 않아요';
  end if;
  if (select count(*) from public.game_verify_requests where user_id = me and created_at > now() - interval '1 day') >= 10 then
    raise exception '오늘은 더 신청할 수 없어요 — 내일 다시 해 주세요';
  end if;
  /* 기다리던 신청(새 인증 · 등수 갱신)은 '다시 올림'으로 거두고 새 줄 — gv_submit 과 같은 방식 */
  update public.game_verify_requests set status = 'cancelled', reason = '다시 올림', reviewed_at = now()
   where user_id = me and status = 'pending';
  insert into public.game_verify_requests (user_id, nickname, team, shot, checks)
  values (me, acc.nickname, acc.team, p_shot, chk || jsonb_build_object('reverify', true)) returning * into r;
  return r;
end $$;

revoke all on function public.gv_reverify(text, jsonb) from public, anon;
grant execute on function public.gv_reverify(text, jsonb) to authenticated;

-- ── 확인 (2줄 모두 true 면 끝) ───────────────
select '등수 갱신 함수 gv_reverify' as 확인, exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'gv_reverify') as 적용
union all select '로그인한 사람만 부를 수 있음', has_function_privilege('authenticated', 'public.gv_reverify(text, jsonb)', 'execute')
         and not has_function_privilege('anon', 'public.gv_reverify(text, jsonb)', 'execute');
