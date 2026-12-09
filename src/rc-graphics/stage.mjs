/* ⚔️ 랭커 도장깨기 — 그림 무대(mountStage · 그래픽 방 12-09 시안). 약속: data/rc_sim/content/그래픽_자리_약속_20261206.md
   문자 중계 위 16:6 띠에 '지금 타석'을 그림으로: 왼쪽 = 내 덱 · 오른쪽 = 상대(자리 고정), 타석의 타자 · 투수 사진(사이트 선수 사진),
   가운데 = 작은 구장(타구 방향 · 거리 · 수비 · 주자 이동) + 점수 · 이닝 · 아웃 + 결과 글자 + 승리 확률 변화.
   2D(DOM + SVG) — three.js 안 씀. 엔진 결과 그대로(ang · dist · pos · 주자 · 점수) · 꾸밈 난수 없음(같은 경기 = 같은 그림).
   mountStage(el, { game, upto, me, opp, mobile, photo }) → { update(upto), dispose() } — update 는 문자 중계가 한 줄 늘 때마다. */
import { pol, fence, BASES, FIELDER } from './field_geom.mjs';

var TEAM_COLOR = { "롯데": "#D00F31", "두산": "#3A3F8F", "기아": "#EA0029", "LG": "#C30452", "삼성": "#074CA1", "한화": "#FF6600", "SSG": "#CE0E2D", "NC": "#315288", "KT": "#6b7280", "키움": "#820024" };
var EV_KO = { HBP: "몸에 맞는 공", BB: "볼넷", K: "삼진", "1B": "안타", "2B": "2루타", "3B": "3루타", HR: "홈런", GO: "땅볼 아웃", LO: "직선타 아웃", FO: "뜬공 아웃", PO: "팝업 아웃", E: "실책 출루" };
var POS_KO = { P: "투수", C: "포수", "1B": "1루수", "2B": "2루수", "3B": "3루수", SS: "유격수", LF: "좌익수", CF: "중견수", RF: "우익수" };
var KO = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', NUM = '"Oswald","Bahnschrift","Arial Narrow",' + KO;
var nm = function (s) { return String(s || "").replace(/\s.*$/, ""); };
var tc = function (t) { return TEAM_COLOR[t] || "#888888"; };
var rgba = function (hex, a) { var h = String(hex).replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; };
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var ease = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
var SVGNS = "http://www.w3.org/2000/svg";
var sv = function (tag, attrs, parent) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

var CSS = [
  ".rcs{position:absolute;inset:0;overflow:hidden;font-family:" + KO + ";color:var(--t1,#e6edf3);-webkit-user-select:none;user-select:none;line-height:1.3;--k:1;--rcs-g0:#2f6d3a;--rcs-g1:#3f8a47;--rcs-dirt:#a7703f;--rcs-st:rgba(0,0,0,.28);--rcs-wall:#173d27}",
  ".light .rcs{--rcs-g0:#5f9f5d;--rcs-g1:#7dbb6f;--rcs-dirt:#c99662;--rcs-st:rgba(15,23,42,.10);--rcs-wall:#2f5d3a}",
  ".rcs *{box-sizing:border-box}",
  ".rcs-side{position:absolute;top:0;bottom:0;width:27%;overflow:hidden}",
  ".rcs-side.l{left:0}.rcs-side.r{right:0}",
  ".rcs-bg{position:absolute;inset:0}",
  ".rcs-ph{position:absolute;bottom:-6%;height:114%;width:auto;max-width:none;filter:drop-shadow(0 calc(6px*var(--k)) calc(10px*var(--k)) rgba(0,0,0,.35));transition:opacity .25s,transform .3s}",
  ".rcs-side.l .rcs-ph{left:4%}.rcs-side.r .rcs-ph{right:4%}",
  ".rcs-ph.in{opacity:0}.rcs-side.l .rcs-ph.in{transform:translateX(-10%)}.rcs-side.r .rcs-ph.in{transform:translateX(10%)}",
  ".rcs-sil{position:absolute;bottom:0;height:72%;width:auto;opacity:.32}",
  ".rcs-side.l .rcs-sil{left:12%}.rcs-side.r .rcs-sil{right:12%}",
  ".rcs-tag{position:absolute;left:0;right:0;bottom:0;padding:calc(18px*var(--k)) calc(12px*var(--k)) calc(9px*var(--k));background:linear-gradient(0deg,rgba(0,0,0,.72),rgba(0,0,0,.42) 60%,transparent);color:#fff}",
  ".rcs-side.r .rcs-tag{text-align:right}",
  ".rcs-role{font-size:calc(11px*var(--k));font-weight:700;opacity:.86;letter-spacing:.2px}",
  ".rcs-nm{font-size:calc(20px*var(--k));font-weight:900;letter-spacing:-.4px;line-height:1.15;text-shadow:0 1px 2px rgba(0,0,0,.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rcs-line{font-size:calc(11.5px*var(--k));font-weight:600;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rcs-sk{position:absolute;top:calc(9px*var(--k));display:flex;flex-direction:column;gap:calc(4px*var(--k));max-width:92%}",
  ".rcs-side.l .rcs-sk{left:calc(9px*var(--k));align-items:flex-start}.rcs-side.r .rcs-sk{right:calc(9px*var(--k));align-items:flex-end}",
  ".rcs-chip{font-size:calc(11px*var(--k));font-weight:800;border-radius:999px;padding:calc(2px*var(--k)) calc(8px*var(--k));white-space:nowrap;background:rgba(10,12,16,.62);color:#FFD54F;border:1px solid rgba(255,213,79,.55);box-shadow:0 1px 3px rgba(0,0,0,.25)}",
  ".rcs-chip.opp{color:#FFB074;border-color:rgba(255,154,77,.6)}",
  ".rcs-chip small{font-weight:600;opacity:.85;margin-left:3px;font-size:.92em}",
  ".rcs-mid{position:absolute;left:27%;right:27%;top:0;bottom:0}",
  ".rcs-fld{position:absolute;left:0;right:0;top:25%;width:100%;height:66%;overflow:visible}",
  ".rcs-bug{position:absolute;top:calc(8px*var(--k));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:calc(7px*var(--k));padding:calc(3px*var(--k)) calc(11px*var(--k));border-radius:999px;background:var(--card,rgba(22,27,38,.85));border:1px solid var(--bd,rgba(255,255,255,.1));white-space:nowrap;font-size:calc(12px*var(--k));font-weight:800;color:var(--t2,#8b949e);box-shadow:0 2px 8px rgba(0,0,0,.18);z-index:2}",
  ".rcs-bug b{font-family:" + NUM + ";font-size:calc(19px*var(--k));font-weight:700;color:var(--t1,#e6edf3);line-height:1;letter-spacing:.3px}",
  ".rcs-bug i{display:inline-block;width:calc(5px*var(--k));height:calc(15px*var(--k));border-radius:2px}",
  ".rcs-bug .dot{width:calc(8px*var(--k));height:calc(8px*var(--k));border-radius:50%;border:1.5px solid var(--td,rgba(255,255,255,.35))}",
  ".rcs-bug .dot.on{background:var(--rc-bad,#FF8A80);border-color:var(--rc-bad,#FF8A80)}",
  ".rcs-bug .sep{opacity:.5;font-weight:600}",
  ".rcs-bug .pop{animation:rcs-pop .5s ease-out}",
  "@keyframes rcs-pop{0%{transform:scale(1.7);color:#FFD54F}100%{transform:scale(1)}}",
  ".rcs-res{position:absolute;left:0;right:0;top:13%;text-align:center;pointer-events:none;z-index:2}",
  ".rcs-big{display:inline-block;font-size:calc(30px*var(--k));font-weight:900;letter-spacing:-.8px;line-height:1.05;-webkit-text-stroke:calc(1px*var(--k)) rgba(0,0,0,.35);paint-order:stroke fill;text-shadow:0 2px 0 rgba(0,0,0,.35),0 0 14px rgba(0,0,0,.25);transform-origin:50% 70%}",
  ".rcs-big.go{color:#FFD54F}.rcs-big.bad{color:#FF9A4D}.rcs-big.mid{color:#ffffff}",
  ".rcs-big.in{animation:rcs-in .45s cubic-bezier(.2,1.6,.4,1)}",
  "@keyframes rcs-in{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}",
  ".rcs-sub{margin-top:calc(3px*var(--k));font-size:calc(12px*var(--k));font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.7)}",
  ".rcs-wp{position:absolute;left:50%;bottom:calc(7px*var(--k));transform:translateX(-50%);font-size:calc(11px*var(--k));font-weight:800;white-space:nowrap;padding:calc(2px*var(--k)) calc(9px*var(--k));border-radius:999px;background:var(--card,rgba(22,27,38,.85));border:1px solid var(--bd,rgba(255,255,255,.1));color:var(--t1,#e6edf3);z-index:2}",
  ".light .rcs-wp .up{color:#2e7d32}.light .rcs-wp .dn{color:#c62828}",
  ".light .rcs-sub{color:var(--t1);text-shadow:none}.light .rcs-big{-webkit-text-stroke:0;text-shadow:0 1px 0 rgba(255,255,255,.8),0 2px 6px rgba(0,0,0,.12)}.light .rcs-big.go{color:#b45309}.light .rcs-big.bad{color:#c2410c}.light .rcs-big.mid{color:#1e293b}",
  ".rcs-res.wait{visibility:hidden}.rcs-wp.wait{visibility:hidden}",
  ".rcs-wp b{font-family:" + NUM + ";font-weight:700;font-size:1.12em}",
  ".rcs-wp .up{color:#81C784}.rcs-wp .dn{color:#FF8A80}",
  ".rcs-note{position:absolute;left:0;right:0;top:44%;text-align:center;font-size:calc(13px*var(--k));font-weight:800;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7);z-index:2}",
  /* 폰 — 띠가 작아(폭 350 안팎) 글자를 키우고 옆 칸을 좁힘 */
  ".rcs.m .rcs-side{width:25%}.rcs.m .rcs-mid{left:25%;right:25%}",
  ".rcs.m .rcs-tag{padding:calc(10px*var(--k)) calc(6px*var(--k)) calc(5px*var(--k))}",
  ".rcs.m .rcs-role{display:none}.rcs.m .rcs-line{display:none}",
  ".rcs.m .rcs-fld{top:31%;height:58%}",
  ".rcs.m .rcs-res{top:15%}",
  ".rcs.m .rcs-nm{font-size:calc(12.5px*var(--k))}.rcs.m .rcs-chip{font-size:calc(9px*var(--k));padding:1px calc(5px*var(--k))}.rcs.m .rcs-chip small{display:none}",
  ".rcs.m .rcs-sk{display:none}",   /* 폰은 띠가 작아 칩이 얼굴을 가림 — 🔥 스킬은 바로 아래 문자 중계 줄에 그대로 나옴 */
  ".rcs.m .rcs-bug{top:calc(4px*var(--k));gap:calc(4px*var(--k));padding:calc(1px*var(--k)) calc(7px*var(--k));font-size:calc(9.5px*var(--k))}.rcs.m .rcs-bug b{font-size:calc(14px*var(--k))}.rcs.m .rcs-bug i{width:calc(4px*var(--k));height:calc(11px*var(--k))}.rcs.m .rcs-bug .dot{width:calc(6px*var(--k));height:calc(6px*var(--k))}",
  ".rcs.m .rcs-big{font-size:calc(19px*var(--k))}.rcs.m .rcs-sub{display:none}.rcs.m .rcs-wp{font-size:calc(9px*var(--k));bottom:calc(3px*var(--k));padding:1px calc(6px*var(--k))}",
  "@media (prefers-reduced-motion: reduce){.rcs-big.in,.rcs-bug .pop{animation:none}.rcs-ph{transition:none}}"
].join("\n");

/* ── 작은 구장 — 홈 뒤 높은 곳에서 중견수 쪽을 보는 원근. 세계 좌표 = field_geom(+x 3루 쪽 · +z 중견수 · m) ── */
function camera() {
  var C = [0, 46, -50], T = [0, 0, 60];
  var f = norm(sub(T, C)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  return function (x, y, z) { var d = [x - C[0], y - C[1], z - C[2]], zc = dot(d, f); return [dot(d, r) / zc, -dot(d, u) / zc]; };
}
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

function makeField(svg, W, H) {
  var cam = camera(), pts = [];
  for (var a = -45; a <= 45; a += 3) { var p = pol(a, fence(a) + 14); pts.push(cam(p[0], 0, p[1])); }
  pts.push(cam(0, 0, -6)); pts.push(cam(14, 0, -4)); pts.push(cam(-14, 0, -4));
  var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
  var s = Math.min((W * 0.96) / (x1 - x0), (H * 0.97) / (y1 - y0)), ox = W / 2 - ((x0 + x1) / 2) * s, oy = H * 0.985 - y1 * s;
  var P = function (x, y, z) { var q = cam(x, y || 0, z); return [ox + q[0] * s, oy + q[1] * s]; };
  var path = function (list, close) { return list.map(function (q, i) { return (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" ") + (close ? " Z" : ""); };
  var defs = sv("defs", {}, svg);
  var g1 = sv("linearGradient", { id: "rcsG", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  sv("stop", { offset: "0", "stop-color": "var(--rcs-g0)" }, g1); sv("stop", { offset: "1", "stop-color": "var(--rcs-g1)" }, g1);
  /* 펜스 밖(관중석 띠) · 잔디 · 내야 흙 · 파울선 · 펜스 선 · 베이스 · 마운드 */
  var arc = []; for (var b = -45; b <= 45; b += 2) { var q = pol(b, fence(b)); arc.push(P(q[0], 0, q[1])); }
  var out = []; for (var c = -45; c <= 45; c += 3) { var w = pol(c, fence(c) + 14); out.push(P(w[0], 0, w[1])); }
  sv("path", { d: path([P(0, 0, 0)].concat(out), true), fill: "var(--rcs-st)" }, svg);
  sv("path", { d: path([P(0, 0, 0)].concat(arc), true), fill: "url(#rcsG)" }, svg);
  var inf = []; for (var d = -45; d <= 45; d += 5) { var e = pol(d, 29); inf.push(P(e[0], 0, e[1])); }
  sv("path", { d: path([P(0, 0, 0)].concat(inf), true), fill: "var(--rcs-dirt)" }, svg);
  var gIn = [P(BASES[1][0] * 0.78, 0, BASES[1][1] * 0.78 + 2.2), P(0, 0, BASES[2][1] * 0.86), P(BASES[3][0] * 0.78, 0, BASES[3][1] * 0.78 + 2.2), P(0, 0, 5.2)];
  sv("path", { d: path(gIn, true), fill: "url(#rcsG)", opacity: 0.95 }, svg);
  var mo = P(0, 0, 18.44); sv("ellipse", { cx: mo[0], cy: mo[1], rx: 0.03 * W, ry: 0.012 * W, fill: "var(--rcs-dirt)" }, svg);
  var fl = pol(45, fence(45)), fr = pol(-45, fence(-45));
  sv("path", { d: path([P(fl[0], 0, fl[1]), P(0, 0, 0), P(fr[0], 0, fr[1])]), fill: "none", stroke: "rgba(255,255,255,.85)", "stroke-width": 1.1 }, svg);
  sv("path", { d: path(arc), fill: "none", stroke: "var(--rcs-wall)", "stroke-width": 2.4, "stroke-linejoin": "round" }, svg);
  sv("path", { d: path(arc), fill: "none", stroke: "#FFD54F", "stroke-width": 0.8, opacity: 0.8, transform: "translate(0,-1.6)" }, svg);
  var bs = []; [1, 2, 3].forEach(function (k) { var q = P(BASES[k][0], 0, BASES[k][1]); bs.push(sv("rect", { x: q[0] - 3.2, y: q[1] - 3.2, width: 6.4, height: 6.4, fill: "#fff", transform: "rotate(45 " + q[0] + " " + q[1] + ") scale(1)" }, svg)); });
  var hp = P(0, 0, 0); sv("path", { d: "M" + (hp[0] - 3.6) + " " + (hp[1] - 1.4) + " h7.2 v2 l-3.6 2.6 l-3.6 -2.6 Z", fill: "#fff" }, svg);
  return { P: P, s: s, W: W, H: H };
}

/* 타구 길 — 시작(홈) → 끝(떨어진 곳 · 잡은 곳). 높이: 뜬공 · 홈런 높게, 직선타 낮게, 땅볼은 바닥 */
function ballPath(F, x) {
  var a = typeof x.ang === "number" ? x.ang : 0, d = typeof x.dist === "number" ? x.dist : 40, type = x.type || "fly";
  if (x.ev === "HR") d = Math.max(d, fence(a) + 6);
  var end = pol(a, d), apex = x.ev === "HR" ? 34 : type === "fly" ? (x.ev === "PO" ? 30 : 24) : type === "line" ? 6 : 0;
  var list = [], shadow = [];
  for (var i = 0; i <= 40; i++) { var t = i / 40, gx = end[0] * t, gz = end[1] * t, y = apex ? 4 * apex * t * (1 - t) + 1.2 * (1 - t) : Math.abs(Math.sin(t * Math.PI * 3)) * 1.2 * (1 - t); list.push(F.P(gx, y, gz)); shadow.push(F.P(gx, 0, gz)); }
  return { pts: list, shadow: shadow, end: F.P(end[0], 0, end[1]), air: apex > 0, d: d };
}

/* ── 상태: upto 까지 읽은 줄로 이닝 · 아웃 · 주자 · 점수 · 마지막 타석 · 오늘 기록 ── */
function stateAt(g, upto) {
  var P = g.plays || [], s = { i: 1, h: "T", o: 0, b: [null, null, null], sc: [0, 0], row: null, pit: [null, null], k: -1 };
  var sp = g.sp || [];
  s.pit = [sp[0] || null, sp[1] || null];   /* 지금 마운드 [내 덱 투수, 상대 투수] */
  for (var k = 0; k < Math.min(upto, P.length); k++) {
    var x = P[k];
    if (x.ev === "inn") { s.i = x.i; s.h = x.h; s.o = 0; s.b = [null, null, null]; if (x.score) s.sc = x.score; s.row = x; s.k = k; if (x.p) s.pit[x.h === "T" ? 1 : 0] = x.p; continue; }
    if (x.ev === "pc") { s.pit[x.side] = x["in"]; s.row = x; s.k = k; continue; }
    if (x.bat) { s.i = x.i; s.h = x.h; s.o = x.o1 || 0; s.b = x.b1 || [null, null, null]; s.sc = x.s1 || s.sc; s.row = x; s.k = k; if (x.pit) s.pit[x.h === "T" ? 1 : 0] = x.pit; continue; }
    if (x.ev === "sb" || x.ev === "cs") { if (typeof x.o1 === "number") s.o = x.o1; if (x.s1) s.sc = x.s1; var nb = s.b.slice(), fromB = (x.to || 2) - 2; if (fromB >= 0) { nb[fromB] = null; if (x.ev === "sb") nb[x.to - 1] = x.runner; } s.b = nb; s.row = x; s.k = k; }
  }
  return s;
}
/* 12-10: side = 그 선수의 팀(0 = 초에 공격) — 같은 공격 차례만 셈(양 팀에 같은 이름 카드가 있으면 상대 기록까지 합쳐지던 것) */
function batLine(P, upto, bat, side) {
  var ab = 0, h = 0, hr = 0, rbi = 0, pa = 0, hh = side === 1 ? "B" : "T";
  for (var k = 0; k < Math.min(upto, P.length); k++) { var x = P[k]; if (x.bat !== bat || x.h !== hh) continue; pa++;
    if (x.ev !== "BB" && x.ev !== "HBP" && !x.sf) ab++; if (/^(1B|2B|3B|HR)$/.test(x.ev)) h++; if (x.ev === "HR") hr++; rbi += x.rbi || 0; }
  if (!pa) return "오늘 첫 타석";
  return "오늘 " + ab + "타수 " + h + "안타" + (hr ? " · " + hr + "홈런" : "") + (rbi ? " · " + rbi + "타점" : "");
}
function pitLine(P, upto, pit, side) {
  var outs = 0, r = 0, kk = 0, bf = 0, hh = side === 1 ? "T" : "B";   /* 그 팀 투수는 상대가 공격할 때 던짐 */
  for (var k = 0; k < Math.min(upto, P.length); k++) { var x = P[k]; if (x.pit !== pit || !x.bat || x.h !== hh) continue; bf++;
    outs += Math.max(0, (x.o1 || 0) - (x.o0 || 0)); var side = x.h === "T" ? 0 : 1; r += Math.max(0, ((x.s1 || [0, 0])[side] || 0) - ((x.s0 || [0, 0])[side] || 0)); if (x.ev === "K") kk++; }
  if (!bf) return "이번 경기 투구 전";
  var whole = Math.floor(outs / 3), fr = ["", "⅓", "⅔"][outs % 3], ip = (whole || !fr ? String(whole) : "") + fr;   /* 0⅔ → ⅔ */
  return ip + "이닝 " + r + "실점" + (kk ? " · " + kk + "K" : "");
}
function cardClub(g, side, card) {
  var t = (g.teams || [])[side] || {}, L = [].concat(t.bats || [], t.pitchers || [], t.pits || []);
  for (var i = 0; i < L.length; i++) if (L[i] && L[i].name === card) return L[i].club || "";
  return "";
}

/* 결과 글자 — 내 덱 쪽에서 좋으면 금색 · 나쁘면 주황 */
function resultText(x, meSide) {
  if (!x) return null;
  if (x.ev === "inn") return { big: x.i + "회" + (x.h === "T" ? "초" : "말"), sub: (x.h === "T" ? "내 덱" : "상대") + " 공격", cls: "mid" };
  if (x.ev === "pc") return { big: "투수 교체", sub: nm(x.out) + " → " + nm(x["in"]), cls: "mid" };
  if (x.ev === "sb" || x.ev === "cs") { var mine = (x.h === "T" ? 0 : 1) === meSide; return { big: x.ev === "sb" ? "도루 성공" : "도루 실패", sub: nm(x.runner), cls: (x.ev === "sb") === mine ? "go" : "bad" }; }
  var big = EV_KO[x.ev] || x.ev, n = (x.b0 || []).filter(Boolean).length;
  if (x.ev === "HR") big = n === 3 ? "만루 홈런!" : n ? (n + 1) + "점 홈런!" : "솔로 홈런!";
  else if (/^(1B|2B|3B)$/.test(x.ev) && x.rbi) big = "적시 " + EV_KO[x.ev];
  else if (x.dp) big = "병살";
  else if (x.sf) big = "희생플라이";
  var pos = POS_KO[x.pos] || "", sub = [];
  if (/^(1B|2B|3B|HR|GO|FO|LO|PO)$/.test(x.ev) && pos) sub.push(pos + " 쪽");
  if (x.ev === "HR" && x.dist) sub.push(x.dist + "m");
  if (x.rbi) sub.push(x.rbi + "타점");
  var dw = (x.wp1 || 0) - (x.wp0 || 0);
  return { big: big, sub: sub.join(" · "), cls: Math.abs(dw) < 0.02 ? "mid" : dw > 0 ? "go" : "bad" };
}

/* 실루엣(사진이 없을 때) */
function silhouette(color) {
  return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150"><g fill="' + color + '"><circle cx="50" cy="44" r="21"/><path d="M29 38 Q50 14 71 38 L74 42 L26 42 Z"/><path d="M8 150 Q10 86 50 80 Q90 86 92 150 Z"/></g></svg>');
}

export function mountStage(el, opts) {
  opts = opts || {};
  var g = opts.game || {}, P = g.plays || [], meSide = 0, mob = !!opts.mobile, photo = typeof opts.photo === "function" ? opts.photo : null;
  var teams = [(opts.me || {}).team || ((g.teams || [])[0] || {}).club || "", (opts.opp || {}).team || ((g.teams || [])[1] || {}).club || ""];
  var rm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches, dead = false, raf = 0, ro = null;
  if (!document.getElementById("rcs-css")) { var st = document.createElement("style"); st.id = "rcs-css"; st.textContent = CSS; document.head.appendChild(st); }
  el.innerHTML = "";
  /* 사이트 .rcd-stage 에는 position 이 없음 — 띠를 꽉 채우는 절대 위치의 기준이 되게(밖으로 안 넘치게) */
  if (typeof getComputedStyle === "function" && getComputedStyle(el).position === "static") el.style.position = "relative";
  var root = document.createElement("div"); root.className = "rcs" + (mob ? " m" : ""); root.setAttribute("aria-hidden", "true"); el.appendChild(root);
  var side = [mkSide("l", teams[0]), mkSide("r", teams[1])];
  var mid = document.createElement("div"); mid.className = "rcs-mid"; root.appendChild(mid);
  var W = 400, H = 260, svg = sv("svg", { "class": "rcs-fld", viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "xMidYMax meet" });
  mid.appendChild(svg);
  var F = makeField(svg, W, H);
  var layer = sv("g", {}, svg);
  var bug = document.createElement("div"); bug.className = "rcs-bug"; mid.appendChild(bug);
  var res = document.createElement("div"); res.className = "rcs-res"; mid.appendChild(res);
  var wp = document.createElement("div"); wp.className = "rcs-wp"; mid.appendChild(wp);
  var note = document.createElement("div"); note.className = "rcs-note"; mid.appendChild(note);

  function mkSide(k, team) {
    var d = document.createElement("div"); d.className = "rcs-side " + k; root.appendChild(d);
    var bg = document.createElement("div"); bg.className = "rcs-bg"; d.appendChild(bg);
    var c = tc(team); bg.style.background = "linear-gradient(" + (k === "l" ? "90deg" : "270deg") + "," + rgba(c, 0.62) + " 0%," + rgba(c, 0.3) + " 55%," + rgba(c, 0) + " 100%)";
    var img = document.createElement("img"); img.className = "rcs-ph"; img.alt = ""; img.decoding = "async"; d.appendChild(img);
    var sil = document.createElement("img"); sil.className = "rcs-sil"; sil.alt = ""; sil.src = silhouette(rgba(c, 0.9)); sil.style.display = "none"; d.appendChild(sil);
    var sk = document.createElement("div"); sk.className = "rcs-sk"; d.appendChild(sk);
    var tag = document.createElement("div"); tag.className = "rcs-tag"; d.appendChild(tag);
    return { d: d, img: img, sil: sil, sk: sk, tag: tag, who: null };
  }
  function setPerson(si, card, role, line, chips) {
    var S = side[si], name = nm(card);
    S.tag.innerHTML = '<div class="rcs-role">' + esc(role) + '</div><div class="rcs-nm">' + esc(name || teams[si]) + "</div>" + (line ? '<div class="rcs-line">' + esc(line) + "</div>" : "");
    S.sk.innerHTML = (chips || []).slice(0, 2).map(function (c) { return '<span class="rcs-chip' + (c.side === meSide ? "" : " opp") + '">🔥 ' + esc(c.skill.replace(/\(.*\)$/, "")) + (c.why && c.why.length <= 8 ? "<small>" + esc(c.why) + "</small>" : "") + "</span>"; }).join("");
    if (S.who === card) return; S.who = card;
    var url = card && photo ? photo(name, cardClub(g, si, card) || teams[si]) : "";
    if (url) { S.sil.style.display = "none"; S.img.style.display = ""; if (!rm) { S.img.classList.add("in"); } S.img.onload = function () { S.img.classList.remove("in"); }; S.img.onerror = function () { S.img.style.display = "none"; S.sil.style.display = ""; }; S.img.src = url; }
    else { S.img.style.display = "none"; S.img.removeAttribute("src"); S.sil.style.display = ""; }
  }
  function drawBug(s, pop) {
    var dots = [0, 1, 2].map(function (i) { return '<span class="dot' + (i < s.o ? " on" : "") + '"></span>'; }).join("");
    bug.innerHTML = '<i style="background:' + tc(teams[0]) + '"></i>' + esc(mob ? "" : teams[0]) + '<b class="' + (pop === 0 ? "pop" : "") + '">' + s.sc[0] + '</b><span class="sep">:</span><b class="' + (pop === 1 ? "pop" : "") + '">' + s.sc[1] + "</b>" + esc(mob ? "" : teams[1]) + '<i style="background:' + tc(teams[1]) + '"></i><span class="sep">·</span>' + s.i + "회" + (s.h === "T" ? "초" : "말") + " " + dots;
  }
  /* 주자 · 타구 · 수비 그리기(t = 0 ~ 1 진행) */
  function drawField(x, s0, s1, t) {
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    var offSide = s1.h === "T" ? 0 : 1, defSide = 1 - offSide, offC = tc(teams[offSide]), defC = tc(teams[defSide]);
    /* 수비 9명 — 공을 맡은 자리는 크게 */
    Object.keys(FIELDER).forEach(function (k) { var q = F.P(FIELDER[k][0], 0, FIELDER[k][1]), hot = x && x.pos === k && /^(GO|FO|LO|PO|1B|2B|3B)$/.test(x.ev);
      sv("circle", { cx: q[0], cy: q[1], r: hot ? 3.8 : 2.6, fill: defC, stroke: "#fff", "stroke-width": hot ? 1.3 : 0.7, opacity: hot ? 1 : 0.72 }, layer); });
    /* 타구 */
    if (x && x.bat && /^(1B|2B|3B|HR|GO|FO|LO|PO|E)$/.test(x.ev)) {
      var bp = ballPath(F, x), n = Math.max(1, Math.round(bp.pts.length * clamp(t / 0.62, 0, 1)));
      var seg = function (L) { return L.slice(0, n).map(function (q, i) { return (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" "); };
      if (bp.air) sv("path", { d: seg(bp.shadow), fill: "none", stroke: "rgba(0,0,0,.35)", "stroke-width": 1.6, "stroke-dasharray": "3 3" }, layer);
      sv("path", { d: seg(bp.pts), fill: "none", stroke: "rgba(255,255,255,.35)", "stroke-width": 4.2, "stroke-linecap": "round" }, layer);
      sv("path", { d: seg(bp.pts), fill: "none", stroke: x.ev === "HR" ? "#FFD54F" : "#ffffff", "stroke-width": 1.8, "stroke-linecap": "round" }, layer);
      var tip = bp.pts[n - 1]; sv("circle", { cx: tip[0], cy: tip[1], r: 3.1, fill: "#fff", stroke: "#222", "stroke-width": 0.8 }, layer);
      if (t >= 0.62) { var e = bp.end;
        if (x.ev === "HR") { for (var r = 0; r < 8; r++) { var a = (r / 8) * Math.PI * 2; sv("line", { x1: e[0] + Math.cos(a) * 4, y1: e[1] + Math.sin(a) * 4, x2: e[0] + Math.cos(a) * 9.5, y2: e[1] + Math.sin(a) * 9.5, stroke: "#FFD54F", "stroke-width": 1.6, "stroke-linecap": "round" }, layer); }
          var lab = sv("text", { x: e[0], y: e[1] - 12, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#FFD54F", stroke: "rgba(0,0,0,.55)", "stroke-width": 2.6, "paint-order": "stroke", "font-family": NUM.replace(/"/g, "'") }, layer); lab.textContent = (x.dist || Math.round(bp.d)) + "m"; }
        else if (/^(1B|2B|3B|E)$/.test(x.ev)) sv("circle", { cx: e[0], cy: e[1], r: 5, fill: "none", stroke: "#fff", "stroke-width": 1.2, opacity: 0.85 }, layer);
        else { var m = sv("path", { d: "M" + (e[0] - 3.5) + " " + (e[1] - 3.5) + " l7 7 M" + (e[0] + 3.5) + " " + (e[1] - 3.5) + " l-7 7", stroke: "#fff", "stroke-width": 1.6, "stroke-linecap": "round" }, layer); m.setAttribute("opacity", 0.9); } }
    }
    if (x && x.ev === "K" && t > 0.2) { var hp = F.P(0, 0, 0), kt = sv("text", { x: hp[0] + 13, y: hp[1] - 4, "font-size": 16, "font-weight": 900, fill: "#fff", stroke: "rgba(0,0,0,.6)", "stroke-width": 2.6, "paint-order": "stroke", "font-family": NUM.replace(/"/g, "'"), opacity: clamp((t - 0.2) / 0.3, 0, 1) }, layer); kt.textContent = "K"; }
    /* 주자 — s0 → s1 (홈인 = 홈까지 간 뒤 사라짐) */
    var mv = runnerMoves(x, s0, s1), u = x && x.bat ? clamp((t - 0.25) / 0.75, 0, 1) : clamp(t, 0, 1);
    mv.forEach(function (m) { var q = alongBases(m.from, m.to, ease(u)); if (m.to === 4 && u >= 1) return;
      var gr = sv("g", {}, layer); sv("circle", { cx: q[0], cy: q[1] - 1.5, r: 6.6, fill: "rgba(0,0,0,.38)" }, gr);
      sv("circle", { cx: q[0], cy: q[1] - 1.5, r: 5.1, fill: offC, stroke: "#fff", "stroke-width": 1.8 }, gr); if (m.out) gr.setAttribute("opacity", (1 - clamp((u - 0.7) / 0.3, 0, 1)).toFixed(2)); });
    var runs = mv.filter(function (m) { return m.to === 4; }).length;
    if (x && x.bat && runs && u >= 0.98) { var hp = F.P(0, 0, 0), tx = sv("text", { x: hp[0] - 12, y: hp[1] - 8, "text-anchor": "end", "font-size": 15, "font-weight": 900, fill: "#FFD54F", stroke: "rgba(0,0,0,.6)", "stroke-width": 3, "paint-order": "stroke", "font-family": NUM.replace(/"/g, "'") }, layer); tx.textContent = "+" + runs; }
  }
  function basePt(b) { if (b === 0 || b === 4) return F.P(0, 0, 0); var q = BASES[b]; return F.P(q[0], 0, q[1]); }
  function alongBases(from, to, u) {
    if (from === to) return basePt(from);
    var legs = to - from, f = u * legs, k = Math.min(legs - 1, Math.floor(f)), a = basePt(from + k), b = basePt(from + k + 1), r = f - k;
    return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
  }
  /* 주자 이동 — 이름으로 맞춤(엔진 b0 · b1 · scored) · 타자는 0(홈)에서 출발 */
  function runnerMoves(x, s0, s1) {
    var L = [], b0 = (x && x.bat ? x.b0 : s0.b) || [null, null, null], b1 = s1.b || [null, null, null], scored = (x && x.scored) || [];
    var where1 = function (who) { for (var i = 0; i < 3; i++) if (b1[i] === who) return i + 1; return scored.indexOf(who) >= 0 ? 4 : -1; };
    for (var i = 0; i < 3; i++) if (b0[i]) { var w = where1(b0[i]); if (w > 0) L.push({ from: i + 1, to: w }); }
    if (x && x.bat) { var wb = where1(x.bat); if (wb > 0) L.push({ from: 0, to: wb }); return L; }
    L = [];
    if (x && (x.ev === "sb" || x.ev === "cs")) { var fb = (x.to || 2) - 1;   /* 도루 — 그 주자만 다음 베이스로(실패면 가서 사라짐) */
      for (var q = 0; q < 3; q++) if (s0.b[q] && q + 1 !== fb) L.push({ from: q + 1, to: q + 1 });
      L.push({ from: fb, to: x.to || 2, out: x.ev === "cs" }); return L; }
    for (var j = 0; j < 3; j++) if (b1[j]) L.push({ from: j + 1, to: j + 1 });
    return L;
  }

  var cur = -1, shown = null, t0 = 0, dur = 650, lastUpd = 0;
  function render(upto, animate) {
    upto = clamp(upto | 0, 0, P.length);
    var s1 = stateAt(g, upto), x = upto > 0 ? P[upto - 1] : null, s0 = stateAt(g, Math.max(0, upto - 1));
    var offSide = s1.h === "T" ? 0 : 1, defSide = 1 - offSide;
    if (upto === 0) {
      setPerson(0, (g.sp || [])[0], "선발 투수", "", []); setPerson(1, (g.sp || [])[1], "선발 투수", "", []);
      res.innerHTML = '<span class="rcs-big mid">선발 맞대결</span><div class="rcs-sub">' + esc(nm((g.sp || [])[0]) + " vs " + nm((g.sp || [])[1])) + "</div>"; wp.style.display = "none"; note.textContent = "";
    } else if (upto >= P.length) {
      var dec = g.dec || {}, win = (s1.sc[0] > s1.sc[1]) ? 0 : (s1.sc[1] > s1.sc[0]) ? 1 : -1;
      setPerson(0, s1.pit[0], "투수", pitLine(P, upto, s1.pit[0], 0), []); setPerson(1, s1.pit[1], "투수", pitLine(P, upto, s1.pit[1], 1), []);
      res.innerHTML = '<span class="rcs-big ' + (win === 0 ? "go" : win === 1 ? "bad" : "mid") + '">' + (win === 0 ? "승리!" : win === 1 ? "패배" : "무승부") + '</span><div class="rcs-sub">경기 끝' + (dec.W ? " · 승 " + esc(nm(dec.W)) : "") + (dec.S ? " · 세 " + esc(nm(dec.S)) : "") + "</div>"; wp.style.display = "none";
    } else {
      var batC = x && x.bat ? x.bat : null, pitC = s1.pit[defSide];
      var chips = function (sd) { return ((x && x.skills) || []).filter(function (k) { return k.kind !== "상시" && k.side === sd; }); };
      if (batC) setPerson(offSide, batC, (x.slot ? x.slot + "번 · " : "") + "타자", batLine(P, upto, batC, offSide), chips(offSide));
      else { var nx = null; for (var q = upto; q < P.length; q++) if (P[q].bat) { nx = P[q]; break; }
        if (nx && nx.h === s1.h && nx.i === s1.i) setPerson(offSide, nx.bat, "다음 타자" + (nx.slot ? " · " + nx.slot + "번" : ""), batLine(P, upto, nx.bat, offSide), []); else setPerson(offSide, null, "공격", "", []); }
      setPerson(defSide, pitC, "투수", pitLine(P, upto, pitC, defSide), chips(defSide));
      var R = resultText(x, meSide);
      res.innerHTML = R ? '<span class="rcs-big ' + R.cls + (animate && !rm && !(x && x.bat && /^(1B|2B|3B|HR|GO|FO|LO|PO|E)$/.test(x.ev)) ? " in" : "") + '">' + esc(R.big) + "</span>" + (R.sub ? '<div class="rcs-sub">' + esc(R.sub) + "</div>" : "") : "";
      if (x && x.bat && typeof x.wp0 === "number") { var a = Math.round(x.wp0 * 100), b = Math.round(x.wp1 * 100), d = b - a;
        wp.style.display = Math.abs(d) >= 1 ? "" : "none"; wp.innerHTML = "내 덱 승리 확률 <b>" + a + "%</b> → <b>" + b + '%</b> <span class="' + (d > 0 ? "up" : "dn") + '">' + (d > 0 ? "▲" : "▼") + Math.abs(d) + "%p</span>"; }
      else wp.style.display = "none";
      note.textContent = "";
    }
    var pop = -1; if (x && x.bat && animate) { if (s1.sc[0] > s0.sc[0]) pop = 0; else if (s1.sc[1] > s0.sc[1]) pop = 1; }
    drawBug(animate ? s0 : s1, -1);
    shown = { x: x, s0: s0, s1: s1, pop: pop };
    var hold = animate && !rm && x && x.bat && /^(1B|2B|3B|HR|GO|FO|LO|PO|E)$/.test(x.ev);
    res.classList.toggle("wait", !!hold); wp.classList.toggle("wait", !!hold);
    if (animate && !rm && x) { t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(step); }
    else { drawField(x && (x.bat || x.ev === "sb" || x.ev === "cs") ? x : null, s0, s1, 1); drawBug(s1, -1); }
  }
  function reveal(pop) { res.classList.remove("wait"); wp.classList.remove("wait"); var b = res.querySelector(".rcs-big"); if (b && pop && !rm) { b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); } }
  function step(now) {
    raf = 0; if (dead || !shown) return;
    var t = clamp((now - t0) / dur, 0, 1);
    drawField(shown.x, shown.s0, shown.s1, t);
    if (t >= 0.6 && !shown.bugDone) { shown.bugDone = true; drawBug(shown.s1, shown.pop); reveal(true); }
    if (t < 1) raf = requestAnimationFrame(step);
  }
  function fit() { var w = el.clientWidth || 900; root.style.setProperty("--k", mob ? clamp(w / 360, 0.85, 1.25).toFixed(3) : clamp(w / 900, 0.72, 1.15).toFixed(3)); }
  fit(); if (typeof ResizeObserver === "function") { ro = new ResizeObserver(fit); ro.observe(el); }
  render(opts.upto || 0, false); cur = opts.upto || 0; lastUpd = performance.now();
  return {
    update: function (upto) { if (dead) return; upto = upto | 0; var now = performance.now(), gap = now - lastUpd; lastUpd = now;
      var step1 = upto === cur + 1, nx = P[upto - 1], moves = !!(nx && (nx.bat || nx.ev === "sb" || nx.ev === "cs"));
      dur = clamp(gap * 0.85, 160, 650); render(upto, step1 && moves && gap > 120); cur = upto; },
    dispose: function () { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); el.innerHTML = ""; },
    /* 점검용 — t(0 ~ 1) 시점 그림으로 고정 */
    seekAnim: function (t) { if (!shown) return; cancelAnimationFrame(raf); drawField(shown.x, shown.s0, shown.s1, t); drawBug(t >= 0.6 ? shown.s1 : shown.s0, t >= 0.6 ? shown.pop : -1); if (t < 0.6) { res.classList.add("wait"); wp.classList.add("wait"); } else reveal(false); }
  };
}
