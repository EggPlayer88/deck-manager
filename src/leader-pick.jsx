/* 라커룸 주장 · 투수 주장 고르기 — 후보마다 '영향 +x' 를 오른쪽 칸에 맞춰 세운다 (2026-12-11 고객센터 2c4ae7b0 · 사용자: 오른쪽 정렬이 깔끔)
   브라우저 기본 고르기 칸(select)은 목록 글자 일부만 오른쪽에 붙일 수 없고, 폰에선 OS 목록이 그려서 사이트가 직접 그리는 목록으로 바꿈.
   모양은 예전 고르기 칸 그대로(어두운 칸 — 밝은 화면에서도 같음), 목록은 불펜 편성의 '중계 인원' 고르기와 같은 방식(단추 + 목록).
   rows = [{ id, name, sub(자리), star(⭐ 추천), inf(영향 점수 — 없으면 null), tag(값 대신 적을 말 — '투수 주장' 등) }]
   bad = 지금 고른 선수가 타팀이라 리더를 못 맡을 때 { id, name, sub } — 지금 값으로만 보이고 고를 수 없다
   showInf = 리더 레벨 5 이상이라 영향 칸을 보일 때(5 미만이면 영향력이 없어 칸을 아예 뺀다) */
import React from "react";

var C = { bg: "#1e293b", bd: "#334155", bdOn: "#64748b", tx: "#e2e8f0", sub: "#94a3b8", up: "#81C784", zero: "#64748b", star: "#FFD54F", warn: "#FFB74D", on: "#2b3a52" };
var fmt = function (v) { return Math.abs(v) < 0.05 ? "0" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1); };
var STAR = (<span style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, color: C.star, padding: "1px 6px", borderRadius: 10, background: "rgba(255,213,79,0.12)", whiteSpace: "nowrap" }}>{"⭐ 추천"}</span>);

export default function LeaderPick(p) {
  var _o = React.useState(false), open = _o[0], setOpen = _o[1];
  var wrap = React.useRef(null), btn = React.useRef(null), list = React.useRef(null);
  var rows = p.rows || [], show = !!p.showInf;
  var cur = rows.filter(function (r) { return r.id === p.value; })[0] || (p.bad && p.bad.id === p.value ? p.bad : null);
  var isBad = !!(cur && p.bad && cur === p.bad);

  React.useEffect(function () {
    if (!open) return;
    var off = function (e) { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    var esc = function (e) { if (e.key === "Escape") { setOpen(false); if (btn.current) btn.current.focus(); } };
    document.addEventListener("mousedown", off); document.addEventListener("touchstart", off, { passive: true }); document.addEventListener("keydown", esc);
    /* 고른 줄에 초점 · 그 줄이 목록 밖이면 보이게(위쪽은 되도록 그대로) · 목록이 화면 아래(폰 아래 메뉴 포함)로 넘치면 조금 내림 */
    var l = list.current;
    if (l) {
      var on = l.querySelector('[aria-selected="true"]') || l.querySelector('[role="option"]');
      if (on) { if (on.offsetTop + on.offsetHeight > l.clientHeight) l.scrollTop = on.offsetTop + on.offsetHeight - l.clientHeight + 8; try { on.focus({ preventScroll: true }); } catch (e) { on.focus(); } }
      var r = l.getBoundingClientRect(), room = window.innerHeight - (p.mob ? 72 : 12);
      if (r.bottom > room) window.scrollBy(0, Math.min(r.bottom - room, r.top - 60));
    }
    return function () { document.removeEventListener("mousedown", off); document.removeEventListener("touchstart", off); document.removeEventListener("keydown", esc); };
  }, [open]);

  var pick = function (id) { setOpen(false); if (btn.current) btn.current.focus(); if (id !== p.value) p.onChange(id); };
  var nav = function (e) {
    var items = Array.prototype.slice.call(list.current.querySelectorAll('[role="option"]:not([disabled])'));
    var i = items.indexOf(document.activeElement), go = null;
    if (e.key === "ArrowDown") go = items[Math.min(items.length - 1, i + 1)];
    else if (e.key === "ArrowUp") go = items[Math.max(0, i - 1)];
    else if (e.key === "Home") go = items[0];
    else if (e.key === "End") go = items[items.length - 1];
    else if (e.key === "Tab") { setOpen(false); return; }
    if (go) { e.preventDefault(); go.focus(); }
  };
  var right = function (r) {   /* 영향 칸 — 숫자는 오른쪽 끝에 같은 폭으로 */
    if (!show) return null;
    var has = r.inf !== null && r.inf !== undefined;
    return (<span style={{ width: 58, flexShrink: 0, textAlign: "right", fontFamily: has ? "var(--m)" : "inherit", fontWeight: has ? 700 : 500, whiteSpace: "nowrap",
      fontSize: has ? 12.5 : 11, color: !has ? C.sub : r.inf > 0.05 ? C.up : C.zero }}>{has ? fmt(r.inf) : (r.tag || "")}</span>);
  };
  var rowSt = function (on) { return { display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: p.mob ? 40 : 32, padding: "0 12px", boxSizing: "border-box",
    background: on ? C.on : "transparent", border: "none", borderBottom: "1px solid rgba(255,255,255,0.05)", color: C.tx, cursor: "pointer", fontSize: 13.5, textAlign: "left", fontFamily: "inherit" }; };
  var nameOf = function (r, bold) {
    return (<span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: bold ? 700 : 500 }}>
      {r.name}<span style={{ color: r === p.bad ? C.warn : C.sub, fontWeight: 400 }}>{r.sub ? " · " + r.sub : ""}</span></span>);
  };
  var tip = "영향 = 그 선수를 " + p.label + "으로 세웠을 때 같은 쪽 선수들 능력치가 올라 늘어나는 TOTAL 점수(" + p.label + " 본인 보너스는 빼고 · 지금 리더 레벨 기준)\n⭐ 추천 = 본인 보너스까지 더한 TOTAL 이 가장 높은 선수 — 영향이 가장 큰 선수와 다를 수 있어요";

  return (<div ref={wrap} style={{ position: "relative", marginBottom: 8 }}>
    <button ref={btn} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={p.label + " 고르기 — " + (cur ? cur.name : "선택 안 함")}
      onClick={function () { setOpen(!open); }} onKeyDown={function (e) { if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) { e.preventDefault(); setOpen(true); } }}
      style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, minHeight: 38, padding: "7px 10px", fontSize: 14, background: C.bg, border: "1px solid " + (open ? C.bdOn : C.bd),
        borderRadius: 6, color: C.tx, cursor: "pointer", textAlign: "left", fontFamily: "inherit", boxSizing: "border-box" }}>
      {cur ? nameOf(cur, false) : (<span style={{ flex: 1, color: C.sub }}>{"선택 안 함"}</span>)}
      {cur && cur.star && STAR}
      {cur && !isBad && show && (cur.inf !== null && cur.inf !== undefined) && (<span style={{ flexShrink: 0, fontFamily: "var(--m)", fontWeight: 700, fontSize: 12.5, whiteSpace: "nowrap", color: cur.inf > 0.05 ? C.up : C.zero }}>{"영향 " + fmt(cur.inf)}</span>)}
      <span aria-hidden="true" style={{ flexShrink: 0, fontSize: 8, color: C.sub }}>{open ? "▲" : "▼"}</span>
    </button>
    {open && (<div ref={list} role="listbox" aria-label={p.label} onKeyDown={nav}
      style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 60, marginTop: 4, background: C.bg, border: "1px solid #475569", borderRadius: 8,
        boxShadow: "0 10px 28px rgba(0,0,0,0.55)", maxHeight: p.mob ? "min(62vh, 470px)" : "min(72vh, 620px)", overflowY: "auto", overscrollBehavior: "contain" }}>
      {show && (<div title={tip} style={{ position: "sticky", top: 0, zIndex: 1, display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", fontSize: 11, lineHeight: 1.4, color: C.sub,
        background: C.bg, borderBottom: "1px solid " + C.bd, cursor: "help" }}>
        <span style={{ flex: 1, minWidth: 0 }}>{"⭐ = TOTAL 최고 · 영향 = 같은 쪽 선수 오름 몫"}</span><span style={{ width: 58, flexShrink: 0, textAlign: "right", fontWeight: 700 }}>{"영향"}</span>
      </div>)}
      <button type="button" role="option" aria-selected={!p.value} onClick={function () { pick(""); }} style={rowSt(!p.value)}>
        <span style={{ flex: 1, color: C.sub }}>{"선택 안 함"}</span>{show && <span style={{ width: 58, flexShrink: 0 }} />}
      </button>
      {rows.map(function (r) { var on = r.id === p.value;
        return (<button key={r.id} type="button" role="option" aria-selected={on} onClick={function () { pick(r.id); }} style={rowSt(on)}>
          {nameOf(r, on)}{r.star && STAR}{right(r)}</button>); })}
      {p.bad && (<button type="button" role="option" aria-selected={isBad} disabled style={Object.assign(rowSt(isBad), { cursor: "not-allowed", opacity: 0.8 })}>{nameOf(p.bad, false)}</button>)}
    </div>)}
  </div>);
}
