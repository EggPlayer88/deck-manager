/* 💡 전구갈이 추천 — 계산 (2026-12-01 사용자 요청)
   스킬 마블의 '메이저 스킬 변경': 카드가 가진 메이저 스킬 하나를 골라 다른 메이저 스킬로 랜덤 교환한다.
   바꾼 뒤에는 되돌릴 수 없으므로(공지 "스킬 선택 기회는 주어지지 않습니다") 고점이 아니라
   나올 수 있는 모든 스킬의 TOTAL 변화 평균(= 기댓값)으로 1 ~ 3순위를 정한다.

   TOTAL 변화에 들어가는 것 (사용자 12-01: "타순 가중치 · 투수 역할 가중치 · 해당 자리 포특까지 고려해서 total 에 얼마나 영향을 주는지")
     · 타순 가중치(스킬이 속한 '그 밖' 줄) · 선발 강함 순위 배율 · 중계 등판 차례 배율 · 마무리 배율
     · 그 자리 포지션 특훈 스킬 보너스 — 지금 스킬에 걸린 보너스는 바꾸면 사라지고, 새 스킬이 보너스 목록에 있으면 그만큼 레벨이 오른다
     · 타순 스킬(타순O/X) · 불펜 역할 · 좌우 손 · 카드 종류에 맞는 변형 · 발사각 문턱 · 포수리드 팀 버프
   점수 계산은 새로 만들지 않고 사이트 함수(api)를 그대로 부른다. 덱은 읽기만 하고, 돌려 보기는 사본(over)에만 한다.

   규칙이 게임에서 확인되면 BULB 만 고친다 */
export var BULB = {
  chances: 4,            /* 무료 1 + 스타 3 */
  minGain: 1,            /* 추천에 넣을 TOTAL 기댓값 최저 */
  twoMajorTop: 10,       /* 2메이저 카드는 지금 스킬이 상위 10% 안일 때만 — 그보다 낮으면 일반 스킬 변경이 먼저 */
  jackpot: 15,           /* TOTAL +15점 이상 = 대박 (저장 덱 2,026벌: 1순위에서 평균 14%, 10점이면 32%라 너무 흔함) */
  lockFirst: { "임팩트": 1, "올스타": 1 },   /* 1옵션이 잠긴 카드 */
  onlySP: { "원투펀치": 1 }                  /* 게임 스킬도감의 등장 포지션이 선발뿐인 스킬 (확률 정보로 확인할 것) */
};

var BATS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH"];
var SPS = ["SP1", "SP2", "SP3", "SP4", "SP5"];
function r2(x) { return Math.round(x * 100) / 100; }

/* api — 사이트 함수 모음, gradeOf(이름, 보직) — 게임 등급(0 국대 · 1 메이저 · 2 마이너 · 3 루키 · 4 아마추어, 없으면 -1) */
export function makeBulb(api, gradeOf) {
  var poolCache = {};

  /* 그 카드에 나올 수 있는 메이저 — 기본명 → 그 카드(손 · 카드 종류)에 맞는 변형 */
  function poolOf(cat, pl, catcher) {
    var hand = pl.hand || "우", key = [cat, pl.cardType, hand, catcher ? 1 : 0].join("|");
    if (poolCache[key]) return poolCache[key];
    var S = api.SKILLS(), tbl = S[cat] || {}, major = (S._major && S._major[cat]) || {}, cond = { hand: hand, cardType: pl.cardType, cat: cat }, out = {};
    Object.keys(tbl).forEach(function (n) {
      if (!Array.isArray(tbl[n]) || !major[n] || !api.skillPickable(n, cat)) return;
      if (api.isNatOnlySkill(n, cat) || gradeOf(n, cat) === 0) return;              /* 국가대표 등급은 뺀다(확인 필요) */
      if (gradeOf(n, cat) < 0) return;                                              /* 그림판 아이콘 · 등급이 아직 없는 새 스킬은 아이콘을 넣을 때까지 뺀다 (2026-12-16 · 연결 고리는 12-22 그림이 들어감) */
      if (!api.skillAllowedAt(n, cat, !!catcher) || !api.variantAllowed(n, cond)) return;
      var b = api.skillBaseName(n);
      if (BULB.onlySP[b] && cat !== "선발") return;
      if (!out[b]) out[b] = n;
    });
    return (poolCache[key] = out);
  }

  /* 덱 하나의 계산 바탕. pick(자리) → 선수(사이트가 쓰는 병합된 값), sd → 덱 설정, over → { 자리: 바꾼 선수 } */
  function context(pick, sd, over) {
    var sd2 = Object.assign({}, sd), pk = function (s) { return over && over[s] ? over[s] : pick(s); };
    var sp = api.computeLineupSetDeck(pk, sd2), o = api.lineupOpts(sd2, sp);
    var rp = api.rpSlotsOf(o.bpcIdx), slots = BATS.concat(SPS, rp, ["CP"]), P = {};
    slots.forEach(function (s) { P[s] = pk(s) || null; });
    var X = { pick: pk, sd: sd2, sd0: sd, o: o, rp: rp, slots: slots, P: P, over: over || {} };
    X.total = api.calcLineupTotal(function (s) { return P[s] !== undefined ? P[s] : pk(s); }, sd2, o);
    X.spSc = SPS.map(function (s) { return P[s] ? api.lineupPit(P[s], s, sd2, o).total : -1e9; });
    X.spRk = api.strRanks(X.spSc);
    /* 자리에 맞는 선수(타자 자리엔 타자, 투수 자리엔 투수)만 본다 — 안 맞는 선수가 있는 옛 덱은 사이트 TOTAL 도 숫자가 아니다(ok = false) */
    var fit = function (s) { return !!P[s] && P[s].role === (BATS.indexOf(s) >= 0 ? "타자" : "투수"); };
    X.ready = slots.filter(function (s) { return fit(s) && [1, 2, 3].every(function (k) { return P[s]["skill" + k]; }); });
    X.filled = slots.filter(function (s) { return P[s]; });
    X.pitFull = SPS.concat(rp, ["CP"]).every(fit);
    X.ok = typeof X.total === "number" && isFinite(X.total);
    return X;
  }

  /* 그 자리의 가중치 — 스킬 1점이 TOTAL 에 몇 점으로 들어가나 */
  function weightOf(X, slot) {
    var i = X.o.batOrder.indexOf(slot);
    if (i >= 0) return { w: api.batOrderW("etc", i), label: (i + 1) + "번 타자", kind: "타순" };
    var s = SPS.indexOf(slot);
    if (s >= 0) return { w: api.spMult(X.o.tactic, X.spRk[s]), label: "선발 강함 " + (X.spRk[s] + 1) + "위", kind: "선발" };
    if (slot === "CP") return { w: api.CP_MULT, label: "마무리", kind: "마무리" };
    var w = api.getRPWeight(X.o.bpcIdx, slot, X.o.chase ? X.o.tactic + "/" + X.o.chase : X.o.tactic, X.o.rpOrder);
    var cfg = api.bpcAt(X.o.bpcIdx), n = api.rpAppearance(X.o.bpcIdx, X.o.rpOrder).pos[slot];
    var g = n < cfg.w ? ["승리조", n] : n < cfg.w + cfg.l ? ["추격조", n - cfg.w] : ["롱릴리프", n - cfg.w - cfg.l];
    return { w: w, label: g[0] + " " + (g[1] + 1) + "번째", kind: "중계" };
  }

  /* 선수 한 명의 k 번째 스킬이 그 자리에서 실제로 어떻게 세어지나 (타순 변형 · 포특 포함) */
  function skillAt(X, slot, pl, k) {
    var cat = api.skillCatOf(pl), i = X.o.batOrder.indexOf(slot);
    var eff = cat === "타자" && i >= 0 ? api.orderPl(pl, i) : pl, nm = eff["skill" + k];
    if (!nm) return null;
    var pts = X.sd["pts_" + slot] || [], mn = api.isLvManual(pl), ct = api.cardLvType(pl);
    var lv = api.effSkillLv(nm, pl["s" + k + "Lv"], mn, ct, k, cat, pts, 0, pl), base = api.effSkillLv(nm, pl["s" + k + "Lv"], mn, ct, k, cat, []);
    var g = gradeOf(nm, cat);
    return { k: k, name: nm, base: api.skillBaseName(nm), lv: lv, bonus: lv - base, score: api.getSkillScore(nm, lv, cat), grade: g,
      locked: k === 1 && !!BULB.lockFirst[pl.cardType] };
  }

  function card(X, slot) {
    var pl = X.P[slot], cat = api.skillCatOf(pl), sk = [1, 2, 3].map(function (k) { return skillAt(X, slot, pl, k); });
    var nMajor = sk.filter(function (x) { return x && (x.grade === 1 || x.grade === 0); }).length;
    var pts = X.sd["pts_" + slot] || [], cnt = {};
    pts.forEach(function (n) { if (n) cnt[n] = (cnt[n] || 0) + 1; });
    return { slot: slot, pl: pl, cat: cat, skills: sk, nMajor: nMajor, w: weightOf(X, slot),
      pct: api.shareSkillPct(pl, cat, slot, pts),
      pts: Object.keys(cnt).map(function (n) { return { name: n, n: Math.min(2, cnt[n]) }; }),
      can: sk.filter(function (x) { return x && x.grade === 1 && !x.locked; }).map(function (x) { return x.k; }) };
  }

  /* 한 칸을 바꿨을 때 나올 수 있는 모든 결과. d = TOTAL 변화 */
  function outcomes(X, slot, k) {
    var pl = X.P[slot], cat = api.skillCatOf(pl), o = X.o, sd = X.sd, i = o.batOrder.indexOf(slot), si = SPS.indexOf(slot);
    var pool = poolOf(cat, pl, pl.subPosition === "C" || slot === "C");
    var have = [1, 2, 3].map(function (n) { return api.skillBaseName(pl["skill" + n] || ""); });
    var group = api.slotGroupOf(slot, o.bpcIdx, sd.isWinSplit, o.rpOrder);
    var wt = weightOf(X, slot).w, cur = skillAt(X, slot, pl, k);
    /* 바뀐 선수만 다시 센다. 선발은 바꾼 뒤 강함 순위가 달라질 수 있어 다섯 명 배율을 다시 매긴다 */
    var share = function (q) {
      if (i >= 0) return api.batShareOf(api.lineupBat(q, slot, sd, o), i);
      var t = api.lineupPit(q, slot, sd, o).total; if (si < 0) return t * wt;
      var sc = X.spSc.slice(); sc[si] = t; var rk = api.strRanks(sc), sum = 0;
      for (var j = 0; j < sc.length; j++) if (X.P[SPS[j]]) sum += sc[j] * api.spMult(o.tactic, rk[j]);
      return sum;
    };
    /* 포수리드가 들어오거나 빠지면 투수 전체의 팀 버프가 바뀐다 → 덱을 통째로 다시 센다.
       세트덱에서 포수리드를 직접 고른 덱은 스킬이 바뀌어도 고른 값이 남으므로, 이 비교만 앞 · 뒤 모두 자동 감지로 센다 */
    var whole = function (q) {
      var s2 = Object.assign({}, X.sd0); delete s2.catchLead;
      var pk = function (s) { return s === slot && q ? q : X.P[s] !== undefined ? X.P[s] : X.pick(s); };
      return api.calcLineupTotal(pk, s2, api.lineupOpts(s2, api.computeLineupSetDeck(pk, s2)));
    };
    var lead = slot === "C" && have[k - 1] === "포수리드", v0 = share(pl), auto0 = null, out = [];
    Object.keys(pool).forEach(function (b) {
      if (have.indexOf(b) >= 0) return;                                             /* 지금 스킬 · 이미 있는 스킬은 안 나온다 */
      var nm = pool[b];
      if (cat !== "타자") nm = api.skillSlotHint(nm, group, cat) || nm;              /* 불펜 역할에 맞는 변형 */
      var q = Object.assign({}, pl); q["skill" + k] = nm;
      var d;
      if (lead || (slot === "C" && b === "포수리드")) { if (auto0 === null) auto0 = whole(null); d = whole(q) - auto0; }
      else d = share(q) - v0;
      var at = skillAt(X, slot, q, k);
      out.push({ put: nm, name: at.name, base: b, lv: at.lv, bonus: at.bonus, score: at.score, d: r2(d) });
    });
    out.sort(function (a, c) { return c.d - a.d || c.score - a.score; });
    out.forEach(function (x, n) { x.rank = n + 1; x.kind = x.d >= BULB.jackpot ? "jackpot" : x.d > 0.005 ? "up" : x.d >= -0.005 ? "same" : "down"; });
    var n = out.length, sum = 0, ssum = 0, c = { jackpot: 0, up: 0, same: 0, down: 0 };
    out.forEach(function (x) { sum += x.d; ssum += x.score; c[x.kind]++; });
    var ev = n ? sum / n : 0, avg = n ? ssum / n : 0;
    return { slot: slot, k: k, cur: cur, list: out, n: n, ev: ev, avg: avg, diff: avg - cur.score, w: wt,
      main: (avg - cur.score) * wt, rest: ev - (avg - cur.score) * wt,   /* main = 점수 차 × 자리 가중치 · rest = 발사각 문턱 · 선발 순위 · 팀 버프 */
      pUp: n ? (c.jackpot + c.up) / n : 0, p: { jackpot: n ? c.jackpot / n : 0, up: n ? c.up / n : 0, same: n ? c.same / n : 0, down: n ? c.down / n : 0 }, count: c };
  }

  /* 모든 후보 칸(기댓값 큰 순서) + 1 ~ 3순위.
     순서: 3메이저 카드(국대 등급도 메이저급으로 침) 먼저, 그 안에서 TOTAL 기댓값 순 → 모자라면 2메이저 (사용자 12-01 확정) */
  function recommend(X) {
    if (!X.ok) return { top: [], all: [], none: [], why: "broken", next: null };
    var all = [], none = [];   /* none = 바꿀 수 있는 메이저가 하나도 없는 자리 (메이저가 없거나 · 국대 스킬이거나 · 잠긴 칸뿐) */
    X.ready.forEach(function (slot) {
      var c = card(X, slot); if (!c.can.length) none.push(slot);
      var ops = c.can.map(function (k) { return Object.assign(outcomes(X, slot, k), { card: c }); });
      /* 포수의 포수리드는 추천하지 않는다(저장 덱 340벌에서 모두 손해). 투수가 덜 찬 덱은 사라질 버프가 작게 세어져 목록에서도 뺀다 */
      ops = ops.filter(function (op) { op.lead = slot === "C" && op.cur.base === "포수리드"; return !op.lead || X.pitFull; });
      ops.sort(function (a, b) { return a.lead !== b.lead ? (a.lead ? 1 : -1) : b.ev - a.ev; });
      ops.forEach(function (op, n) { op.best = n === 0 && !op.lead; all.push(op); });
    });
    all.sort(function (a, b) { return b.ev - a.ev; });
    var best = all.filter(function (x) { return x.best; }), ok = best.filter(function (x) { return x.ev >= BULB.minGain; }), top;
    top = ok.filter(function (x) { return x.card.nMajor >= 3; })
      .concat(ok.filter(function (x) { return x.card.nMajor === 2 && x.card.pct !== null && x.card.pct <= BULB.twoMajorTop; }));
    top = top.slice(0, 3);
    /* 3명이 안 될 때 — 왜 더 없는지 */
    var why = "";
    if (top.length < 3) {
      var rest = best.filter(function (x) { return top.indexOf(x) < 0; });
      why = !all.length ? "none" : rest.some(function (x) { return x.ev >= BULB.minGain; }) ? "normal" : rest.some(function (x) { return x.ev > 0; }) ? "small" : "loss";
    }
    /* 칸마다 1 ~ 3순위에 없는 까닭 — 선수 화면에 보여 준다 (12-01). 빈 값 = 추천 칸이거나, 순위에서 밀렸을 뿐인 칸
       lead 포수리드 · loss 평균 손해(화면에 −0.1 이하로 보이는 것) · small 1점 미만 · other 같은 선수의 다른 칸이 나음 · normal 일반 스킬 변경 먼저 · major3 더 낮은 3메이저에 밀린 2메이저 */
    all.forEach(function (x) {
      var c = x.card;
      x.no = top.indexOf(x) >= 0 ? "" : x.lead ? "lead" : x.ev <= -0.05 ? "loss" : x.ev < BULB.minGain ? "small" : !x.best ? "other"
        : c.nMajor >= 3 ? "" : !(c.nMajor === 2 && c.pct !== null && c.pct <= BULB.twoMajorTop) ? "normal"
        : top.some(function (t) { return t.card.nMajor >= 3 && t.ev < x.ev; }) ? "major3" : "";
    });
    return { top: top, all: all, none: none, why: why, next: best.filter(function (x) { return top.indexOf(x) < 0; })[0] || null };
  }

  /* 나온 스킬을 넣은 사본 — 덱은 건드리지 않는다 */
  function applyTo(X, slot, k, put) {
    var q = Object.assign({}, X.P[slot]); q["skill" + k] = put;
    var over = Object.assign({}, X.over); over[slot] = q;
    return over;
  }

  return { poolOf: poolOf, context: context, weightOf: weightOf, card: card, outcomes: outcomes, recommend: recommend, applyTo: applyTo };
}
