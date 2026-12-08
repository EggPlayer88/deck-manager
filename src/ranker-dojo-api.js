/* ⚔️ 랭커 도장깨기 — 엔진 서버 부르기 · 기록 저장 (2026-12-05)
   엔진: 경기 계산은 서버에서만 한다(맞춘 숫자 · 스킬 효과표는 공개 저장소에 두지 않음 — 기획 v2 8절).
         주소 = 빌드 때 VITE_RC_ENGINE_URL, 없으면 이 사이트의 /api/rc. 요청 · 응답 모양은
         data/rc_sim/content/엔진_연결_약속_v1_20261205.md — 로컬 시험은 data/rc_sim/content/dev_engine.py
   저장: Supabase 표 rc_dojo(한 사람 한 줄 · 본인 줄만 읽고 씀 — supabase/ranker_dojo.sql).
         표가 아직 없거나(SQL 실행 전) 게스트면 이 기기(localStorage)에만. 서버 저장이 실패한 기록은 이 기기에 남겨 두었다가
         다음에 열 때 다시 얹는다 — 기록 하나(run)는 id 로 한 번만 세므로(applyRun) 여러 번 얹어도 같다 */
import { supabase } from "./supabase.js";
import { applyRun, rcNormalize } from "./ranker-dojo-data.js";

var ENV = (typeof import.meta !== "undefined" && import.meta.env) || {};
export var RC_ENGINE = String(ENV.VITE_RC_ENGINE_URL || "").trim() || "/api/rc";   /* 앞뒤 빈칸은 버림(12-08 · rc-flag.js 와 같게) */

/* ── 엔진 ───────────────────────────────────────────── */
var ERR = {
  net: "엔진 서버에 닿지 못했어요 — 인터넷 연결을 확인하고 다시 눌러 주세요",
  timeout: "계산이 너무 오래 걸려요 — 잠시 뒤 다시 눌러 주세요",
  off: "경기 엔진이 아직 열리지 않았어요 — 준비되면 바로 쓸 수 있어요",
  deck: "라인업을 엔진이 읽지 못했어요 — 빈 자리가 없는지 확인해 주세요",
  opp: "도장 주인 덱을 찾지 못했어요 — 새로고침해 주세요",
  busy: "지금 도전하는 사람이 많아요 — 잠시 뒤 다시 눌러 주세요",
  server: "엔진 서버 오류 — 잠시 뒤 다시 눌러 주세요",
  /* 약속 v1.2(12-07) — 이용 자격 · 하루 횟수. why 로 문구를 고른다 */
  auth: "로그인이 풀렸어요 — 다시 로그인해 주세요",
  limit: "오늘 쓸 수 있는 횟수를 다 썼어요 — 한국 시각 0시에 다시 채워져요"
};
var WHY = {
  auth: { login: ERR.auth, verify: "게임 계정 인증을 받은 분만 도전할 수 있어요", reverify: "인증 등수에 비해 덱 점수가 너무 높아요 — 등수 갱신(재인증)을 받아 주세요" },
  limit: { day: ERR.limit, dojo: "이 도장은 오늘 3번을 다 썼어요 — 한국 시각 0시에 다시 채워져요" }
};
function rcErr(code, detail, x) {
  x = x || {};
  var why = WHY[code] && WHY[code][x.why] ? x.why : "";
  var e = new Error(why ? WHY[code][why] : ERR[code] || ERR.server);
  e.code = ERR[code] ? code : "server"; e.detail = detail || ""; e.why = why || (code === "auth" ? "login" : "");
  if (x.resetAt) e.resetAt = x.resetAt;
  return e;
}
/* 로그인 정보(약속 v1.2) — 운영 엔진(Supabase 함수)은 로그인한 인증 계정만 받는다. 이 PC 시험 서버는 이 머리를 보지 않는다 */
async function authHeaders() {
  var h = {};
  try {
    var s = supabase ? await supabase.auth.getSession() : null;
    var t = s && s.data && s.data.session && s.data.session.access_token;
    if (t) h.Authorization = "Bearer " + t;
  } catch (e) { /* 못 읽어도 부른다 — 서버가 'auth' 로 답한다 */ }
  if (ENV.VITE_SUPABASE_ANON_KEY) h.apikey = ENV.VITE_SUPABASE_ANON_KEY;
  return h;
}

export async function rcCall(body, opt) {
  opt = opt || {};
  var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  var tm = ctl ? setTimeout(function () { ctl.abort(); }, opt.timeout || 60000) : null;
  var r;
  try {
    var hd = Object.assign({ "Content-Type": "application/json" }, await authHeaders());
    r = await fetch(RC_ENGINE, { method: "POST", headers: hd, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined });
  } catch (e) {
    throw rcErr(e && e.name === "AbortError" ? "timeout" : "net", String(e && e.message || e));
  } finally { if (tm) clearTimeout(tm); }
  var j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j || j.error) {
    var er = (j && j.error) || {}, code = er.code;
    /* 몸통에 코드가 없으면 상태로 — 401 은 Supabase 가 로그인 표를 거절한 것 · 546 은 Supabase 계산 한도 */
    if (!code) code = r.status === 401 ? "auth" : r.status === 404 || r.status === 405 ? "off" : r.status === 429 || r.status === 503 || r.status === 546 ? "busy" : "server";
    throw rcErr(code, er.msg, { why: er.why, resetAt: er.resetAt });
  }
  return j;
}
/* 이용 자격 — 로그인 · 게임 계정 인증(연결) · 인증 등수(prev.rank) · 심사 중 신청(등수 갱신이면 reverifying).
   표는 계정 인증 SQL(account_verify.sql) 것 — 본인 줄만 읽힌다. 실패하면 던진다(화면은 서버 답으로 판단) */
export async function rcMyAccount() {
  if (!supabase) return { login: false };
  var s = await supabase.auth.getSession();
  var u = s && s.data && s.data.session && s.data.session.user;
  if (!u) return { login: false };
  var r = await Promise.all([
    supabase.from("game_accounts").select("prev,linked_at").eq("user_id", u.id),
    supabase.from("game_verify_requests").select("status,checks,created_at").eq("user_id", u.id).order("created_at", { ascending: false }).limit(1)
  ]);
  if (r[0].error) throw r[0].error;
  var a = (r[0].data || [])[0] || null, q = (!r[1].error && r[1].data && r[1].data[0]) || null;
  var rank = a && a.prev ? Number(a.prev.rank) : 0;
  var pend = !!(q && q.status === "pending");
  return { login: true, verified: !!a, rank: rank > 0 ? rank : null, linkedAt: a ? a.linked_at : null, pending: pend, reverifying: pend && !!(q.checks && q.checks.reverify) };
}
/* 씨앗 — 같은 덱 · 같은 상대 · 같은 씨앗이면 같은 경기(엔진). 1차는 화면이 만들고 서버가 바꿔도 된다(응답의 seed 를 쓴다) */
export function newSeed() { return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
export function rcPing() { return rcCall({ op: "ping" }, { timeout: 8000 }); }
/* 도장들 이길 확률 — opps 마다 n 경기 */
export function rcOdds(my, opps, n) { return rcCall({ op: "odds", my: my, opps: opps, n: n }, { timeout: 120000 }); }
/* 5판 3승 시리즈 — 늘 5경기(k 번째 판 = 양쪽 k 번째 선발), 경기마다 공개용 1경기 결과(중계까지) */
export function rcSeries(my, opp, seed, games, need) { return rcCall({ op: "series", my: my, opp: opp, seed: seed, games: games, need: need }, { timeout: 120000 }); }
export function rcOne(my, opp, seed, sp) { return rcCall({ op: "one", my: my, opp: opp, seed: seed, sp: sp || [0, 0] }, { timeout: 60000 }); }
export function rcMany(my, opp, n, seed) { return rcCall({ op: "many", my: my, opp: opp, n: n, seed: seed }, { timeout: 120000 }); }

/* 도장 · 연습 상대 목록(public/rc/dojo.json — data/rc_sim/content/make_dojo_list.py 가 엔진 덱에서 만든다) */
var _list = null;
export function loadDojoList() {
  if (!_list) _list = fetch("/rc/dojo.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("도장 목록을 받지 못했어요"); return r.json(); })
    .catch(function (e) { _list = null; throw e; });
  return _list;
}

/* ── 이 기기 보관 ─────────────────────────────────────── */
function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 꽉 참 · 막힘 — 화면은 그대로 */ } }
var kState = function (uid) { return "rc-dojo:" + (uid || "guest"); };
var kPend = function (uid) { return "rc-dojo-pending:" + (uid || "guest"); };
var kOdds = function (uid) { return "rc-dojo-odds:" + (uid || "guest"); };

/* 도장 승률 보관 — 덱 스냅숏 열쇠 · 시즌 · 엔진 판이 같을 때만 다시 쓴다 */
export function oddsGet(uid, key) { var o = lsGet(kOdds(uid)); return o && o.key === key ? o.val : null; }
export function oddsSet(uid, key, val) { lsSet(kOdds(uid), { key: key, val: val }); }

/* ── 서버 줄 ─────────────────────────────────────────── */
var isAcct = function (id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || "")); };
async function tokenFor(uid) {
  var r = await supabase.auth.getSession();
  var s = r && r.data && r.data.session;
  return s && s.access_token && s.user && s.user.id === uid ? s.access_token : null;
}
/* 표가 없음(SQL 실행 전) — 이 기기 보관으로 */
function noTable(err) { var c = err && (err.code || ""); return c === "42P01" || c === "PGRST205" || c === "PGRST106" || /rc_dojo/.test(String(err && err.message || "")) && /exist|find|schema/i.test(String(err && err.message || "")); }

async function readRow(uid) {
  var token = await tokenFor(uid);
  if (!token) { var e = new Error("로그인 상태를 확인하지 못했어요"); e.code = "auth"; throw e; }
  var r = await supabase.from("rc_dojo").select("state,updated_at").eq("user_id", uid).setHeader("Authorization", "Bearer " + token).maybeSingle();
  if (r.error) throw r.error;
  return { state: r.data ? r.data.state : null, stamp: r.data ? r.data.updated_at : null, exists: !!r.data, token: token };
}
async function writeRow(uid, got, state) {
  var now = new Date().toISOString(), q;
  if (got.exists) q = supabase.from("rc_dojo").update({ state: state, updated_at: now }).eq("user_id", uid).eq("updated_at", got.stamp);
  else q = supabase.from("rc_dojo").insert({ user_id: uid, state: state, updated_at: now });
  var r = await q.select("updated_at").setHeader("Authorization", "Bearer " + got.token);
  if (r.error) { if (r.error.code === "23505") return { conflict: true }; throw r.error; }
  if (!r.data || !r.data.length) return { conflict: true };
  return { ok: true, stamp: r.data[0].updated_at };
}

/* 기록 불러오기 → { state, where: 'server' | 'local', why, pending } — 서버에 못 올린 기록(pending)이 있으면 얹어서 돌려주고 올려 본다 */
export async function rcLoad(uid, season) {
  var pend = lsGet(kPend(uid)) || [];
  var local = function (why) {
    var s = rcNormalize(lsGet(kState(uid)), season);
    pend.forEach(function (run) { s = applyRun(s, run).state; });
    if (pend.length) { lsSet(kState(uid), s); lsSet(kPend(uid), null); }
    return { state: s, where: "local", why: why, pending: 0 };
  };
  if (!uid || !isAcct(uid) || !supabase) return local("guest");
  try {
    var got = await readRow(uid);
    var s = rcNormalize(got.state, season);
    if (!got.exists) {   /* 서버에 줄이 없으면 이 기기에 쌓인 것(표가 없던 때 · 게스트 때가 아니라 이 계정 것)을 처음 줄로 올린다 */
      var mine = lsGet(kState(uid)); if (mine) s = rcNormalize(mine, season);
    }
    if (pend.length) {
      pend.forEach(function (run) { s = applyRun(s, run).state; });
      var w = await writeRow(uid, got, s).catch(function () { return { conflict: true }; });
      if (w.ok) lsSet(kPend(uid), null);
    }
    lsSet(kState(uid), s);
    return { state: s, where: "server", why: "", pending: (lsGet(kPend(uid)) || []).length };
  } catch (e) {
    if (noTable(e)) return local("notable");
    var c = local("offline"); c.err = e; return c;
  }
}

/* 기록 하나 저장 — 서버 줄을 다시 읽어 그 위에 얹고(같은 id 는 한 번만) 읽은 뒤로 바뀌지 않았을 때만 쓴다. 3번 겹치면 이 기기에 남김
   → { state, fresh(새 업적), where, saved } */
export async function rcCommit(uid, season, run, cur) {
  var applied = applyRun(cur, run);
  lsSet(kState(uid), applied.state);
  if (!uid || !isAcct(uid) || !supabase) return { state: applied.state, fresh: applied.fresh, where: "local", saved: true };
  for (var k = 0; k < 3; k++) {
    try {
      var got = await readRow(uid);
      /* 서버 줄이 없으면 이번 기록 전 상태(cur)에 얹는다 — 이미 얹은 applied 에 또 얹으면 같은 기록이라 새 업적(fresh)이 비어
         첫 도전의 업적 알림이 안 떴다(12-06 저장 경로 시험에서 발견) */
      var base = got.exists ? rcNormalize(got.state, season) : rcNormalize(cur, season);
      var a = applyRun(base, run);
      var w = await writeRow(uid, got, a.state);
      if (w.ok) { lsSet(kState(uid), a.state); return { state: a.state, fresh: a.fresh, where: "server", saved: true }; }
    } catch (e) {
      if (noTable(e)) return { state: applied.state, fresh: applied.fresh, where: "local", saved: true, why: "notable" };
      break;
    }
  }
  var pend = lsGet(kPend(uid)) || [];
  if (!pend.some(function (x) { return x.id === run.id; })) { pend.push(run); lsSet(kPend(uid), pend.slice(-30)); }
  return { state: applied.state, fresh: applied.fresh, where: "local", saved: false };
}
