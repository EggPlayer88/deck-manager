/* 도감 사본(src/supabase.js 의 loadGlobalPlayers · saveGlobalPlayers)이 기대는 supabase-js 동작을 확인한다 (2026-12-07).
   supabase-js 를 올릴 때 다시 돌려 본다. 실제 서버로는 아무것도 보내지 않는다 (fetch 를 가로챈다).
     node test/dex-stamp.check.mjs

   1) 버전 확인 한 번 = 1줄 + 줄 수 — 주소에 select=updatedAt · order=updatedAt.desc.nullslast · limit=1 이 실리고,
      Prefer: count=exact 로 받은 Content-Range 의 전체 수가 count 로 돌아오는가
   2) 여러 줄 upsert 에서 어떤 줄에만 updatedAt 이 있으면 columns 에 updatedAt 이 들어간다 —
      그러면 updatedAt 이 없는 줄은 서버에서 NULL 로 채워진다. 그래서 saveGlobalPlayers 는 바뀐 줄(updatedAt 있음)과
      안 바뀐 줄(없음)을 두 요청으로 나눠 보낸다. 안 바뀐 줄만 보낸 요청에는 updatedAt 이 columns 에 없어야 한다 */
import { createClient } from '@supabase/supabase-js';

const seen = [];
const fakeFetch = async (url, init) => {
  const h = new Headers(init && init.headers);
  seen.push({ url: String(url), method: (init && init.method) || 'GET', prefer: h.get('Prefer') || '', body: init && init.body });
  if ((init && init.method) === 'POST') return new Response('', { status: 201 });
  return new Response(JSON.stringify([{ updatedAt: '2026-11-30T03:17:37.226124+00:00' }]), { status: 200,
    headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/6269' } });
};
const sb = createClient('https://example.supabase.co', 'ANON_KEY', { global: { fetch: fakeFetch }, auth: { persistSession: false, autoRefreshToken: false } });

const r = await sb.from('global_players').select('updatedAt', { count: 'exact' })
  .order('updatedAt', { ascending: false, nullsFirst: false }).limit(1);
const u0 = new URL(seen[0].url);

await sb.from('global_players').upsert([{ id: 'a', name: 'x', updatedAt: '2026-12-07T00:00:00Z' }, { id: 'b', name: 'y' }], { onConflict: 'id' });
const u1 = new URL(seen[1].url);
await sb.from('global_players').upsert([{ id: 'b', name: 'y' }, { id: 'c', name: 'z' }], { onConflict: 'id' });
const u2 = new URL(seen[2].url);

const results = [
  [seen[0].method === 'GET' && u0.searchParams.get('select') === 'updatedAt', '버전 확인 — updatedAt 한 칸만 받는다'],
  [u0.searchParams.get('order') === 'updatedAt.desc.nullslast' && u0.searchParams.get('limit') === '1', '버전 확인 — 가장 최근 1줄 (빈 값은 뒤로)'],
  [/count=exact/.test(seen[0].prefer), '버전 확인 — 줄 수를 함께 묻는다 (Prefer: count=exact)'],
  [!r.error && r.count === 6269 && r.data && r.data[0] && r.data[0].updatedAt === '2026-11-30T03:17:37.226124+00:00', '버전 확인 — Content-Range 의 전체 수가 count 로 온다'],
  [/"updatedAt"/.test(u1.searchParams.get('columns') || ''), '섞어 보내면 columns 에 updatedAt 이 들어간다 (없는 줄은 NULL 이 됨 — 그래서 나눠 보낸다)'],
  [!/updatedAt/.test(u2.searchParams.get('columns') || '') && /"name"/.test(u2.searchParams.get('columns') || ''), '안 바뀐 줄만 보내면 updatedAt 을 건드리지 않는다'],
];
results.forEach(([ok, label]) => console.log((ok ? 'ok  ' : 'FAIL') + ' ' + label));
if (results.some((x) => !x[0])) { console.log('받은 값:', JSON.stringify(seen.map((s) => ({ url: s.url, method: s.method, prefer: s.prefer })), null, 1)); process.exit(1); }
