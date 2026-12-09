/* ⚔️ 랭커 도장깨기 — 규칙 · 기록 계산 (2026-12-05 사용자: 이름 '랭커 도장깨기' · 1차 범위로 진행 / 12-06 시안 손질)
   화면(ranker-dojo.jsx) · 시험(test/ranker-dojo.test.mjs)이 같이 쓴다. 경기 계산은 엔진 서버(ranker-dojo-api.js) — 여기는 규칙과 기록 합산만.

   규칙(이 미니게임의 규칙 — 게임 규칙 아님):
   · 도장 6곳 1000 → 500 → 300 → 100 → 10 → 1위. 앞 도장을 깨야 다음이 열린다.
     도장 주인 = 그 등수 덱과 같은 TOTAL 의 가상 덱(12-06 사용자 — data/rc_sim/content/build_dojo_decks.mjs)
   · 5판 3승(12-06 사용자: "선발이 5명이니 5판 3승") — 늘 5경기를 하고 k 번째 판은 양쪽 k 번째 선발. 3승 이상이면 격파.
     무승부(12회까지 동점)는 승이 아니다(패도 아님)
   · 도장마다 하루 3번(한국 시각 0시에 다시 채움). 연습경기는 횟수 제한 없음 — 기록에는 1경기 중계만 들어간다(100경기 분석은 분석)
   · in100 시즌이 바뀌면 도장 진행은 새로 시작하고 지난 시즌 격파는 past 에 남긴다. 업적 · 통산 기록은 이어진다
   · 구글 로그인한 계정만(게스트는 못 함 — 12-06 사용자). 내 덱은 늘 원정(랭챌처럼 — 엔진 0번 쪽). 엔진 win 0 = 내 승, 1 = 패, 그 밖 = 무

   기록 하나(run)를 반영하는 applyRun 은 같은 run.id 를 한 번만 센다 — 저장이 여러 기기 · 탭에서 겹쳐도 두 번 세지 않게(ranker-dojo-api.js 의 rcCommit) */

export var RC = {
  v: 1,
  games: 5,           /* 5판 — 선발 5명이 한 판씩 */
  need: 3,            /* 3승 이상이면 격파 */
  triesPerDay: 3,
  oddsN: 300,         /* 도장 승률 — 도장마다 이만큼 돌린다(오차 ±2.8%p) */
  manyN: 100,         /* 연습경기 '100경기 분석' */
  keepSeries: 30,     /* 최근 시리즈 몇 개까지 남기나 */
  keepOnes: 10,       /* 최근 연습 1경기 몇 개까지 남기나(기록 › 최근 경기, 12-09) */
  keepVid: 5,         /* 🎬 다시 보기 묶음(장면 한 줄 + 선수 칸)은 최근 도전 5번 · 연습 5경기만 — 서버 기록 크기(12-09) */
  keepRuns: 400,      /* 같은 기록을 두 번 세지 않으려고 기억하는 id 수 */
  keepDays: 60,
  totMax: 10500       /* 이보다 큰 TOTAL 은 게임에서 나올 수 없는 숫자 — 엔진에 안 보내고 고쳐 달라고 알린다
                         (실제 저장 덱 12-02: 9,600 넘는 덱 13벌 · 10,500 넘는 8벌은 모두 12,000 ~ 14,574 — 입력 실수) */
};

export var DOJO_KEYS = ["1000", "500", "300", "100", "10", "1"];
export var DOJO_RANK = { "1000": 1000, "500": 500, "300": 300, "100": 100, "10": 10, "1": 1 };

export function dojoShort(key) { return key === "1" ? "1위" : key + "등"; }
export function dojoName(key) { return dojoShort(key) + " 도장"; }

/* 구단 색 — 클럽 라운지 표(club-lounge.jsx TEAM_COL)와 같고, KT 만 어두운 바탕에서도 보이게 회색을 밝혔다 */
export var TEAM_COLOR = { "롯데": "#D00F31", "두산": "#3A3F8F", "기아": "#EA0029", "LG": "#C30452", "삼성": "#074CA1", "한화": "#FF6600",
  "SSG": "#CE0E2D", "NC": "#315288", "KT": "#6b7280", "키움": "#820024" };

/* 랭커 평균 — 시즌 243 구단별 대표 in100 덱 10팀 리그(팀당 144경기)를 엔진으로 돌린 값(12-05 시안 리그 · data/rc_sim/content/proto_build.py).
   OPS+ · FIP 의 기준. 랭커끼리라 점수가 낮다(경기당 3.02점) */
export var RC_LG = { avg: 0.199, obp: 0.271, slg: 0.322, ops: 0.593, era: 2.88, fipC: 2.25, babip: 0.224, k9: 6.72, bb9: 2.82, rpg: 3.02 };

/* 한국 시각 날짜 'YYYY-MM-DD' — 하루 3번은 이 날짜로 센다 */
export function rcDay(t) {
  var d = new Date((t === undefined ? Date.now() : (typeof t === "string" ? Date.parse(t) : t)) + 9 * 3600e3);
  return d.toISOString().slice(0, 10);
}
function dayNum(s) { return Math.round(Date.parse(s + "T00:00:00Z") / 86400e3); }

/* ── 이용 자격(12-07 사용자) ─────────────────────────────
   "로그인한 사람 중 게임 계정 인증을 받은 사람만 · 덱은 자기 덱 아무거나. 다만 인증 때 등수로 짐작되는 점수보다 너무 높으면 재인증 —
    기본은 자기 실제 덱, 아주 센 덱을 꾸며 도전하는 것은 막는다." 관리자는 시험 · 운영 때문에 늘 통과.
   덱 점수 상한 = '인증 등수 ÷ F' 등수 덱의 보통 TOTAL(사이트 랭챌 예상 구간표의 커트를 등수 로그로 이음) + plus.
   사용자 결정(12-07): "인증 등수 + 300점까지는 테스트해 볼 수 있다고 보고 인정" → F 1 · plus 300(인증 등수 그 자리의 보통 점수 + 300).
   인증 계정 131개(라인업 다 찬 덱 149벌 · 12-02 백업) 중 가장 센 덱이 넘는 계정 5(3.8% · 27 ~ 237점 넘음, 그중 1계정은 상한 안의 다른 덱 있음)
   — 참고: +200 = 8 · +400 = 3 · +500 = 1 · 초안이던 ÷5 +50 = 3. 인증 등수가 없는 계정은 noRank 위로 본다. 10위 안은 상한 없음 */
export var RC_CAP = { F: 1, plus: 300, noRank: 10000 };
/* 구간표(rows: [{ n: "in10", cut }…] 커트 높은 순) → 그 등수 덱의 커트 TOTAL. 첫 구간보다 위는 null(상한 없음),
   마지막 구간 밖은 in1000 ~ 끝 구간 기울기로 늘린다 */
export function rcTotAtRank(rank, rows) {
  var pts = (rows || []).map(function (r) { return [Math.log10(parseInt(String(r.n).replace(/\D/g, ""), 10) || 0), r.cut]; })
    .filter(function (p) { return isFinite(p[0]) && p[0] > 0 && typeof p[1] === "number"; });
  if (pts.length < 3 || !(rank > 0)) return null;
  var lr = Math.log10(rank);
  if (lr <= pts[0][0]) return null;
  for (var i = 1; i < pts.length; i++) if (lr <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (lr - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
  var a = pts[pts.length - 3], b = pts[pts.length - 1];
  return b[1] + (b[1] - a[1]) / (b[0] - a[0]) * (lr - b[0]);
}
/* 인증 등수 → 도전할 수 있는 덱 TOTAL 상한(10점 단위 · 상한 없음 = Infinity) */
export function rcCapOf(rank, rows) {
  var r = rank > 0 ? rank : RC_CAP.noRank;
  var t = rcTotAtRank(r / RC_CAP.F, rows);
  return t === null ? Infinity : Math.round((t + RC_CAP.plus) / 10) * 10;
}
/* 자격 판정 — o: { admin, login, verified, pending(심사 중인 신청), rank(인증 등수), tot(지금 덱 TOTAL), rows(구간표) }
   → { st: 'ok' | 'login' | 'verify' | 'pending' | 'reverify', cap } — reverify 는 인증은 됐는데 덱이 상한보다 셈(pending 이면 등수 갱신 심사 중) */
export function rcGate(o) {
  o = o || {};
  if (o.admin) return { st: "ok", cap: Infinity };
  if (!o.login) return { st: "login", cap: null };
  if (!o.verified) return { st: o.pending ? "pending" : "verify", cap: null };
  var cap = rcCapOf(o.rank, o.rows);
  if (typeof o.tot === "number" && o.tot > cap) return { st: "reverify", cap: cap, pending: !!o.pending };
  return { st: "ok", cap: cap };
}

/* ── 시리즈(5판 3승) ───────────────────────────────────── */
/* 한 판 결과 — 엔진의 win(0 = 원정 = 나) */
export function gameR(res) { return res && res.win === 0 ? "W" : res && res.win === 1 ? "L" : "D"; }

/* 시리즈 판정 — rs: ['W','L','D', …] 또는 [{r}] → { w, l, d, n, done(5판 다 함), won(3승 이상), clinched(이미 3승) · out(남은 판을 다 이겨도 3승 못 함), seq } */
export function seriesState(rs) {
  var w = 0, l = 0, d = 0, seq = "";
  (rs || []).forEach(function (x) { var r = typeof x === "string" ? x : x && x.r; seq += r || "D"; if (r === "W") w++; else if (r === "L") l++; else d++; });
  var n = seq.length, done = n >= RC.games;
  return { w: w, l: l, d: d, n: n, done: done, won: done && w >= RC.need, clinched: w >= RC.need, out: w + Math.max(0, RC.games - n) < RC.need, seq: seq };
}
/* 5전 전승 · 무패 격파(패 없이 3승 이상) · 역스윕(무승부 빼고 앞 두 판을 지고 격파) */
export function seriesFlags(rs) {
  var s = seriesState(rs), dec = s.seq.replace(/D/g, "");
  return { perfect: s.done && s.w === RC.games, unbeaten: s.won && s.l === 0, reverse: s.won && dec.indexOf("LL") === 0 };
}

/* 도장깨기 성공 확률 — 한 판 이길 확률 w(무승부 = 못 이김)로 5판 중 3승 이상 */
export function clearProb(w) {
  if (typeof w !== "number" || isNaN(w) || w < 0) return 0;
  w = Math.min(1, w);
  var P = 0, C = [1, 5, 10, 10, 5, 1];
  for (var k = RC.need; k <= RC.games; k++) P += C[k] * Math.pow(w, k) * Math.pow(1 - w, RC.games - k);
  return P;
}
/* 하루 남은 번 다 쓰면 오늘 안에 깰 확률 */
export function clearToday(c, left) { return 1 - Math.pow(1 - (c || 0), Math.max(0, left || 0)); }

/* 엔진으로 본 내 덱 실력 등수 — 도장마다 이길 확률(wr)에서 50% 가 되는 상대 등수(log 등수로 사이를 잇는다).
   list: [{ rank, wr }] → { rank, top(1위보다 셈), below(1000등보다 약함), text } */
export function engineRank(list) {
  var a = (list || []).filter(function (x) { return x && typeof x.wr === "number" && x.rank > 0; }).sort(function (p, q) { return p.rank - q.rank; });
  if (a.length < 2) return null;
  if (a[0].wr >= 0.5) return { rank: 1, top: true, text: "1위급" };
  var last = a[a.length - 1];
  if (last.wr < 0.5) return { rank: last.rank, below: true, text: last.rank + "등 밖" };
  for (var i = 0; i < a.length - 1; i++) {
    var s = a[i], t = a[i + 1];
    if (s.wr < 0.5 && t.wr >= 0.5) {
      var f = (0.5 - s.wr) / Math.max(1e-9, t.wr - s.wr), lg = Math.log10(s.rank) + f * (Math.log10(t.rank) - Math.log10(s.rank));
      var r = Math.pow(10, lg), nice = r < 10 ? Math.max(1, Math.round(r)) : r < 100 ? Math.round(r / 5) * 5 : Math.round(r / 10) * 10;
      return { rank: nice, text: "약 " + nice + "등" };
    }
  }
  return null;
}

/* ── 덱 스냅숏 ───────────────────────────────────────── */
function fnv1a(s) {
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return ("0000000" + (h >>> 0).toString(16)).slice(-8);
}
var r2 = function (x) { return typeof x === "number" ? Math.round(x * 100) / 100 : x; };
/* 덱 스냅숏 열쇠 — 능력치 · 스킬 · 잠재 · 자리 · 편성 · 전술 · 팀 버프가 같으면 같은 열쇠(이름 순서까지). 도장 승률 저장 · '그 덱으로 깬 기록'에 쓴다 */
export function snapHash(deck) {
  if (!deck) return "";
  var one = function (p) {
    if (!p) return "-";
    return [p.slot, p.pos, p.name, r2(p.P), r2(p.C), r2(p.E), r2(p.Pa), r2(p.Sp), r2(p.D), r2(p.LA), r2(p.V), r2(p.M), r2(p.S), r2(p.Ct), r2(p.St),
      p.group || "", p.hand || "", JSON.stringify(p.skills || []), (p.pots || []).join(",")].join("|");
  };
  var parts = [deck.team || "", (deck.bpc || []).join("/"), (deck.tactic || []).join("/"), JSON.stringify(deck.buffs || {})];
  (deck.batters || []).forEach(function (b) { parts.push(one(b)); });
  (deck.sp || []).forEach(function (p) { parts.push(one(p)); });
  (deck.rp || []).forEach(function (p) { parts.push(one(p)); });
  parts.push(one(deck.cp));
  return fnv1a(parts.join("#"));
}

/* ── 글 ───────────────────────────────────────────── */
export var EV_KO = { HBP: "몸에 맞는 공", BB: "볼넷", K: "삼진", "1B": "안타", "2B": "2루타", "3B": "3루타", HR: "홈런",
  GO: "땅볼", LO: "직선타", FO: "뜬공", PO: "팝업", E: "실책 출루", sb: "도루", cs: "도루 실패" };
export var POS_KO = { P: "투수", C: "포수", "1B": "1루수", "2B": "2루수", "3B": "3루수", SS: "유격수", LF: "좌익수", CF: "중견수", RF: "우익수", DH: "지명타자" };
export var POS_SHORT = { P: "투", C: "포", "1B": "1루", "2B": "2루", "3B": "3루", SS: "유격", LF: "좌익", CF: "중견", RF: "우익", DH: "지명" };
/* 카드 이름표 '김도영 골글24' → 사람 이름 '김도영' · 카드 '골글24' */
export function pName(s) { return String(s || "").replace(/\s.*$/, ""); }
export function pCard(s) { var m = String(s || "").match(/^\S+\s+(.*)$/); return m ? m[1] : ""; }
/* 스킬 이름에서 괄호 꼬리(타순O · 철완 구간 등)를 뗀 보기 이름 */
export function skName(s) { return String(s || "").replace(/\(.*\)$/, ""); }

/* 문자 중계 한 줄 — 엔진의 _line(api.py)과 같은 문장 틀 */
export function playText(x) {
  if (!x) return "";
  if (x.ev === "sb" || x.ev === "cs") return pName(x.runner) + (x.ev === "sb" ? " 2루 도루 성공" : " 2루 도루 실패 — 아웃");
  var ev = x.ev, pos = POS_KO[x.pos || ""] || "", t;
  if (ev === "HR") t = ((x.b0 || []).filter(Boolean).length === 3 ? "만루 " : "") + "홈런" + (x.dist ? "(" + x.dist + "m" + (x.rbi ? ", " + x.rbi + "타점" : "") + ")" : (x.rbi ? "(" + x.rbi + "타점)" : ""));
  else if (ev === "1B" || ev === "2B" || ev === "3B") t = (pos ? pos + " 쪽 " : "") + EV_KO[ev] + (x.rbi ? ", " + x.rbi + "타점" : "");
  else if (ev === "GO" || ev === "FO" || ev === "LO" || ev === "PO") t = (pos ? pos + " " : "") + EV_KO[ev] + (x.dp ? " (병살)" : "") + (x.sf ? " (희생플라이" + (x.rbi ? ", " + x.rbi + "타점" : "") + ")" : "");
  else t = (EV_KO[ev] || ev) + (x.rbi ? ", " + x.rbi + "타점" : "");
  if (x.walkoff) t += " — 끝내기!";
  return t;
}
/* 아웃 · 주자 상황 '1사 1·3루' */
export function baseText(o, b) {
  var on = []; (b || []).forEach(function (r, i) { if (r) on.push(i + 1); });
  return (o || 0) + "사" + (on.length === 3 ? " 만루" : on.length ? " " + on.join("·") + "루" : "");
}
export function innText(i, h) { return i + "회" + (h === "T" ? "초" : "말"); }

/* ── 한 경기 요약(저장 · 시리즈 화면용) ──────────────────── */
var BAT_K = ["PA", "AB", "R", "H", "2B", "3B", "HR", "RBI", "BB", "HBP", "K", "SB", "CS", "GIDP", "SF"];
var PIT_K = ["outs", "bf", "h", "r", "er", "bb", "k", "hr", "pc"];
function pick(o, ks) { var r = {}; ks.forEach(function (k) { r[k] = o && o[k] || 0; }); return r; }
var r3 = function (x) { return Math.round((x || 0) * 1000) / 1000; };

/* res = 엔진 1경기 공개 결과(public_view). n = 시리즈 몇 차전 */
export function gameSummary(res, n) {
  var box = (res && res.box) || { bat: [[], []], pit: [[], []] };
  var sc = (res && res.score) || [0, 0];
  var mine = {}; (box.bat[0] || []).concat(box.pit[0] || []).forEach(function (x) { mine[x.name] = 1; });
  var sum = function (arr, k) { return (arr || []).reduce(function (a, x) { return a + (x[k] || 0); }, 0); };
  var worst = 0, lead = 0;
  (res.plays || []).forEach(function (x) { var s = x.s1 || x.score; if (s) { worst = Math.min(worst, s[0] - s[1]); lead = Math.max(lead, s[0] - s[1]); } });
  var hl = (res.highlights || []).slice().sort(function (a, b) { return Math.abs((b.wp1 || 0) - (b.wp0 || 0)) - Math.abs((a.wp1 || 0) - (a.wp0 || 0)); }).slice(0, 3)
    .map(function (h) { return { t: h.text, i: h.i, h: h.h, ev: h.ev, bat: h.bat, d: r3((h.wp1 || 0) - (h.wp0 || 0)) }; });
  var dsk = (res.decisive_skills || []).map(function (d) {
    return { side: d.side, who: d.who, skill: d.skill, kind: d.kind || "", why: d.why || "", i: d.i, h: d.h, bat: d.bat, ev: d.ev, evw: d.ev_without, gain: r3(d.gain) };
  });
  var wpa = (res.wpa || []).filter(function (x) { return mine[x.who]; }).map(function (x) { return { who: x.who, v: r3(x.wpa) }; });
  return {
    n: n || 0, seed: res.seed, sp: res.sp || [], score: [sc[0], sc[1]], r: gameR(res), innings: res.innings || 9, line: res.line || [[], []],
    hits: [sum(box.bat[0], "H"), sum(box.bat[1], "H")], hr: [sum(box.bat[0], "HR"), sum(box.bat[1], "HR")],
    dec: res.dec || {},
    bat: (box.bat[0] || []).map(function (b) { return Object.assign({ name: b.name, pos: b.pos }, pick(b, BAT_K)); }),
    pit: (box.pit[0] || []).map(function (p) { return Object.assign({ name: p.name, role: p.role }, pick(p, PIT_K)); }),
    hl: hl, dsk: dsk, wpa: wpa, worst: worst, lead: lead, vid: vidOf(res, (res.highlights || []).slice().sort(function (a, b) { return Math.abs((b.wp1 || 0) - (b.wp0 || 0)) - Math.abs((a.wp1 || 0) - (a.wp0 || 0)); })[0]),
    rare: (res.rare || []).filter(function (x) { return x.side === 0; }).map(function (x) { return x.kind; })
  };
}

/* ── 기록에서 다시 볼 명장면 하나 (12-09 사용자: "기록에서 지난 경기들 기록과 함께 경기당 명장면 하나씩 정도는 볼 수 있게") ──
   경기 전체(약 50KB)를 서버 기록에 둘 수는 없어서, 그 타석 한 줄 + 그래픽이 앞 타석들로 세는 합계만 남긴다
   (이닝별 점수 · 팀 안타 · 그 타자 오늘 타수 · 안타 · 그 투수 투구 수 · 뒤에 타석이 더 있나). 셈은 그래픽 play_plan.context 와 같다.
   다시 볼 때 vidGame 이 이 합계로 앞 타석을 만들어 '작은 경기'로 넘긴다 — 점수판 · 오늘 기록 · 투구 수가 원래 경기와 같게 나온다 */
var VID_KEYS = ["i", "h", "o0", "b0", "s0", "bat", "slot", "pit", "ev", "type", "pos", "ang", "dist", "dp", "sf", "rbi", "scored", "o1", "b1", "s1", "pc", "wp0", "wp1", "li", "walkoff"];
var isHit = function (ev) { return ev === "1B" || ev === "2B" || ev === "3B" || ev === "HR"; };
export function vidOf(res, h) {
  var P = (res && res.plays) || [], n = h && typeof h.n === "number" ? h.n : -1, p = P[n];
  if (!p || !p.bat) return null;
  var q = {}; VID_KEYS.forEach(function (k) { if (p[k] !== undefined) q[k] = p[k]; });   /* 빈칸(null)도 그대로 — 그래픽 대본이 원래와 글자까지 같게 */
  q.skills = (p.skills || []).map(function (s) { return { side: s.side, who: s.who, skill: s.skill, kind: s.kind, why: s.why || "" }; });
  var cf = (p.cf || []).filter(function (c) { return c && c.flip; });
  if (cf.length) q.cf = cf;
  /* 팀(공격 차례)마다 센다 — 그래픽 context 가 12-10 부터 같은 공격 차례만 센다(양 팀에 같은 이름 카드). 옛 셈(양쪽 합)도 맞게 합과 둘 다 남김 */
  var line = [[], []], hits = [0, 0], ab = 0, hh = 0, bh = [0, 0], abs = [0, 0], pas = [0, 0], pc = 0, pco = 0, off = p.h === "T" ? 0 : 1;
  for (var i = 0; i < n; i++) {
    var x = P[i]; if (!x || !("bat" in x)) continue;
    var s = x.h === "T" ? 0 : 1;
    if (x.bat === p.bat) { pas[s]++; if (x.ev !== "BB" && x.ev !== "HBP" && !x.sf) { ab++; abs[s]++; } if (isHit(x.ev)) { hh++; bh[s]++; } }
    if (x.pit === p.pit) { pc += x.pc || 0; if (s === off) pco += x.pc || 0; }
    if (isHit(x.ev)) hits[s]++;
    var r = (x.s1 ? x.s1[s] : 0) - (x.s0 ? x.s0[s] : 0);
    if (r > 0) line[s][x.i - 1] = (line[s][x.i - 1] || 0) + r;
  }
  var tail = P.slice(n + 1).some(function (x) { return x && ("bat" in x || x.ev === "sb" || x.ev === "cs"); });
  /* '결승' 앞말 — 그래픽은 뒤 타석 내내 앞서고 이겼는지를 본다(play_plan textPlan holds) → 그 답만 남긴다 */
  var sd = p.h === "T" ? 0 : 1, fin = (res && res.score) || p.s1 || [0, 0], hold = fin[sd] > fin[1 - sd];
  P.slice(n + 1).forEach(function (x) { if (x && x.s1 && !(x.s1[sd] > x.s1[1 - sd])) hold = false; });
  var dense = function (L) { var o = []; for (var k = 0; k < L.length; k++) o.push(L[k] || 0); return o; };
  return { n: n, p: q, pre: { line: [dense(line[0]), dense(line[1])], hits: hits, ab: ab, h: hh, bh: bh, abs: abs, pas: pas, pc: Math.round(pc), pco: Math.round(pco), tail: tail ? 1 : 0, hold: hold ? 1 : 0 } };
}
/* 기록의 명장면 → 그래픽에 넘길 작은 경기 { game, n } — 앞 타석은 합계로 만든 줄. 그래픽 context 가 세는 숫자(이닝별 점수 · 팀 안타 ·
   그 타자 오늘 타수 · 안타 · 그 투수 투구 수)가 원래와 같게. 점수 줄에 안타 · 타수를 얹어 줄 수를 원래 타석 수 아래로 두고,
   빈 줄({})로 앞을 채워 장면 순번을 원래와 같게 한다 — 그래픽 꾸밈(카메라 · 몸짓)이 rnd(씨앗, 순번)이라 원래 그림과 같다 */
export function vidGame(v, ros, seed, score) {
  if (!v || !v.p) return null;
  var p = v.p, pre = v.pre || {}, off = p.h === "T" ? 0 : 1, H = function (s) { return s ? "B" : "T"; }, rows = [], per = !!pre.abs;
  [0, 1].forEach(function (s) {
    var mine = [], ev = [], hs = (pre.hits || [])[s] || 0, k;
    ((pre.line || [])[s] || []).forEach(function (r, j) { if (r > 0) mine.push({ s: s, i: j + 1, r: r }); });
    var mb = pre.bh ? pre.bh[s] || 0 : s === off ? pre.h || 0 : 0;   /* 그 이름 타자의 안타 — 그 팀 쪽에 */
    for (k = 0; k < mb; k++) ev.push("bh"); for (k = 0; k < hs - mb; k++) ev.push("h");
    if (per) {   /* 12-10 합계 — 팀마다 타수 · 타석(볼넷 · 몸에 맞는 공 · 희생플라이 = 타수 아닌 타석) */
      for (k = 0; k < Math.max(0, (pre.abs[s] || 0) - mb); k++) ev.push("ab");
      for (k = 0; k < Math.max(0, ((pre.pas || [])[s] || 0) - (pre.abs[s] || 0)); k++) ev.push("pa");
    } else if (s === off) for (k = 0; k < Math.max(0, (pre.ab || 0) - (pre.h || 0)); k++) ev.push("ab");   /* e02a59f 옛 합계 */
    ev.forEach(function (e, j) { if (j < mine.length) mine[j].e = e; else mine.push({ s: s, i: 1, r: 0, e: e }); });
    rows = rows.concat(mine);
  });
  /* 투구 수 — 새 셈(같은 공격 차례 = 그 타석 팀)은 pco, 옛 셈(양쪽 합)은 pc. 나머지(pc − pco)는 다른 쪽 줄에 */
  var pcOn = function (s, val) { if (!(val > 0)) return; var pr = rows.filter(function (x) { return x.s === s && !x.pc; })[0]; if (pr) pr.pc = val; else rows.push({ s: s, i: 1, r: 0, pc: val }); };
  if (pre.pco !== undefined) { pcOn(off, pre.pco); pcOn(1 - off, (pre.pc || 0) - pre.pco); } else pcOn(off, pre.pc || 0);
  var out = rows.map(function (x) {
    var s1 = [0, 0]; s1[x.s] = x.r;
    var mineRow = x.e === "bh" || x.e === "ab" || x.e === "pa";
    var o = { i: x.i, h: H(x.s), bat: mineRow ? p.bat : "", pit: x.pc ? p.pit : "", ev: x.e === "bh" || x.e === "h" ? "1B" : x.e === "pa" ? "BB" : "GO", s0: [0, 0], s1: s1 };
    if (x.pc) o.pc = x.pc;
    return o;
  });
  while (typeof v.n === "number" && out.length < v.n) out.unshift({});
  var n = out.length; out.push(p);
  if (pre.tail) out.push({ i: p.i, h: p.h, bat: "", pit: "", ev: "GO", s0: [0, 0], s1: pre.hold && score ? score.slice() : [0, 0] });
  return { game: { seed: seed || "", score: score || [0, 0], teams: ros || null, plays: out }, n: n };
}
/* 기록용 선수 칸 — 엔진 teams 에서 그래픽이 쓰는 칸만(이름 · 사진 이름 · 구단 · 자리 · 타순 · 손), 투수는 남긴 장면에 나온 사람만, 스킬은 그 장면에 켜진 것만(글 포함) */
export function rosterOf(teams, vids) {
  if (!teams || !teams.length) return null;
  var usedP = {}, usedS = {};
  (vids || []).forEach(function (v) {
    if (!v || !v.p) return; usedP[v.p.pit] = 1;
    (v.p.skills || []).concat(v.p.cf || []).forEach(function (s) { usedS[s.side + "|" + s.who + "|" + s.skill] = 1; usedP[s.who] = 1; });   /* 스킬 주인(마운드에 없는 투수도) */
  });
  return teams.slice(0, 2).map(function (t, side) {
    t = t || {};
    var one = function (e, pit) {
      var o = { name: e.name, pname: e.pname, club: e.club };
      if (pit) o.role = e.role; else { o.pos = e.pos; o.slot = e.slot; }
      if (e.hand) o.hand = e.hand;
      var sk = (e.skills || []).filter(function (s) { return usedS[side + "|" + e.name + "|" + s.name]; }).map(function (s) { return { name: s.name, lv: s.lv, kind: s.kind, text: s.text }; });
      if (sk.length) o.skills = sk;
      return o;
    };
    return { club: t.club, bats: (t.bats || []).map(function (e) { return one(e, false); }), pitchers: (t.pitchers || []).filter(function (e) { return usedP[e.name]; }).map(function (e) { return one(e, true); }) };
  });
}
/* 오래된 기록의 🎬 묶음은 지운다(최근 RC.keepVid 번만) — 글 한 줄(hl)은 남김 */
function trimVid(s) {
  (s.series || []).forEach(function (x, i) { if (i >= RC.keepVid && x) { delete x.ros; (x.games || []).forEach(function (g) { if (g) delete g.vid; }); } });
  (s.ones || []).forEach(function (x, i) { if (i >= RC.keepVid && x) { delete x.ros; delete x.vid; } });
}
var hlOf = function (g) { var h = g && g.hl && g.hl[0]; return h ? { t: h.t, h: h.h, d: h.d } : null; };

/* ── 100경기 분석 — 어워드 · 약한 고리 · 진기록 (12-10 사용자: '자주 켜진 내 스킬'은 유용하지 않음 → 유용하고 재밌는 것) ──
   엔진 many 응답(타자 · 투수 합계 · 드문 기록)만으로. 규정: 타자 = 경기 수 × 2 타석 이상(라인업 9명은 약 4배), 선발 = 경기 수 ÷ 10 선발 이상,
   불펜 = 선발 없이 경기 수 × 0.2 이닝 이상. deck(엔진 입력 덱)은 자리(포지션) · 선발 번호 표시에만 */
export function manyAwards(r, deck) {
  r = r || {}; var n = r.n || 100;
  var bats = Object.keys(r.batters || {}).map(function (k) { return Object.assign({ name: k }, r.batters[k]); });
  var pits = Object.keys(r.pitchers || {}).map(function (k) { return Object.assign({ name: k }, r.pitchers[k]); });
  var posOf = {}; ((deck && deck.batters) || []).forEach(function (b) { posOf[b.name] = b.pos || b.slot || ""; });
  var spOf = {}; ((deck && deck.sp) || []).forEach(function (p) { spOf[p.name] = p.slot || ""; });
  var reg = bats.filter(function (b) { return (b.PA || 0) >= 2 * n; });
  var top = function (arr, f, g) { return arr.slice().sort(function (a, b) { return (f(b) - f(a)) || (g ? g(b) - g(a) : 0); })[0] || null; };
  var ops = function (b) { return b.OPS || 0; };
  var sum = function (arr, k) { return arr.reduce(function (a, x) { return a + (x[k] || 0); }, 0); };
  var tPA = sum(bats, "PA"), tAB = sum(bats, "AB"), tH = sum(bats, "H");
  var teamOps = tPA && tAB ? (tH + sum(bats, "BB") + sum(bats, "HBP")) / tPA + (tH + sum(bats, "2B") + 2 * sum(bats, "3B") + 3 * sum(bats, "HR")) / tAB : null;
  var era = function (arr) { var o = sum(arr, "outs"); return o ? sum(arr, "er") * 27 / o : null; };
  var sps = pits.filter(function (p) { return (p.GS || 0) >= Math.max(1, Math.round(n / 10)); });
  var rps = pits.filter(function (p) { return !(p.GS > 0) && (p.outs || 0) >= Math.max(9, Math.round(n * 0.6)); });
  var pen = pits.filter(function (p) { return !(p.GS > 0); });
  var aw = [];
  var mvp = top(reg, ops, function (b) { return b.PA || 0; }); if (mvp) aw.push({ k: "mvp", icon: "👑", t: "MVP", who: mvp.name, v: "OPS " + mvp.OPS.toFixed(3).replace(/^0/, ""), sub: (mvp.HR || 0) + "홈런 · " + (mvp.RBI || 0) + "타점" });
  var hr = top(bats, function (b) { return b.HR || 0; }, ops); if (hr && hr.HR) aw.push({ k: "hr", icon: "💣", t: "홈런왕", who: hr.name, v: hr.HR + "홈런", sub: "OPS " + hr.OPS.toFixed(3).replace(/^0/, "") });
  var avg = top(reg, function (b) { return b.AVG || 0; }, ops); if (avg) aw.push({ k: "avg", icon: "🎯", t: "타격왕", who: avg.name, v: "타율 " + avg.AVG.toFixed(3).replace(/^0/, ""), sub: (avg.H || 0) + "안타" });
  var rbi = top(bats, function (b) { return b.RBI || 0; }, ops); if (rbi && rbi.RBI) aw.push({ k: "rbi", icon: "🏹", t: "타점왕", who: rbi.name, v: rbi.RBI + "타점", sub: (rbi.HR || 0) + "홈런" });
  var sb = top(bats, function (b) { return b.SB || 0; }, ops); if (sb && sb.SB) aw.push({ k: "sb", icon: "💨", t: "도루왕", who: sb.name, v: sb.SB + "도루", sub: "" });
  var kk = top(pits, function (p) { return p.k || 0; }, function (p) { return p.outs || 0; }); if (kk && kk.k) aw.push({ k: "k", icon: "🔥", t: "탈삼진왕", who: kk.name, v: kk.k + "삼진", sub: ipTxt(kk.outs) + "이닝" });
  var ace = sps.slice().sort(function (a, b) { return (a.ERA - b.ERA) || (b.outs - a.outs); })[0]; if (ace) aw.push({ k: "ace", icon: "🛡️", t: "에이스", who: ace.name, v: "평균자책 " + ace.ERA.toFixed(2), sub: (ace.GS || 0) + "선발 · " + ipTxt(ace.outs) + "이닝" });
  var cl = rps.slice().sort(function (a, b) { return (a.ERA - b.ERA) || (b.outs - a.outs); })[0]; if (cl) aw.push({ k: "pen", icon: "🔒", t: "불펜 MVP", who: cl.name, v: "평균자책 " + cl.ERA.toFixed(2), sub: (cl.G || 0) + "경기 · " + ipTxt(cl.outs) + "이닝" });
  /* 한 선수가 여러 상이면 한 칸으로 — 'n관왕' */
  var byWho = {}, merged = [];
  aw.forEach(function (x) { var m = byWho[x.who]; if (m) { m.ts.push(x.t); m.vs.push(x.v); } else { m = byWho[x.who] = { k: x.k, icon: x.icon, who: x.who, ts: [x.t], vs: [x.v], sub: x.sub }; merged.push(m); } });
  aw = merged.map(function (m) { return { k: m.k, icon: m.icon, who: m.who, t: m.ts.length > 1 ? m.ts.length + "관왕 · " + m.ts.join(" · ") : m.ts[0], v: m.vs.join(" · "), sub: m.ts.length > 1 ? "" : m.sub, multi: m.ts.length }; });
  /* 약한 고리 — 규정 타자 OPS 꼴찌 · 선발 평균자책 꼴찌 · 불펜 전체(가장 많이 맞은 투수) */
  var weak = [];
  var wb = reg.slice().sort(function (a, b) { return ops(a) - ops(b); })[0];
  if (wb && teamOps !== null && reg.length >= 3) weak.push({ k: "bat", t: "타선", who: wb.name, pos: posOf[wb.name] || "", v: "OPS " + wb.OPS.toFixed(3).replace(/^0/, ""), ref: "팀 " + teamOps.toFixed(3).replace(/^0/, ""), gap: ops(wb) - teamOps });
  var spEra = era(sps), ws = sps.slice().sort(function (a, b) { return (b.ERA - a.ERA) || (a.outs - b.outs); })[0];
  if (ws && spEra !== null && sps.length >= 2) weak.push({ k: "sp", t: "선발", who: ws.name, pos: spOf[ws.name] || "", v: "평균자책 " + ws.ERA.toFixed(2), ref: "선발 평균 " + spEra.toFixed(2), gap: spEra - ws.ERA });
  var penEra = era(pen), wr = rps.slice().sort(function (a, b) { return (b.ERA - a.ERA) || (a.outs - b.outs); })[0];
  if (penEra !== null && pen.length) weak.push({ k: "pen", t: "불펜", who: wr ? wr.name : "", pos: "", v: "불펜 평균자책 " + penEra.toFixed(2), ref: spEra !== null ? "선발 " + spEra.toFixed(2) : "", gap: spEra !== null ? spEra - penEra : 0, worst: wr ? "가장 많이 맞은 " + wr.ERA.toFixed(2) : "" });
  /* 진기록 — 종류마다 몇 번 · 누가 */
  var rare = {}, order = [];
  (r.rare || []).forEach(function (x) {
    var k = x.kind || "기록"; if (!rare[k]) { rare[k] = { kind: k, n: 0, who: {} }; order.push(k); }
    rare[k].n++; (x.who || []).forEach(function (w) { rare[k].who[w] = (rare[k].who[w] || 0) + 1; });
  });
  return { n: n, awards: aw, weak: weak, teamOps: teamOps, spEra: spEra, rare: order.map(function (k) { var o = rare[k]; return { kind: k, n: o.n, who: Object.keys(o.who).sort(function (a, b) { return o.who[b] - o.who[a]; }).map(function (w) { return [w, o.who[w]]; }) }; }) };
}
var ipTxt = function (outs) { outs = outs || 0; return Math.floor(outs / 3) + (outs % 3 ? "." + (outs % 3) : ""); };

/* 시리즈 MVP — 내 선수 WPA(승리 확률을 얼마나 올렸나) 합이 가장 큰 선수. 같은 시리즈 타격 · 투구 한 줄도 */
export function seriesMvp(games) {
  var t = {};
  (games || []).forEach(function (g) {
    (g.wpa || []).forEach(function (x) { var o = t[x.who] || (t[x.who] = { who: x.who, v: 0 }); o.v += x.v; });
  });
  var best = Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b.v - a.v; })[0];
  if (!best) return null;
  var b = { AB: 0, H: 0, HR: 0, RBI: 0, BB: 0 }, p = { outs: 0, er: 0, k: 0, apps: 0 }, isBat = false, isPit = false;
  (games || []).forEach(function (g) {
    (g.bat || []).forEach(function (x) { if (x.name === best.who) { isBat = true; ["AB", "H", "HR", "RBI", "BB"].forEach(function (k) { b[k] += x[k] || 0; }); } });
    (g.pit || []).forEach(function (x) { if (x.name === best.who) { isPit = true; p.outs += x.outs || 0; p.er += x.er || 0; p.k += x.k || 0; p.apps++; } });
  });
  var line = isBat ? b.AB + "타수 " + b.H + "안타" + (b.HR ? " " + b.HR + "홈런" : "") + (b.RBI ? " " + b.RBI + "타점" : "") + (b.BB ? " " + b.BB + "볼넷" : "")
    : isPit ? ipText(p.outs) + "이닝 " + p.er + "자책 " + p.k + "삼진" + (p.apps > 1 ? " (" + p.apps + "경기)" : "") : "";
  return { who: best.who, wpa: r3(best.v), line: line, bat: isBat };
}
/* 스킬 값어치 배율 — 사이트 스킬 점수(그 레벨) ÷ 20, 0.3 ~ 1.5 (점수 표 중간값 약 15 · 상위 10% 약 25). 점수를 모르면 1 */
export function skillWorth(v) { return typeof v === "number" && isFinite(v) && v > 0 ? Math.max(0.3, Math.min(1.5, v / 20)) : 1; }
/* 승부를 바꾼 스킬 — 이긴 판의 내 스킬 먼저, 없으면 진 판의 상대 스킬.
   그 안에서 고르는 잣대(12-09 사용자: "가치가 낮은 스킬이 뜨면 이상" · "늘 항상 좋은 스킬은 안 뜬다"):
   승리 확률을 바꾼 몫(gain) × 스킬 값어치(skillWorth(valOf(d))) 가 가장 큰 것. valOf 가 없으면 gain 만(예전과 같은 답) */
export function seriesTurn(games, valOf) {
  var gs = games || [], best = null;
  var take = function (g, d, opp) {
    var v = null; try { v = valOf ? valOf(d) : null; } catch (e) { v = null; }
    var w = (d.gain || 0) * skillWorth(v);
    if (!best || w > best.w) best = { w: w, g: g, d: d, opp: opp };
  };
  gs.forEach(function (g) { if (g.r === "W") (g.dsk || []).forEach(function (d) { if (d.side === 0) take(g, d, false); }); });
  if (!best) gs.forEach(function (g) { if (g.r === "L") (g.dsk || []).forEach(function (d) { if (d.side === 1) take(g, d, true); }); });
  if (!best) return null;
  return Object.assign({ n: best.g.n, score: best.g.score, r: best.g.r }, best.opp ? { opp: true } : {}, best.d);
}
/* 선발 로테이션 — 판마다 내 선발(그 판의 첫 투수) 한 줄 */
export function spRotation(games) {
  return (games || []).map(function (g) {
    var p = (g.pit || [])[0] || {}, dc = g.dec || {};
    return { n: g.n, name: p.name || "", outs: p.outs || 0, h: p.h || 0, er: p.er || 0, bb: p.bb || 0, k: p.k || 0, hr: p.hr || 0,
      r: g.r, dec: dc.W === p.name ? "승" : dc.L === p.name ? "패" : "", qs: (p.outs || 0) >= 18 && (p.er || 0) <= 3 };
  });
}
/* 시리즈 명장면 — 다섯 판의 큰 장면 중 승리 확률을 가장 크게 움직인 k 개(내 쪽 + 는 초록, − 는 빨강) */
export function seriesTop(games, k) {
  var all = [];
  (games || []).forEach(function (g) { (g.hl || []).forEach(function (h) { all.push(Object.assign({ n: g.n }, h)); }); });
  return all.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); }).slice(0, k || 3);
}

/* ── 기록 계산 ──────────────────────────────────────── */
export function ipText(outs) { var o = outs || 0; return Math.floor(o / 3) + (o % 3 ? "." + (o % 3) : ""); }
export function batCalc(x) {
  var pa = x.PA || 0, ab = x.AB || 0, h = x.H || 0, bb = x.BB || 0, hbp = x.HBP || 0, sf = x.SF || 0, k = x.K || 0, hr = x.HR || 0;
  var tb = h + (x["2B"] || 0) + 2 * (x["3B"] || 0) + 3 * hr;
  var avg = ab ? h / ab : null, den = ab + bb + hbp + sf, obp = den ? (h + bb + hbp) / den : null, slg = ab ? tb / ab : null;
  var bip = ab - k - hr + sf;
  return {
    avg: avg, obp: obp, slg: slg, ops: obp !== null && slg !== null ? obp + slg : null, iso: avg !== null ? slg - avg : null,
    bbp: pa ? bb / pa : null, kp: pa ? k / pa : null, babip: bip > 0 ? (h - hr) / bip : null,
    opsP: obp !== null && slg !== null ? Math.round(100 * (obp / RC_LG.obp + slg / RC_LG.slg - 1)) : null
  };
}
export function pitCalc(x) {
  var o = x.outs || 0, ip = o / 3;
  return {
    ip: ip, era: o ? (x.er || 0) * 27 / o : null, whip: o ? ((x.h || 0) + (x.bb || 0)) * 3 / o : null,
    k9: o ? (x.k || 0) * 27 / o : null, bb9: o ? (x.bb || 0) * 27 / o : null, hr9: o ? (x.hr || 0) * 27 / o : null,
    fip: o ? (13 * (x.hr || 0) + 3 * (x.bb || 0) - 2 * (x.k || 0)) / ip + RC_LG.fipC : null
  };
}
/* 득실로 본 기대 승률(피타고리안, 지수 1.83) */
export function pythag(rf, ra) { if (!(rf + ra > 0)) return null; var a = Math.pow(rf, 1.83), b = Math.pow(ra, 1.83); return a / (a + b); }

/* ── 상태 ─────────────────────────────────────────── */
function emptyRec() {
  return { g: 0, w: 0, l: 0, d: 0, rf: 0, ra: 0, bat: {}, pit: {}, byTeam: {},
    sho: 0, ten: 0, hr3: 0, comeback: 0, extraW: 0, oneRunW: 0, rare: 0, cgW: 0, bigWpa: 0, maxRuns: 0, bestWin: 0,
    best: {}, streak: { cur: 0, best: 0 } };
}
export function rcEmpty(season) {
  return { v: RC.v, season: season || 0, dojo: {}, rec: emptyRec(), series: [], ones: [], runIds: [], ach: {}, days: [], flips: 0,
    practice: { one: 0, many: 0 }, pred: { n: 0, hit: 0, streak: 0, best: 0 }, past: {} };
}
/* 저장본 → 지금 판 모양(빠진 칸 채우기). 시즌이 다르면 도장 진행을 past 로 옮기고 새로 */
export function rcNormalize(st, season) {
  var s = Object.assign(rcEmpty(season), st && typeof st === "object" ? JSON.parse(JSON.stringify(st)) : {});
  s.rec = Object.assign(emptyRec(), s.rec || {});
  if (!s.rec.best || typeof s.rec.best !== "object") s.rec.best = {};
  if (!s.rec.streak || typeof s.rec.streak !== "object") s.rec.streak = { cur: 0, best: 0 };
  ["dojo", "ach", "past"].forEach(function (k) { if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k])) s[k] = {}; });
  ["series", "ones", "runIds", "days"].forEach(function (k) { if (!Array.isArray(s[k])) s[k] = []; });
  if (!s.practice || typeof s.practice !== "object") s.practice = { one: 0, many: 0 };
  if (!s.pred || typeof s.pred !== "object") s.pred = { n: 0, hit: 0, streak: 0, best: 0 };
  if (season && s.season && s.season !== season) {
    var cleared = DOJO_KEYS.filter(function (k) { return s.dojo[k] && s.dojo[k].cleared; });
    if (Object.keys(s.dojo).length) s.past[s.season] = { cleared: cleared, dojo: s.dojo };
    s.dojo = {};
  }
  if (season) s.season = season;
  return s;
}

/* 도장 상태 — ok(격파) · now(지금 열린 첫 도장) · lock(앞 도장을 아직 못 깸) */
export function dojoStatus(st, key) {
  var i = DOJO_KEYS.indexOf(key);
  if (st.dojo[key] && st.dojo[key].cleared) return "ok";
  for (var j = 0; j < i; j++) if (!(st.dojo[DOJO_KEYS[j]] && st.dojo[DOJO_KEYS[j]].cleared)) return "lock";
  return "now";
}
export function clearedCount(st) { return DOJO_KEYS.filter(function (k) { return st.dojo[k] && st.dojo[k].cleared; }).length; }
/* 오늘 남은 도전 */
export function triesLeft(st, key, now) {
  var t = st.dojo[key] && st.dojo[key].tries;
  var used = t && t.day === rcDay(now) ? t.n : 0;
  return Math.max(0, RC.triesPerDay - used);
}
/* 연속으로 들른 날(오늘 또는 어제까지 이어진 것) */
export function dayStreak(days, now) {
  if (!days || !days.length) return 0;
  var set = {}; days.forEach(function (d) { set[dayNum(d)] = 1; });
  var t = dayNum(rcDay(now)), s = 0;
  if (!set[t]) t -= 1;
  while (set[t]) { s++; t--; }
  return s;
}

/* in100 덱인가 — 엔진 덱 id 가 's시즌_순번'(s243_001) */
export function isIn100(id) { return /^s\d+_\d+$/.test(String(id || "")); }
/* 강한 상대 = 100등 · 10등 · 1위 도장(가상 덱 v243_100 · v243_10 · v243_1) · 연습의 in100 덱.
   희귀 · 전설 업적(타선 폭발 · 홈런 쇼 · 진기록)은 이때만 센다 — 약한 도장 상대로는 너무 쉽게 나온다(12-05 시험: 첫 시리즈에서 셋 다 풀림) */
export function isStrongOpp(id) { return isIn100(id) || /^v\d+_(100|10|1)$/.test(String(id || "")); }

/* 명예의 전당 한 칸 고치기 — 더 크면 바꾼다 */
function bestPut(rec, key, v, who, meta) {
  var b = rec.best[key];
  if (v > 0 && (!b || v > b.v)) rec.best[key] = { v: v, who: who || "", at: meta.at || "", opp: meta.opp || "" };
}
/* meta = { at, opp(상대 이름) } */
function addGame(rec, g, oppTeam, strong, meta) {
  meta = meta || {};
  rec.g++;
  if (g.r === "W") rec.w++; else if (g.r === "L") rec.l++; else rec.d++;
  rec.rf += g.score[0]; rec.ra += g.score[1];
  var bt = rec.byTeam[oppTeam || "?"] || (rec.byTeam[oppTeam || "?"] = { w: 0, l: 0, d: 0 });
  bt[g.r === "W" ? "w" : g.r === "L" ? "l" : "d"]++;
  var wpaOf = {}; (g.wpa || []).forEach(function (x) { wpaOf[x.who] = x.v; });
  (g.bat || []).forEach(function (b) {
    var x = rec.bat[b.name] || (rec.bat[b.name] = { G: 0, pos: b.pos, WPA: 0 });
    x.G++; x.pos = b.pos || x.pos; x.WPA = r3((x.WPA || 0) + (wpaOf[b.name] || 0));
    BAT_K.forEach(function (k) { x[k] = (x[k] || 0) + (b[k] || 0); });
    bestPut(rec, "hr", b.HR || 0, b.name, meta);
    bestPut(rec, "hit", b.H || 0, b.name, meta);
  });
  (g.pit || []).forEach(function (p, i) {
    var x = rec.pit[p.name] || (rec.pit[p.name] = { G: 0, GS: 0, W: 0, L: 0, S: 0, HLD: 0, WPA: 0 });
    x.G++; if (i === 0) x.GS++;
    x.role = p.role || x.role; x.WPA = r3((x.WPA || 0) + (wpaOf[p.name] || 0));
    PIT_K.forEach(function (k) { x[k] = (x[k] || 0) + (p[k] || 0); });
    var dc = g.dec || {};
    if (dc.W === p.name) x.W++;
    if (dc.L === p.name) x.L++;
    if (dc.S === p.name) x.S++;
    if ((dc.H || []).indexOf(p.name) >= 0) x.HLD++;
    bestPut(rec, "k", p.k || 0, p.name, meta);
  });
  var top = (g.wpa || []).slice().sort(function (a, b) { return b.v - a.v; })[0];
  if (top) { bestPut(rec, "wpa", r3(top.v), top.who, meta); if (top.v >= 0.5) rec.bigWpa++; }
  bestPut(rec, "runs", g.score[0], "", meta);
  if (g.r === "W") {
    if (g.score[1] === 0) rec.sho++;
    if (g.innings > 9) rec.extraW++;
    if (g.score[0] - g.score[1] === 1) rec.oneRunW++;
    if (g.worst <= -4) rec.comeback++;
    var p0 = (g.pit || [])[0];
    if (p0 && (g.pit || []).length === 1 && p0.outs >= 27) rec.cgW++;
    rec.bestWin = Math.max(rec.bestWin, g.score[0] - g.score[1]);
    bestPut(rec, "margin", g.score[0] - g.score[1], "", meta);
    rec.streak.cur++; rec.streak.best = Math.max(rec.streak.best, rec.streak.cur);
  } else if (g.r === "L") rec.streak.cur = 0;            /* 무승부는 연승을 끊지도 잇지도 않는다 */
  if (strong && g.score[0] >= 10) rec.ten++;
  if (strong && (g.hr && g.hr[0]) >= 3) rec.hr3++;
  rec.maxRuns = Math.max(rec.maxRuns, g.score[0]);
  if (strong) rec.rare += (g.rare || []).filter(function (k) { return /사이클링|노히트|퍼펙트|한 경기 [3-9]홈런/.test(k); }).length;
}

/* 이 경기에서 '거의 늘' 켜진 상황 · 상대 스킬 — 그 선수가 타자 · 투수로 나선 타석의 90% 이상(4타석 이상)에서 켜졌으면.
   엔진이 '늘 참' 조건(우타석 · 몇 번째 타석 · 모든 주자 상황)을 상황으로 적는 문제(엔진 방에 전한 ⑥)가 고쳐지기 전까지
   화면에서만 거른다 — 타석마다 칩을 띄우지 않고 '선수 · 스킬' 탭에서 보인다. 엔진 '90% 넘게 켜지면 상시' 규칙과 같은 기준.
   '이 스킬이 승부를 바꿨다'(같은 씨앗으로 다시 판정)는 거르지 않는다. 돌려주는 것 { '쪽|선수|스킬': 1 } */
export function alwaysOf(res) {
  var own = {}, fire = {}, out = {};
  ((res && res.plays) || []).forEach(function (x) {
    if (!x.bat) return;
    own[x.bat] = (own[x.bat] || 0) + 1; if (x.pit) own[x.pit] = (own[x.pit] || 0) + 1;
    var seen = {};
    (x.skills || []).forEach(function (s) {
      if (s.kind !== "상황" && s.kind !== "상대") return;
      var k = s.side + "|" + s.who + "|" + s.skill;
      if (!seen[k]) { seen[k] = 1; fire[k] = (fire[k] || 0) + 1; }
    });
  });
  Object.keys(fire).forEach(function (k) { var m = own[k.split("|")[1]] || 0; if (m >= 4 && fire[k] >= 0.9 * m) out[k] = 1; });
  return out;
}

/* 기록 하나 반영 → { state, fresh: 새로 단 업적 id 들 }. run:
   { id, at(ISO), kind: 'dojo' | 'one' | 'many' | 'pred', season, dojo(열쇠), opp(덱 id), oppTeam, oppLabel, snap, games: [gameSummary…],
     pred(예측 승수) · actual(실제 승수) — kind 'pred' } */
export function applyRun(state, run) {
  var s = rcNormalize(state, state && state.season);
  if (!run || !run.id || s.runIds.indexOf(run.id) >= 0) return { state: s, fresh: [] };
  s.runIds.push(run.id); if (s.runIds.length > RC.keepRuns) s.runIds = s.runIds.slice(-RC.keepRuns);
  var day = rcDay(run.at);
  if (run.kind !== "pred" && s.days.indexOf(day) < 0) { s.days.push(day); s.days.sort(); if (s.days.length > RC.keepDays) s.days = s.days.slice(-RC.keepDays); }
  var games = run.games || [];
  if (run.kind === "dojo") {
    var dj = s.dojo[run.dojo] || (s.dojo[run.dojo] = { runs: 0, wins: 0 });
    dj.tries = dj.tries && dj.tries.day === day ? { day: day, n: dj.tries.n + 1 } : { day: day, n: 1 };
    dj.runs++;
    var ss = seriesState(games), fl = seriesFlags(games);
    if (ss.won) {
      dj.wins++;
      if (!dj.cleared) { dj.cleared = run.at; dj.clearTry = dj.runs; dj.clearSnap = run.snap || ""; dj.clearScore = [ss.w, ss.l]; }
      if (fl.perfect) dj.perfect = true;
      if (fl.unbeaten) dj.unbeaten = true;
      if (fl.reverse) dj.reverse = true;
    }
    if (!dj.best || ss.w - ss.l > dj.best[0] - dj.best[1]) dj.best = [ss.w, ss.l];
    var mvp = seriesMvp(games);
    s.series.unshift({ id: run.id, at: run.at, dojo: run.dojo, opp: run.opp, team: run.oppTeam || "", seq: ss.seq, w: ss.w, l: ss.l, won: ss.won,
      perfect: fl.perfect, unbeaten: fl.unbeaten, reverse: fl.reverse, mvp: mvp ? mvp.who : "", snap: run.snap || "",
      games: games.map(function (g) { var o = { r: g.r, sc: g.score, inn: g.innings, seed: g.seed }, h = hlOf(g); if (h) o.hl = h; if (g.vid) o.vid = g.vid; return o; }) });
    if (run.ros) s.series[0].ros = run.ros;
    if (s.series.length > RC.keepSeries) s.series = s.series.slice(0, RC.keepSeries);
  }
  if (run.kind === "one") {
    s.practice.one++;
    var g1 = games[0];
    if (g1) {   /* 기록 › 최근 경기(12-09) — 연습 1경기도 경기마다 명장면 하나 */
      var o1 = { id: run.id, at: run.at, opp: run.opp, team: run.oppTeam || "", label: run.oppLabel || "", r: g1.r, sc: g1.score, inn: g1.innings, seed: g1.seed }, h1 = hlOf(g1);
      if (h1) o1.hl = h1; if (g1.vid) o1.vid = g1.vid; if (run.ros) o1.ros = run.ros;
      s.ones.unshift(o1);
      if (s.ones.length > RC.keepOnes) s.ones = s.ones.slice(0, RC.keepOnes);
    }
  }
  trimVid(s);
  if (run.kind === "many") s.practice.many++;
  if (run.kind === "pred") {
    var hit = run.pred === run.actual;
    s.pred.n++; if (hit) { s.pred.hit++; s.pred.streak++; s.pred.best = Math.max(s.pred.best, s.pred.streak); } else s.pred.streak = 0;
    var ser = s.series.filter(function (x) { return x.id === run.series; })[0];
    if (ser) { ser.pred = run.pred; ser.predHit = hit; }
  }
  if (run.kind === "dojo" || run.kind === "one") {
    var meta = { at: run.at, opp: run.oppLabel || run.oppTeam || "" };
    games.forEach(function (g) {
      addGame(s.rec, g, run.oppTeam, isStrongOpp(run.opp), meta);
      s.flips += (g.dsk || []).filter(function (d) { return d.side === 0; }).length;
    });
  }
  var fresh = achCheck(s, run.at);
  return { state: s, fresh: fresh };
}

/* ── 업적 25 ───────────────────────────────────────── */
/* [id, 아이콘, 이름, 설명, 희귀도, 진행(state) → [지금, 목표]] */
var dj = function (k) { return function (s) { return [s.dojo[k] && s.dojo[k].cleared ? 1 : 0, 1]; }; };
var anyDojo = function (f) { return function (s) { return [DOJO_KEYS.some(function (k) { return s.dojo[k] && f(s.dojo[k], k); }) || pastAny(s, f) ? 1 : 0, 1]; }; };
function pastAny(s, f) { return Object.keys(s.past || {}).some(function (se) { var d = (s.past[se] || {}).dojo || {}; return DOJO_KEYS.some(function (k) { return d[k] && f(d[k], k); }); }); }
var cnt = function (get, goal) { return function (s) { return [Math.min(goal, get(s)), goal]; }; };
export var ACH_GROUP = [["도장", 0, 6], ["시리즈", 6, 11], ["경기", 11, 20], ["꾸준함 · 기록", 20, 25]];
export var ACH = [
  /* 도장 */
  ["d1000", "🥋", "첫 도장 격파", "1000등 도장을 깼다", "일반", dj("1000")],
  ["d500", "🏯", "오백 고지", "500등 도장을 깼다", "일반", dj("500")],
  ["d300", "⛩️", "삼백 고지", "300등 도장을 깼다", "일반", dj("300")],
  ["d100", "💯", "백 명 위에 서다", "100등 도장을 깼다", "희귀", dj("100")],
  ["d10", "🔟", "탑텐 사냥꾼", "10등 도장을 깼다", "희귀", dj("10")],
  ["d1", "👑", "왕좌를 무너뜨리다", "1위 도장을 깼다", "전설", dj("1")],
  /* 시리즈 */
  ["unbeaten", "🛡️", "무패 격파", "한 판도 지지 않고 도장을 깼다", "일반", anyDojo(function (d) { return d.unbeaten; })],
  ["perfect", "🧹", "5전 전승", "다섯 판을 모두 이겼다", "희귀", anyDojo(function (d) { return d.perfect; })],
  ["reverse", "🔄", "역스윕", "두 판을 먼저 지고 내리 세 판을 이겨 깼다", "희귀", anyDojo(function (d) { return d.reverse; })],
  ["oneshot", "⚡", "단칼에", "100등 · 10등 · 1위 도장 중 하나를 첫 도전에 깼다", "희귀", anyDojo(function (d, k) { return d.clearTry === 1 && (k === "100" || k === "10" || k === "1"); })],
  ["oracle", "🔮", "예언자", "시리즈 승수 예측을 3번 맞혔다", "희귀", cnt(function (s) { return (s.pred || {}).hit || 0; }, 3)],
  /* 경기 */
  ["shutout", "🧱", "완봉승", "상대를 0점으로 막고 이겼다", "일반", cnt(function (s) { return s.rec.sho; }, 1)],
  ["cg", "💪", "완투승", "선발 한 명이 9이닝을 다 던지고 이겼다", "희귀", cnt(function (s) { return s.rec.cgW || 0; }, 1)],
  ["ten", "💥", "타선 폭발", "100등 이상 도장 · in100 덱 상대로 한 경기 10점 이상", "희귀", cnt(function (s) { return s.rec.ten; }, 1)],
  ["hr3", "🎆", "홈런 쇼", "100등 이상 도장 · in100 덱 상대로 한 경기 팀 홈런 3개 이상", "희귀", cnt(function (s) { return s.rec.hr3; }, 1)],
  ["comeback", "🌪️", "대역전", "4점 이상 뒤진 경기를 뒤집어 이겼다", "희귀", cnt(function (s) { return s.rec.comeback; }, 1)],
  ["extra", "⏱️", "연장 승부사", "연장전에서 이겼다", "일반", cnt(function (s) { return s.rec.extraW; }, 1)],
  ["clutch", "🦸", "클러치 히어로", "한 선수가 한 경기 WPA +0.50 이상(혼자 반 경기를 이김)", "희귀", cnt(function (s) { return s.rec.bigWpa || 0; }, 1)],
  ["rare", "🦄", "진기록", "100등 이상 도장 · in100 덱 상대로 사이클링 히트 · 노히트 · 한 경기 3홈런(한 선수) 중 하나", "전설", cnt(function (s) { return s.rec.rare; }, 1)],
  ["onerun10", "🎯", "한 점의 미학", "1점 차로 10번 이겼다", "희귀", cnt(function (s) { return s.rec.oneRunW; }, 10)],
  /* 꾸준함 · 기록 */
  ["g10", "⚾", "첫걸음", "경기 10번(도장 · 연습 1경기)", "일반", cnt(function (s) { return s.rec.g; }, 10)],
  ["g100", "📚", "백 경기", "경기 100번", "희귀", cnt(function (s) { return s.rec.g; }, 100)],
  ["streak7", "📈", "7연승", "경기 7연승(무승부는 끊지 않음)", "희귀", cnt(function (s) { return (s.rec.streak || {}).best || 0; }, 7)],
  ["days3", "📅", "개근", "3일 연속으로 도전했다", "일반", function (s) { return [Math.min(3, maxStreak(s.days)), 3]; }],
  ["flip10", "🔥", "스킬의 힘", "'이 스킬이 승부를 바꿨다'가 내 스킬로 10번", "희귀", cnt(function (s) { return s.flips; }, 10)]
];
export var ACH_BY = {}; ACH.forEach(function (a) { ACH_BY[a[0]] = a; });
export var RARE_COLOR = { "일반": "#9fb3c8", "희귀": "#7cc7ff", "전설": "#ffb84d" };
function maxStreak(days) {
  var ns = (days || []).map(dayNum).sort(function (a, b) { return a - b; }), best = 0, cur = 0;
  for (var i = 0; i < ns.length; i++) { cur = i && ns[i] === ns[i - 1] + 1 ? cur + 1 : 1; best = Math.max(best, cur); }
  return best;
}
export function achProgress(s, a) { return a[5](s); }
/* 새로 단 업적 — s.ach 에 날짜를 적고 id 목록을 돌려준다 */
export function achCheck(s, at) {
  var fresh = [];
  ACH.forEach(function (a) {
    if (s.ach[a[0]]) return;
    var p = a[5](s);
    if (p[0] >= p[1]) { s.ach[a[0]] = at || new Date().toISOString(); fresh.push(a[0]); }
  });
  return fresh;
}

/* ── 덱 비교 · 안내 문장 ─────────────────────────────── */
/* 다음 목표 — 지금 열린 도장(now) 하나 */
export function nextDojo(st) { for (var i = 0; i < DOJO_KEYS.length; i++) if (dojoStatus(st, DOJO_KEYS[i]) === "now") return DOJO_KEYS[i]; return null; }
/* 승률 한 줄 해설 */
export function oddsWord(wr) {
  if (typeof wr !== "number" || isNaN(wr)) return "";
  if (wr >= 0.7) return "한 수 위 — 놓치면 아까운 상대";
  if (wr >= 0.55) return "이길 만한 상대";
  if (wr >= 0.45) return "팽팽한 승부";
  if (wr >= 0.3) return "어려운 상대 — 운이 필요해요";
  return "한참 위 — 도전 자체가 업적";
}
export function pct(x, d) { return x === null || x === undefined || isNaN(x) ? "—" : (x * 100).toFixed(d || 0) + "%"; }
export function f3(x) { return x === null || x === undefined || isNaN(x) ? "—" : (x < 1 && x >= 0 ? x.toFixed(3).replace(/^0/, "") : x.toFixed(3)); }
export function f2(x) { return x === null || x === undefined || isNaN(x) ? "—" : x.toFixed(2); }
