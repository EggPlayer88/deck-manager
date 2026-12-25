/* 스킬 고르기 — 단추와 고르기 창. 라인업 · 내 선수 · 포지션 특훈 · 스킬 계산기가 같이 쓴다.
   2026-12-25 고객센터 c5f2abb8('창이 떴다가 바로 내려가요') — 전에는 창이 열린 동안 어디서든 스크롤이 한 번 생기면 닫혀서,
   폰은 키보드가 올라오며 화면이 밀릴 때, PC 는 목록에서 휠을 굴릴 때 닫혔다. 이제 닫히는 때는
   고름 · 바깥 누름 · ✕ · Esc · 휴대폰 뒤로가기 · 화면 돌림(폭이 바뀜)뿐이다.
   - 손가락으로 쓰는 기기: 아래에서 올라오는 넓은 창(칸 46px · 두 줄). 키보드는 검색칸을 누를 때만 올라오고,
     올라오면 창이 눈에 보이는 화면(visualViewport)에 맞춰 줄어 검색칸과 결과가 함께 보인다
   - PC: 단추 옆에 뜨는 창. 열자마자 바로 칠 수 있고 ↑↓(←→) · Enter · Esc 를 쓴다
   - 창은 화면 맨 바깥(portal)에 그린다 — 겹친 상자 · 끌기 줄 안에서 열어도 자리와 겹침이 어긋나지 않게
   value · options · majorOptions(있으면 메이저 / 일반으로 나눔) · width · fontSize · onChange(이름, '없음' 은 빈 글자) */
import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useBackClose } from "./back-close.js";
import { findSkills, splitSkill, sheetHeight, placePicker, moveCell } from "./skill-pick.js";

var STYLE = "@keyframes skpUp{from{transform:translateY(28px);opacity:0;}to{transform:none;opacity:1;}}.skp-up{animation:skpUp 0.16s ease-out both;}"
  + "@media (prefers-reduced-motion:reduce){.skp-up{animation:none;}}"
  + ".skp-list{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;}.skp-list::-webkit-scrollbar{width:10px;}"
  + ".skp-list::-webkit-scrollbar-thumb{background:var(--chip-bd);border-radius:5px;border:2px solid var(--pop);}"
  + ".skp-in::placeholder{color:var(--chip-sub)!important;opacity:1;}.skp-in::-webkit-search-cancel-button{display:none;}.skp-in:focus{border-color:var(--acc)!important;}";

function media(q) { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (e) { return false; } }
/* 손가락으로 쓰는 기기인가 — 펜 달린 폰은 마우스라고 답하기도 해서 폰 · 태블릿 이름도 본다 (손가락이 되는 노트북은 마우스 쪽) */
function isTouch() { return media("(pointer: coarse)") || ((navigator.maxTouchPoints || 0) > 0 && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "")); }
/* 지금 눈에 보이는 화면 — 키보드가 올라오면 준다. 키보드가 내려간 뒤에도 밀린 값이 남는 아이폰이 있어 화면 밖으로는 못 나가게 자른다 */
function viewNow() {
  var v = window.visualViewport, full = Math.max(window.innerHeight, document.documentElement.clientHeight || 0);
  return v ? { t: Math.max(0, Math.min(v.offsetTop, full - v.height)), l: v.offsetLeft, w: v.width, h: v.height } : { t: 0, l: 0, w: window.innerWidth, h: window.innerHeight };
}
function pageW() { return document.documentElement.clientWidth || window.innerWidth; }
var CONTAIN = (function () { try { return !!(window.CSS && window.CSS.supports && window.CSS.supports("overscroll-behavior", "contain")); } catch (e) { return false; } })();

function PickerPanel(p) {
  var _q = useState(""); var q = _q[0]; var setQ = _q[1];
  var _m = useState(function () { var t = isTouch(); return { touch: t, sheet: t || window.innerWidth <= 480 }; }); var touch = _m[0].touch, sheet = _m[0].sheet;
  var calc = function () { var v = viewNow(), b = p.btn.current; return { v: v, pos: !sheet && b ? placePicker(b.getBoundingClientRect(), v) : null }; };
  var _g = useState(calc); var geo = _g[0]; var setGeo = _g[1];
  var _a = useState(-1); var act = _a[0]; var setAct = _a[1];   /* 키보드 · 마우스가 가리키는 칸 */
  var rootRef = React.useRef(null), listRef = React.useRef(null), inRef = React.useRef(null);
  var openedAt = React.useRef(Date.now()), byKey = React.useRef(false), enterWait = React.useRef(false), mouseAt = React.useRef("");

  /* 메이저 목록이 오면 두 묶음, 없으면 한 묶음 */
  var all = p.options || [], grouped = Array.isArray(p.majorOptions) && p.majorOptions.length > 0;
  var major = grouped ? findSkills(p.majorOptions.filter(function (s) { return all.indexOf(s) >= 0; }), q) : [];
  var minor = findSkills(grouped ? all.filter(function (s) { return p.majorOptions.indexOf(s) < 0; }) : all, q);
  var shown = major.concat(minor);

  var close = function () { p.onClose(!touch); };
  /* 연 직후 250ms 안의 누름은 같은 터치가 새로 뜬 창에 다시 닿은 것으로 보고 무시한다 */
  var early = function () { return Date.now() - openedAt.current < 250; };
  var pick = function (name) { if (early()) return; p.onChange(name); close(); };
  useBackClose(true, close);

  var closeRef = React.useRef(close); closeRef.current = close;
  var calcRef = React.useRef(calc); calcRef.current = calc;
  React.useEffect(function () {
    var w0 = pageW(), raf = 0, vv = window.visualViewport;
    var redo = function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; setGeo(calcRef.current()); }); };
    /* 폭이 바뀌면(화면 돌림 · 창 크기) 닫고, 높이만 바뀌면(키보드 · 주소줄) 자리만 다시 잡는다 */
    var onResize = function () { if (Math.abs(pageW() - w0) > 50) closeRef.current(); else redo(); };
    var onScroll = function (e) { if (!(rootRef.current && e.target instanceof Node && rootRef.current.contains(e.target))) redo(); };
    var onEsc = function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeRef.current(); } };
    window.addEventListener("resize", onResize); window.addEventListener("scroll", onScroll, true); document.addEventListener("keydown", onEsc, true);
    if (vv) { vv.addEventListener("resize", redo); vv.addEventListener("scroll", redo); }

    /* 뒤 화면이 같이 밀리지 않게 — 목록 말고 다른 곳을 밀거나 휠을 굴리면 막는다. 두 손가락 확대 · Ctrl + 휠은 그대로 */
    var root = rootRef.current, y0 = 0;
    var canScroll = function (t) { var l = listRef.current; return l && l.contains(t) && l.scrollHeight > l.clientHeight + 1 ? l : null; };
    var onStart = function (e) { y0 = e.touches[0].clientY; };
    var onMove = function (e) {
      if (e.touches.length > 1) return;
      var l = canScroll(e.target);
      if (l) {
        if (CONTAIN) return;
        var dy = e.touches[0].clientY - y0;   /* overscroll-behavior 를 모르는 옛 아이폰 — 목록 끝에서 더 밀 때만 막는다 */
        if (!(dy > 0 && l.scrollTop <= 0) && !(dy < 0 && l.scrollTop + l.clientHeight >= l.scrollHeight - 1)) return;
      }
      if (e.cancelable) e.preventDefault();
    };
    var onWheel = function (e) { if (!e.ctrlKey && !canScroll(e.target)) e.preventDefault(); };
    root.addEventListener("touchstart", onStart, { passive: true }); root.addEventListener("touchmove", onMove, { passive: false }); root.addEventListener("wheel", onWheel, { passive: false });

    /* PC 는 바로 치게, 손가락 기기는 열려 있던 키보드를 내리고 목록부터 */
    if (!touch) { if (inRef.current) inRef.current.focus({ preventScroll: true }); }
    else { var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }
    return function () {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize); window.removeEventListener("scroll", onScroll, true); document.removeEventListener("keydown", onEsc, true);
      if (vv) { vv.removeEventListener("resize", redo); vv.removeEventListener("scroll", redo); }
      root.removeEventListener("touchstart", onStart); root.removeEventListener("touchmove", onMove); root.removeEventListener("wheel", onWheel);
    };
  }, []);

  /* 지금 고른 스킬이 가운데 보이게 열고, 검색하면 맨 위부터 */
  React.useLayoutEffect(function () {
    var l = listRef.current; if (!l) return;
    var on = q ? null : l.querySelector('[aria-selected="true"]');
    l.scrollTop = on ? on.offsetTop - (l.clientHeight - on.offsetHeight) / 2 : 0;
    setAct(touch ? -1 : q ? (shown.length ? 0 : -1) : shown.indexOf(p.value));
  }, [q]);
  /* 키보드로 옮긴 칸이 목록 밖이면 보이게 (붙어 있는 묶음 제목에 가리지 않게) */
  React.useLayoutEffect(function () {
    var l = listRef.current; if (!l || !byKey.current) return;
    byKey.current = false;
    var el = l.querySelectorAll('[role="option"]')[act]; if (!el) return;
    var head = grouped ? 28 : 0;
    if (el.offsetTop - head < l.scrollTop) l.scrollTop = el.offsetTop - head;
    else if (el.offsetTop + el.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = el.offsetTop + el.offsetHeight - l.clientHeight;
  }, [act]);

  var enter = function () {
    if (act >= 0 && shown[act]) pick(shown[act]);
    else if (q && shown.length === 1) pick(shown[0]);
    else if (touch && inRef.current) inRef.current.blur();   /* 폰 '완료' — 키보드를 내리고 결과를 보인다 */
  };
  /* 한글을 치는 중(조합 중)의 Enter 는 글자를 마무리하는 누름이라 브라우저마다 한 번 또는 두 번 온다 —
     두 번 오면 뒤의 것으로, 한 번만 오면 손을 뗄 때 고른다 */
  var onKey = function (e) {
    if (e.target !== inRef.current) return;   /* 단추(없음 · 닫기)에 있을 때는 그 단추 몫 */
    var busy = e.nativeEvent.isComposing || e.keyCode === 229;
    if (e.key === "Enter" || e.nativeEvent.code === "Enter" || e.nativeEvent.code === "NumpadEnter") {
      if (busy) { enterWait.current = true; return; }
      enterWait.current = false; e.preventDefault(); enter(); return;
    }
    if (busy) return;
    var dir = { ArrowDown: "down", ArrowUp: "up" }[e.key] || (!q && { ArrowLeft: "left", ArrowRight: "right" }[e.key]);
    if (!dir || !listRef.current) return;
    e.preventDefault();
    var boxes = Array.prototype.map.call(listRef.current.querySelectorAll('[role="option"]'), function (x) { return { t: x.offsetTop, l: x.offsetLeft }; });
    byKey.current = true; setAct(moveCell(boxes, act, dir));
  };
  var onKeyUp = function (e) { if (enterWait.current && (e.key === "Enter" || e.nativeEvent.code === "Enter")) { enterWait.current = false; enter(); } };

  var cell = function (s, i, isMajor) {
    var on = s === p.value, nm = splitSkill(s), left = (isMajor || !grouped ? i : i - major.length) % 2 === 0;
    return (
      <div key={(isMajor ? "M:" : "m:") + s} role="option" aria-selected={on} title={sheet ? undefined : s} onClick={function () { pick(s); }}
        onMouseMove={touch ? undefined : function (e) { var at = e.clientX + "," + e.clientY; if (at === mouseAt.current) return; mouseAt.current = at; if (act !== i) setAct(i); }}
        style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, minHeight: sheet ? 46 : 30, padding: sheet ? "4px 10px 4px 12px" : "2px 8px 2px 10px", boxSizing: "border-box", cursor: "pointer",
          borderBottom: "1px solid var(--bd)", borderRight: left ? "1px solid var(--bd)" : "none", background: i === act ? "rgba(128,144,170,0.24)" : on ? "var(--ta)" : "transparent",
          color: on ? "var(--acc)" : isMajor ? "var(--acp)" : "var(--t1)", fontWeight: on ? 800 : isMajor ? 600 : 500 }}>
        {isMajor && (<span aria-hidden="true" style={{ flexShrink: 0, fontSize: sheet ? 12 : 10 }}>{"⭐"}</span>)}
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: sheet ? "column" : "row", alignItems: sheet ? "stretch" : "baseline", overflow: "hidden", whiteSpace: "nowrap" }}>
          <span style={{ fontSize: sheet ? 15 : 13, lineHeight: 1.3, flexShrink: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{nm[0]}</span>
          {nm[1] && (<span style={{ fontSize: 11, lineHeight: 1.3, fontWeight: 400, color: on ? "inherit" : "var(--t2)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{nm[1]}</span>)}
        </span>
        {on && (<span aria-hidden="true" style={{ flexShrink: 0, fontSize: 13 }}>{"✓"}</span>)}
      </div>
    );
  };
  var head = function (t, color) {
    return (<div style={{ gridColumn: "1 / -1", position: "sticky", top: 0, zIndex: 1, height: 28, display: "flex", alignItems: "center", padding: "0 12px", boxSizing: "border-box",
      fontSize: 12, fontWeight: 800, color: color, background: "var(--chip-bg)", borderBottom: "1px solid var(--bd)" }}>{t}</div>);
  };

  var pos = geo.pos, H = sheet ? sheetHeight(geo.v.h) : pos.h, barH = sheet ? 60 : 50, ctl = sheet ? 44 : 34;
  var btnSt = { gridRow: 1, height: ctl, alignSelf: "center", boxSizing: "border-box", border: "1px solid var(--chip-bd)", borderRadius: 8, cursor: "pointer", fontFamily: "inherit" };
  var stop = function (e) { e.stopPropagation(); };
  var box = {
    position: "absolute", display: "grid", gridTemplateColumns: "minmax(0,1fr) auto auto", gridTemplateRows: barH + "px auto", boxSizing: "border-box", overflow: "hidden",
    background: "var(--pop)", color: "var(--t1)", border: "1px solid var(--chip-bd)", textAlign: "left", fontWeight: 500
  };
  if (sheet) Object.assign(box, { left: geo.v.l + Math.max(0, (geo.v.w - 560) / 2), width: Math.min(560, geo.v.w), top: geo.v.t + geo.v.h - H, borderRadius: "14px 14px 0 0", borderBottom: "none", boxShadow: "0 -8px 28px rgba(0,0,0,0.45)" });
  else Object.assign(box, { left: pos.left, top: pos.top, width: pos.w, borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.5)" });
  var listH = H - barH - (sheet ? 1 : 2);   /* 테두리 — 폰 창은 아래 테두리가 없다 */

  return (
    <div ref={rootRef} onClick={stop} onMouseDown={stop} onPointerDown={stop} onTouchStart={stop} onDoubleClick={stop} onContextMenu={stop}
      style={{ position: "fixed", inset: 0, zIndex: 9999, cursor: "default" }}>
      <style>{STYLE}</style>
      <div onClick={function () { if (!early()) close(); }} style={{ position: "absolute", inset: 0, background: sheet ? "rgba(0,0,0,0.5)" : "transparent" }} />
      <div role="dialog" aria-label="스킬 고르기" className={sheet ? "skp-up" : ""} onKeyDown={onKey} onKeyUp={onKeyUp} style={box}>
        <input ref={inRef} className="skp-in" type="search" value={q} onChange={function (e) { setQ(e.target.value); }}
          placeholder="스킬 검색 · 초성 가능" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search"
          style={{ gridRow: 1, gridColumn: 1, alignSelf: "center", height: ctl, minWidth: 0, margin: "0 0 0 8px", padding: q ? "0 36px 0 12px" : "0 12px", boxSizing: "border-box", WebkitAppearance: "none", appearance: "none",
            fontSize: touch ? 16 : sheet ? 15 : 13, fontFamily: "inherit", background: "var(--chip-bg)", border: "1px solid var(--chip-bd)", borderRadius: 8, color: "var(--t1)", outline: "none" }} />
        <div ref={listRef} className="skp-list" role="listbox" aria-label="스킬 목록"
          style={Object.assign({ gridRow: 2, gridColumn: "1 / -1", position: "relative", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", alignContent: "start", overflowY: "auto", borderTop: "1px solid var(--chip-bd)",
            boxSizing: "border-box", paddingBottom: sheet ? "env(safe-area-inset-bottom, 0px)" : 0 }, sheet || pos.fix ? { height: listH } : { maxHeight: listH })}>
          {major.length > 0 && head("메이저 스킬", "var(--acp)")}
          {major.map(function (s, i) { return cell(s, i, true); })}
          {grouped && minor.length > 0 && head("일반 스킬", "var(--t2)")}
          {minor.map(function (s, i) { return cell(s, major.length + i, false); })}
          {!shown.length && (<div style={{ gridColumn: "1 / -1", padding: "22px 12px", fontSize: 13, color: "var(--t2)", textAlign: "center" }}>{"검색 결과 없음"}</div>)}
        </div>
        {!!q && (<button type="button" aria-label="검색어 지우기" onMouseDown={function (e) { e.preventDefault(); }} onClick={function () { setQ(""); if (inRef.current) inRef.current.focus({ preventScroll: true }); }}
          style={{ gridRow: 1, gridColumn: 1, alignSelf: "center", justifySelf: "end", width: 36, height: ctl, background: "transparent", border: "none", color: "var(--t2)", fontSize: 13, cursor: "pointer" }}>{"✕"}</button>)}
        <button type="button" title="스킬 비우기" aria-pressed={!p.value} onClick={function () { pick(""); }}
          style={Object.assign({}, btnSt, { gridColumn: 2, margin: "0 6px", padding: sheet ? "0 14px" : "0 10px", fontSize: sheet ? 14 : 12, fontWeight: 700, whiteSpace: "nowrap",
            background: !p.value ? "var(--ta)" : "var(--chip-bg)", color: !p.value ? "var(--acc)" : "var(--chip-tx)" })}>{"없음"}</button>
        <button type="button" aria-label="닫기" title="닫기" onClick={close}
          style={Object.assign({}, btnSt, { gridColumn: 3, marginRight: 8, width: ctl, padding: 0, fontSize: sheet ? 17 : 14, background: "transparent", color: "var(--t2)" })}>{"✕"}</button>
      </div>
    </div>
  );
}

export default function SkillPicker(p) {
  var _o = useState(false); var open = _o[0]; var setOpen = _o[1];
  var btnRef = React.useRef(null);
  var label = p.value || "없음";
  var openIt = function (e) { e.stopPropagation(); e.preventDefault(); setOpen(true); };
  var onClose = function (focus) { setOpen(false); if (focus && btnRef.current) btnRef.current.focus({ preventScroll: true }); };
  return (
    <div style={{ position: "relative", display: "inline-block", width: typeof p.width === "string" ? p.width : undefined }}>
      <button ref={btnRef} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={openIt}
        style={{ width: p.width || 90, padding: "3px 6px", fontSize: p.fontSize || 11, background: "#1e293b", border: "1px solid #334155", borderRadius: 3, color: p.value ? "#e2e8f0" : "#94a3b8", textAlign: "left", cursor: "pointer", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", outline: "none", height: 22, boxSizing: "border-box" }}
        title={label}>
        {label}
      </button>
      {/* 밝은 화면은 색 값이 .light 상자 안에서만 바뀐다 — 창도 그 안에 띄운다 */}
      {open && createPortal(<PickerPanel btn={btnRef} value={p.value} options={p.options} majorOptions={p.majorOptions} onChange={p.onChange} onClose={onClose} />,
        (btnRef.current && btnRef.current.closest(".light")) || document.body)}
    </div>
  );
}
