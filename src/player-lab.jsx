/* 🧑‍🔬 선수 연구소 — 덱 연구소 하위 탭 (2026-11-29 기획 · 11-30 사용자 확정)
   "어떤 선수카드가 가장 좋냐" — 키운 정도 · 팀 · 연도덱 같은 상황마다 포지션별로 줄 세워 한눈에.
   - 점수 = 라인업 화면의 선수 점수 눈금(타순 배율 전). 계산은 deck-manager.jsx 의 plabScore(덱 연구소 표준 점수와 같은 길):
     강화 · 각성 최고 · 잠재력 1칸 SR+ 는 골글 · 국대 투수 0.1% · 시그 · 국대 타자 1% 까지(그 아래 SR) · 올스타는 A 까지 · 라이브는 최저 C(deck-manager.jsx plabPotRule) · 세트덱 200 · 셋포 = in100 상위 덱이 가장 많이 고른 구간(TOTAL 이 대개 가장 높은 쪽) · 발사각 포함 ·
     타순 효과 · 타순 구간은 뺌(카드 자체 값)
   - 키운 정도 = 스킬 · 훈련 · 특훈이 그 분위일 때 — 상위 0.1%(고점판독기와 같음) · 1% · 10%(기본) · 30%.
     이름은 숫자 그대로 쓴다(11-30 사용자: '지금 제일 센 카드' 같은 말은 어색 — 빠른 단추도 뺌)
   - 전체(팀 무관) = 모든 구단 카드를 한 줄로 — 점수는 카드마다 자기 구단 덱에 넣었을 때(타팀 −3 없음, 11-30 사용자: '팀 무관(자기 구단 덱)' 이름이 이상).
     팀을 고르면 그 덱 기준 — 타팀 시그 · 임팩 = FA, 국대 = WC,
     골글은 늘 선택 팀, 올스타는 그대로, 타팀 라이브는 넣을 수 없어 목록에서 빠진다 ·
     팀을 고르면 'FA 빼기' 단추가 나와 FA · WC 카드를 목록에서 뺄 수 있다(순위는 그대로, 12-10 고객센터 553d7392 · 사용자) ·
     임팩트 카드는 연도 자리에 임팩트 종류(좌완에이스 등)를 보인다(12-10 같은 글)
   - 연도덱 = 그 해 연도 구간을 켬(임팩트는 어느 연도든 받는다) · 같은 선수의 여러 카드는 모두 보인다 ·
     타자 · 투수 연도는 따로 기억 — 포지션을 바꿔도 같은 쪽 연도 그대로, 그 포지션에 그 해 카드가 없을 때만 비움(player-lab-year.js, 12-11 고객센터 2c4ae7b0)
   - 랭커 사용 = in100 최신 판의 덱이 라인업에 쓴 비율(player-lab-usage.js) — 구단을 고르면 그 구단 덱만, 5덱 미만이면 숨긴다(12-01 사용자)
   - 1 · 10 · 30% 의 스킬 조합 · 훈련 · 특훈은 player-lab-sets.js 의 대표 설정(11-30 사용자) — 화면에 보이는 설정 그대로 점수를 센다
   - 이 파일은 연구소에서 이 탭을 열 때만 받는다(React.lazy). 계산 · 도감 · 사진은 tools 로 받는다 */
import React from "react";
import { Pill, Seg } from "./skill-ui.jsx";
import { PLAB_SETS } from "./player-lab-sets.js";
import { PLAB_USE_MIN, plabUseCount, plabUseOf } from "./player-lab-usage.js";
import { plabPosChange, plabYearPick } from "./player-lab-year.js";

/* 상황 묶음 — 대표 설정 표를 늘 같이 넘긴다 */
var mkCtx = function (tools, team, year, isBat) { return tools.ctx(team, year, isBat, PLAB_SETS); };

var POS = [["ALL", "타자 전체"], ["C", "포수"], ["1B", "1루"], ["2B", "2루"], ["3B", "3루"], ["SS", "유격"], ["LF", "좌익"], ["CF", "중견"], ["RF", "우익"], ["DH", "지명"],
  ["선발", "선발"], ["중계", "중계"], ["마무리", "마무리"]];
var POS_NAME = { ALL: "타자 전체", C: "포수", "1B": "1루수", "2B": "2루수", "3B": "3루수", SS: "유격수", LF: "좌익수", CF: "중견수", RF: "우익수", DH: "지명타자", "선발": "선발", "중계": "중계", "마무리": "마무리" };
/* [값, 단추 이름, 마우스 올림, 상세 표 머리] */
var TOPS = [[0.1, "상위 0.1%", "스킬 · 훈련 · 특훈이 상위 0.1% — 고점판독기와 같음", "0.1%"], [1, "상위 1%", "스킬 · 훈련 · 특훈이 상위 1%", "1%"],
  [10, "상위 10%", "기본 — 스킬 · 훈련 · 특훈이 상위 10%(일반적으로 키운 경우)", "10%"], [30, "상위 30%", "스킬 · 훈련 · 특훈이 상위 30%", "30%"]];
var TOP_NAME = { 0.1: "상위 0.1%", 1: "상위 1%", 10: "상위 10%", 30: "상위 30%" };
var CTS = ["골든글러브", "시그니처", "임팩트", "국가대표", "라이브", "올스타"];
var KEEP = { pos: "SS", top: 10, team: "", year: "", yearBat: "", yearPit: "", ct: "", mine: false, noFa: false };     /* 다른 메뉴에 갔다 와도 고른 것 그대로 · year = 지금 쓰는 연도, yearBat · yearPit = 타자 · 투수 쪽에 기억한 연도 */
var CACHE = {};                                                                    /* 상황 → 줄 세운 목록 */
var PAGE = 50;
var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
var isBatPos = function (pos) { return ["선발", "중계", "마무리"].indexOf(pos) < 0; };
/* 고른 팀 덱에서 FA · 와일드카드가 되는 카드 — 타팀 시그 · 임팩 = FA, 타팀 국대 = WC (골글은 늘 선택 팀, 올스타 · 라이브는 아님).
   카드 줄의 FA · WC 표시와 'FA 빼기'가 같은 기준을 쓴다 (2026-12-10 고객센터 553d7392) */
/* 카드 줄의 연도 자리 — 임팩트는 연도가 없어서 종류(좌완에이스 등)를 대신 보인다(내 선수 화면과 같은 방식, 12-10 고객센터 553d7392 · 사용자) */
var yearOf = function (r) { return r.cardType === "임팩트" && r.impactType ? r.impactType : r.year; };
var faOf = function (r, team, tools) {
  if (!team || r.cardType === "골든글러브" || tools.teamKey(r.team) === team) return "";
  return r.cardType === "국가대표" ? "WC" : (r.cardType === "임팩트" || r.cardType === "시그니처") ? "FA" : "";
};

function cardsOf(dex, pos) {
  return dex.filter(function (r) {
    if (!r || !r.id) return false;
    if (pos === "ALL") return r.role === "타자";
    if (isBatPos(pos)) return r.role === "타자" && r.subPosition === pos;
    return r.role !== "타자" && (r.position === pos || (pos === "중계" && r.position !== "선발" && r.position !== "마무리"));
  });
}
/* 연도덱 고르기 칸 목록 — 그 포지션 카드의 연도(임팩트는 연도가 없어 뺌), 새 해부터 */
function yearsOf(dex, pos) {
  var c = {}; cardsOf(dex, pos).forEach(function (r) { if (r.year && r.cardType !== "임팩트") c[r.year] = (c[r.year] || 0) + 1; });
  return Object.keys(c).sort(function (a, b) { return b - a; });
}
/* 그 상황의 순위 — 한 번 센 것은 기억한다(도감 판 dv 가 바뀌면 새로) */
function rankOf(tools, dv, pos, top, team, year) {
  var key = [dv, pos, top, team || "-", year || "-"].join("|");
  if (CACHE[key]) return CACHE[key];
  var ctx = mkCtx(tools, team, year, isBatPos(pos));
  var list = [];
  cardsOf(tools.dex(), pos).forEach(function (r) {
    if (team && !tools.usable(r, team)) return;
    var s = tools.score(r, top, ctx);
    if (s) list.push({ r: r, s: s });
  });
  list.sort(function (a, b) { return (b.s.total - a.s.total) || String(a.r.name).localeCompare(String(b.r.name), "ko"); });
  var at = {}; list.forEach(function (x, i) { x.rank = i + 1; at[x.r.id] = i; });
  return (CACHE[key] = { list: list, at: at });
}
/* 랭커 사용 — 받아서 센 in100 판(판 id → 결과). 탭을 다시 열어도 또 받지 않는다 */
var USE = {};

function Thumb(p) {
  var r = p.r, z = p.z || 34, col = p.tools.ctColor[r.cardType] || "#888", url = p.tools.photo(r.name, r.team);
  var _e = React.useState(""); var bad = _e[0]; var setBad = _e[1];       /* 실패한 주소 — 주소가 바뀌면 다시 받아 본다 */
  return (<span style={{ display: "inline-flex", width: z, height: Math.round(z * 1.38), flexShrink: 0, borderRadius: 6, overflow: "hidden", border: "2px solid " + col,
    background: "linear-gradient(160deg, " + col + "33, var(--inner))", alignItems: "flex-end", justifyContent: "center" }}>
    {url && bad !== url ? <img src={url} alt="" loading="lazy" decoding="async" onError={function () { setBad(url); }} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
      : <span style={{ fontSize: Math.round(z * 0.42), fontWeight: 900, color: col, lineHeight: 1, paddingBottom: Math.round(z * 0.3) }}>{String(r.name || "?").slice(0, 1)}</span>}
  </span>);
}
function TypePill(p) {
  var col = p.tools.ctColor[p.r.cardType] || "var(--t2)";
  return <Pill color={col} style={{ fontSize: 10, padding: "0 6px", lineHeight: "15px" }}>{p.r.cardType === "골든글러브" ? "골글" : p.r.cardType === "국가대표" ? "국대" : p.r.cardType}</Pill>;
}
function Move(p) {
  if (p.d === null || p.d === undefined) return <span style={{ fontSize: 11, color: "var(--vf-info)", fontWeight: 800 }} title={p.tip}>{"새로"}</span>;
  if (!p.d) return <span style={{ fontSize: 11, color: "var(--td)" }} title={p.tip}>{"–"}</span>;
  var up = p.d > 0;
  return <span title={p.tip} style={{ fontSize: 11.5, fontWeight: 800, fontFamily: "var(--m)", color: up ? "var(--vf-ok)" : "var(--vf-err)", whiteSpace: "nowrap" }}>{(up ? "▲" : "▼") + Math.abs(p.d)}</span>;
}

/* ── 카드 상세 — 키운 정도 네 단계의 점수 · 순위 · 스킬 · 훈재분 · 잠재력, 지금 키운 정도의 설정(스킬 조합 · 훈련 배분 · 잠재력 등급), 강해지는 조건 ──
   2026-11-30 사용자: "유저가 차별화해서 키울 수 있는 건 스킬 · 훈재분 · 잠재력 — 몇 점인지 한눈에 딱, 세부적으로 그 수치와 스킬 설정도.
   시그 잠재력을 1% 까지 친다는 그런 내용은 없어도 될 듯" → 잠재력 규칙 줄은 뺐다(규칙은 맨 아래 설명 줄에만). 점수 나눔은 tools.parts(plabParts).
   1 · 10 · 30% 는 대표 설정(player-lab-sets.js)의 스킬 조합 · 정수 배분을 그대로 보여 준다(같은 날 사용자) */
var num = function (v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : f1(v); };
var sg = function (v) { return (v < 0 ? "−" : "+") + f1(Math.abs(v)); };
/* 배분 글자 — 타자 파 · 정 · 선 · 인 / 투수는 게임 순서(속 · 변 · 구 · 제), 0 인 구속은 뺀다. v = [파, 정, 선, 인] · [변, 구, 제, 속] */
function alloc(v, isBat) {
  if (isBat) return ["파", "정", "선", "인"].map(function (k, i) { return k + " " + num(v[i] || 0); }).join(" · ");
  return [[3, "속"], [0, "변"], [1, "구"], [2, "제"]].filter(function (q) { return q[0] !== 3 || v[3] > 0; }).map(function (q) { return q[1] + " " + num(v[q[0]] || 0); }).join(" · ");
}
function Detail(p) {
  var x = p.x, r = x.r, s = x.s, mob = p.mobile, tools = p.tools, isBat = r.role === "타자";
  var tops = TOPS.map(function (t) { var L = p.rankAt(t[0]); var i = L ? L.at[r.id] : undefined; return { t: t, row: i === undefined ? null : L.list[i] }; });
  /* 네 단계 점수 나눔 — 카드 하나라 바로 센다 */
  var parts = React.useMemo(function () { var c = mkCtx(tools, p.team, p.year, isBat); return TOPS.map(function (t) { return tools.parts ? tools.parts(r, t[0], c) : null; }); }, [r.id, p.team, p.year]);
  var ci = 0; TOPS.forEach(function (t, i) { if (t[0] === p.top) ci = i; });
  var cur = parts[ci];
  var hints = [];
  /* 키운 정도를 얼마나 타나 — 상위 0.1% ↔ 30% 차이를 이 포지션 위 50장 평균과 견줌 */
  var hi = tops[0].row, lo = tops[3].row;
  if (hi && lo) {
    var d = hi.s.total - lo.s.total, Lh = p.rankAt(0.1), Ll = p.rankAt(30), sum = 0, n = 0;
    if (Lh && Ll) Lh.list.slice(0, 50).forEach(function (y) { var j = Ll.at[y.r.id]; if (j !== undefined) { sum += y.s.total - Ll.list[j].s.total; n++; } });
    var avg = n ? sum / n : d;
    hints.push((d > avg + 1.5 ? "📈 키운 정도를 많이 타요" : d < avg - 1.5 ? "🛡 키운 정도를 덜 타요" : "키운 정도에 따른 차이는 보통이에요")
      + " — 상위 0.1% ↔ 30% " + f1(d) + "점(이 포지션 위 50장 평균 " + f1(avg) + "점)");
  }
  if (r.cardType === "임팩트") hints.push("📅 임팩트 — 어느 연도덱이든 연도 보너스를 받아요");
  else if (r.year && String(r.year) !== String(p.year || "")) {
    var Ly = p.rankAt(p.top, p.team, String(r.year)), j = Ly ? Ly.at[r.id] : undefined;
    if (j !== undefined) { var yy = Ly.list[j]; hints.push("📅 " + r.year + " 연도덱이면 " + f1(yy.s.total) + "점(" + (yy.s.total >= s.total ? "+" : "−") + f1(Math.abs(yy.s.total - s.total)) + ") · " + yy.rank + "위"); }
    else if (p.pending) hints.push("📅 " + r.year + " 연도덱 점수를 세는 중…");
  }
  if (!p.team) {
    if (r.cardType === "골든글러브") hints.push("🏟 골든글러브 — 어느 구단 덱이든 선택 팀이라 그대로예요");
    else if (r.cardType === "올스타") hints.push("🏟 올스타 — 다른 구단 덱에도 그대로 넣을 수 있어요(올스타 3장 한도)");
    else if (r.cardType === "라이브") hints.push("🏟 라이브 — " + r.team + " 덱에만 넣을 수 있어요");
    else {
      var other = tools.teams.filter(function (t) { return tools.teamKey(t) !== tools.teamKey(r.team); })[0];
      var so = tools.score(r, p.top, mkCtx(tools, other, p.year, isBat));
      if (so) hints.push("🏟 다른 구단 덱에 " + (r.cardType === "국가대표" ? "와일드카드" : "FA") + "로 넣으면 " + f1(so.total) + "점(−" + f1(Math.max(0, s.total - so.total)) + ")");
    }
  }
  var cell = { fontFamily: "var(--m)", fontSize: mob ? 12 : 13, textAlign: "center" };
  var lab = { fontSize: 11, color: "var(--td)" };
  var stl = isBat ? ["파", "정", "선", "인"] : ["속", "변", "구", "제"];
  /* 스킬 · 훈재분 · 잠재력 — 네 단계 한 줄씩(지금 단계는 강조) */
  var grow = [["스킬", "skill", "스킬 세 칸 점수"], ["훈재분", "train", "훈련 재분배 — 포인트 × 능력치 가중치"], ["잠재력", "pot", "잠재력 두 칸 + 각성"]];
  /* 스킬 세 칸 조합(이름 · 레벨 · 점수) — 대표 설정이 없는 카드만 점수 한 줄로 */
  var skillTxt = !cur ? "" : cur.skills.length ? cur.skills.map(function (k) { return k.name + " Lv" + k.lv + " " + f1(k.pts); }).join(" · ")
    : "세 칸 합 " + f1(cur.skill) + " — 스킬이 " + TOP_NAME[p.top] + " 로 나왔을 때 점수";
  var trTip = "총 훈련 포인트에서 점수에 들어가는 칸만 적었어요 — 나머지는 " + (isBat ? "주루 · 수비" : "구속 · 지구력 · 수비");
  var potTxt = !cur ? "" : cur.pots.map(function (q) { return (q.awk ? q.type + "(각성)" : q.type) + " " + (q.grade || "—") + " " + sg(q.pts); }).join(" · ") + (cur.potm ? " · POTM 고정" : "");
  return (<div className="plab-detail" data-pot1={cur ? cur.pots[0].grade : ""} data-potm={cur ? cur.potm : ""} data-bat={isBat ? "1" : "0"}
    style={{ padding: mob ? "12px 10px" : "14px 16px 16px", background: "var(--inner)", borderBottom: "1px solid var(--bd)" }}>
    <div style={{ display: "flex", gap: mob ? 12 : 18, alignItems: "flex-start" }}>
      <Thumb r={r} z={mob ? 64 : 92} tools={tools} />
      <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          <span style={{ fontSize: mob ? 15 : 16, fontWeight: 900, color: "var(--t1)" }}>{r.name}</span><TypePill r={r} tools={tools} />
          <span style={{ fontSize: 12, color: "var(--t2)" }}>{[yearOf(r), r.team, r.hand ? r.hand + (isBat ? "타" : "투") : "", r.stars ? "★" + r.stars : ""].filter(Boolean).join(" · ")}</span>
        </div>
        <div className="plab-tiers" style={{ display: "grid", gridTemplateColumns: (mob ? "52px" : "64px") + " repeat(4, minmax(0, 1fr))", gap: 4, alignItems: "center" }}>
          <span style={lab}>{"상위"}</span>
          {tops.map(function (o) { var on = o.t[0] === p.top; return <span key={"h" + o.t[0]} title={o.t[2]} style={{ fontSize: 11, fontWeight: 800, textAlign: "center", color: on ? "var(--acc)" : "var(--td)" }}>{o.t[3]}</span>; })}
          <span style={lab}>{"점수"}</span>
          {tops.map(function (o) { var on = o.t[0] === p.top; return <span key={"s" + o.t[0]} style={Object.assign({}, cell, { fontWeight: on ? 800 : 600, color: on ? "var(--acc)" : "var(--t1)" })}>{o.row ? f1(o.row.s.total) : "…"}</span>; })}
          <span style={lab}>{"순위"}</span>
          {tops.map(function (o) { var on = o.t[0] === p.top; return <span key={"r" + o.t[0]} style={Object.assign({}, cell, { color: on ? "var(--acc)" : "var(--t2)", fontSize: mob ? 11.5 : 12 })}>{o.row ? o.row.rank + "위" : "…"}</span>; })}
          <span aria-hidden="true" style={{ gridColumn: "1 / -1", height: 1, background: "var(--bd)", margin: "3px 0" }} />
          {grow.map(function (g) {
            return [<span key={"l" + g[1]} title={g[2]} style={{ fontSize: 11.5, fontWeight: 800, color: "var(--t2)" }}>{g[0]}</span>].concat(parts.map(function (q, i) {
              var on = i === ci;
              return <span key={g[1] + i} className={"plab-g-" + g[1]} style={Object.assign({}, cell, { fontWeight: on ? 800 : 600, color: on ? "var(--acc)" : "var(--t1)" })}>{q ? sg(q[g[1]]) : "…"}</span>;
            }));
          })}
        </div>
        {cur && (<div className="plab-set" style={{ display: "grid", gridTemplateColumns: (mob ? "44px" : "54px") + " minmax(0, 1fr)", gap: "3px 10px", fontSize: 12, lineHeight: 1.55,
          color: "var(--t2)", padding: mob ? "8px 9px" : "9px 12px", borderRadius: 8, background: "var(--card)", border: "1px solid var(--bd)" }}>
          <span style={{ gridColumn: "1 / -1", fontSize: 11.5, color: "var(--td)" }}><b>{TOP_NAME[p.top] + " 설정"}</b>{ci > 0 ? " — 이 점수대의 대표 예시" : " — 고점판독기와 같음"}</span>
          <span style={lab}>{"스킬"}</span><span className="plab-set-skill" style={{ color: "var(--t1)" }}>{skillTxt}</span>
          <span style={lab}>{"훈재분"}</span><span className="plab-set-train" title={trTip} style={{ color: "var(--t1)" }}>{alloc(cur.tr, isBat)}</span>
          <span style={lab}>{"잠재력"}</span><span className="plab-set-pot" style={{ color: "var(--t1)" }}>{potTxt}</span>
          <span style={lab}>{"그 밖"}</span>
          <span title="기본 능력치 = 카드 능력치 · 강화 · 세트덱 · 팀 버프(좌타 감점 등 포함) 몫">{"기본 능력치 " + f1(cur.base) + " · 특훈 " + sg(cur.spec) + "(" + alloc(cur.sp, isBat) + ")" + (isBat ? " · 발사각 " + sg(cur.la) : "")}</span>
          <span style={lab}>{"최종"}</span><span>{stl.map(function (k, i) { return k + " " + Math.round(cur.st[i] || 0); }).join(" · ")}</span>
        </div>)}
        {hints.length > 0 && <div style={{ display: "grid", gap: 3, fontSize: 12, color: "var(--t2)", lineHeight: 1.55 }}>{hints.map(function (h) { return <div key={h}>{h}</div>; })}</div>}
        {p.onPlace && <div><button type="button" onClick={function () { p.onPlace(r); }} style={{ padding: "6px 12px", fontSize: 12, fontWeight: 800, borderRadius: 8, cursor: "pointer",
          border: "1px solid var(--acc)", background: "var(--ta)", color: "var(--acc)" }}>{"🏟 덱 연구소에 넣기"}</button></div>}
      </div>
    </div>
  </div>);
}

export default function PlayerLabPage(p) {
  var mob = p.mobile, tools = p.tools, dv = tools.dexVer ? tools.dexVer() : tools.dex().length;
  var myTeam = tools.teamKey(p.teamName || "");
  var _st = React.useState(KEEP); var st = _st[0]; var setSt = _st[1];
  var set = function (o) { var n = Object.assign({}, st, o); Object.assign(KEEP, n); setSt(n); setOpen(""); setShown(PAGE); };
  var _o = React.useState(""); var openId = _o[0]; var setOpen = _o[1];
  var _q = React.useState(""); var q = _q[0]; var setQ = _q[1];
  var _sh = React.useState(PAGE); var shown = _sh[0]; var setShown = _sh[1];
  var _t = React.useState(0); var tick = _t[0]; var setTick = _t[1];
  var pos = st.pos, top = st.top, team = st.team, year = st.year;
  var isBat = isBatPos(pos);

  var cur = React.useMemo(function () { return rankOf(tools, dv, pos, top, team, year); }, [dv, pos, top, team, year]);
  var isGeneral = top === 10 && !team && !year;
  var base = React.useMemo(function () { return isGeneral ? rankOf(tools, dv, pos, 0.1, "", "") : rankOf(tools, dv, pos, 10, "", ""); }, [dv, pos, isGeneral]);
  var baseName = isGeneral ? "상위 0.1%" : "기본(상위 10%)";
  var baseLong = isGeneral ? "상위 0.1%" : "기본(상위 10% · 전체 · 연도덱 없음)";
  var teamOpts = myTeam && tools.teams.indexOf(myTeam) >= 0 ? [myTeam].concat(tools.teams.filter(function (t) { return t !== myTeam; })) : tools.teams;
  /* 랭커 사용 — in100 최신 판을 이 탭을 열 때 받는다. 순위 목록은 기다리지 않고 먼저 나오고, 못 받았으면 탭을 다시 열 때 다시 받는다 */
  var i100 = tools.in100;
  var _rd = React.useState(USE[i100.id] || null); var rkData = _rd[0]; var setRkData = _rd[1];
  var _re = React.useState(false); var rkErr = _re[0]; var setRkErr = _re[1];
  React.useEffect(function () {
    if (rkData) return;
    var on = true;
    fetch("/in100/" + i100.id + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (snap) {
        if (!snap || !snap.decks || !snap.decks.length) throw new Error("empty");
        USE[i100.id] = plabUseCount(snap); if (on) setRkData(USE[i100.id]);
      })
      .catch(function () { if (on) setRkErr(true); });
    return function () { on = false; };
  }, []);
  var use = React.useMemo(function () { return plabUseOf(rkData, team, tools.canon); }, [rkData, team, dv]);
  var rkOn = !!rkData && !use.few, rkSeason = "in100 시즌 " + i100.season;
  var rkDecks = rkSeason + "의 " + (team ? team + " " : "") + use.n + "덱";
  var rkNote = rkErr ? "랭커 사용 자료를 불러오지 못했어요" : !rkData ? ""
    : use.few ? rkSeason + "에 " + team + " 덱이 " + (use.n ? use.n + "개뿐이라" : "없어서") + " 랭커 사용은 숨겼어요"
    : (mob ? "랭커 = " : "랭커 사용 = ") + rkDecks;
  var rkTip = function (u) { return !rkOn ? rkNote : u ? rkDecks + " 중 " + u + "덱이 라인업에 씀" : rkDecks + " 중 쓴 덱이 없어요"; };
  var own = React.useMemo(function () { var o = {}; (p.players || []).forEach(function (x) { if (x && x.dbId) o[tools.canon(x.dbId)] = 1; }); return o; }, [p.players]);
  var years = React.useMemo(function () { return yearsOf(tools.dex(), pos); }, [dv, pos]);
  /* 포지션을 바꾸면 같은 쪽(타자 / 투수)에 기억한 연도를 그대로 — 새 포지션에 그 해 카드가 없을 때만 '연도덱 없음'(12-11 고객센터 2c4ae7b0) */
  var pickPos = function (v) { set(plabPosChange(st, v, isBatPos(v), yearsOf(tools.dex(), v))); };

  /* 상세가 쓰는 다른 상황 순위 — 없으면 하나씩 세고 다시 그린다(한꺼번에 세면 화면이 멈춘다) */
  var cached = function (t, tm, y) { var key = [dv, pos, t, (tm === undefined ? team : tm) || "-", (y === undefined ? year : y) || "-"].join("|"); return CACHE[key] || null; };
  var openRow = openId ? cur.list[cur.at[openId]] : null;
  var need = [];
  if (openRow) {
    TOPS.forEach(function (t) { if (!cached(t[0])) need.push([t[0], team, year]); });
    if (openRow.r.year && openRow.r.cardType !== "임팩트" && String(openRow.r.year) !== String(year || "") && !cached(top, team, String(openRow.r.year))) need.push([top, team, String(openRow.r.year)]);
  }
  React.useEffect(function () {
    if (!need.length) return;
    var id = setTimeout(function () { var w = need[0]; rankOf(tools, dv, pos, w[0], w[1], w[2]); setTick(tick + 1); }, 30);
    return function () { clearTimeout(id); };
  }, [openId, tick, need.length]);

  /* 거르기(종류 · 내 카드 · FA 빼기 · 찾기)는 순위를 다시 매기지 않는다 — 그 포지션 안 순위 그대로 */
  var qq = String(q || "").replace(/\s+/g, "").toLowerCase();
  var rows = cur.list.filter(function (x) {
    if (st.ct && x.r.cardType !== st.ct) return false;
    if (st.mine && !own[x.r.id]) return false;
    if (st.noFa && faOf(x.r, team, tools)) return false;
    if (qq && String(x.r.name || "").replace(/\s+/g, "").toLowerCase().indexOf(qq) < 0) return false;
    return true;
  });
  var max = cur.list.length ? cur.list[0].s.total : 1;
  var floor = cur.list.length ? cur.list[Math.min(cur.list.length - 1, 49)].s.total - 3 : 0;
  var card = { background: "var(--card)", border: "1px solid var(--bd)", borderRadius: 12 };
  var sel = { padding: mob ? "6px 8px" : "6px 10px", fontSize: 12.5, background: "var(--inner)", border: "1px solid var(--bd)", borderRadius: 8, color: "var(--t1)", fontWeight: 600 };
  var CSS = (<style>{
    ".plab-row{cursor:pointer;transition:background .15s}.plab-row:hover{background:var(--inner)}.plab-row:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}" +
    ".plab-tbl{container-type:inline-size;container-name:plab}" +
    ".plab-g{display:grid;grid-template-columns:40px minmax(220px,1.7fr) 170px 74px 92px;align-items:center;column-gap:12px}" +
    "@container plab (max-width:720px){.plab-g{grid-template-columns:34px minmax(170px,1fr) 140px 60px}.plab-use{display:none}}" +
    ".plab-bar{transition:width .4s cubic-bezier(.2,.8,.2,1)}@media (prefers-reduced-motion:reduce){.plab-bar{transition:none}}"
  }</style>);

  var head = (<div style={Object.assign({}, card, { padding: mob ? "13px 13px 12px" : "16px 18px 14px", marginBottom: 12, borderLeft: "3px solid var(--acc)",
    background: "linear-gradient(135deg, rgba(255,213,79,0.10), rgba(255,213,79,0.015) 55%, transparent), var(--card)" })}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <span style={{ fontSize: mob ? 16 : 18 }}>{"🧑‍🔬"}</span>
      <span style={{ fontSize: mob ? 16 : 18, fontWeight: 900, fontFamily: "var(--h)", letterSpacing: 1, color: "var(--t1)" }}>{"선수 연구소"}</span>
      <Pill color="var(--acc)">{"상황별 카드 순위"}</Pill>
    </div>
    <div style={{ fontSize: mob ? 12.5 : 13, color: "var(--t2)", lineHeight: 1.6, marginTop: 7 }}>
      {"키운 정도(기본 상위 10%) · 팀 · 연도덱을 바꿔 가며 포지션마다 어떤 카드가 좋은지 줄 세워 봐요. 점수는 라인업 화면의 선수 점수와 같은 눈금이에요."}
    </div>
  </div>);

  var controls = (<div style={Object.assign({}, card, { padding: mob ? 10 : 12, marginBottom: 10 })}>
    {mob ? (<div style={{ display: "flex", gap: 8 }}>
      <select aria-label="포지션" value={pos} onChange={function (e) { pickPos(e.target.value); }} style={Object.assign({}, sel, { flex: "1 1 0", minWidth: 0 })}>
        {POS.map(function (x) { return <option key={x[0]} value={x[0]}>{POS_NAME[x[0]]}</option>; })}
      </select>
      <select aria-label="팀" value={team} onChange={function (e) { set({ team: e.target.value }); }} style={Object.assign({}, sel, { flex: "1 1 0", minWidth: 0 })}>
        <option value="">{"전체(팀 무관)"}</option>{teamOpts.map(function (t) { return <option key={t} value={t}>{t + " 덱" + (t === myTeam ? " (내 덱)" : "")}</option>; })}
      </select>
    </div>) : (<Seg label="포지션" small value={pos} onChange={pickPos} items={POS.map(function (x) { return [x[0], x[1], POS_NAME[x[0]]]; })} />)}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
      <Seg label="키운 정도" small={mob} grow={mob} style={mob ? { width: "100%" } : null} value={top} onChange={function (v) { set({ top: v }); }} items={TOPS} />
      {!mob && (<select aria-label="팀" value={team} onChange={function (e) { set({ team: e.target.value }); }} style={sel}>
        <option value="">{"전체(팀 무관)"}</option>{teamOpts.map(function (t) { return <option key={t} value={t}>{t + " 덱" + (t === myTeam ? " (내 덱)" : "")}</option>; })}
      </select>)}
      <select aria-label="연도덱" value={year} onChange={function (e) { set(plabYearPick(isBat, e.target.value)); }} style={Object.assign({}, sel, mob ? { flex: "1 1 0", minWidth: 0 } : {}, { borderColor: year ? "var(--acc)" : "var(--bd)", color: year ? "var(--acc)" : "var(--t1)" })}>
        <option value="">{"연도덱 없음"}</option>{years.map(function (y) { return <option key={y} value={y}>{y + " 연도덱"}</option>; })}
      </select>
      <select aria-label="카드 종류" value={st.ct} onChange={function (e) { set({ ct: e.target.value }); }} style={Object.assign({}, sel, mob ? { flex: "1 1 0", minWidth: 0 } : {})}>
        <option value="">{"카드 종류 전체"}</option>{CTS.map(function (c) { return <option key={c} value={c}>{c}</option>; })}
      </select>
      <button type="button" aria-pressed={st.mine} onClick={function () { set({ mine: !st.mine }); }} style={Object.assign({}, sel, { cursor: "pointer", fontWeight: 700, color: st.mine ? "var(--acc)" : "var(--t2)", borderColor: st.mine ? "var(--acc)" : "var(--bd)", background: st.mine ? "var(--ta)" : "var(--inner)" })}>{"내 카드만"}</button>
      {team && (<button type="button" aria-pressed={st.noFa} onClick={function () { set({ noFa: !st.noFa }); }} title={"이 덱에서 FA · 와일드카드가 되는 카드(타팀 시그니처 · 임팩트 · 국가대표)를 목록에서 빼요 — 순위는 그대로"}
        style={Object.assign({}, sel, { cursor: "pointer", fontWeight: 700, color: st.noFa ? "var(--acc)" : "var(--t2)", borderColor: st.noFa ? "var(--acc)" : "var(--bd)", background: st.noFa ? "var(--ta)" : "var(--inner)" })}>{"FA 빼기"}</button>)}
      <input value={q} onChange={function (e) { setQ(e.target.value); setShown(PAGE); }} placeholder="선수 이름" aria-label="선수 이름 찾기"
        style={{ flex: mob ? "1 1 100%" : "0 1 170px", marginLeft: mob ? 0 : "auto", boxSizing: "border-box", padding: "7px 10px", fontSize: 12.5, background: "var(--bg)", border: "1px solid var(--bd)", borderRadius: 8, color: "var(--t1)" }} />
    </div>
  </div>);

  var summary = (<div style={{ display: "flex", alignItems: "center", gap: mob ? 6 : 10, flexWrap: "wrap", padding: mob ? "2px 2px 8px" : "2px 4px 10px", fontSize: 12, color: "var(--t2)" }}>
    <b style={{ color: "var(--t1)" }}>{POS_NAME[pos] + " · " + TOP_NAME[top] + (team ? " · " + team + " 덱" : "") + (year ? " · " + year + " 연도덱" : "")}</b>
    <span>{rows.length === cur.list.length ? cur.list.length + "장" : rows.length + " / " + cur.list.length + "장"}</span>
    <span style={{ marginLeft: mob ? 0 : "auto", fontSize: 11, color: "var(--td)" }}>{"▲▼ = " + baseName + " 대비 순위" + (mob ? "" : (rkNote ? " · " + rkNote : "") + " · 줄을 누르면 키운 정도별 점수")}</span>
    {mob && rkNote && <span style={{ fontSize: 11, color: "var(--td)" }}>{rkNote}</span>}
  </div>);

  var rowOf = function (x) {
    var r = x.r, op = openId === r.id, bi = base.at[r.id], d = bi === undefined ? null : (bi + 1) - x.rank;
    var u = rkOn ? use.cnt[r.id] || 0 : 0, upct = u ? Math.round(u / use.n * 100) : 0;
    var toggle = function () { setOpen(op ? "" : r.id); };
    var kd = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } };
    var medal = x.rank <= 3 ? ["#FFD54F", "#CFD8DC", "#E0A36A"][x.rank - 1] : null;
    var rankEl = (<span style={{ fontFamily: "var(--m)", fontSize: medal ? 13 : 11.5, fontWeight: medal ? 900 : 600, color: medal || "var(--td)", textAlign: "center" }}>{x.rank}</span>);
    var bar = (<div style={{ position: "relative", height: 4, borderRadius: 2, background: "var(--bar)", marginTop: 4 }}>
      <div className="plab-bar" style={{ position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 2, width: Math.max(2, Math.min(100, (x.s.total - floor) / Math.max(1, max - floor) * 100)) + "%",
        background: "linear-gradient(90deg, rgba(255,213,79,0.35), var(--acc))" }} />
    </div>);
    var tipMove = baseLong + " " + (bi === undefined ? "목록에 없음" : (bi + 1) + "위") + " → 지금 " + x.rank + "위";
    var tags = [];
    if (own[r.id]) tags.push(<Pill key="own" color="var(--vf-ok)" title="내 선수에 있는 카드">{"내 카드"}</Pill>);
    var fa = faOf(r, team, tools);
    if (fa) tags.push(<Pill key="fa" color="var(--vf-warn)" title="이 덱에서는 FA · 와일드카드 — 능력치 −3 · 특훈 +2 · 2장 한도">{fa}</Pill>);
    var gap = x.rank > 1 ? "−" + f1(max - x.s.total) : "1위";
    if (mob) {
      return (<div key={r.id}>
        <div className="plab-row" role="button" tabIndex={0} aria-expanded={op} onClick={toggle} onKeyDown={kd}
          style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px 8px 6px", borderBottom: op ? "none" : "1px solid var(--bd)" }}>
          <span style={{ width: 22, flexShrink: 0, display: "flex", justifyContent: "center" }}>{rankEl}</span>
          <Thumb r={r} z={34} tools={tools} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: "var(--t1)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
              <TypePill r={r} tools={tools} />{tags}
              <span style={{ marginLeft: "auto", fontFamily: "var(--m)", fontSize: 15.5, fontWeight: 800, color: "var(--t1)", flexShrink: 0 }}>{f1(x.s.total)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 1, fontSize: 11, color: "var(--td)", whiteSpace: "nowrap" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{[yearOf(r), r.team].filter(Boolean).join(" · ")}</span>
              {u > 0 && <span title={rkTip(u)} style={{ color: "var(--vf-info)" }}>{"랭커 " + upct + "%"}</span>}
              <span style={{ marginLeft: "auto", display: "inline-flex", gap: 7, alignItems: "baseline" }}><span style={{ fontFamily: "var(--m)" }}>{gap}</span><Move d={d} tip={tipMove} /></span>
            </div>
            {bar}
          </div>
        </div>
        {op && <Detail x={x} mobile tools={tools} top={top} team={team} year={year} pending={need.length > 0} rankAt={function (t, tm, y) { return cached(t, tm, y); }} onPlace={p.onPlace} />}
      </div>);
    }
    return (<div key={r.id}>
      <div className="plab-row plab-g" role="button" tabIndex={0} aria-expanded={op} onClick={toggle} onKeyDown={kd}
        style={{ padding: "6px 14px", minHeight: 52, borderBottom: op ? "none" : "1px solid var(--bd)", background: op ? "var(--inner)" : undefined }}>
        {rankEl}
        <span style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
          <Thumb r={r} z={30} tools={tools} />
          <span style={{ minWidth: 0 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 13.5, fontWeight: 800, color: "var(--t1)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
              <TypePill r={r} tools={tools} />{tags}
            </span>
            <span style={{ display: "block", fontSize: 11, color: "var(--td)", marginTop: 1 }}>{[yearOf(r), r.team, POS_NAME[r.subPosition] || r.position].filter(Boolean).join(" · ")}</span>
          </span>
        </span>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "flex", alignItems: "baseline", justifyContent: "flex-end", gap: 8 }}>
            <span style={{ fontFamily: "var(--m)", fontSize: 11, color: "var(--td)" }}>{gap}</span>
            <span style={{ fontFamily: "var(--m)", fontSize: 15, fontWeight: 800, color: "var(--t1)" }}>{f1(x.s.total)}</span>
          </span>
          {bar}
        </span>
        <span style={{ textAlign: "center" }}><Move d={d} tip={tipMove} /></span>
        <span className="plab-use" title={rkTip(u)}
          style={{ fontSize: 11.5, textAlign: "right", color: u ? "var(--vf-info)" : "var(--td)", fontFamily: "var(--m)" }}>{u ? upct + "% · " + u + "덱" : rkOn ? "—" : ""}</span>
      </div>
      {op && <Detail x={x} tools={tools} top={top} team={team} year={year} pending={need.length > 0} rankAt={function (t, tm, y) { return cached(t, tm, y); }} onPlace={p.onPlace} />}
    </div>);
  };

  return (<div style={{ padding: mob ? 10 : 16, maxWidth: 1100, margin: "0 auto", paddingBottom: mob ? 90 : 16 }}>
    {CSS}{head}{controls}{summary}
    <div className="plab-tbl" style={Object.assign({}, card, { overflow: "hidden" })}>
      {!mob && (<div className="plab-g" style={{ padding: "8px 14px", borderBottom: "1px solid var(--bd)", fontSize: 11, fontWeight: 700, color: "var(--td)", background: "var(--inner)" }}>
        <span style={{ textAlign: "center" }}>{"#"}</span><span>{"카드"}</span><span style={{ textAlign: "right", color: "var(--acc)" }}>{"점수(" + TOP_NAME[top] + ")"}</span>
        <span style={{ textAlign: "center" }} title={baseLong + " 대비 순위 변화"}>{isGeneral ? "0.1% 대비" : "기본 대비"}</span>
        <span className="plab-use" style={{ textAlign: "right" }} title={rkOn ? rkDecks + " 중 그 카드를 라인업에 쓴 비율(자리 상관없이)" : rkNote}>{"랭커 사용"}</span>
      </div>)}
      {rows.length === 0 && <div style={{ padding: 24, textAlign: "center", fontSize: 12.5, color: "var(--td)" }}>{q || st.mine || st.ct ? "조건에 맞는 카드가 없어요" : "카드가 없어요"}</div>}
      {rows.slice(0, shown).map(rowOf)}
      {rows.length > shown && <button type="button" onClick={function () { setShown(shown + PAGE); }} style={{ width: "100%", padding: "10px 0", fontSize: 12.5, fontWeight: 700, border: "none", borderTop: "1px solid var(--bd)",
        background: "var(--inner)", color: "var(--t2)", cursor: "pointer" }}>{"더 보기 (" + (rows.length - shown) + "장 남음)"}</button>}
    </div>
    <div style={{ fontSize: 11, color: "var(--td)", lineHeight: 1.65, padding: "12px 4px 4px" }}>
      {"· 기준: 강화 · 각성 최고 · 세트덱 200 · 셋포는 in100 상위 덱이 가장 많이 고른 구간(덱 연구소 표준과 같음) · 발사각 보너스 포함 · 타순 효과는 빼고 카드 자체 값"}<br />
      {"· 키운 정도 = 스킬 · 훈련 · 특훈이 상위 n% 일 때(상위 0.1% = 고점판독기)"}<br />
      {"· 잠재력 1칸 — 골글 · 국대 투수는 상위 0.1% 에서만 SR+, 시그 · 국대 타자는 상위 1% 까지 SR+(그 아래 SR) · 올스타는 A 까지 · 라이브는 최저(C) · 임팩트는 늘 SR+ · POTM 라이브 · 올스타는 고정 등급"}<br />
      {"· 전체(팀 무관) = 모든 구단 카드를 한 줄로 — 점수는 카드마다 원래 구단 덱에 넣은 것으로 셈(타팀 FA · 와일드카드 감점 없음)"}<br />
      {"· 랭커 사용 = " + rkSeason + " 덱 중 그 카드를 라인업에 쓴 비율(자리 상관없이 · 후보 제외) — 구단을 고르면 그 구단 덱만 세고, " + PLAB_USE_MIN + "덱이 안 되면 숨김"}<br />
      {"· 펼치면 키운 정도 네 단계의 스킬 · 훈재분 · 잠재력 점수와 지금 단계의 설정(이 설정 그대로 점수를 셈) — 0.1% 는 고점판독기와 같고, 1 · 10 · 30% 는 그 점수대의 대표 예시: 스킬은 손 · 보직 대표 스킬과 랭커가 많이 쓰는 스킬(타순 스킬은 뺌), 훈재분 · 특훈은 그 점수에서 보통 나오는 배분(평균에 가장 가까운 정수)"}
    </div>
  </div>);
}
