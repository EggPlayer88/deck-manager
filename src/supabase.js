import { createClient } from '@supabase/supabase-js';
/* 선수 사진의 이름↔파일명 인코딩 규칙은 scripts/photo-lib.mjs 한 곳에만 둔다.
   올리는 쪽(npm run photos)과 읽는 쪽(이 파일)이 같은 규칙을 써야 하므로,
   복사해 두면 한쪽만 바뀌었을 때 이미 올라간 사진을 통째로 못 찾게 된다. */
import { PHOTO_BUCKET, MANIFEST_FILE, SMALL_DIR, encodeName, decodeName, buildManifest, parsePhotoName, newestFirst } from '../scripts/photo-lib.mjs';
import { TEAM_LOGO_SMALL } from './team-logos.js';

var SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
var SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export var supabase = (SUPABASE_URL && SUPABASE_ANON_KEY) 
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) 
  : null;

/* ============ Auth ============ */
export async function signInWithGoogle() {
  if (!supabase) return { error: 'Supabase not configured' };
  return await supabase.auth.signInWithOAuth({
    provider: 'google',
    /* prompt: select_account — 다시 로그인할 때 구글 계정 고르는 창을 늘 띄운다.
       없으면 구글이 지난번 계정으로 바로 넣어 버려 다른 계정으로 바꿀 수 없다 (2026-11-15, 고객센터 14e519a9) */
    options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } }
  });
}

export async function signOut() {
  if (!supabase) return {};
  /* 이 브라우저의 세션만 끊는다. 기본값(global)은 다른 기기의 세션까지 끊어서, 거기서 작업 중이던 변경을 올릴 길이 없어진다 */
  return await supabase.auth.signOut({ scope: 'local' });
}

export async function getSession() {
  if (!supabase) return null;
  var r = await supabase.auth.getSession();
  return r.data.session;
}

export async function getProfile(userId) {
  if (!supabase) return null;
  var r = await supabase.from('profiles').select('*').eq('id', userId);
  if (r.error || !r.data || r.data.length === 0) return null;
  return r.data[0];
}

/* 관리자 여부만 — { ok: 믿을 만한 대답인가, admin }. 앱은 ok 일 때만 대답을 기억한다 (App 의 adminOf).
   getProfile 의 null 은 "못 읽음"과 "줄 없음"이 섞여 있어 기억해도 되는지 알 수 없었다.
   그 계정의 토큰을 직접 붙여 읽는다 — 토큰 갱신이 잠깐 막힌 사이 anon 으로 읽으면 RLS 가 내 줄을 가려 "줄 없음"이 오고,
   그것을 기억하면 운영자 계정이 하루 동안 관리자 메뉴를 못 본다 (sessionTokenFor 설명). 줄이 없으면 ok:false(관리자 아님 · 기억 안 함) */
export async function loadAdminFlag(userId) {
  if (!supabase || !isAccountId(userId)) return { ok: false, admin: false };
  try {
    var token = await sessionTokenFor(userId);
    if (!token) return { ok: false, admin: false };
    var r = await supabase.from('profiles').select('is_admin').eq('id', userId).setHeader('Authorization', 'Bearer ' + token);
    if (r.error || !Array.isArray(r.data) || !r.data.length) return { ok: false, admin: false };
    return { ok: true, admin: !!r.data[0].is_admin };
  } catch (e) { return { ok: false, admin: false }; }
}

/* ============ User Data (per-user) ============ */
/* 읽기 실패와 "아직 저장한 적 없음" 을 구분한다.

   예전에는 둘 다 null 이었다. 그래서 읽기가 한 번 실패하면 화면에 빈 덱이 뜨고,
   그 상태에서 유저가 카드 하나만 건드려도 빈 덱이 sd_state 를 통째로 덮어써
   저장해 둔 덱이 사라졌다. 복구할 방법은 프로젝트 전체 백업 복원뿐이었다.

   - 행이 없음(신규 유저)  → null. 정상이다
   - 읽기가 실패           → throw. 부르는 쪽이 저장을 포기해야 한다
   - 로그인 세션이 없음    → throw. 아래 sessionTokenFor 설명 참고 */

/* 계정 id(uuid)인가. 게스트 id("guest_1759…")는 uuid 가 아니라 서버에 줄이 있을 수 없다 */
function isAccountId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
}

/* 이 계정으로 로그인된 세션의 토큰. 세션이 없거나 다른 계정의 것이면 null.

   로그인해 둔 탭에서도 세션이 잠깐 없는 순간이 있다. 토큰이 만료됐는데 갱신 요청이 실패하면
   (절전에서 막 깨어났을 때, 통신이 불안정할 때) supabase-js 는 최대 1분 동안 "세션 없음"을 돌려주고,
   그동안의 요청을 anon 키로 보낸다. anon 으로 읽으면 RLS 가 내 줄을 가려서 오류가 아니라
   "행이 없음"(PGRST116)이 온다. 이것을 신규 유저로 받아들이면 화면에 빈 덱이 뜨고,
   세션이 돌아온 뒤 그 빈 덱이 서버의 덱을 덮어쓴다.
   그래서 계정의 줄은 그 계정의 토큰을 직접 붙여서만 읽는다 — 그래야 "행이 없음"을 믿을 수 있다. */
async function sessionTokenFor(userId) {
  var r = await supabase.auth.getSession();
  var s = r && r.data && r.data.session;
  if (!s || !s.access_token || !s.user || s.user.id !== userId) return null;
  return s.access_token;
}

/* 줄을 읽는다. 저장 시각(updated_at)도 함께 받는다 —
   쓸 때 "내가 읽은 뒤로 줄이 바뀌지 않았을 때만" 쓰기 위해서다 (saveUserRow).
   돌려주는 것: { state: sd_state 또는 null, stamp: updated_at 또는 null, exists: 줄이 있는가 } */
export async function loadUserRow(userId) {
  if (!supabase || !userId) return { state: null, stamp: null, exists: false };
  /* 게스트 id("guest_1759…")로는 줄이 있을 수 없다 — 서버에 물으면 늘 22P02(아래)라 "없음"이 온다.
     묻지 않고 같은 답을 돌려준다 (게스트가 열 때마다 나가던 헛 요청 1번, 2026-12-07 로그 양 줄이기) */
  if (!isAccountId(userId)) return { state: null, stamp: null, exists: false };
  var q = supabase.from('user_settings').select('sd_state,updated_at')
    .eq('user_id', userId).eq('key', 'settings');
  if (isAccountId(userId)) {
    var token = await sessionTokenFor(userId);
    if (!token) throw new Error('로그인 상태를 확인하지 못했습니다 (세션 만료 또는 통신 불안정)');
    q = q.setHeader('Authorization', 'Bearer ' + token);
  }
  var r = await q.single();
  if (r.error) {
    /* 아래 둘은 "이 사람에게는 저장된 것이 없다" 는 뜻이지 실패가 아니다.
       - PGRST116 : 조건에 맞는 행이 없음 (신규 유저)
       - 22P02    : user_id 가 uuid 형식이 아님. 게스트("guest_1759…")가 여기 걸린다.
                    형식이 어긋난 id 로는 애초에 행이 있을 수 없으므로 "없음"이 맞다.
                    이걸 실패로 보면 게스트가 오류 화면에 막혀 앱을 아예 못 쓴다. */
    if (r.error.code === 'PGRST116' || r.error.code === '22P02') return { state: null, stamp: null, exists: false };
    throw new Error('사용자 데이터를 읽지 못했습니다: '
      + (r.error.message || r.error.code || '알 수 없는 오류'));
  }
  return { state: (r.data && r.data.sd_state) || null, stamp: (r.data && r.data.updated_at) || null, exists: true };
}

export async function loadUserData(userId) {
  return (await loadUserRow(userId)).state;
}

/* 줄을 쓴다 — got(loadUserRow 가 돌려준 것)을 읽은 뒤로 줄이 바뀌지 않았을 때만.

   예전의 saveUserData 는 조건 없이 줄을 통째로 덮어썼다(upsert). 탭이 들고 있던 옛 사본을 그렇게 쓰면
   그 사이 다른 기기·다른 탭이 저장한 것이 전부 되돌아간다. 그래서 부르는 쪽은 쓰기 직전에 줄을 다시 읽어
   바꿀 것만 얹고(덱 매니저의 commit), 여기서는 읽고 쓰는 그 짧은 사이에 끼어든 저장까지 걸러 낸다.

   돌려주는 것: { ok: true, stamp } · { ok: false, conflict: true }(그 사이 줄이 바뀜 — 다시 읽고 다시 얹을 것)
               · { ok: false, error }(통신·권한 실패) */
export async function saveUserRow(userId, data, got) {
  if (!supabase || !userId) return { ok: false, error: new Error('저장할 수 없는 상태입니다') };
  var token = null;
  if (isAccountId(userId)) {
    /* 토큰 없이(anon) 나간 쓰기는 RLS 에 걸려 "0줄 바뀜"이 되는데, 그러면 "줄이 바뀌었다"와 구분이 안 된다 */
    token = await sessionTokenFor(userId);
    if (!token) return { ok: false, error: new Error('로그인 상태를 확인하지 못했습니다 (세션 만료 또는 통신 불안정)') };
  }
  var now = new Date().toISOString();
  var q;
  if (got && got.exists) {
    q = supabase.from('user_settings').update({ sd_state: data, updated_at: now })
      .eq('user_id', userId).eq('key', 'settings');
    /* got.force — 줄이 바뀌지 않았는데도(읽은 시각이 그대로인데도) 조건이 걸리지 않았을 때만 부르는 쪽이 켠다.
       시각 조건 자체가 어긋난 것이라 조건 없이 쓴다 (그렇게라도 저장은 돼야 한다) */
    if (!got.force) q = got.stamp ? q.eq('updated_at', got.stamp) : q.is('updated_at', null);
  } else {
    q = supabase.from('user_settings').insert({ user_id: userId, key: 'settings', sd_state: data, updated_at: now });
  }
  q = q.select('updated_at');
  if (token) q = q.setHeader('Authorization', 'Bearer ' + token);
  var r = await q;
  if (r.error) {
    /* 23505 : 줄이 없는 줄 알고 만들려 했는데 그 사이 다른 곳에서 먼저 만들었다 */
    if (r.error.code === '23505') return { ok: false, conflict: true };
    console.error('saveUserRow error:', r.error);
    /* 통신 실패가 아니라 서버가 이 쓰기 문장을 거절한 경우 — 예전 방식(조건 없는 upsert)으로 한 번 더 써 본다.
       새 방식이 운영 서버의 어떤 설정과 맞지 않더라도 저장 자체는 돼야 한다. 보내는 줄은 이미 최신본에 얹은 것이라
       옛 사본을 덮어쓰던 때와는 다르다. 이렇게 쓴 줄은 savedBy 끝에 "/upsert" 가 붙어 나중에 가려낼 수 있다 */
    /* 문장 자체가 거절된 경우(형식·주소 오류)에만. 시간 초과(408) · 요청 과다(429) · 권한(401·403)은 그냥 실패로 돌려 다시 시도에 맡긴다 —
       오래 걸리다 실패한 요청 뒤에 조건 없이 쓰면 그 사이 다른 곳의 저장을 덮을 수 있다 */
    if ([400, 404, 405, 406, 422].indexOf(r.status) >= 0) {
      var q2 = supabase.from('user_settings').upsert({
        user_id: userId, key: 'settings', updated_at: now,
        sd_state: Object.assign({}, data, { savedBy: String((data && data.savedBy) || '') + '/upsert' })
      }, { onConflict: 'user_id,key' });
      if (token) q2 = q2.setHeader('Authorization', 'Bearer ' + token);
      var r2 = await q2;
      if (!r2.error) return { ok: true, stamp: now, fallback: true };
      console.error('saveUserRow fallback error:', r2.error);
    }
    return { ok: false, error: new Error(r.error.message || r.error.code || '저장하지 못했습니다') };
  }
  if (!r.data || r.data.length === 0) return { ok: false, conflict: true };
  return { ok: true, stamp: r.data[0].updated_at };
}

/* ============ Global Skills (admin) ============ */
export async function loadGlobalSkills() {
  if (!supabase) return null;
  var r = await supabase.from('global_skills').select('data,weights').order('updated_at', { ascending: false }).limit(1);
  if (r.error || !r.data || r.data.length === 0) return null;
  var sk = r.data[0].data;
  if (r.data[0].weights) sk.weights = r.data[0].weights;
  return sk;
}

export async function saveGlobalSkills(skillsData) {
  if (!supabase) return false;
  var w = skillsData.weights || {};
  var d = Object.assign({}, skillsData);
  delete d.weights;
  var r = await supabase.from('global_skills').upsert({
    id: '00000000-0000-0000-0000-000000000001',
    data: d,
    weights: w,
    updated_at: new Date().toISOString()
  });
  return !r.error;
}

/* ============ Global Players (admin) ============ */
/* 선수도감 캐시 (세션 동안 재사용) */
var _globalPlayersCache = null;
var _globalPlayersCacheTime = 0;
var CACHE_TTL = 10 * 60 * 1000; /* 10분 */

/* 어떤 컬럼 조합이 되는지 기억한다 (매번 실패 재시도하지 않도록) */
var _globalPlayersColTier = 0;

/* 필요한 컬럼만 선택 (select * 대신) */
var BASE_COLS = 'id,name,cardType,year,team,role,position,subPosition,hand,stars,power,accuracy,eye,patience,running,defense,speed,change,stuff,control,stamina,impactType,liveType,setScore';
/* 선수 카드에 귀속되는 값이라 도감(DB)에 있어야 하는 항목.
   DB 마다 있는 컬럼이 달라서 넓은 것부터 차례로 시도하고, 되는 조합을 기억한다.
   한 묶음으로 처리하면 whiteZone 이 없다는 이유로 launchAngle 까지 버려진다. */
var COL_TIERS = [
  BASE_COLS + ',launchAngle,whiteZone,coldZone',
  BASE_COLS + ',launchAngle',
  BASE_COLS,
];

/* ── 브라우저 보관함 (IndexedDB) ──
   도감(6천여 장)은 열 때마다 1,000줄씩 7번 나눠 받았다. 잘 바뀌지 않으니 이 브라우저에 두고,
   서버의 도감이 바뀌었을 때만 다시 받는다 (2026-12-07 Supabase 로그 양 줄이기 — 요청 하나가 로그 한 줄).
   localStorage(약 5MB)는 덱 · 설정이 쓰고 있어 도감(약 2MB)을 넣으면 넘칠 수 있어 IndexedDB 에 둔다.
   못 쓰는 브라우저(사생활 보호 창 · 저장소 막힘)나 대답이 없는 브라우저면 null — 예전처럼 서버에서 받는다. */
var KV_DB = 'deck-manager-cache', KV_STORE = 'kv';
var _kvDb = null;
function kvOpen() {
  if (_kvDb) return _kvDb;
  _kvDb = new Promise(function (resolve) {
    var done = false;
    var fin = function (db) { if (!done) { done = true; resolve(db); } };
    setTimeout(function () { fin(null); }, 2500);
    try {
      if (typeof indexedDB === 'undefined' || !indexedDB) { fin(null); return; }
      var rq = indexedDB.open(KV_DB, 1);
      rq.onupgradeneeded = function () { try { rq.result.createObjectStore(KV_STORE); } catch (e) { /* 이미 있음 */ } };
      rq.onsuccess = function () {
        var db = rq.result;
        db.onversionchange = function () { try { db.close(); } catch (e) { /* 무시 */ } _kvDb = null; };
        fin(db);
      };
      rq.onerror = function () { fin(null); };
      rq.onblocked = function () { fin(null); };
    } catch (e) { fin(null); }
  });
  return _kvDb;
}
function kvRun(mode, work, fallback, ms) {
  return kvOpen().then(function (db) {
    if (!db) return fallback;
    return new Promise(function (resolve) {
      var done = false;
      var fin = function (v) { if (!done) { done = true; resolve(v); } };
      setTimeout(function () { fin(fallback); }, ms);
      try {
        var tx = db.transaction(KV_STORE, mode);
        work(tx.objectStore(KV_STORE), fin, tx);
        tx.onerror = function () { fin(fallback); };
        tx.onabort = function () { fin(fallback); };
      } catch (e) { fin(fallback); }
    });
  }, function () { return fallback; });
}
function kvGet(key) {
  return kvRun('readonly', function (st, fin) {
    var rq = st.get(key);
    rq.onsuccess = function () { fin(rq.result === undefined ? null : rq.result); };
  }, null, 2500);
}
function kvSet(key, val) {
  return kvRun('readwrite', function (st, fin, tx) {
    st.put(val, key);
    tx.oncomplete = function () { fin(true); };
  }, false, 8000);
}
function kvDel(key) {
  return kvRun('readwrite', function (st, fin, tx) {
    st.delete(key);
    tx.oncomplete = function () { fin(true); };
  }, false, 2500);
}

/* 도감 사본의 열쇠 · 모양 번호 — 저장 모양을 바꾸면 DEX_FMT 를 올린다 (옛 사본은 버려진다) */
var DEX_KEY = 'global_players';
var DEX_FMT = 1;
/* 서버와 같아 보여도 이보다 오래된 사본은 한 번 새로 받는다 — 버전 표시(updatedAt)를 안 바꾼 수정(대시보드 SQL 등)을 놓쳐도 사흘 안에는 맞춰진다 */
var DEX_MAX_AGE = 3 * 24 * 3600 * 1000;

/* 서버 도감의 버전 = 줄 수 + 가장 최근 updatedAt. 1줄짜리 요청 한 번(줄 수는 응답 머리의 Content-Range)으로 안다.
   새 카드 · 지운 카드는 줄 수로, 고친 카드는 updatedAt 으로 잡는다 — 도감 도구(data/…)와 관리자 화면(saveGlobalPlayer[s])이
   카드를 고칠 때 updatedAt 을 새로 쓴다. 못 알아내면 null (그때는 사본을 쓰지 않고 예전처럼 다 받는다) */
async function globalPlayersStamp() {
  try {
    var r = await supabase.from('global_players').select('updatedAt', { count: 'exact' })
      .order('updatedAt', { ascending: false, nullsFirst: false }).limit(1);
    if (r.error || typeof r.count !== 'number') return null;
    return r.count + '|' + ((r.data && r.data[0] && r.data[0].updatedAt) || '');
  } catch (e) { return null; }
}

export async function loadGlobalPlayers() {
  if (!supabase) return [];
  /* 캐시 유효하면 재사용 */
  var now = Date.now();
  if (_globalPlayersCache && (now - _globalPlayersCacheTime) < CACHE_TTL) {
    return _globalPlayersCache;
  }
  /* 브라우저에 둔 사본이 서버 도감과 같은 버전이면 그것을 쓴다 — 버전 확인 1번(예전: 7쪽 나눠 받기 7번).
     버전을 못 알아내거나 · 사본이 없거나 · 다르거나 · 오래됐으면 아래에서 예전처럼 다 받는다 */
  var colsSig = COL_TIERS.join('#');
  var keptP = kvGet(DEX_KEY);
  var stamp = await globalPlayersStamp();
  var kept = await keptP;
  if (stamp && kept && kept.f === DEX_FMT && kept.cols === colsSig && kept.stamp === stamp && Array.isArray(kept.rows)
      && kept.rows.length === Number(stamp.split('|')[0]) && now - (kept.at || 0) < DEX_MAX_AGE && now >= (kept.at || 0)) {
    _globalPlayersColTier = kept.tier || 0;
    _globalPlayersCache = kept.rows;
    _globalPlayersCacheTime = Date.now();
    return kept.rows;
  }
  var tier = _globalPlayersColTier;
  var allData = [];
  var pageSize = 1000;

  for (; tier < COL_TIERS.length; tier++) {
    var cols = COL_TIERS[tier];
    var ok = true;
    allData = [];
    for (var page = 0; ; page++) {
      /* id 까지 정렬해야 페이지 경계가 고정된다.
         (cardType, name) 만으로는 동순위 행이 많아 — 송지만 시그니처만 9장이다 —
         페이지마다 순서가 달라질 수 있고, 그러면 경계에 걸친 행이 통째로 빠진다.
         빠진 행은 도감 업로드에서 "없는 카드" 로 보여 중복이 새로 생긴다. */
      var r = await supabase.from('global_players').select(cols)
        .order('cardType').order('name').order('id')
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (r.error) {
        if (tier < COL_TIERS.length - 1) {
          console.warn('[global_players] 컬럼 조합 실패 — 다음 조합으로 재시도합니다.', r.error.message);
        }
        ok = false;
        break;
      }
      if (!r.data || r.data.length === 0) break;
      allData = allData.concat(r.data);
      if (r.data.length < pageSize) break;
    }
    if (ok) { _globalPlayersColTier = tier; break; }
  }

  _globalPlayersCache = allData;
  _globalPlayersCacheTime = Date.now();
  /* 다음에 열 때 쓰도록 이 브라우저에 둔다 — 받기 전에 알아낸 버전을 붙인다(받는 사이 서버가 바뀌었으면 다음 확인에서 다시 받는다).
     기다리지 않는다 — 못 넣어도 다음에 다시 받을 뿐이다. 6천여 장을 복사하는 일이라 첫 화면을 그리는 동안은 피해 조금 뒤에 */
  if (stamp && allData.length) {
    var entry = { f: DEX_FMT, cols: colsSig, tier: _globalPlayersColTier, stamp: stamp, at: Date.now(), rows: allData };
    setTimeout(function () { kvSet(DEX_KEY, entry); }, 1500);
  }
  return allData;
}

export function clearGlobalPlayersCache() {
  _globalPlayersCache = null;
  _globalPlayersCacheTime = 0;
  _globalPlayersColTier = 0;
  kvDel(DEX_KEY);
}

/* 아직 DB 에 없을 수 있는 컬럼. 저장이 이것 때문에 실패하면 빼고 한 번 더 시도한다.
   (컬럼을 추가하기 전까지 도감 저장이 통째로 막히는 것을 막기 위한 임시 방어) */
var OPTIONAL_PLAYER_COLS = ['whiteZone', 'coldZone'];
function stripOptional(p) {
  var c = Object.assign({}, p);
  OPTIONAL_PLAYER_COLS.forEach(function (k) { delete c[k]; });
  return c;
}

/* 고친 카드에 updatedAt 을 새로 쓴다 — 브라우저에 둔 도감 사본이 "서버가 바뀌었다"를 알아채는 표시다 (globalPlayersStamp).
   안 바뀐 카드는 손대지 않는다(그 카드가 언제 마지막으로 바뀌었는지가 그대로 남게) */
function touchPlayer(p) { return Object.assign({}, p, { updatedAt: new Date().toISOString() }); }
/* 불러 둔 도감과 견줘 바뀐 카드인가 — 불러 둔 칸만 본다(앱이 안 읽는 칸은 사본과 무관). 처음 보는 카드면 true */
function playerChanged(p, old) {
  if (!old) return true;
  var same = function (a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); };
  return Object.keys(old).some(function (k) { return k !== 'updatedAt' && k in p && !same(p[k], old[k]); });
}

export async function saveGlobalPlayer(player) {
  if (!supabase) return false;
  player = touchPlayer(player);
  var r = await supabase.from('global_players').upsert(player, { onConflict: 'id' });
  if (r.error) {
    console.warn('[global_players] 저장 실패 — 선택 컬럼을 빼고 재시도합니다.', r.error.message);
    r = await supabase.from('global_players').upsert(stripOptional(player), { onConflict: 'id' });
  }
  return !r.error;
}

/* 마지막 저장 오류 — 호출부가 사용자에게 알려줄 수 있도록 남긴다.
   값이 아니라 함수로 노출해야 window._SUPABASE 에 담아도 최신값이 읽힌다. */
var lastPlayerSaveError = null;
export function getPlayerSaveError() { return lastPlayerSaveError; }
export function clearPlayerSaveError() { lastPlayerSaveError = null; }

/* 충돌 판정은 기본키(id)로 한다.
   자연키(name,cardType,year,impactType,team)로 걸면 impactType 이 NULL 인 카드
   (임팩트 외 전부)에서 유니크 인덱스가 NULL 을 서로 다른 값으로 보아 매칭에
   실패하고, INSERT 로 넘어가 이미 있는 id 와 부딪혀 global_players_pkey 위반이 난다.
   가져오기는 기존 도감에서 id 를 찾아 물려주므로 id 기준이 맞다. */
var CONFLICT_KEY = 'id';

/* 한 요청 안에 같은 id 가 두 번 들어오면 배치 전체가 실패하므로 미리 걷어낸다
   (뒤엣것이 이긴다). */
function dedupeByConflictKey(players) {
  var seen = {};
  var out = [];
  players.forEach(function (p) {
    var k = p && p.id;
    if (!k) { out.push(p); return; }
    seen[k] = p;
  });
  Object.keys(seen).forEach(function (k) { out.push(seen[k]); });
  return out;
}

export async function saveGlobalPlayers(players) {
  if (!supabase || !players || !players.length) return false;
  var rows = dedupeByConflictKey(players);
  /* 바뀐 카드(+ 새 카드)에만 updatedAt 을 새로 쓴다. 두 묶음으로 나눠 보낸다 —
     한 요청 안에서 어떤 줄에만 updatedAt 이 있으면 supabase-js 가 나머지 줄의 updatedAt 을 NULL 로 채워 보낸다 */
  var old = {};
  (_globalPlayersCache || []).forEach(function (x) { if (x && x.id) old[x.id] = x; });
  var touched = [], kept = [];
  rows.forEach(function (p) { if (p && p.id && !playerChanged(p, old[p.id])) kept.push(p); else touched.push(touchPlayer(p)); });
  var send = async function (part) {
    if (!part.length) return { error: null };
    var r = await supabase.from('global_players').upsert(part, { onConflict: CONFLICT_KEY });
    if (r.error) {
      console.warn('[global_players] 일괄 저장 실패 — 선택 컬럼을 빼고 재시도합니다.', r.error.message);
      r = await supabase.from('global_players').upsert(part.map(stripOptional), { onConflict: CONFLICT_KEY });
    }
    return r;
  };
  var r = await send(touched);
  if (!r.error) r = await send(kept);
  if (r.error) {
    lastPlayerSaveError = r.error.message || String(r.error);
    console.error('[global_players] 일괄 저장 최종 실패:', r.error);
  }
  return !r.error;
}

export async function deleteGlobalPlayer(id) {
  if (!supabase) return false;
  var r = await supabase.from('global_players').delete().eq('id', id);
  return !r.error;
}

/* ── 선수 사진 (player-photos 버킷) ── */

/* small 을 주면 목록용 작은 사진도 s/ 폴더에 같은 이름으로 올린다(scripts/photo-lib.mjs 의 SMALL_DIR).
   작은 사진이 실패해도 원본은 성공으로 본다 — 앱은 작은 사진이 없으면 원본을 쓴다. */
export async function uploadPlayerPhoto(file, originalFileName, small) {
  if (!supabase) return null;
  var ext = originalFileName.split('.').pop().toLowerCase();
  var baseName = originalFileName.replace(/\.[^.]+$/, '');
  var safeFileName = encodeName(baseName) + '.' + ext;
  var { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(safeFileName, file, { upsert: true, contentType: file.type });
  if (error) { console.error('uploadPlayerPhoto error:', error); return null; }
  if (small) {
    var rs = await supabase.storage.from(PHOTO_BUCKET)
      .upload(SMALL_DIR + safeFileName, small, { upsert: true, contentType: small.type || 'image/webp' });
    if (rs.error) console.warn('[photo] 작은 사진 올리기 실패 — 원본으로 보입니다:', rs.error.message);
  }
  var { data: urlData } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(safeFileName);
  return urlData?.publicUrl || null;
}

/* 버킷 전체 목록.
   storage.list 의 기본 limit 은 100 이다. 인자를 주지 않으면 101장째부터 조용히 사라지므로
   반드시 페이지를 넘겨 가며 모아야 한다.
   이름이 '_' 로 시작하는 것(_index.json)은 사진이 아니라 매니페스트다. */
async function listAllPhotoFiles() {
  if (!supabase) return [];
  var PAGE = 1000;
  var out = [];
  for (var offset = 0; ; offset += PAGE) {
    var r = await supabase.storage.from(PHOTO_BUCKET)
      .list('', { limit: PAGE, offset: offset, sortBy: { column: 'name', order: 'asc' } });
    if (r.error || !r.data) break;
    out = out.concat(r.data);
    if (r.data.length < PAGE) break;
  }
  return out.filter(function (f) {
    return f.name && f.name.charAt(0) !== '_' && /\.(jpe?g|png|webp)$/i.test(f.name);
  });
}

/* s/ 폴더(목록용 작은 사진)의 파일명 모음 — 매니페스트를 다시 쓸 때 s:1 을 붙이려고 */
async function listSmallPhotoNames() {
  var names = new Set();
  if (!supabase) return names;
  var PAGE = 1000;
  for (var offset = 0; ; offset += PAGE) {
    var r = await supabase.storage.from(PHOTO_BUCKET)
      .list(SMALL_DIR.replace(/\/$/, ''), { limit: PAGE, offset: offset, sortBy: { column: 'name', order: 'asc' } });
    if (r.error || !r.data) break;
    r.data.forEach(function (f) { if (f.name && /\.(jpe?g|png|webp)$/i.test(f.name)) names.add(f.name); });
    if (r.data.length < PAGE) break;
  }
  return names;
}

export function photoPublicUrl(storageName) {
  if (!SUPABASE_URL || !storageName) return '';
  return SUPABASE_URL + '/storage/v1/object/public/' + PHOTO_BUCKET + '/' + storageName;
}

/* 매니페스트를 못 받았을 때 한 선수의 사진 — 매니페스트와 같은 모양 { 팀: [url…] } 으로 돌려준다.
   팀을 안 가리고 한 줄로 섞으면, 번호가 큰 다른 팀 사진이 카드의 기본이 될 수 있다 */
/* 버킷 목록(853장 · 한 번에 압축 84KB, CDN 캐시 안 됨)은 한 번만 받아 선수마다 나눠 쓴다 — 예전엔 라인업 선수마다 따로 받았다.
   빈 목록(받기 실패)은 기억하지 않는다 — 다음 선수 때 다시 시도한다 (2026-12-07) */
var _photoListOnce = null;
export async function listPlayerPhotos(playerName) {
  if (!supabase || !playerName) return {};
  if (!_photoListOnce) {
    _photoListOnce = listAllPhotoFiles().then(function (files) {
      if (!files.length) _photoListOnce = null;
      return normalizeManifest(buildManifest(files));
    }, function () { _photoListOnce = null; return null; });
  }
  var m = await _photoListOnce;
  return (m && m.photos[playerName]) || {};
}

export async function deletePlayerPhoto(fileName) {
  if (!supabase) return false;
  /* 작은 사진(s/ 같은 이름)도 같이 지운다 — 없으면 그냥 지나간다 */
  var { error } = await supabase.storage.from(PHOTO_BUCKET).remove([fileName, SMALL_DIR + fileName]);
  return !error;
}

export async function listAllPhotos() {
  if (!supabase) return [];
  var data = await listAllPhotoFiles();
  return data.map(function(f) {
    var decoded = decodeName(f.name.replace(/\.[^.]+$/, ''));
    var p = parsePhotoName(f.name);
    return {
      storageName: f.name,          /* Supabase Storage 실제 파일명 (삭제 시 사용) */
      name: decoded + f.name.match(/\.[^.]+$/)[0], /* 표시용 원본 한글 파일명 */
      /* 관리 화면의 묶음 이름. 팀이 붙은 사진은 따로 묶어 보여 준다 */
      baseName: p.team ? (p.name + ' (' + p.team + ')') : p.name,
      player: p.name,
      team: p.team,
      url: photoPublicUrl(f.name)
    };
  });
}

/* ── 사진 매니페스트 (_index.json) ──
   버킷 전체를 선수마다 훑는 대신, 이름→사진 목록을 담은 파일 하나를 받아 쓴다.
   npm run photos 가 만들고, 웹 UI 업로드·삭제 때도 다시 쓴다.

   모양: { v:1, updatedAt, photos: { "이승엽": [{ f:"C774C2B9C5FD1.webp" }, ...] } }
   pos 는 동기화 때 자동 크롭이 찾아낸 세로 위치(%)로, 슬라이더 값이 없을 때의 기본값이 된다. */
/* MANIFEST_FILE 은 scripts/photo-lib.mjs 에서 가져온다 */

/* 저장 모양(파일명) → 앱이 쓰는 모양
     { 선수이름: { '': [url…], '기아': [url…], '삼성': [url…] } }
   '' 는 팀 무관 사진이다. 카드는 팀이 맞는 것을 먼저 쓰고, 없으면 '' 를 쓴다.
   순서도 여기서 다시 맞춘다(번호 큰 것 먼저) — 예전 도구가 만든 매니페스트를 읽어도 기본 사진이 같아야 한다.

   v1(팀 개념이 없던 모양: 이름 → 배열)도 읽는다 — 배포와 매니페스트 갱신 사이에
   옛 파일이 남아 있어도 화면이 깨지지 않게 하기 위해서다. */
function normalizeManifest(m) {
  if (!m || !m.photos) return null;
  /* 작은 사진(s:1)이 있는 원본 주소 모음 — 화면은 이 주소를 s/ 주소로 바꿔 받는다 (photo-lib 의 smallPhoto) */
  var small = new Set();
  var toUrls = function (list) {
    (list || []).forEach(function (e) { if (e && e.f && e.s) small.add(photoPublicUrl(e.f)); });
    return (list || []).filter(function (e) { return e && e.f; }).map(function (e) { return e.f; })
      .sort(newestFirst).map(photoPublicUrl);
  };
  var photos = {};
  Object.keys(m.photos).forEach(function (name) {
    var src = m.photos[name];
    var byTeam = {};
    if (Array.isArray(src)) {
      /* v1 — 전부 팀 무관으로 본다 */
      byTeam[''] = toUrls(src);
    } else if (src && typeof src === 'object') {
      Object.keys(src).forEach(function (team) {
        var urls = toUrls(src[team]);
        if (urls.length) byTeam[team] = urls;
      });
    }
    if (Object.keys(byTeam).length) photos[name] = byTeam;
  });
  return { photos: photos, updatedAt: m.updatedAt || '', small: small };
}

export async function loadPhotoManifest() {
  if (!SUPABASE_URL) return null;
  try {
    /* 브라우저가 저장해 둔 것을 쓰되, 매번 바뀌었는지만 묻는다(no-cache → If-None-Match → 안 바뀌면 304, 본문 0바이트).
       예전에는 분 단위 ?v= 를 붙여 열 때마다 약 10KB(압축)를 새로 받았다 — Smart CDN 은 쿼리가 달라도
       같은 캐시를 주므로 ?v= 로 더 새것을 받지도 못했다. 사진을 올린 뒤 반영까지는 전처럼 최대 1분(CDN 무효화). */
    var res = await fetch(photoPublicUrl(MANIFEST_FILE), { cache: 'no-cache' });
    if (!res.ok) return null;
    return normalizeManifest(await res.json());
  } catch (e) {
    console.warn('[photo] 매니페스트를 읽지 못했습니다 — 버킷 목록으로 대신합니다.', e && e.message);
    return null;
  }
}

/* 웹 UI 에서 사진을 올리거나 지운 뒤 매니페스트를 다시 쓴다.
   방금 쓴 내용을 loadPhotoManifest 와 같은 모양으로 돌려준다 — CDN 캐시가 갱신되기를
   기다리지 않고 화면에 바로 반영하기 위해서다. 실패하면 null. */
export async function rebuildPhotoManifest() {
  if (!supabase) return null;
  var files = await listAllPhotoFiles();
  var manifest = buildManifest(files, await listSmallPhotoNames());
  var body = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
  var r = await supabase.storage.from(PHOTO_BUCKET)
    .upload(MANIFEST_FILE, body, { upsert: true, contentType: 'application/json', cacheControl: '60' });
  if (r.error) { console.error('[photo] 매니페스트 저장 실패:', r.error.message); return null; }
  return normalizeManifest(manifest);
}

/* ── 팀 로고 (team-logos 버킷) ── */
const LOGO_BUCKET = 'team-logos';

/* 팀명 → 인코딩된 파일명 (한글 → 16진수) */
function encodeTeamName(name) {
  /* 영문은 대문자로 통일 (LG/Lg/lg 모두 'LG_1.png'로 매핑) */
  var result = '';
  for (var i = 0; i < name.length; i++) {
    var code = name.charCodeAt(i);
    if (code < 128) { result += name[i].toUpperCase(); }
    else { result += code.toString(16).toUpperCase().padStart(4,'0'); }
  }
  return result;
}

/* 팀 로고 URL 반환
   index: 1=기본, 2=레트로/과거, 3=대체
   나중에 연도 조건에 따라 index를 다르게 전달하면 됨

   카드에 쓰는 기본 로고(1번)는 사이트 코드에 넣은 작은 로고(src/team-logos.js, 128px WebP)를 먼저 쓴다.
   버킷의 원본은 1024px PNG 라 한 장에 280KB ~ 2.3MB 인데 카드에는 18 ~ 28px 로만 보여서,
   라인업 한 화면에서 사진보다 로고가 더 무거웠다 (2026-12-07). 작은 로고가 없는 번호 · 팀만 버킷에서 받는다. */
export function getTeamLogoUrl(team, index) {
  if (!team) return '';
  var idx = index || 1;
  var key = encodeTeamName(team) + '_' + idx;
  if (TEAM_LOGO_SMALL[key]) return TEAM_LOGO_SMALL[key];
  if (!SUPABASE_URL) return '';
  /* 팀명 인코딩 + '_' 구분자 + 인덱스 (예: AE30C544_1.png) */
  return SUPABASE_URL + '/storage/v1/object/public/' + LOGO_BUCKET + '/' + key + '.png';
}

export async function uploadTeamLogo(file, teamName, index) {
  if (!supabase) return null;
  var idx = index || 1;
  var encoded = encodeTeamName(teamName) + '_' + idx + '.png';
  var { data, error } = await supabase.storage
    .from(LOGO_BUCKET)
    .upload(encoded, file, { upsert: true, contentType: 'image/png' });
  if (error) { console.error('uploadTeamLogo error:', error); return null; }
  var { data: urlData } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(encoded);
  return urlData?.publicUrl || null;
}

const ADMIN_UID = '35f45af0-2817-4157-9e41-90b3349a21d4';


/* ── POTM 전역 명단 ──
   관리자 계정의 user_settings 에 'potm_list' 키로 저장
   value: JSON 배열 [{name, team}, ...]
   모든 유저가 읽기, 관리자만 쓰기 (앱 레벨에서 관리자 UI만 노출하여 제한) */
const POTM_LIST_KEY = 'potm_list';

export async function loadGlobalPotmList() {
  if (!supabase) return [];
  var { data, error } = await supabase
    .from('user_settings')
    .select('value')
    .eq('user_id', ADMIN_UID)
    .eq('key', POTM_LIST_KEY)
    .single();
  if (error || !data) return [];
  try {
    var parsed = JSON.parse(data.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch(e) { return []; }
}

export async function saveGlobalPotmList(potmList) {
  if (!supabase) return false;
  var arr = Array.isArray(potmList) ? potmList : [];
  var { error } = await supabase.from('user_settings').upsert({
    user_id: ADMIN_UID,
    key: POTM_LIST_KEY,
    value: JSON.stringify(arr),
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id,key' });
  return !error;
}
