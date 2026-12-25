/* 스킬 고르기 창의 셈 — 화면(skill-picker.jsx)과 시험(test/skill-pick.test.mjs)이 같이 쓴다 (2026-12-25 고객센터 c5f2abb8) */
import { hangulIndex, normQuery } from "./hangul-search.js";

/* 검색 — 글자 그대로 · 초성(ㅈㅁㅌㄱ → 정밀타격) · 섞어 치기(정ㅁㅌ) 모두 (2026-12-10 고객센터 2a7a064e).
   이름 앞부분이 맞는 스킬을 먼저 · 가운데가 맞는 스킬은 그다음 — 묶음(메이저 / 일반) 안에서 원래 차례는 지킨다 */
export function findSkills(arr, q) {
  var nq = normQuery(q);
  if (!nq) return arr;
  var hit = [];
  arr.forEach(function (s, i) { var at = hangulIndex(s, nq); if (at >= 0) hit.push({ s: s, r: at === 0 ? 0 : 1, i: i }); });
  hit.sort(function (a, b) { return (a.r - b.r) || (a.i - b.i); });
  return hit.map(function (x) { return x.s; });
}

/* '선봉장(타순O,주루130~141)' → ['선봉장', '(타순O,주루130~141)'] — 이름과 조건을 나눠 보인다(이어 붙이면 원래 이름) */
export function splitSkill(name) {
  var s = String(name || ""), i = s.indexOf("(");
  return i > 0 ? [s.slice(0, i), s.slice(i)] : [s, ""];
}

/* 폰 창(아래에서 올라오는 창) 높이. h = 지금 눈에 보이는 화면 높이(키보드가 올라오면 그만큼 준다).
   넉넉하면 80%, 키보드가 올라와 좁으면 보이는 만큼 다 쓴다 */
export function sheetHeight(h) { return Math.round(Math.max(160, Math.min(h - 8, Math.max(h * 0.8, 520)))); }

var GAP = 4, EDGE = 8, WANT = 560, MINW = 460;
/* PC 창 자리. r = 단추 자리, v = 눈에 보이는 화면 { t, l, w, h }.
   아래가 넉넉하면 아래, 아니면 넓은 쪽, 둘 다 좁으면(낮은 창) 화면을 채운다. 창은 늘 화면 안에 있다.
   fix = 높이를 붙박는가 — 위로 열 때 검색으로 줄이 줄어도 검색칸이 움직이지 않게 */
export function placePicker(r, v) {
  var top0 = v.t + EDGE, bot0 = v.t + v.h - EDGE;
  var w = Math.min(MINW, v.w - EDGE * 2);
  var left = Math.max(v.l + EDGE, Math.min(r.left, v.l + v.w - w - EDGE));
  var below = bot0 - (r.bottom + GAP), above = (r.top - GAP) - top0;
  var h, top, fix = false;
  if (below >= 400 || (below >= above && below >= 320)) { h = Math.min(WANT, below); top = r.bottom + GAP; }
  else if (above >= 320) { h = Math.min(WANT, above); top = r.top - GAP - h; fix = true; }
  else { h = Math.min(WANT, v.h - EDGE * 2); top = r.bottom + GAP; fix = true; }
  h = Math.min(h, bot0 - top0);   /* 단추가 화면 밖으로 밀려나면 위 · 아래 자리가 화면보다 크게 셈돼서 */
  top = Math.max(top0, Math.min(top, bot0 - h));
  return { top: Math.round(top), left: Math.round(left), w: Math.round(w), h: Math.round(h), fix: fix };
}

/* ↑↓ — 두 줄로 놓인 칸에서 바로 위 · 아래 칸 번호. boxes = [{ t, l }] (화면 차례), 갈 곳이 없으면 제자리 */
export function moveCell(boxes, at, dir) {
  if (!boxes.length) return -1;
  if (at < 0 || at >= boxes.length) return 0;
  if (dir === "left") return Math.max(0, at - 1);
  if (dir === "right") return Math.min(boxes.length - 1, at + 1);
  var c = boxes[at], best = -1, row = null;
  boxes.forEach(function (b, i) {
    var ok = dir === "down" ? b.t > c.t : b.t < c.t;
    if (!ok) return;
    var nearer = row === null || (dir === "down" ? b.t < row : b.t > row);
    if (nearer || (b.t === row && Math.abs(b.l - c.l) < Math.abs(boxes[best].l - c.l))) { best = i; row = b.t; }
  });
  return best < 0 ? at : best;
}
