/* 💡 전구갈이 추천 — 화면 (2026-12-01 사용자 요청 · 체험판을 써 본 뒤 배포)
   스킬 마블 '메이저 스킬 변경' 이벤트용. 내 덱에서 바꾸기 좋은 선수 · 스킬을 TOTAL 기댓값으로 1 ~ 3순위까지 보여 주고,
   깜빡이는 전구를 누르면 랜덤으로 돌려 본다(최대 4번, 나온 결과 위에 이어서).
   추천 카드의 사진 · 이름이나 아래 목록의 선수를 누르면 그 선수 화면이 먼저 열리고, 거기서 전구를 골라 돌린다.
   계산은 bulb-calc.js, 이 파일은 화면만. 덱 저장 함수를 받지 않으므로 아무리 돌려도 덱은 그대로다.
   라인업이 단추를 누를 때만 불러온다(React.lazy).

   받는 것: view { pick, sd, tierOf } — 열 때의 덱을 찍어 둔 것 (tierOf 는 예상 구간을 보여 줄 수 있는 덱만) · api — 점수 함수 모음(bulbApi)
            photoOf(선수) → 사진 주소 · mobile · onClose */
import React from "react";
import { BULB, makeBulb } from "./bulb-calc.js";
import { ICONS } from "./skill-icons.js";
import { useBackClose } from "./back-close.js";

var useState = React.useState, useMemo = React.useMemo, useRef = React.useRef, useEffect = React.useEffect, useLayoutEffect = React.useLayoutEffect;
/* 카드 종류 글자색 — [어두운 화면, 밝은 화면] */
var CT = { "골든글러브": ["#FFD700", "#9a7400"], "시그니처": ["#FF5C8D", "#c2185b"], "국가대표": ["#4DA6FF", "#1565c0"], "임팩트": ["#34D26E", "#15803d"],
  "라이브": ["#FF8A2B", "#c2410c"], "시즌": ["#4CAF50", "#2e7d32"], "올스타": ["#B970FF", "#7b1fa2"] };
/* 그림판 스킬 아이콘(public/skill-icons — s 80px · l 240px)과 게임 등급 */
function iconRow(name, cat) { return ICONS[(cat === "타자" ? "타|" : "투|") + String(name || "").replace(/\(.*?\)/g, "").replace(/\s+/g, "")]; }
function gradeOf(name, cat) { var x = iconRow(name, cat); return x ? x[1] : -1; }
function iconOf(name, cat, big) { var x = iconRow(name, cat); return x ? "/skill-icons/" + (big ? "l" : "s") + "/" + ("00" + x[0]).slice(-3) + ".webp" : undefined; }
/* 룰렛이 도는 동안 그림이 비지 않게 미리 받아 둔다 */
var PRE = {};
function preload(url) { if (!url || PRE[url] || typeof Image === "undefined") return; var im = new Image(); im.src = url; PRE[url] = im; }
var MEDAL = ["1순위", "2순위", "3순위"];
var KIND = {
  jackpot: { t: "대박이에요!", s: "대박", c: "#FFC93C" },
  up: { t: "점수가 올랐어요", s: "이득", c: "#7ED67E" },
  same: { t: "점수가 그대로예요", s: "그대로", c: "#B8C0CC" },
  down: { t: "불이 나갔어요…", s: "손해", c: "#8A94A6" }
};
var WHY = {
  small: "남은 칸은 바꿔도 TOTAL 기댓값이 1점이 안 돼요.",
  normal: "남은 카드는 일반 스킬 변경을 먼저 해 보세요.",
  loss: "남은 칸은 돌리면 평균적으로 손해예요.",
  none: "바꿀 수 있는 메이저를 가진 선수가 없어요."
};
/* 선수 화면 — 고른 칸이 1 ~ 3순위에 없는 까닭 (bulb-calc.js 의 no) */
var NO = {
  lead: "포수리드를 바꾸면 투수들이 받던 버프가 사라져서 추천하지 않아요.",
  loss: "돌리면 평균적으로 손해예요.",
  small: "기댓값이 " + BULB.minGain + "점이 안 돼서 추천에는 안 넣었어요.",
  other: "이 선수는 다른 전구의 기댓값이 더 높아요.",
  normal: "이 카드는 일반 스킬 변경을 먼저 해 보세요.",
  major3: "3메이저 카드를 먼저 추천해서 빠졌어요."
};
/* 아래 목록 가려 보기 — 마무리는 불펜에 넣는다 */
var GRP = [["all", "전체"], ["bat", "타자"], ["sp", "선발"], ["rp", "불펜"]];
function grpOf(slot) { return /^SP/.test(slot) ? "sp" : /^(RP|CP)/.test(slot) ? "rp" : "bat"; }
function inGrp(list, g) { return g === "all" ? list : list.filter(function (x) { return grpOf(x.slot) === g; }); }
/* 목록에 나오는 순서대로 선수 한 명씩 */
function slotsOf(list) { var out = []; list.forEach(function (x) { if (out.indexOf(x.slot) < 0) out.push(x.slot); }); return out; }
/* 기댓값 글자색 — 화면에 ±0.0 으로 보이면 회색 (sg 와 같은 기준) */
function pm(x) { return x >= 0.05 ? "bs-plus" : x <= -0.05 ? "bs-minus" : "bs-zero"; }
function sg(x, n) { var v = Math.abs(x) < 0.05 && !n ? 0 : x; return (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(n || 1); }
function pc(x) { return Math.round(x * 100) + "%"; }
function nm(s) { return String(s || "").replace(/\(.*?\)/g, "").trim(); }
function num(x) { return !isFinite(x) ? "—" : x.toLocaleString("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
function reduced() { try { return !!window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

/* ── 전구 하나 ── state: on(켜짐) · weak(메이저가 아닌 스킬) · dying(바꿀 칸) · off · jackpot · up · down */
function Bulb(p) {
  return (
    <span className={"bs-bulb bs-" + p.state + (p.cls ? " " + p.cls : "")} style={{ "--s": typeof p.size === "number" ? p.size + "px" : p.size }}>
      <i className="bs-wire" />
      <i className="bs-halo" />
      <svg viewBox="0 0 100 128" className="bs-svg" aria-hidden="true">
        <path className="bs-gl" d="M39 22C39 38 10 43 8 76A42 44 0 0 0 92 76C90 43 61 38 61 22Z" />
        <path className="bs-hi" d="M23 64C26 51 34 45 41 41" />
        <rect className="bs-cp" x="34" y="2" width="32" height="22" rx="4" />
        <path className="bs-th" d="M34 9.5H66M34 16.5H66" />
      </svg>
      <span className="bs-core">{p.children || (p.icon ? <img src={p.icon} alt="" draggable="false" /> : <b className="bs-q">{"?"}</b>)}</span>
      {p.lock && <span className="bs-lock" title="잠긴 칸이라 고를 수 없어요">{"🔒"}</span>}
    </span>
  );
}

function Photo(p) {
  var col = (CT[p.ct] || ["#8A94A6", "#64748b"])[p.light ? 1 : 0];
  return (<span className="bs-photo" style={{ width: p.w, height: p.h, borderColor: col, background: "linear-gradient(170deg," + col + "55," + col + "14)" }}>
    {p.src ? <img src={p.src} alt="" draggable="false" /> : null}</span>);
}

/* 대박 · 이득 · 손해 막대 */
function Odds(p) {
  var x = p.p;
  return (
    <div className="bs-odds" role="img" aria-label={"대박 " + pc(x.jackpot) + ", 이득 " + pc(x.up) + (x.same ? ", 그대로 " + pc(x.same) : "") + ", 손해 " + pc(x.down)}>
      <div className="bs-oddsbar">
        {["jackpot", "up", "same", "down"].map(function (k) { return x[k] > 0 ? <i key={k} style={{ flexGrow: x[k], background: KIND[k].c }} /> : null; })}
      </div>
      <div className="bs-oddstxt">
        <span><i style={{ background: KIND.jackpot.c }} />{"대박 "}<b>{pc(x.jackpot)}</b></span>
        <span><i style={{ background: KIND.up.c }} />{"이득 "}<b>{pc(x.up)}</b></span>
        {x.same > 0 && <span><i style={{ background: KIND.same.c }} />{"그대로 "}<b>{pc(x.same)}</b></span>}
        <span><i style={{ background: KIND.down.c }} />{"손해 "}<b>{pc(x.down)}</b></span>
      </div>
    </div>
  );
}

/* 나올 수 있는 스킬 — TOTAL 변화 순, 지금 스킬 자리에 선 */
function Outcomes(p) {
  var op = p.op, cut = op.list.findIndex(function (x) { return x.kind === "down" || x.kind === "same"; });
  if (cut < 0) cut = op.list.length;
  var row = function (x) {
    return (<li key={x.base} className={"bs-o bs-o-" + x.kind}>
      <img src={iconOf(x.name, op.card.cat)} alt="" draggable="false" loading="lazy" />
      <span className="bs-oname">{nm(x.name)}<small>{"Lv" + x.lv}{x.bonus ? <em>{"포특 +" + x.bonus}</em> : null}</small></span>
      <span className="bs-os">{x.score.toFixed(1) + "점"}</span>
      <b className="bs-od">{sg(x.d)}</b>
    </li>);
  };
  return (
    <div className="bs-outs">
      <ol>{op.list.slice(0, cut).map(row)}</ol>
      <div className="bs-now"><span>{"지금 " + nm(op.cur.name) + " Lv" + op.cur.lv + " · " + op.cur.score.toFixed(1) + "점"}</span></div>
      <ol>{op.list.slice(cut).map(row)}</ol>
      <p className="bs-note">{"오른쪽 숫자는 TOTAL 변화예요. " + op.n + "개가 모두 같은 확률(" + (100 / op.n).toFixed(1) + "%)로 나온다고 봤어요."}</p>
    </div>
  );
}

/* TOTAL 기댓값이 나온 계산 — (새 스킬 평균 − 지금) × 자리 가중치 + 그 밖 */
function Formula(p) {
  var op = p.op, w = op.card.w, rest = Math.abs(op.rest) >= 0.05;
  var why = op.card.slot === "C" ? "발사각 · 포수리드 버프" : w.kind === "선발" ? "선발 강함 순위 변화" : "발사각 보너스 변화";
  return (
    <div className="bs-fx">
      <div className="bs-fc"><small>{"스킬 점수 차"}</small><b>{sg(op.diff)}</b><span>{"새 스킬 평균 " + op.avg.toFixed(1) + " − 지금 " + op.cur.score.toFixed(1)}</span></div>
      <i className="bs-fo">{"×"}</i>
      <div className="bs-fc bs-fw"><small>{w.label + " 가중치"}</small><b>{w.w.toFixed(2)}</b><span>{"스킬 1점 = TOTAL " + w.w.toFixed(2) + "점"}</span></div>
      {rest && <i className="bs-fo">{op.rest > 0 ? "+" : "−"}</i>}
      {rest && (<div className="bs-fc"><small>{"그 밖"}</small><b>{Math.abs(op.rest).toFixed(1)}</b><span>{why}</span></div>)}
      <i className="bs-fo">{"="}</i>
      <div className={"bs-fc bs-ft" + (pm(op.ev) === "bs-plus" ? "" : " bs-ftn")}><small>{"TOTAL 기댓값"}</small><b className={pm(op.ev)}>{sg(op.ev)}</b><span>{pc(op.pUp) + "는 올라요"}</span></div>
    </div>
  );
}

/* 이 자리의 포지션 특훈 스킬 보너스 */
function PtRow(p) {
  var op = p.op, c = op.card, hit = op.list.filter(function (x) { return x.bonus; });
  return (
    <div className="bs-pt">
      <div className="bs-pthead">
        <span className="bs-ptlab">{"이 자리 포특"}</span>
        {c.pts.length ? c.pts.map(function (x) { return <span key={x.name} className="bs-chip">{nm(x.name)}<b>{"+" + x.n}</b></span>; })
          : <span className="bs-dim">{"스킬 보너스 없음 (포지션 특훈에 넣으면 계산에 들어가요)"}</span>}
      </div>
      {op.cur.bonus ? <div className="bs-ptmsg">{"지금 스킬의 포특 +" + op.cur.bonus + "은 바꾸면 사라져요. 그만큼 빼고 계산했어요."}</div> : null}
      {hit.length ? <div className="bs-ptmsg">{"새로 나오면 레벨이 오르는 스킬: " + hit.map(function (x) { return nm(x.name) + " Lv" + x.lv; }).join(" · ")}</div> : null}
    </div>
  );
}

/* 사진 · 이름 · 자리 · TOTAL 기댓값. onOpen 이 있으면(추천 카드) 누를 때 그 선수 화면이 열린다 */
function Head(p) {
  var op = p.op, c = op.card, col = (CT[c.pl.cardType] || ["var(--t2)", "var(--t2)"])[p.light ? 1 : 0];
  var inner = (<React.Fragment>
    <Photo src={p.photoOf(c.pl)} ct={c.pl.cardType} light={p.light} w={p.w} h={p.h} />
    <span className="bs-who">
      <span className="bs-rank">{p.rank}</span>
      <span className="bs-name">{c.pl.name}<small style={{ color: col }}>{c.pl.cardType + (c.pl.year ? " " + c.pl.year : "")}</small>{p.onOpen && <i className="bs-arw" aria-hidden="true">{"›"}</i>}</span>
      <span className="bs-sub">{c.slot + " · " + c.w.label + " · " + c.nMajor + "메이저" + (c.pct !== null ? " · 스킬 상위 " + c.pct + "%" : "")}</span>
    </span>
    <span className="bs-ev"><small>{"TOTAL 기댓값"}</small><b className={pm(op.ev)}>{sg(op.ev)}</b></span>
  </React.Fragment>);
  return p.onOpen ? <button className="bs-chead bs-go" title="선수 화면으로" onClick={p.onOpen}>{inner}</button> : <header className="bs-chead">{inner}</header>;
}

/* 전구 세 개 — 깜빡이는 전구(바꿀 칸)를 누르면 돌린다. 바꿀 수 있는 다른 전구를 누르면 그 전구를 고른다.
   full(선수 화면)이면 다른 전구의 기댓값과, 고를 수 없는 까닭도 적는다 */
function Bulbs(p) {
  var op = p.op, c = op.card;
  return (
    <div className="bs-row">
      {c.skills.map(function (s) {
        if (!s) return null;
        var hot = s.k === op.k, major = s.grade === 0 || s.grade === 1;
        var alt = hot ? null : p.ops.filter(function (x) { return x.k === s.k; })[0];
        var body = (<React.Fragment>
          <Bulb size={p.size} state={hot ? "dying" : major ? "on" : "weak"} icon={iconOf(s.name, c.cat, true)} lock={s.locked} />
          <span className="bs-sn">{nm(s.name)}</span>
          <span className="bs-sv">{"Lv" + s.lv + (s.bonus ? "(포특 +" + s.bonus + ")" : "") + " · "}<b>{s.score.toFixed(1)}</b></span>
          {hot && <span className="bs-tap">{"눌러서 갈기"}</span>}
          {p.full && alt && <span className="bs-tap bs-alt">{"고르기"}<b className={pm(alt.ev)}>{sg(alt.ev)}</b></span>}
          {p.full && !hot && !alt && <span className="bs-cant">{s.locked ? "잠긴 칸" : s.grade === 0 ? "국대 스킬" : !major ? "메이저 아님" : ""}</span>}
        </React.Fragment>);
        return hot
          ? <button key={s.k} className="bs-slot bs-hot" onClick={function () { p.onRoll(op); }} aria-label={nm(s.name) + " 갈아 보기"}>{body}</button>
          : alt
          ? <button key={s.k} className="bs-slot bs-can" onClick={function () { p.onSkill(alt.k); }} aria-label={nm(s.name) + " 고르기, TOTAL 기댓값 " + sg(alt.ev)}>{body}</button>
          : <div key={s.k} className="bs-slot">{body}</div>;
      })}
    </div>
  );
}

/* 추천 카드와 선수 화면이 함께 쓰는 속 — 전구 · 계산 · 포특 · 확률 · 나올 수 있는 스킬(선수 화면은 펼쳐 둔다) */
function CardBody(p) {
  var op = p.op, last = op.list[op.n - 1];
  var _o = useState(!!p.full), open = _o[0], setOpen = _o[1];
  return (
    <React.Fragment>
      <Bulbs op={op} ops={p.ops} size={p.size} full={p.full} onRoll={p.onRoll} onSkill={p.onSkill} />
      {p.note ? <p className="bs-no">{p.note}</p> : null}
      <Formula op={op} />
      <PtRow op={op} />
      <Odds p={op.p} />
      <div className="bs-ends">
        <span>{"최고 "}<b>{nm(op.list[0].name)}</b>{" "}<em className={pm(op.list[0].d)}>{sg(op.list[0].d)}</em></span>
        <span>{"최저 "}<b>{nm(last.name)}</b>{" "}<em className={pm(last.d)}>{sg(last.d)}</em></span>
        <button className="bs-link" aria-expanded={open} onClick={function () { setOpen(!open); }}>{open ? "접기" : "나올 수 있는 스킬 " + op.n + "개"}</button>
      </div>
      {open && <Outcomes op={op} />}
    </React.Fragment>
  );
}

function Pick(p) {
  var op = p.op;
  return (
    <section className={"bs-card bs-card" + p.i}>
      <Head op={op} rank={MEDAL[p.i]} light={p.light} photoOf={p.photoOf} w={p.mobile ? 50 : 58} h={p.mobile ? 66 : 76} onOpen={function () { p.onOpen(op.slot, op.k); }} />
      <CardBody op={op} ops={p.ops} size={p.mobile ? 74 : 88} onRoll={p.onRoll} onSkill={function (k) { p.onOpen(op.slot, k); }} />
    </section>
  );
}

/* ── 선수 화면 ── 추천 카드나 목록에서 선수를 누르면 열린다. 여기서 바꿀 전구를 고르고 돌린다 */
function PlayerView(p) {
  var op = p.op, c = op.card, col = (CT[c.pl.cardType] || ["#8A94A6", "#64748b"])[p.light ? 1 : 0];
  useEffect(function () { op.list.forEach(function (x) { preload(iconOf(x.name, c.cat)); }); }, [op, c.cat]);
  return (
    <section className={"bs-card bs-pv bs-mv-" + p.dir} style={{ "--ct": col }} aria-label={c.pl.name + " 선수 화면"}>
      <Head op={op} rank={p.rank} light={p.light} photoOf={p.photoOf} w={p.mobile ? 78 : 96} h={p.mobile ? 102 : 126} />
      <CardBody full op={op} ops={p.ops} note={NO[op.no]} size={p.mobile ? "clamp(74px,25vw,100px)" : 116} onRoll={p.onRoll} onSkill={p.onSkill} />
    </section>
  );
}

/* 다른 선수 고르기 — 한 줄이 한 칸(기댓값 큰 순서). 줄을 누르면 선수 화면, 돌리기는 바로 돌린다.
   넓으면 표처럼 한 줄, 폰에서는 세 줄로 접어 옆으로 밀 일이 없다 */
function Rows(p) {
  return (
    <div className="bs-ls">
      <div className="bs-li bs-lh" aria-hidden="true">
        <div className="bs-lm"><span className="bs-ln">{"선수"}</span><span className="bs-lk">{"바꿀 스킬"}</span><span className="bs-lw">{"가중치"}</span><span className="bs-ld">{"점수 차"}</span><span className="bs-le">{"TOTAL"}</span><span className="bs-lp">{"오를 확률"}</span></div>
        <span className="bs-mini">{"돌리기"}</span>
      </div>
      {p.list.map(function (op) {
        var c = op.card;
        return (
          <div key={op.slot + op.k} className={"bs-li" + (p.top.indexOf(op) >= 0 ? " bs-top" : "")}>
            <button className="bs-lm" title="선수 화면으로" onClick={function () { p.onOpen(op.slot, op.k); }}>
              <img className="bs-lc" src={iconOf(op.cur.name, c.cat)} alt="" draggable="false" loading="lazy" />
              <span className="bs-ln"><b>{c.pl.name}<i className="bs-arw" aria-hidden="true">{"›"}</i></b><small>{op.slot + " · " + c.nMajor + "메이저"}</small></span>
              <span className="bs-lk">{nm(op.cur.name)}<small>{"Lv" + op.cur.lv + " · " + op.cur.score.toFixed(1) + "점"}</small></span>
              <span className="bs-lw">{"×" + op.w.toFixed(2)}<small>{c.w.label}</small></span>
              <span className="bs-ld">{sg(op.diff)}</span>
              <b className={"bs-le " + pm(op.ev)}>{sg(op.ev)}</b>
              <span className="bs-lp">{pc(op.pUp)}</span>
            </button>
            <button className="bs-mini" onClick={function () { p.onRoll(op); }} aria-label={c.pl.name + " " + nm(op.cur.name) + " 돌리기"}>{"돌리기"}</button>
          </div>);
      })}
    </div>
  );
}

/* 숫자 올라가기 */
function useCount(from, to, on) {
  var _v = useState(on ? to : from), v = _v[0], setV = _v[1];
  useEffect(function () {
    if (!on) { setV(from); return; }
    if (reduced()) { setV(to); return; }
    var t0 = 0, id = 0, ms = 900;
    var step = function (t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); setV(from + (to - from) * e); if (k < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return function () { cancelAnimationFrame(id); };
  }, [from, to, on]);
  return v;
}

/* 빛 조각(대박 · 이득) · 연기(손해) */
function burst(cv, kind, cx, cy) {
  if (!cv || reduced()) return function () {};
  var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), g = cv.getContext("2d");
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  var smoke = kind === "down", n = kind === "jackpot" ? 120 : smoke ? 22 : 46, cols = kind === "jackpot" ? ["#FFE9A8", "#FFC93C", "#FFF8E1", "#FF9F1C"] : ["#FFE9A8", "#FFD980", "#C8F0B0"];
  var ps = [], i, id = 0, last = 0;
  for (i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, v = smoke ? 12 + Math.random() * 26 : (kind === "jackpot" ? 120 : 80) + Math.random() * (kind === "jackpot" ? 380 : 190);
    ps.push({ x: cx + (smoke ? (Math.random() - 0.5) * 40 : 0), y: cy, vx: Math.cos(a) * v, vy: smoke ? -30 - Math.random() * 45 : Math.sin(a) * v - 60, life: 0, max: smoke ? 1.3 + Math.random() * 0.8 : 0.7 + Math.random() * 0.9,
      s: smoke ? 9 + Math.random() * 14 : 1.6 + Math.random() * 3.2, c: cols[i % cols.length], rot: Math.random() * 6 });
  }
  var step = function (t) {
    var dt = last ? Math.min(0.04, (t - last) / 1000) : 0.016; last = t; g.clearRect(0, 0, r.width, r.height); var alive = false;
    ps.forEach(function (q) {
      q.life += dt; if (q.life >= q.max) return; alive = true;
      var k = q.life / q.max; q.x += q.vx * dt; q.y += q.vy * dt;
      if (smoke) { q.vx *= 0.985; g.globalAlpha = 0.28 * (1 - k); g.fillStyle = "#9aa5b5"; g.beginPath(); g.arc(q.x, q.y, q.s * (1 + k * 1.6), 0, 7); g.fill(); }
      else { q.vy += 420 * dt; q.vx *= 0.985; q.rot += dt * 8; g.globalAlpha = 1 - k * k; g.fillStyle = q.c; g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.fillRect(-q.s, -q.s * 0.45, q.s * 2, q.s * 0.9); g.restore(); }
    });
    g.globalAlpha = 1; if (alive) id = requestAnimationFrame(step); else g.clearRect(0, 0, r.width, r.height);
  };
  id = requestAnimationFrame(step);
  return function () { cancelAnimationFrame(id); };
}

/* ── 돌리기 무대 ── 깜빡임 → 전구 교체 → 룰렛 → 멈칫 → 켜짐 */
var TM = { flick: 520, swap: 420, spin: 1750, hold: 330, tick: 230 };
function Stage(p) {
  var op = p.op, res = p.res, c = op.card, size = p.mobile ? 158 : 190;
  var cell = Math.round(size * 0.66);
  var _ph = useState(reduced() ? "done" : "flick"), ph = _ph[0], setPh = _ph[1];
  var _at = useState(null), at = _at[0], setAt = _at[1];          /* 전구 가운데 자리 — 빛의 중심 */
  var reel = useRef(null), cv = useRef(null), box = useRef(null), hub = useRef(null), btn = useRef(null);
  var done = ph === "done", kind = KIND[res.kind];
  /* 룰렛에 지나가는 것은 실제로 나올 수 있는 스킬뿐. 마지막 바로 앞에는 결과와 반대쪽 스킬을 세워 긴장을 준다 */
  var strip = useMemo(function () {
    var out = [], L = op.list, prev = "";
    while (out.length < 24) { var x = L[Math.floor(Math.random() * L.length)]; if (x.base === prev && L.length > 1) continue; out.push(x); prev = x.base; }
    var half = L.filter(function (x) { return x.base !== res.base && (res.kind === "down" ? x.d > 0 : x.rank > L.length / 2); });
    var tease = half.length ? half[Math.floor(Math.random() * Math.min(6, half.length))] : L[0];
    return out.concat([tease, res]);
  }, [op, res]);
  useEffect(function () { strip.forEach(function (x, i) { preload(iconOf(x.name, c.cat, i >= strip.length - 4)); }); }, [strip, c.cat]);
  useEffect(function () {
    if (done) return;
    var id = 0, t0 = 0, cur = "flick", last = strip.length - 1;
    var step = function (t) {
      if (!t0) t0 = t;
      var e = t - t0, a = TM.flick, b = a + TM.swap, s = b + TM.spin, h = s + TM.hold, k = h + TM.tick;
      var want = e < a ? "flick" : e < b ? "swap" : e < k ? "spin" : "done";
      if (want !== cur) { cur = want; setPh(want); }
      if (reel.current) {
        var y = 0;
        if (e >= b) {
          if (e < s) y = (last - 1) * (1 - Math.pow(1 - (e - b) / TM.spin, 3.4));
          else if (e < h) y = last - 1;
          else { var z = Math.min(1, (e - h) / TM.tick); y = last - 1 + (z < 0.5 ? 2 * z * z : 1 - Math.pow(-2 * z + 2, 2) / 2); }
          reel.current.style.filter = e < b + TM.spin * 0.5 ? "blur(1.4px)" : "none";
        }
        reel.current.style.transform = "translateY(" + (-y * cell) + "px)";
      }
      if (want !== "done") id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return function () { cancelAnimationFrame(id); };
  }, [done, strip, cell]);
  useEffect(function () {
    if (!done || !cv.current || !hub.current || !box.current) return;
    var b = box.current.getBoundingClientRect(), h = hub.current.getBoundingClientRect(), x = h.left - b.left + h.width / 2, y = h.top - b.top + 12 + size * 0.76;
    setAt([x, y]);
    var stop = burst(cv.current, res.kind, x, y);
    if (btn.current) btn.current.focus({ preventScroll: true });
    return stop;
  }, [done, res.kind, size]);
  var after = p.total + res.d, tot = useCount(p.total, after, done), sc = useCount(op.cur.score, res.score, done);
  var t0 = p.tierOf ? p.tierOf(p.total) : "", t1 = p.tierOf ? p.tierOf(after) : "";
  var left = p.left - 1;
  var sides = c.skills.filter(function (x) { return x && x.k !== op.k; });
  var side = function (x) { return (<div className="bs-side"><Bulb size={p.mobile ? 54 : 84} state={x.grade === 0 || x.grade === 1 ? "on" : "weak"} icon={iconOf(x.name, c.cat, true)} lock={x.locked} /><span>{nm(x.name)}</span></div>); };
  return (
    <div ref={box} className={"bs-stage bs-st-" + (done ? res.kind : "run")} onClick={done ? undefined : function () { setPh("done"); }}>
      {done && res.kind === "jackpot" && at && <i className="bs-rays" style={{ left: at[0], top: at[1] }} />}
      <div className="bs-stin">
      <div className="bs-sttop">
        <Photo src={p.photoOf(c.pl)} ct={c.pl.cardType} w={38} h={50} />
        <div><b>{c.pl.name}</b><span>{c.w.label + " · " + nm(op.cur.name) + " Lv" + op.cur.lv + " 갈기"}</span></div>
      </div>
      <div className="bs-strow">
        {sides[0] ? side(sides[0]) : <div className="bs-side" />}
        <div ref={hub} className="bs-hub" style={{ width: size, height: size * 1.28 + 12 }}>
          {ph === "flick" ? <Bulb size={size} state="dying" cls="bs-pop" icon={iconOf(op.cur.name, c.cat, true)} /> : null}
          {ph === "swap" ? <Bulb size={size} state="off" cls="bs-in" /> : null}
          {ph === "spin" ? (
            <Bulb size={size} state="off" cls="bs-spin">
              <span className="bs-win" style={{ height: cell, width: cell }}><span ref={reel} className="bs-reel">
                {strip.map(function (x, i) { return <img key={i} src={iconOf(x.name, c.cat, i >= strip.length - 4)} alt="" draggable="false" style={{ width: cell, height: cell }} />; })}
              </span></span>
            </Bulb>) : null}
          {done ? <Bulb size={size} state={res.kind} cls="bs-lit" icon={iconOf(res.name, c.cat, true)} /> : null}
        </div>
        {sides[1] ? side(sides[1]) : <div className="bs-side" />}
      </div>
      <div className="bs-resw">
      {!done && <div className="bs-skip">{"화면을 누르면 바로 결과가 나와요"}</div>}
      {done && (
        <div className="bs-res" aria-live="polite">
          <div className="bs-rt" style={{ color: kind.c }}>{kind.t}</div>
          <div className="bs-rn">{nm(res.name)}<small>{"Lv" + res.lv + (res.bonus ? " (포특 +" + res.bonus + ")" : "")}</small></div>
          <div className="bs-rk">{op.n + "개 중 " + (res.rank === 1 ? "가장 좋은 결과예요" : res.rank === op.n ? "가장 아쉬운 결과예요" : res.rank + "번째예요")}</div>
          <div className="bs-rs">
            <div><small>{"스킬 점수"}</small><span>{op.cur.score.toFixed(1) + " → "}<b>{sc.toFixed(1)}</b></span></div>
            <div><small>{"TOTAL"}</small><span><b>{num(tot)}</b><em className={res.kind === "same" ? "bs-dim" : res.d > 0 ? "bs-plus" : "bs-minus"}>{sg(res.d)}</em></span></div>
            {t1 && t0 !== t1 ? <div><small>{"예상 구간"}</small><span>{t0 + " → "}<b>{t1}</b></span></div> : null}
          </div>
          <div className="bs-btns">
            <button ref={btn} className="bs-main" onClick={p.onNext}>{left > 0 ? "이어서 돌리기 · " + left + "번 남음" : "4번 결과 보기"}</button>
            <button className="bs-ghost" onClick={p.onReset}>{"처음부터"}</button>
          </div>
        </div>
      )}
      </div>
      </div>
      <canvas ref={cv} className="bs-cv" aria-hidden="true" />
    </div>
  );
}

/* 창은 바로 띄우고 계산은 그다음에 — 느린 폰은 1 ~ 3초 걸린다 */
function later(f) { requestAnimationFrame(function () { setTimeout(f, 30); }); }
export default function BulbSwap(p) {
  var _r = useState(false), ready = _r[0], setReady = _r[1];
  var _l = useState(false), light = _l[0], setLight = _l[1];
  var bulb = useMemo(function () { return makeBulb(p.api, gradeOf); }, [p.api]);
  var mark = useRef(null);
  useBackClose(true, p.onClose);
  useEffect(function () {
    var live = true;
    setLight(!!(mark.current && mark.current.closest(".light")));
    later(function () { if (live) setReady(true); });
    return function () { live = false; };
  }, []);
  if (ready) return <BulbBody {...p} bulb={bulb} light={light} />;
  return (
    <div className="bs-back" ref={mark}><style>{CSS}</style>
      <div className={"bs-box" + (p.mobile ? " bs-mob" : "")} role="dialog" aria-modal="true" aria-label="전구갈이 추천">
        <header className="bs-head"><div><h2>{"💡 전구갈이 추천"}</h2></div><button className="bs-x" onClick={p.onClose} aria-label="닫기">{"✕"}</button></header>
        <p className="bs-wait" role="status"><Bulb size={62} state="dying" /><span>{"덱을 계산하고 있어요…"}</span></p>
      </div>
    </div>);
}

function BulbBody(p) {
  var bulb = p.bulb, mob = p.mobile, view = p.view;
  var _o = useState({}), over = _o[0], setOver = _o[1];           /* 돌려 본 결과를 넣은 선수 사본 */
  var _l = useState([]), log = _l[0], setLog = _l[1];
  var _s = useState(null), st = _s[0], setSt = _s[1];             /* 지금 돌리는 것 { op, res } */
  var _a = useState(null), showAll = _a[0], setShowAll = _a[1];   /* 아래 목록 — null 이면 추천이 없을 때만 펼친다 */
  var _g = useState("all"), grp = _g[0], setGrp = _g[1];
  var _p = useState(null), sel = _p[0], setSel = _p[1];           /* 선수 화면 { slot, k(0 이면 그 선수의 가장 나은 칸), dir(들어오는 쪽), g(연 목록의 보직) } */
  var _b = useState(false), busy = _b[0], setBusy = _b[1];        /* 다시 계산하는 동안 */
  var body = useRef(null), all = useRef(null), backBtn = useRef(null);
  var keep = useRef({ top: 0, el: null, at: 0, was: "", seen: false });   /* 목록의 스크롤 자리 · 누른 단추 · 화면을 바꾼 시각 · 앞서 보던 선수 · 선수 화면을 연 적이 있나 */
  var redo = function (f) { setBusy(true); keep.current.top = 0; if (body.current) body.current.scrollTop = 0; later(function () { f(); setBusy(false); }); };

  var X0 = useMemo(function () { return bulb.context(view.pick, view.sd, null); }, [bulb, view]);
  var X = useMemo(function () { return Object.keys(over).length ? bulb.context(view.pick, view.sd, over) : X0; }, [bulb, view, over, X0]);
  var R = useMemo(function () { return bulb.recommend(X); }, [bulb, X]);
  var left = BULB.chances - log.length;
  /* 위 숫자는 늘 '처음 TOTAL + 나온 결과의 합' — 다시 계산하는 동안에도, 포수리드 버프를 직접 고른 덱(outcomes 의 whole)도 방금 본 결과와 같다 */
  var gain = log.reduce(function (t, x) { return t + x.d; }, 0);

  var out = left <= 0;

  /* 선수 화면 — 고른 칸이 없어졌으면 그 선수의 가장 나은 칸, 바꿀 칸이 없으면 목록 */
  var mine = sel && !out ? R.all.filter(function (x) { return x.slot === sel.slot; }) : [];
  var cur = mine.filter(function (x) { return x.k === sel.k; })[0] || mine.filter(function (x) { return x.best; })[0] || mine[0] || null;
  var order = cur ? slotsOf(inGrp(R.all, sel.g)) : [], pos = cur ? order.indexOf(cur.slot) : -1, scr = cur ? cur.slot : "";
  var openPl = function (slot, k, g) {
    var m = keep.current; m.top = body.current ? body.current.scrollTop : 0; m.el = document.activeElement; m.at = Date.now();
    setSel({ slot: slot, k: k, dir: "in", g: g || "all" });
  };
  var closePl = function () { keep.current.at = Date.now(); setSel(null); };
  var move = function (n) { var to = order[pos + n]; if (!to || busy) return; keep.current.at = Date.now(); setSel({ slot: to, k: 0, dir: n > 0 ? "next" : "prev", g: sel.g }); };
  var pickK = function (k) { keep.current.at = Date.now(); setSel({ slot: sel.slot, k: k, dir: sel.dir, g: sel.g }); };
  var jump = function () {
    setShowAll(true);
    later(function () { var b = body.current, a = all.current; if (b && a) b.scrollTo({ top: b.scrollTop + a.getBoundingClientRect().top - b.getBoundingClientRect().top - 10, behavior: reduced() ? "auto" : "smooth" }); });
  };
  /* 돌린 뒤 그 선수의 바꿀 칸이 없어져 목록으로 온 것이면 고른 것도 지운다 — 나중에 저절로 다시 열리지 않게 */
  useEffect(function () { if (sel && !scr) setSel(null); }, [sel, scr]);
  /* 선수 화면은 맨 위부터, 목록으로 돌아오면 보던 자리부터 */
  useLayoutEffect(function () {
    var m = keep.current, was = m.was, b = body.current;
    if (scr === was) return;
    m.was = scr; m.seen = true;
    if (b) b.scrollTop = scr ? 0 : m.top;
    var f = scr ? (was ? null : backBtn.current) : m.el;
    if (f && f !== document.body && document.contains(f)) f.focus({ preventScroll: true });
  }, [scr]);

  useEffect(function () {
    var esc = function (e) { if (e.key !== "Escape" || st) return; if (scr) closePl(); else p.onClose(); };
    window.addEventListener("keydown", esc);
    return function () { window.removeEventListener("keydown", esc); };
  }, [st, scr, p.onClose]);

  var roll = function (op) {
    /* 빨리 두 번 누르면 막 바뀐 화면의 전구가 이어서 눌린다 — 화면을 바꾼 직후에는 돌리지 않는다 */
    if (left <= 0 || Date.now() - keep.current.at < 400) return;
    var list = op.list;
    setSt({ op: op, res: list[Math.floor(Math.random() * list.length)], id: Date.now() });
  };
  var next = function () {
    var a = st; if (!a) return;
    setSt(null);
    /* 선수 화면에서 돌렸으면 그 선수로 돌아가 다음으로 나은 칸을 고른다. 마지막이면 결과 모음으로 */
    if (sel) setSel(left > 1 ? { slot: sel.slot, k: 0, dir: "in", g: sel.g } : null);
    redo(function () { setOver(bulb.applyTo(X, a.op.slot, a.op.k, a.res.put)); });
    setLog(log.concat([{ who: a.op.card.pl.name, slot: a.op.slot, from: a.op.cur.name, to: a.res.name, cat: a.op.card.cat, d: a.res.d, kind: a.res.kind }]));
  };
  var reset = function () { setSt(null); setLog([]); keep.current.top = 0; if (Object.keys(over).length) redo(function () { setOver({}); }); else if (body.current) body.current.scrollTop = 0; };
  /* 폰 뒤로 가기 — 무대에서는 결과를 받아들이고 앞 화면으로, 선수 화면에서는 목록으로, 목록에서는 창을 닫는다(바깥 useBackClose) */
  useBackClose(!!scr, closePl);
  useBackClose(!!st, next);
  useEffect(function () { R.top.forEach(function (op) { op.list.forEach(function (x) { preload(iconOf(x.name, op.card.cat)); }); }); }, [R]);
  var cnt = function (k) { return log.filter(function (x) { return x.kind === k; }).length; };
  var opened = showAll === null ? !R.top.length : showAll, rows = inGrp(R.all, grp);
  /* 목록에 없는 선수 — 찾다가 헷갈리지 않게 이름과 까닭을 적는다 */
  var names = function (slots) { return slots.filter(function (s) { return grp === "all" || grpOf(s) === grp; }).map(function (s) { return X.P[s].name; }).join(" · "); };
  var noBulb = names(R.none), noSkill = names(X.filled.filter(function (s) { return [1, 2, 3].some(function (k) { return !X.P[s]["skill" + k]; }); }));
  var logBox = log.length > 0 && (
    <div className={"bs-log" + (out ? " bs-logend" : "")}>
      {out && (<div className="bs-sum">
        <span>{"4번 돌린 결과"}</span><b className={gain >= 0 ? "bs-plus" : "bs-minus"}>{"TOTAL " + sg(gain)}</b>
        <small>{"대박 " + cnt("jackpot") + " · 이득 " + cnt("up") + (cnt("same") ? " · 그대로 " + cnt("same") : "") + " · 손해 " + cnt("down")}</small>
      </div>)}
      <ol>{log.map(function (x, i) {
        return (<li key={i}><i>{i + 1}</i><img src={iconOf(x.to, x.cat)} alt="" /><span>{x.who}<small>{nm(x.from) + " → "}<b>{nm(x.to)}</b></small></span><em style={{ color: x.kind === "down" ? "var(--bs-minus)" : KIND[x.kind].c }}>{sg(x.d)}</em></li>);
      })}</ol>
      <button className="bs-ghost" onClick={reset}>{"처음부터 다시"}</button>
    </div>);

  return (
    <div className="bs-back" onClick={st || log.length ? undefined : p.onClose}>
      <style>{CSS}</style>
      <div className={"bs-box" + (mob ? " bs-mob" : st || scr ? " bs-tall" : "")} role="dialog" aria-modal="true" aria-label="전구갈이 추천" onClick={function (e) { e.stopPropagation(); }}>
        <header className="bs-head">
          <div>
            <h2>{"💡 전구갈이 추천"}</h2>
            <p>{"게임에서는 한 번 바꾸면 되돌릴 수 없어요. 여기서는 몇 번을 돌려도 내 덱이 안 바뀌어요."}</p>
          </div>
          <button className="bs-x" onClick={p.onClose} aria-label="닫기">{"✕"}</button>
        </header>

        <div className="bs-bar">
          <div className="bs-tot"><small>{"TOTAL"}</small><b>{num(X0.total + gain)}</b>{log.length ? <em className={gain >= 0 ? "bs-plus" : "bs-minus"}>{sg(gain)}</em> : null}</div>
          <div className="bs-ch" aria-label={"남은 기회 " + left + "번"}>
            {[0, 1, 2, 3].map(function (i) { return (<span key={i} className={i < log.length ? "bs-used" : ""}><i>{"💡"}</i><small>{i === 0 ? "무료" : "스타"}</small></span>); })}
          </div>
        </div>

        {cur && (
          <nav className="bs-nav" aria-label="선수 이동">
            <button ref={backBtn} className="bs-navb" onClick={closePl}>{"‹ 목록으로"}</button>
            <span>
              <button className="bs-navb" disabled={busy || pos <= 0} onClick={function () { move(-1); }} aria-label="이전 선수">{"‹"}</button>
              <b>{(sel.g === "all" ? "" : GRP.filter(function (g) { return g[0] === sel.g; })[0][1] + " ") + (pos + 1) + " / " + order.length}</b>
              <button className="bs-navb" disabled={busy || pos >= order.length - 1} onClick={function () { move(1); }} aria-label="다음 선수">{"›"}</button>
            </span>
          </nav>)}

        <div className="bs-body" ref={body}>
          {cur && !busy && (
            <PlayerView key={cur.slot} op={cur} ops={mine} dir={sel.dir} mobile={mob} light={p.light} photoOf={p.photoOf} onRoll={roll} onSkill={pickK}
              rank={R.top.indexOf(cur) >= 0 ? MEDAL[R.top.indexOf(cur)] + " 추천" : "기댓값 " + R.all.length + "칸 중 " + (R.all.indexOf(cur) + 1) + "번째"} />)}
          {busy && cur && <p className="bs-wait" role="status"><Bulb size={62} state="dying" /><span>{"다시 계산하고 있어요…"}</span></p>}
          {cur && logBox}

          {/* 선수 화면을 보는 동안에는 숨기기만 한다 — 펼쳐 둔 것과 보던 자리가 그대로 남게 */}
          <div className={"bs-list" + (keep.current.seen ? " bs-mv-back" : "")} style={cur ? { display: "none" } : undefined}>
          {!cur && logBox}

          {busy && <p className="bs-wait" role="status"><Bulb size={62} state="dying" /><span>{out ? "정리하고 있어요…" : "다음 추천을 계산하고 있어요…"}</span></p>}
          {!busy && !out && (!X.ok
            ? <p className="bs-empty">{"이 덱은 TOTAL을 계산할 수 없어요. 타자 자리에 투수가 있거나 투수 자리에 타자가 있는지 라인업을 확인해 주세요."}</p>
            : X.ready.length === 0
            ? <p className="bs-empty">{"스킬 3개를 다 넣은 선수가 없어요. '내 선수'에서 스킬을 먼저 넣어 주세요."}</p>
            : (<React.Fragment>
              {R.top.length > 0 && <div className="bs-jump"><b>{"추천 " + R.top.length + "명"}</b><button className="bs-link" onClick={jump}>{"다른 선수 고르기 ↓"}</button></div>}
              {X.ready.length < X.filled.length && <p className="bs-partial">{"스킬을 다 넣은 " + X.ready.length + "명만 봤어요."}</p>}
              {R.top.map(function (op, i) {
                return <Pick key={op.slot + op.k + op.cur.name} op={op} ops={R.all.filter(function (x) { return x.slot === op.slot; })} i={i} mobile={mob} light={p.light} photoOf={p.photoOf} onRoll={roll} onOpen={openPl} />;
              })}
              {R.top.length < 3 && (
                <div className="bs-none"><b>{R.top.length ? (R.top.length + 1) + "순위부터는 추천할 카드가 없어요" : log.length ? "여기서 멈추는 게 좋아요" : "지금은 추천할 카드가 없어요"}</b>
                  <span>{WHY[R.why]}</span>
                  {R.next && <button className="bs-link" onClick={function () { openPl(R.next.slot, R.next.k); }}>{"다음 후보 " + R.next.card.pl.name + " " + nm(R.next.cur.name) + " " + sg(R.next.ev) + " ›"}</button>}</div>)}
            </React.Fragment>))}

          {!busy && !out && R.all.length > 0 && (
            <div className="bs-all" ref={all}>
              <button className="bs-allbtn" aria-expanded={opened} onClick={function () { setShowAll(!opened); }}>{(opened ? "▴ " : "▾ ") + "다른 선수 고르기 (" + slotsOf(R.all).length + "명 · " + R.all.length + "칸)"}</button>
              {opened && (<React.Fragment>
                <div className="bs-flt" role="group" aria-label="보직">
                  {GRP.map(function (g) {
                    var n = inGrp(R.all, g[0]).length;
                    return <button key={g[0]} aria-pressed={grp === g[0]} disabled={!n} onClick={function () { setGrp(g[0]); }}>{g[1]}<small>{n}</small></button>;
                  })}
                </div>
                <p className="bs-hint">{"선수를 누르면 그 선수 화면이 열려요. '돌리기'는 바로 돌려요."}</p>
                <Rows list={rows} top={R.top} onOpen={function (slot, k) { openPl(slot, k, grp); }} onRoll={roll} />
                {noBulb && <p className="bs-hint">{"바꿀 수 있는 메이저가 없는 선수: " + noBulb}</p>}
                {noSkill && <p className="bs-hint">{"스킬 3개를 다 안 넣은 선수: " + noSkill}</p>}
              </React.Fragment>)}
            </div>)}

          <p className="bs-foot">{"기댓값은 나올 수 있는 스킬을 하나씩 넣어 덱 TOTAL을 다시 계산한 평균이에요. 타순 · 투수 역할 가중치, 이 자리 포특, 타순 스킬, 발사각, 팀 버프가 들어가요. 모든 메이저가 같은 확률로 나오고 스킬 레벨은 그대로라고 봤어요. 게임에서 바꾼 뒤 덱에 새 스킬을 넣고 다시 열면 다음 추천이 나와요. 공지 일정표로는 스킬 마블이 12월 2일부터 22일까지예요."}</p>
          </div>
        </div>

        {st && <Stage key={st.id} op={st.op} res={st.res} total={X0.total + gain} left={left} mobile={mob} photoOf={p.photoOf} tierOf={view.tierOf} onNext={next} onReset={reset} />}
      </div>
    </div>
  );
}

var CSS = "\
.bs-back{position:fixed;inset:0;z-index:230;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center;padding:18px;--bs-plus:#6FD08C;--bs-minus:#F08A84;--bs-gold:#FFC93C;}\
.light .bs-back{--bs-plus:#1b7f3b;--bs-minus:#c0392b;--bs-gold:#b45309;}\
.bs-box,.bs-box *{box-sizing:border-box;}\
.bs-box{position:relative;display:flex;flex-direction:column;width:100%;max-width:640px;max-height:min(920px,calc(100vh - 36px));background:linear-gradient(var(--card),var(--card)),var(--bg);border:1px solid var(--bd);border-radius:16px;overflow:hidden;color:var(--t1);font-size:14px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere;box-shadow:0 24px 70px rgba(0,0,0,.55);}\
.bs-box.bs-tall{min-height:min(780px,calc(100vh - 36px));}\
.bs-box.bs-mob{position:fixed;inset:0;max-width:none;max-height:none;border:0;border-radius:0;padding-top:env(safe-area-inset-top,0px);}\
.bs-box button{font-family:inherit;cursor:pointer;color:inherit;}\
.bs-box button:focus-visible,.bs-box select:focus-visible{outline:2px solid var(--acc);outline-offset:2px;}\
.bs-box img{-webkit-user-drag:none;user-select:none;}\
.bs-plus{color:var(--bs-plus)!important;font-style:normal;}.bs-minus{color:var(--bs-minus)!important;font-style:normal;}.bs-zero{color:var(--t2)!important;font-style:normal;}\
.bs-dim{color:var(--t2);}\
.bs-head{display:flex;justify-content:space-between;gap:12px;padding:14px 16px 10px;}\
.bs-head h2{margin:0;font-size:18px;font-weight:800;letter-spacing:-.01em;}\
.bs-head p{margin:3px 0 0;font-size:12.5px;color:var(--t2);}\
.bs-x{flex:none;width:34px;height:34px;border:0;border-radius:8px;background:transparent;color:var(--t2)!important;font-size:17px;}\
.bs-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 16px 10px;border-bottom:1px solid var(--bd);}\
.bs-tot{display:flex;align-items:baseline;gap:8px;}\
.bs-tot small{font-size:11px;color:var(--t2);letter-spacing:.06em;}\
.bs-tot b{font-family:var(--m);font-size:22px;font-weight:800;color:var(--acc);font-variant-numeric:tabular-nums;}\
.bs-tot em{font-family:var(--m);font-weight:700;font-size:14px;}\
.bs-ch{display:flex;gap:6px;}\
.bs-ch span{display:flex;flex-direction:column;align-items:center;line-height:1.1;}\
.bs-ch i{font-style:normal;font-size:19px;filter:drop-shadow(0 0 6px rgba(255,201,60,.75));}\
.bs-ch small{font-size:10px;color:var(--t2);margin-top:2px;}\
.bs-ch .bs-used i{filter:grayscale(1) brightness(.55);}.bs-ch .bs-used small{opacity:.5;}\
.bs-body{flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:12px 16px 18px;display:flex;flex-direction:column;gap:12px;}\
.bs-list{display:flex;flex-direction:column;gap:12px;}\
.bs-body>*,.bs-list>*{flex:none;}\
.bs-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid var(--bd);}\
.bs-nav>span{display:flex;align-items:center;gap:4px;}\
.bs-nav b{min-width:54px;text-align:center;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;}\
.bs-navb{min-width:40px;min-height:36px;padding:4px 10px;border:1px solid var(--bd);border-radius:9px;background:var(--inner);font-size:13.5px;font-weight:700;white-space:nowrap;}\
.bs-nav>span .bs-navb{padding:0 0 4px;font-size:27px;font-weight:500;line-height:1;}\
.bs-navb:disabled{opacity:.35;cursor:default;}\
.bs-mv-in{animation:bsMvN .26s cubic-bezier(.2,.8,.3,1) both;}.bs-mv-next{animation:bsMvN .22s cubic-bezier(.2,.8,.3,1) both;}.bs-mv-prev,.bs-mv-back{animation:bsMvP .22s cubic-bezier(.2,.8,.3,1) both;}\
@keyframes bsMvN{from{opacity:0;transform:translateX(34px)}to{opacity:1;transform:none}}@keyframes bsMvP{from{opacity:0;transform:translateX(-34px)}to{opacity:1;transform:none}}\
.bs-mob .bs-body{padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));}\
.bs-card{border:1px solid var(--bd);border-radius:14px;background:var(--inner);overflow:hidden;}\
.bs-card0{border-color:rgba(255,201,60,.5);}\
.bs-card>*{margin-left:14px;margin-right:14px;}\
.bs-chead{display:flex;align-items:center;gap:11px;padding-top:12px;}\
.bs-photo{flex:none;display:block;border:1.5px solid;border-radius:8px;overflow:hidden;position:relative;}\
.bs-photo img{position:absolute;left:50%;top:4%;height:150%;width:auto;max-width:none;transform:translateX(-50%);}\
.bs-card>.bs-go{width:100%;margin:0;padding:12px 14px 4px;border:0;background:none;text-align:left;transition:background .15s;}\
.bs-arw{font-style:normal;font-weight:700;color:var(--t2);margin-left:4px;}\
.bs-pv{border-color:var(--ct);background:linear-gradient(180deg,color-mix(in srgb,var(--ct) 13%,transparent),transparent 200px),var(--inner);}\
.bs-pv .bs-name{font-size:22px;}.bs-pv .bs-name small{font-size:13px;}.bs-pv .bs-sub{font-size:13px;}.bs-pv .bs-rank{font-size:12.5px;color:var(--bs-gold);}\
.bs-pv .bs-ev b{font-size:34px;}.bs-pv .bs-photo{border-radius:11px;}.bs-pv .bs-row{margin-top:10px;}\
.bs-who{flex:1;min-width:0;}\
.bs-rank,.bs-sub{display:block;}\
.bs-rank{font-size:11.5px;font-weight:800;color:var(--bs-gold);}\
.bs-card1 .bs-rank,.bs-card2 .bs-rank{color:var(--t2);}\
.bs-name{font-size:17px;font-weight:800;line-height:1.25;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 7px;}\
.bs-name small{font-size:12px;font-weight:700;}\
.bs-sub{font-size:12px;color:var(--t2);margin-top:1px;}\
.bs-ev{text-align:right;flex:none;}\
.bs-ev small{display:block;font-size:11px;color:var(--t2);}\
.bs-ev b{font-family:var(--m);font-size:27px;line-height:1.15;font-weight:800;color:var(--bs-plus);font-variant-numeric:tabular-nums;}\
.bs-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px;margin-bottom:6px;align-items:start;}\
.bs-slot{display:flex;flex-direction:column;align-items:center;min-width:0;padding:0 2px 8px;border:1px solid transparent;border-radius:12px;background:none;text-align:center;}\
.bs-hot{border-color:rgba(255,201,60,.35);background:rgba(255,201,60,.05);transition:background .2s,border-color .2s;}\
@media (hover:hover){.bs-hot:hover{background:rgba(255,201,60,.13);border-color:rgba(255,201,60,.8);}.bs-can:hover{border-color:rgba(127,140,160,.55);background:rgba(127,140,160,.1);}.bs-card>.bs-go:hover,.bs-li>.bs-lm:hover{background:rgba(127,140,160,.12);}.bs-navb:hover:not(:disabled),.bs-mini:hover:not(:disabled){border-color:var(--t2);}}\
.bs-sn{margin-top:5px;font-size:13px;font-weight:700;line-height:1.25;word-break:keep-all;}\
.bs-sv{font-size:11.5px;color:var(--t2);font-variant-numeric:tabular-nums;}.bs-sv b{color:var(--t1);}\
.bs-tap{margin-top:5px;padding:3px 10px;border-radius:20px;background:var(--acc);color:var(--acc-ink);font-size:11.5px;font-weight:800;}\
.bs-tap.bs-alt{background:transparent;color:var(--t1);border:1px solid var(--t2);padding:2px 9px;white-space:nowrap;}.bs-alt b{margin-left:5px;font-family:var(--m);}\
.bs-cant{margin-top:7px;font-size:11.5px;color:var(--t2);}\
.bs-no{margin-top:0;margin-bottom:8px;padding:7px 11px;border-radius:9px;border:1px dashed var(--bd);font-size:12.5px;color:var(--t2);}\
.bs-bulb{position:relative;display:block;width:var(--s);height:calc(var(--s)*1.28 + 12px);--g:255,213,79;--a:.5;flex:none;}\
.bs-wire{position:absolute;left:50%;top:0;width:2px;height:15px;margin-left:-1px;background:var(--t2);opacity:.55;}\
.bs-svg{position:absolute;left:0;top:12px;width:100%;height:calc(var(--s)*1.28);overflow:visible;}\
.bs-gl{fill:rgba(var(--g),calc(var(--a)*.5));stroke:rgba(var(--g),calc(.25 + var(--a)));stroke-width:2;}\
.bs-hi{fill:none;stroke:#fff;stroke-opacity:.5;stroke-width:3.5;stroke-linecap:round;}\
.bs-cp{fill:#8d97a6;}.bs-th{stroke:#5b6472;stroke-width:2.4;fill:none;}\
.bs-halo{position:absolute;left:50%;top:calc(12px + var(--s)*.75);width:calc(var(--s)*1.5);height:calc(var(--s)*1.5);transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(var(--g),calc(var(--a)*.62)),rgba(var(--g),0) 66%);pointer-events:none;}\
.bs-core{position:absolute;left:50%;top:calc(12px + var(--s)*.765);width:66%;transform:translate(-50%,-50%);display:grid;place-items:center;}\
.bs-core>img{width:100%;height:auto;display:block;}\
.bs-q{font-family:var(--h);font-size:calc(var(--s)*.34);color:var(--t2);opacity:.7;}\
.bs-lock{position:absolute;right:2%;top:calc(12px + var(--s)*.2);font-size:calc(var(--s)*.19);line-height:1;}\
.bs-weak{--g:150,166,190;--a:.16;}.bs-weak .bs-core{opacity:.8;}\
.bs-off{--g:120,135,160;--a:.1;}.bs-off .bs-halo,.bs-down .bs-halo{opacity:0;}\
.bs-dying{--a:.34;}.bs-dying .bs-halo{animation:bsFl 2.6s linear infinite;}.bs-dying .bs-core{animation:bsFi 2.6s linear infinite;}\
.bs-jackpot{--g:255,201,60;--a:1;}.bs-up{--g:255,222,130;--a:.75;}\
.bs-same{--g:200,206,216;--a:.3;}.bs-down{--g:110,124,148;--a:.12;}.bs-down .bs-core{filter:grayscale(.75) brightness(.72);}\
@keyframes bsFl{0%,52%,100%{opacity:.95}54%{opacity:.1}57%{opacity:.8}60%{opacity:.05}67%{opacity:.6}70%{opacity:.15}76%{opacity:.9}}\
@keyframes bsFi{0%,52%,100%{opacity:1}54%{opacity:.35}57%{opacity:.95}60%{opacity:.3}67%{opacity:.8}70%{opacity:.4}76%{opacity:1}}\
.bs-fx{display:flex;align-items:stretch;gap:4px;margin-top:2px;margin-bottom:8px;}\
.bs-fc{flex:1 1 0;min-width:0;padding:6px 4px;border-radius:9px;background:var(--inner);border:1px solid var(--bd);text-align:center;display:flex;flex-direction:column;justify-content:center;}\
.bs-fc small{font-size:11px;color:var(--t2);line-height:1.25;word-break:keep-all;}\
.bs-fc b{font-family:var(--m);font-size:17px;line-height:1.35;font-variant-numeric:tabular-nums;}\
.bs-fc span{font-size:10.5px;color:var(--t2);line-height:1.3;word-break:keep-all;}\
.bs-fw{border-color:rgba(79,195,247,.45);}.bs-fw b{color:var(--vf-info);}\
.bs-ft{border-color:rgba(111,208,140,.5);}.bs-ft b{color:var(--bs-plus);}.bs-ft.bs-ftn{border-color:var(--bd);}\
.bs-fo{font-style:normal;font-weight:800;align-self:center;color:var(--t2);font-size:15px;}\
.bs-pt{font-size:12.5px;margin-bottom:9px;}\
.bs-pthead{display:flex;flex-wrap:wrap;align-items:center;gap:5px 7px;}\
.bs-ptlab{font-weight:800;}\
.bs-chip{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:7px;background:rgba(79,195,247,.12);border:1px solid rgba(79,195,247,.35);}\
.bs-chip b{color:var(--vf-info);font-family:var(--m);}\
.bs-ptmsg{margin-top:4px;color:var(--t2);}\
.bs-link{border:0;background:none;padding:4px 2px;color:var(--vf-info)!important;font-size:12.5px;font-weight:700;text-decoration:underline;text-underline-offset:3px;}\
.bs-mini{border:1px solid var(--bd);background:var(--inner);border-radius:7px;padding:5px 9px;font-size:12px;font-weight:700;min-height:32px;white-space:nowrap;}\
.bs-mini:disabled{opacity:.4;cursor:default;}\
.bs-oddsbar{display:flex;gap:2px;height:9px;border-radius:5px;overflow:hidden;}\
.bs-oddsbar i{flex-basis:0;min-width:2px;}\
.bs-oddstxt{display:flex;justify-content:space-between;gap:8px;margin-top:5px;font-size:12px;color:var(--t2);}\
.bs-oddstxt i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;}\
.bs-oddstxt b{color:var(--t1);font-family:var(--m);}\
.bs-ends{display:flex;flex-wrap:wrap;align-items:center;gap:3px 14px;margin-top:8px;margin-bottom:11px;font-size:12.5px;color:var(--t2);}\
.bs-ends b{color:var(--t1);}.bs-ends em{font-family:var(--m);font-weight:700;}.bs-ends .bs-link{margin-left:auto;}\
.bs-outs{margin-bottom:13px;}\
.bs-outs ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1px 14px;}\
.bs-o{display:flex;align-items:center;gap:8px;padding:3px 0;min-width:0;}\
.bs-o img{width:32px;height:32px;flex:none;}\
.bs-oname{flex:1;min-width:0;font-size:13px;font-weight:600;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;}\
.bs-oname small{font-size:11px;font-weight:400;color:var(--t2);}.bs-oname em{font-style:normal;color:var(--vf-info);margin-left:5px;font-weight:700;}\
.bs-os{font-size:12px;color:var(--t2);font-variant-numeric:tabular-nums;}\
.bs-od{width:52px;text-align:right;font-family:var(--m);font-size:13px;}\
.bs-o-jackpot .bs-od{color:var(--bs-gold);}.bs-o-up .bs-od{color:var(--bs-plus);}.bs-o-same .bs-od{color:var(--t2);}.bs-o-down .bs-od{color:var(--bs-minus);}.bs-o-down img{filter:grayscale(.7);opacity:.8;}\
.bs-now{display:flex;align-items:center;gap:8px;margin:7px 0;font-size:12px;font-weight:800;color:var(--acc);}\
.bs-now::before,.bs-now::after{content:'';flex:1;border-top:1.5px dashed var(--acc);opacity:.6;}\
.bs-note,.bs-foot,.bs-partial{margin:8px 0 0;font-size:12px;color:var(--t2);}\
.bs-foot{border-top:1px solid var(--bd);padding-top:10px;margin-top:2px;}\
.bs-none{padding:12px 14px;border:1px dashed var(--bd);border-radius:12px;font-size:13px;display:flex;flex-direction:column;gap:2px;}\
.bs-none span{color:var(--t2);}.bs-none .bs-link{align-self:flex-start;text-align:left;}\
.bs-wait{display:flex;flex-direction:column;align-items:center;gap:10px;margin:0;padding:26px 10px 34px;color:var(--t2);}\
.bs-empty{padding:24px 10px;text-align:center;color:var(--t2);}\
.bs-log{border:1px solid var(--bd);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;align-items:stretch;}\
.bs-logend{border-color:rgba(255,201,60,.55);}\
.bs-log ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;}\
.bs-log li{display:flex;align-items:center;gap:8px;}\
.bs-log li>i{font-style:normal;width:16px;font-size:12px;color:var(--t2);font-family:var(--m);}\
.bs-log li img{width:32px;height:32px;}\
.bs-log li span{flex:1;min-width:0;font-weight:700;font-size:13px;line-height:1.3;}\
.bs-log li small{display:block;font-weight:400;font-size:12px;color:var(--t2);}.bs-log li small b{color:var(--t1);}\
.bs-log li em{font-style:normal;font-family:var(--m);font-weight:800;}\
.bs-sum{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 10px;padding-bottom:8px;border-bottom:1px solid var(--bd);}\
.bs-sum span{font-weight:800;}.bs-sum b{font-family:var(--m);font-size:22px;}.bs-sum small{width:100%;color:var(--t2);font-size:12.5px;}\
.bs-main,.bs-ghost{border-radius:10px;padding:11px 16px;font-size:14px;font-weight:800;min-height:44px;}\
.bs-main{border:0;background:linear-gradient(135deg,#FFE08A,#FFC93C);color:#1a1300!important;box-shadow:0 4px 16px rgba(255,201,60,.35);}\
.bs-ghost{border:1px solid var(--bd);background:transparent;color:var(--t2)!important;}\
.bs-allbtn{width:100%;border:1px solid var(--bd);background:var(--inner);border-radius:10px;padding:10px;font-size:13px;font-weight:700;min-height:42px;}\
.bs-flt{display:flex;gap:6px;margin-top:8px;}\
.bs-flt button{flex:1 1 0;min-width:0;min-height:38px;padding:4px 2px;border:1px solid var(--bd);border-radius:9px;background:transparent;font-size:13px;font-weight:700;color:var(--t2);}\
.bs-flt small{margin-left:4px;font-size:11px;font-weight:400;font-variant-numeric:tabular-nums;}\
.bs-flt button[aria-pressed=true]{border-color:var(--acc);color:var(--acc);}.bs-flt button:disabled{opacity:.4;cursor:default;}\
.bs-jump{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:-4px 2px;font-size:13px;}\
.bs-hint{margin:8px 0 0;font-size:12px;color:var(--t2);}\
.bs-ls{margin-top:8px;border:1px solid var(--bd);border-radius:10px;overflow:hidden;font-size:13px;line-height:1.35;font-variant-numeric:tabular-nums;}\
.bs-li{display:flex;align-items:center;gap:6px;padding-right:8px;}\
.bs-li+.bs-li{border-top:1px solid var(--bd);}\
.bs-li.bs-top{background:rgba(255,201,60,.08);}\
.bs-lm{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1.05fr) 30px minmax(0,1.25fr) minmax(0,1fr) 44px 50px 54px;grid-template-areas:'n c k w d e p';align-items:center;gap:0 8px;padding:7px 0 7px 10px;border:0;background:none;text-align:left;font-size:inherit;line-height:inherit;font-variant-numeric:inherit;}\
.bs-lm small{display:block;font-size:11px;font-weight:400;color:var(--t2);}\
.bs-lc{grid-area:c;width:30px;height:30px;}.bs-ln{grid-area:n;}.bs-lk{grid-area:k;}.bs-lw{grid-area:w;}.bs-ld{grid-area:d;}.bs-le{grid-area:e;font-size:14px;}.bs-lp{grid-area:p;}\
.bs-ln,.bs-lk,.bs-lw{min-width:0;}\
.bs-li .bs-lm:focus-visible,.bs-card .bs-go:focus-visible{outline-offset:-2px;}\
.bs-lh{font-size:11px;font-weight:700;color:var(--t2);}.bs-lh .bs-lk{grid-column:2/4;}.bs-lh .bs-le{font-size:11px;}.bs-lh .bs-lm{padding-top:6px;padding-bottom:6px;}.bs-lh .bs-mini{visibility:hidden;min-height:0;padding-top:0;padding-bottom:0;}\
.bs-stage{position:absolute;inset:0;z-index:5;overflow:hidden;overflow:clip;color:#e6edf3;background:radial-gradient(circle at 50% 36%,#1d2635,#0b0f16 68%);transition:background .5s;--t1:#e6edf3;--t2:#9aa5b5;--bd:rgba(255,255,255,.14);--bs-plus:#6FD08C;--bs-minus:#F08A84;}\
.bs-stin{position:absolute;inset:0;z-index:1;overflow-y:auto;display:flex;flex-direction:column;align-items:center;padding:calc(14px + env(safe-area-inset-top,0px)) 14px calc(18px + env(safe-area-inset-bottom,0px));}\
.bs-stin::before,.bs-stin::after{content:'';flex:1 1 0;}\
.bs-stin>*{flex:none;}\
.bs-st-run{cursor:pointer;}\
.bs-st-jackpot{background:radial-gradient(circle at 50% 36%,#6d4d08,#1c1503 46%,#0b0903 78%);}\
.bs-st-up{background:radial-gradient(circle at 50% 36%,#3a3a1c,#14180f 52%,#0b0f16 80%);}\
.bs-st-down{background:radial-gradient(circle at 50% 36%,#141a24,#07090d 60%);animation:bsShake .42s;}\
@keyframes bsShake{0%,100%{transform:none}18%{transform:translate(-7px,2px)}36%{transform:translate(6px,-3px)}54%{transform:translate(-5px,2px)}74%{transform:translate(3px,-1px)}}\
.bs-cv{position:absolute;inset:0;z-index:2;width:100%;height:100%;pointer-events:none;}\
.bs-rays{position:absolute;width:1100px;height:1100px;margin:-550px 0 0 -550px;border-radius:50%;background:repeating-conic-gradient(rgba(255,214,90,.2) 0 8deg,transparent 8deg 20deg);-webkit-mask:radial-gradient(circle,#000 6%,transparent 62%);mask:radial-gradient(circle,#000 6%,transparent 62%);animation:bsRay 22s linear infinite,bsFade .5s both;pointer-events:none;}\
@keyframes bsRay{to{transform:rotate(360deg)}}@keyframes bsFade{from{opacity:0}to{opacity:1}}\
.bs-sttop{display:flex;align-items:center;gap:10px;margin-bottom:10px;text-align:left;}\
.bs-sttop b{display:block;font-size:15px;line-height:1.3;}.bs-sttop span span,.bs-sttop div span{font-size:12px;color:var(--t2);}\
.bs-strow{display:flex;align-items:flex-start;justify-content:center;gap:clamp(4px,3vw,26px);width:100%;}\
.bs-side{display:flex;flex-direction:column;align-items:center;width:clamp(54px,18vw,104px);opacity:.82;}\
.bs-side>span:last-child{font-size:11.5px;color:var(--t2);text-align:center;line-height:1.25;margin-top:4px;word-break:keep-all;}\
.bs-hub{flex:none;}\
.bs-pop{animation:bsPop .52s both;}\
.bs-pop .bs-halo,.bs-pop .bs-core{animation-duration:.5s;}\
@keyframes bsPop{0%,72%{transform:none;opacity:1}78%{filter:brightness(2.4)}86%{filter:brightness(.4)}100%{transform:translateY(26px) rotate(10deg);opacity:0;filter:brightness(.3)}}\
.bs-in{animation:bsIn .42s cubic-bezier(.2,.9,.3,1.15) both;}\
@keyframes bsIn{from{transform:translateY(-70px) rotate(-26deg);opacity:0}to{transform:none;opacity:1}}\
.bs-win{display:block;overflow:hidden;border-radius:50%;-webkit-mask:linear-gradient(transparent,#000 16%,#000 84%,transparent);mask:linear-gradient(transparent,#000 16%,#000 84%,transparent);}\
.bs-reel{display:block;will-change:transform;}.bs-reel img{display:block;}\
.bs-spin .bs-gl{animation:bsGl .5s linear infinite alternate;}@keyframes bsGl{from{stroke-opacity:.4}to{stroke-opacity:1}}\
.bs-lit{animation:bsLit .5s cubic-bezier(.2,1.2,.3,1) both;}\
@keyframes bsLit{0%{transform:scale(.86);filter:brightness(3)}55%{transform:scale(1.07)}100%{transform:none;filter:none}}\
.bs-lit.bs-down{animation:bsDead .8s both;}\
@keyframes bsDead{0%{filter:brightness(2.2)}12%{filter:brightness(.3)}24%{filter:brightness(1.7)}36%,100%{filter:none}}\
.bs-resw{width:100%;min-height:302px;display:flex;flex-direction:column;align-items:center;}\
.bs-skip{margin-top:22px;font-size:12.5px;color:var(--t2);}\
.bs-res{display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;max-width:430px;margin-top:6px;animation:bsUp .45s .12s both;}\
@keyframes bsUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}\
.bs-rt{font-size:17px;font-weight:800;}\
.bs-rn{font-size:28px;font-weight:900;line-height:1.25;letter-spacing:-.02em;}\
.bs-rn small{font-size:14px;font-weight:700;color:var(--t2);margin-left:8px;letter-spacing:0;}\
.bs-rk{font-size:13px;color:var(--t2);}\
.bs-rs{width:100%;margin:12px 0 14px;border:1px solid var(--bd);border-radius:12px;background:rgba(0,0,0,.28);}\
.bs-rs>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:8px 14px;}\
.bs-rs>div+div{border-top:1px solid var(--bd);}\
.bs-rs small{font-size:12.5px;color:var(--t2);}\
.bs-rs span{font-family:var(--m);font-size:14px;font-variant-numeric:tabular-nums;}\
.bs-rs b{font-size:19px;}.bs-rs em{font-size:15px;font-weight:800;margin-left:9px;}\
.bs-btns{display:flex;gap:8px;width:100%;}.bs-btns .bs-main{flex:1;}\
@media (max-width:560px){\
.bs-head{padding:12px 14px 8px;}.bs-bar{padding:6px 14px 9px;}.bs-body{padding-left:12px;padding-right:12px;}\
.bs-card>*{margin-left:11px;margin-right:11px;}\
.bs-fx{flex-wrap:wrap;}.bs-fc{flex:1 1 28%;}.bs-fc span{font-size:10.5px;}.bs-fc b{font-size:16px;}\
.bs-ft{flex-basis:100%;flex-direction:row;align-items:baseline;gap:9px;flex-wrap:wrap;}.bs-fx>.bs-fo:nth-last-child(2){display:none;}\
.bs-ev b{font-size:23px;}.bs-tot b{font-size:20px;}\
.bs-ends .bs-link{margin-left:0;}\
.bs-card>.bs-go{padding:11px 11px 4px;}\
.bs-pv .bs-chead{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;}.bs-pv .bs-photo{grid-row:1/3;}.bs-pv .bs-who{align-self:end;}\
.bs-pv .bs-ev{align-self:start;display:flex;align-items:baseline;gap:8px;text-align:left;}.bs-pv .bs-ev b{font-size:26px;}.bs-pv .bs-name{font-size:20px;}\
.bs-li.bs-lh{display:none;}.bs-lh+.bs-li{border-top:0;}\
.bs-lm{grid-template-columns:34px auto minmax(0,1fr) auto;grid-template-areas:'c n n e' 'c k k p' 'c d w w';gap:1px 6px;padding:8px 0 8px 9px;}\
.bs-lc{width:34px;height:34px;margin-right:2px;}.bs-le{font-size:16px;line-height:1.2;}\
.bs-le,.bs-lp{text-align:right;}.bs-lp,.bs-ld,.bs-lw{font-size:11.5px;color:var(--t2);}\
.bs-lp::before{content:'오름 ';}.bs-ld::before{content:'점수 차 ';}\
.bs-lm small{display:inline;margin-left:5px;font-size:11.5px;white-space:nowrap;}\
.bs-rn{font-size:25px;}}\
@media (max-width:350px){.bs-tap.bs-alt{padding:2px 5px;font-size:10.5px;}.bs-alt b{margin-left:3px;}.bs-li{gap:4px;padding-right:6px;}.bs-li .bs-mini{padding-left:7px;padding-right:7px;}}\
@media (prefers-reduced-motion:reduce){.bs-box *{animation:none!important;transition:none!important;}}\
";
