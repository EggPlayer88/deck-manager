/* ⚔️ 랭커 도장깨기 — 로그인 사용자의 서버 저장 경로 시험 (2026-12-06)
   src/ranker-dojo-api.js 의 rcLoad · rcCommit 을 가짜 Supabase(본인 줄만 · updated_at 이 같을 때만 고쳐 씀)에 붙여 돌린다.
   실제 서버에는 닿지 않는다. 보는 것: 첫 줄 만들기 · 고쳐 쓰기 · 두 기기가 겹쳐 써도 기록이 안 사라짐 · 같은 기록 두 번 안 셈 ·
   표가 없을 때(SQL 실행 전) 이 기기 저장 · 서버가 안 될 때 남겨 두었다가 다음에 올림 · 다른 사람 줄은 못 읽고 못 씀 */
import fs from 'node:fs';
import { rcEmpty, applyRun } from '../src/ranker-dojo-data.js';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (info !== undefined ? '  ← ' + JSON.stringify(info).slice(0, 300) : '')); }
}

/* ── 이 기기 보관(localStorage) 흉내 ── */
const LS = new Map();
globalThis.localStorage = { getItem: (k) => (LS.has(k) ? LS.get(k) : null), setItem: (k, v) => LS.set(k, String(v)), removeItem: (k) => LS.delete(k) };

/* ── 가짜 Supabase — 표 rc_dojo · 본인 줄만(RLS) · 고쳐 쓰기는 updated_at 이 같을 때만 ── */
const DB = new Map(); let tick = 0;
const SB = { mode: { table: true, net: false }, session: null, beforeWrite: null, writes: 0 };
const errOf = () => (!SB.mode.table ? { code: '42P01', message: 'relation "public.rc_dojo" does not exist' } : SB.mode.net ? { code: '', message: 'TypeError: fetch failed' } : null);
class Q {
  constructor() { this.op = 'select'; this.f = {}; this.body = null; this.tok = null; this.one = false; }
  select() { if (this.op === 'select') this.op = 'select'; return this; }
  eq(k, v) { this.f[k] = v; return this; }
  update(b) { this.op = 'update'; this.body = b; return this; }
  insert(b) { this.op = 'insert'; this.body = b; return this; }
  maybeSingle() { this.one = true; return this; }
  setHeader(k, v) { if (k === 'Authorization') this.tok = String(v).replace(/^Bearer /, ''); return this; }
  async run() {
    const e = errOf(); if (e) return { data: null, error: e };
    const me = this.tok && this.tok.startsWith('tok-') ? this.tok.slice(4) : null;     /* 토큰 → 누구(auth.uid()) */
    if (this.op === 'select') {
      const r = DB.get(this.f.user_id);
      const row = r && me === this.f.user_id ? { state: JSON.parse(r.state), updated_at: r.updated_at } : null;   /* 남의 줄은 안 보임 */
      return { data: this.one ? row : row ? [row] : [], error: null };
    }
    if (SB.beforeWrite) { const f = SB.beforeWrite; SB.beforeWrite = null; await f(); }   /* 다른 기기가 그 사이 씀 */
    if (this.op === 'insert') {
      if (me !== this.body.user_id) return { data: null, error: { code: '42501', message: 'new row violates row-level security policy' } };
      if (DB.has(this.body.user_id)) return { data: null, error: { code: '23505', message: 'duplicate key' } };
      const at = new Date(Date.UTC(2026, 11, 6, 0, 0, ++tick)).toISOString();
      DB.set(this.body.user_id, { state: JSON.stringify(this.body.state), updated_at: at }); SB.writes++;
      return { data: [{ updated_at: at }], error: null };
    }
    const r = DB.get(this.f.user_id);
    if (!r || me !== this.f.user_id || (this.f.updated_at && r.updated_at !== this.f.updated_at)) return { data: [], error: null };   /* 고칠 줄 없음 = 겹침 */
    const at = new Date(Date.UTC(2026, 11, 6, 0, 0, ++tick)).toISOString();
    DB.set(this.f.user_id, { state: JSON.stringify(this.body.state), updated_at: at }); SB.writes++;
    return { data: [{ updated_at: at }], error: null };
  }
  then(res, rej) { return this.run().then(res, rej); }
}
globalThis.__fakeSB = { auth: { getSession: async () => ({ data: { session: SB.session } }) }, from: (t) => { if (t !== 'rc_dojo') throw new Error('다른 표 ' + t); return new Q(); } };

/* api 를 가짜 Supabase 에 붙여 읽는다(파일은 그대로 — 사본만 이 시험 폴더에 잠깐) */
const src = fs.readFileSync(new URL('../src/ranker-dojo-api.js', import.meta.url), 'utf8')
  .replace('import { supabase } from "./supabase.js";', 'var supabase = globalThis.__fakeSB;')
  .replace('from "./ranker-dojo-data.js"', 'from ' + JSON.stringify(new URL('../src/ranker-dojo-data.js', import.meta.url).href));
if (!/globalThis\.__fakeSB/.test(src)) throw new Error('api 의 supabase 가져오기 줄이 바뀌었어요 — 시험을 고쳐 주세요');
const tmp = new URL('./_rc_api_' + process.pid + '.mjs', import.meta.url);
fs.writeFileSync(tmp, src);
const API = await import(tmp.href);
fs.unlinkSync(tmp);

const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222';
const login = (u) => { SB.session = u ? { access_token: 'tok-' + u, user: { id: u } } : null; };
const G = (rs) => rs.split('').map((r, i) => ({ n: i + 1, r, score: r === 'W' ? [3, 1] : r === 'L' ? [1, 3] : [2, 2], innings: 9, bat: [], pit: [], dec: {}, dsk: [], wpa: [], hr: [0, 0], worst: 0, rare: [] }));
const dojoRun = (id, rs, at) => ({ id, at: at || '2026-12-06T01:00:00Z', kind: 'dojo', season: 243, dojo: '1000', opp: 'v243_1000', oppTeam: 'SSG', oppLabel: '1000등 도장 · SSG', snap: 'x', games: G(rs) });
const oneRun = (id, r) => ({ id, at: '2026-12-06T02:00:00Z', kind: 'one', season: 243, opp: 's243_001', oppTeam: '한화', oppLabel: '시즌 243 1위 한화', snap: 'x', games: G(r) });
const row = (u) => (DB.has(u) ? JSON.parse(DB.get(u).state) : null);

console.log('\n[1. 첫 줄 · 고쳐 쓰기]');
{
  login(U1);
  const a = await API.rcLoad(U1, 243);
  ok('처음 열면 서버에서 빈 기록(줄은 아직 안 만듦)', a.where === 'server' && a.state.rec.g === 0 && !DB.has(U1));
  const c1 = await API.rcCommit(U1, 243, dojoRun('d-1', 'WWLWW'), a.state);
  ok('첫 도전 → 서버에 줄이 생기고 격파 · 업적이 들어간다', c1.saved && c1.where === 'server' && row(U1).dojo['1000'].cleared && c1.fresh.indexOf('d1000') >= 0, c1.fresh);
  const c2 = await API.rcCommit(U1, 243, oneRun('o-1', 'L'), c1.state);
  ok('다음 기록은 그 줄을 고쳐 쓴다(경기 5 + 1)', c2.saved && row(U1).rec.g === 6 && SB.writes === 2, row(U1).rec);
  const again = await API.rcCommit(U1, 243, oneRun('o-1', 'L'), c2.state);
  ok('같은 기록(id)을 또 보내도 한 번만 센다', again.saved && row(U1).rec.g === 6);
  const b = await API.rcLoad(U1, 243);
  ok('다시 열면 서버 줄 그대로', b.where === 'server' && b.state.rec.g === 6 && b.state.dojo['1000'].cleared);
}

console.log('\n[2. 두 기기가 겹쳐 써도]');
{
  login(U1);
  const mine = (await API.rcLoad(U1, 243)).state;             /* 이 기기가 읽은 뒤 */
  SB.beforeWrite = async () => {                               /* 다른 기기(같은 계정)가 먼저 한 판 올림 */
    const other = applyRun(JSON.parse(DB.get(U1).state), oneRun('o-other', 'W')).state;
    DB.set(U1, { state: JSON.stringify(other), updated_at: new Date(Date.UTC(2026, 11, 6, 0, 1, ++tick)).toISOString() });
  };
  const c = await API.rcCommit(U1, 243, oneRun('o-mine', 'W'), mine);
  const r = row(U1);
  ok('겹치면 서버 줄을 다시 읽어 그 위에 얹는다 — 두 기록 다 남음(6 + 2)', c.saved && r.rec.g === 8 && r.series !== undefined, r.rec);
  ok('화면에 돌려준 상태도 두 기록을 다 안다', c.state.rec.g === 8);
}

console.log('\n[3. 표가 없을 때 · 서버가 안 될 때]');
{
  login(U2); SB.mode.table = false;
  const a = await API.rcLoad(U2, 243);
  ok('표가 없으면(SQL 실행 전) 이 기기 저장 · 이유 notable', a.where === 'local' && a.why === 'notable');
  const c = await API.rcCommit(U2, 243, dojoRun('d-x', 'WWW'), a.state);
  ok('그동안의 기록은 이 기기에 · 저장됨으로 본다(알림 없음)', c.where === 'local' && c.saved && c.why === 'notable' && !DB.has(U2));
  SB.mode.table = true;
  const b = await API.rcLoad(U2, 243);
  ok('표가 생긴 뒤 처음 열면 이 기기 기록을 서버 첫 줄로 올릴 준비(서버에서 읽음 · 이 기기 기록 그대로)', b.where === 'server' && b.state.rec.g === 3, b.state.rec);
  const c2 = await API.rcCommit(U2, 243, oneRun('o-u2', 'W'), b.state);
  ok('다음 기록 때 서버 줄이 생기며 이 기기 기록까지 함께(3 + 1)', c2.where === 'server' && row(U2).rec.g === 4, row(U2) && row(U2).rec);

  SB.mode.net = true;
  const before = row(U2).rec.g;
  const c3 = await API.rcCommit(U2, 243, oneRun('o-net', 'W'), c2.state);
  ok('서버가 안 되면 화면엔 바로 반영 · 서버 저장은 실패로 알리고 남겨 둔다', c3.where === 'local' && c3.saved === false && c3.state.rec.g === before + 1 && row(U2).rec.g === before);
  SB.mode.net = false;
  const d = await API.rcLoad(U2, 243);
  ok('다음에 열면 남겨 둔 기록을 서버에 올린다(한 번만)', d.where === 'server' && row(U2).rec.g === before + 1 && d.pending === 0, [row(U2).rec.g, d.pending]);
  const d2 = await API.rcLoad(U2, 243);
  ok('또 열어도 두 번 올리지 않는다', row(U2).rec.g === before + 1 && d2.state.rec.g === before + 1);
}

console.log('\n[4. 남의 줄 · 로그인 상태]');
{
  login(U1);
  const before = row(U2).rec.g;
  const c = await API.rcCommit(U2, 243, oneRun('o-evil', 'W'), rcEmpty(243));   /* U1 로그인인데 U2 줄에 쓰려 함 */
  ok('다른 계정 줄에는 못 쓴다(로그인 확인에서 막힘 → 이 기기에만 남김)', c.saved === false && row(U2).rec.g === before);
  login(null);
  const g = await API.rcLoad(U1, 243);
  ok('로그인이 풀렸으면 서버에 안 닿고 이 기기 기록으로', g.where === 'local');
  const guest = await API.rcLoad('guest-abc', 243);
  ok('게스트 id(계정 아님)는 늘 이 기기만', guest.where === 'local' && guest.why === 'guest');
  login(U1);
  ok('상태 크기 — 보통 기록 한 줄은 300KB 제한보다 훨씬 작다', JSON.stringify(row(U1)).length < 100000, JSON.stringify(row(U1)).length);
}

console.log('\n[엔진 부르기 — 로그인 정보 · 오류 코드 (약속 v1.2 · 12-07)]');
{
  /* 가짜 엔진 — 받은 머리를 적어 두고, 정해 둔 답을 돌려준다(실제 서버에는 안 닿음) */
  let seen = null, reply = null;
  globalThis.fetch = async (url, init) => {
    seen = init.headers;
    const r = reply || { status: 200, body: { ok: true, engine: 't' } };
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => { if (r.body === undefined) throw new Error('몸통 없음'); return r.body; } };
  };
  const fails = async (f) => { try { await f(); return null; } catch (e) { return e; } };
  login(U1); reply = null;
  await API.rcPing();
  ok('로그인했으면 Authorization: Bearer <로그인 표> · Content-Type', seen && seen.Authorization === 'Bearer tok-' + U1 && seen['Content-Type'] === 'application/json', seen);
  login(null); await API.rcPing();
  ok('로그인이 없으면 Authorization 을 안 붙임(서버가 auth 로 답함)', seen && !('Authorization' in seen));
  login(U1);
  reply = { status: 403, body: { error: { code: 'auth', why: 'verify', msg: 'x' } } };
  let e = await fails(() => API.rcOdds({}, ['v243_1000'], 300));
  ok('403 auth · verify → code auth · why verify · 인증 안내 문구', e && e.code === 'auth' && e.why === 'verify' && /게임 계정 인증/.test(e.message), e && [e.code, e.why, e.message]);
  reply = { status: 403, body: { error: { code: 'auth', why: 'reverify' } } };
  e = await fails(() => API.rcOdds({}, ['v243_1000'], 300));
  ok('403 auth · reverify → 등수 갱신 문구', e && e.why === 'reverify' && /등수 갱신/.test(e.message), e && e.message);
  reply = { status: 401 };
  e = await fails(() => API.rcOne({}, 's243_001', 's', [0, 0]));
  ok('401 몸통 없음(Supabase 가 로그인 표 거절) → auth · login', e && e.code === 'auth' && e.why === 'login', e && [e.code, e.why]);
  reply = { status: 429, body: { error: { code: 'limit', why: 'dojo', resetAt: '2026-12-08T15:00:00Z' } } };
  e = await fails(() => API.rcSeries({}, 'v243_1000', 's', 5, 3));
  ok('429 limit · dojo → 도장 하루 3번 문구 · resetAt', e && e.code === 'limit' && e.why === 'dojo' && e.resetAt === '2026-12-08T15:00:00Z' && /3번/.test(e.message), e && [e.code, e.why, e.resetAt]);
  reply = { status: 546 };
  e = await fails(() => API.rcMany({}, 's243_001', 100, 's'));
  ok('546(Supabase 계산 한도) → busy', e && e.code === 'busy', e && e.code);
  reply = { status: 400, body: { error: { code: 'op', msg: 'opps 는 3곳까지' } } };
  e = await fails(() => API.rcOdds({}, ['a', 'b', 'c', 'd'], 300));
  ok('모르는 코드(op)는 엔진 서버 오류로 · 서버 글은 detail 에', e && e.code === 'server' && e.detail === 'opps 는 3곳까지', e && [e.code, e.detail]);
}

console.log('\n[이용 자격 읽기 — rcMyAccount (본인 연결 · 마지막 신청)]');
{
  const ACC = new Map(), REQ = new Map(), from0 = globalThis.__fakeSB.from;
  globalThis.__fakeSB.from = (t) => {
    if (t !== 'game_accounts' && t !== 'game_verify_requests') return from0(t);
    const q = { f: {}, select() { return q; }, eq(k, v) { q.f[k] = v; return q; }, order() { return q; }, limit() { return q; },
      then(res, rej) { const r = (t === 'game_accounts' ? ACC : REQ).get(q.f.user_id); return Promise.resolve({ data: r ? [r] : [], error: null }).then(res, rej); } };
    return q;
  };
  login(null);
  ok('로그인 안 됨 → login false', (await API.rcMyAccount()).login === false);
  login(U2);
  let a = await API.rcMyAccount();
  ok('연결 없음 → 인증 안 됨', a.login && !a.verified && !a.pending && a.rank === null, a);
  REQ.set(U2, { status: 'pending', checks: null });
  ok('첫 인증 심사 중 → pending', (await API.rcMyAccount()).pending === true);
  ACC.set(U2, { prev: { score: 4100, rank: 1200 }, linked_at: '2026-12-01T00:00:00Z' }); REQ.set(U2, { status: 'approved', checks: null });
  a = await API.rcMyAccount();
  ok('승인 → 인증 · 인증 등수 1,200', a.verified && a.rank === 1200 && !a.pending, a);
  REQ.set(U2, { status: 'pending', checks: { reverify: true } });
  a = await API.rcMyAccount();
  ok('등수 갱신 심사 중 → pending · reverifying', a.verified && a.pending && a.reverifying, a);
  ACC.set(U2, { prev: { score: 0, rank: '-' }, linked_at: '2026-12-01T00:00:00Z' });
  ok('인증 등수가 숫자가 아니면 rank null(상한은 기본 등수로)', (await API.rcMyAccount()).rank === null);
  globalThis.__fakeSB.from = from0;
}

console.log(`\n결과: ${pass} 통과 / ${fail} 실패\n`);
process.exit(fail ? 1 : 0);
