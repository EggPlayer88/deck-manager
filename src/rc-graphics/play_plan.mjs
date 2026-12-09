/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 17:33 · site/make_site.mjs 가 무대 play_plan.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D 자동 장면 — 엔진 타석 한 줄(api.public_view 의 plays[n]) → 장면 대본(누가 · 어디서 · 언제 · 공 길 · 카메라 · 화면 글자).
   순수 계산(three.js 없음) — 브라우저 장면(scene_auto.mjs)과 Node 점검(auto_check.mjs)이 같은 함수를 쓴다.
   원칙(그래픽 약속 1 · 5절): ① 결과는 엔진 그대로(점수 · 주자 · 아웃) ② 같은 (씨앗, n) = 같은 대본(꾸밈은 rnd(씨앗, n, 쓰임)) ③ 엔진에 없는 방향(ang)은 영역(pos) 안에서 짓고,
   구장 · 수비 범위를 벗어난 거리(dist)는 고쳐 그린다 ④ 타이밍(아웃 · 세이프 · 잡음)은 물리로 셈 — 아웃이면 공이 먼저, 세이프면 주자가 먼저.
   좌표: 홈 (0,0) · +z 중견수 · +x 3루(좌익) 쪽 · m · 초. τ = 경기 시간(투구 놓는 때 1.2초). */
import { RAD, angOf, fence, FIELDER, OF, zoneOf, distRange, DP_CHAIN, rnd, runnerMoves, RFs, rowY, RD } from './field_geom.mjs';

export const PLAN_VER = 'auto-1 (2026-12-07)';
export const POS_KO = { P: '투수', C: '포수', '1B': '1루수', '2B': '2루수', '3B': '3루수', SS: '유격수', LF: '좌익수', CF: '중견수', RF: '우익수', DH: '지명타자' };
/* 구단 색 — 사이트 club-lounge.jsx TEAM_COL 과 같게(로고 대신 색 · 글자) */
export const TEAM_COL = { 롯데: '#D00F31', 두산: '#3A3F8F', 기아: '#EA0029', LG: '#C30452', 삼성: '#074CA1', 한화: '#FF6600', SSG: '#CE0E2D', NC: '#315288', KT: '#444444', 키움: '#820024' };
export const short = (card) => String(card || '').split(' ')[0];   /* '김도영 골글24' → '김도영'(그래픽 약속 3절 6) */

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, hyp = Math.hypot, lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const nrm = (a) => { const l = hyp(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; }, d2 = (a, b) => hyp(a[0] - b[0], a[1] - b[1]), r2 = (a) => a.map((v) => +v.toFixed(2));
const d3 = (a, b) => hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/* ───────── 몸 · 동작 기준 값(probe.mjs · 기존 장면 info 로 잼 — 장면은 실제 자세로 다시 맞춤) ───────── */
export const RIG = {
  T_REL: 1.2, REL_P: [0.319, 1.92, 17.124], MITT: [0.193, 0.51, -0.761], CAT: [0.1, -1.12], UMP: [0.45, -2.0], PIT: [0, 18.09],
  /* 스윙: [동작 시각, 배트 수평각(도), 스위트 스폿 높이(Y Bot)] — 배트 각 = 방향 − off. VRoid 몸은 스위트 스폿이 약 8cm 높음 */
  SW1: { clip: 'Baseball Hit (Single)', dur: 1.95, drop: 1.42, off: 90, tab: [[0.9833, -154.3, 1.21], [1.0, -140.5, 1.07], [1.0167, -126.9, 0.97], [1.0333, -113.3, 0.9], [1.05, -99.6, 0.86], [1.0667, -86.0, 0.83], [1.0833, -72.2, 0.81], [1.1, -58.0, 0.8], [1.1167, -43.4, 0.78], [1.1333, -28.8, 0.78], [1.15, -15.9, 0.81]] },
  SWH: { clip: 'Baseball Hit (Homerun)', dur: 3.9, drop: 1.72, run: 1.75, flip: 1.8, off: 86, tab: [[1.3667, -152.1, 0.65], [1.375, -140.1, 0.62], [1.3833, -127.8, 0.59], [1.3917, -113.4, 0.6], [1.4, -99.3, 0.61], [1.4083, -85.1, 0.65], [1.4167, -71.6, 0.69], [1.425, -61.0, 0.74], [1.4333, -51.7, 0.78]] },
  SWK: { clip: 'Baseball Strike', tcMiss: 1.1725, drop: 2.67 },
  TH: { tcB: 0.55, tcP: 1.0, tcW: 1.75, tcT: 2.42 },   /* 'Throw Object' 숙임 · 주움 · 던질 준비 · 놓음 */
  VROID_DY: 0.08, BOX: [0.25, 0.3],                      /* 타자가 뛰기 시작하는 자리(엉덩이 · 어림) */
};
export const BASE_XZ = [[0, 0], [-19.4, 19.4], [0, 38.8], [19.4, 19.4], [0, 0]];
export const LEADS = { 1: [-16.9, 21.9], 2: [2.12, 36.68], 3: [17.2, 16.6] };
export const BAG1 = [-18.8, 19.9], BAG2 = { '2B': [-0.35, 38.35], SS: [0.45, 38.4] }, BAG3 = [18.8, 19.9], BAG3S = [20.2, 19.1];   /* BAG3S = 3루 승부(슬라이딩)에서 3루수가 받는 자리 — 베이스 뒤 · 파울 쪽(주자 길 밖) */
/* 자동 장면 외야 기본 자리 — 손 대본(펜스 앞 깊은 수비)보다 실제 프로 평균 깊이(홈에서 약 90 ~ 96m)에 가깝게 */
export const AUTO_FIELD = { LF: [37, 83], CF: [1, 96], RF: [-37, 82] };
const CEN = [0, 19.4], HOMEP = [0.35, 1.9], UMP_PLAY = [-2.3, 1.0];   /* … · 홈 승부 때 주심이 옮겨 가 보는 자리(1루 쪽 · 홈을 봄) */   /* 내야 가운데 · 포수가 홈 송구를 받는 곳 */

/* ───────── 움직임(무대 index.html 과 같은 식) ───────── */
export const distRun = (t, vmax, k = 0.55) => (t <= 0 ? 0 : vmax * (t - k * (1 - Math.exp(-t / k))));
export function runTime(d, vmax, k = 0.55) { if (d <= 0) return 0; let lo = 0, hi = 60; for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2; if (distRun(m, vmax, k) < d) lo = m; else hi = m; } return hi; }
/* 그 시간 안에 d 를 가는 빠르기 */
const speedFor = (d, t, k = 0.55) => { if (t <= 0.05) return 99; let lo = 0.5, hi = 40; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (distRun(t, m, k) < d) lo = m; else hi = m; } return hi; };
export const pathLen = (pts, n = pts.length) => { let L = 0; for (let i = 1; i < n; i++) L += d2(pts[i], pts[i - 1]); return L; };

/* 베이스를 도는 길 — from(0 = 타석 · 1 ~ 3 루) → to(1 ~ 4), start = 출발 자리. 지나는 베이스는 바깥으로 살짝 돌아 밟는다(손 대본 길과 같은 꼴) */
export function basePath(from, to, start, o = {}) {
  const pts = [start];
  for (let b = from + 1; b <= to; b++) {
    const P = BASE_XZ[b];
    if (b < to) { const prev = pts[pts.length - 1], N = BASE_XZ[b + 1], uin = nrm(sub(P, prev)), uout = nrm(sub(N, P)), out = nrm(sub(P, CEN));
      pts.push(add(add(P, mul(uin, -3.4)), mul(out, 0.9)), add(P, mul(out, 0.45)), add(add(P, mul(uout, 3.0)), mul(out, 0.35))); }
    else pts.push(P);
  }
  if (o.through) { const a = pts[pts.length - 2], P = pts[pts.length - 1], u = nrm(sub(P, a)); pts.push(add(P, mul(u, o.through))); }
  return pts;
}
/* 길 위 베이스(to)까지 거리 — 마지막 '지나 달림' 꼭짓점 앞 */
const toBag = (pts, through) => pathLen(pts, through ? pts.length - 1 : pts.length);

/* ───────── 슬라이딩(12-08 받은 Mixamo 동작 — probe.mjs 로 잼, 몸 공간 +z 앞) ─────────
   cA = 미끄러지기 시작(아직 달리는 자세) · cT = 앞발이 베이스에 닿음 · cE = 일어나는 동작을 여기까지(그 뒤 끝 자세로) · dA = 엉덩이가 cA → cT 에 앞으로 간 거리(m)
   dF = cT 때 앞발이 엉덩이보다 앞선 거리 · vIn = cA 무렵 동작 속 엉덩이 빠르기(m/s) — 장면은 이 비율(r)로 동작을 빨리 틀어 달려온 빠르기에 맞춘다 */
export const SLIDE = {
  feet: { clip: 'Running Slide', cA: 0.10, cT: 0.75, cE: 1.17, dA: 3.25, dF: 0.84, vIn: 5.6 },   /* cT = 아직 낮게 미끄러지는 때(엉덩이 0.35m) — 닿은 뒤 0.3m 더 미끄러져 베이스 위에서 멈춤 */   /* 발부터 미끄러져 앞발로 베이스를 딛고 일어남(2 · 3루) */
  flat: { clip: 'Soccer Tackle', cA: 0.10, cT: 0.62, cE: 1.45, dA: 2.38, dF: 0.89, vIn: 5.5 },    /* 몸을 눕혀 길게 미끄러짐(홈) */
};
/* 슬라이딩 도착 — 길 끝(Lf = 앞발이 닿을 점)까지: 엉덩이가 sA = Lf − dF − dA 까지 달리고, 그다음 동작을 r 배 빠르기로 → { tA 미끄러지기 시작, sA, r, t 앞발이 닿는 때(출발 뒤 초) } */
export function slideArrive(Lf, v, k, sp) { const sA = Math.max(0, Lf - sp.dF - sp.dA), tA = runTime(sA, v, k), vA = v * (1 - Math.exp(-tA / k)), r = clamp(vA / sp.vIn, 0.8, 1.7); return { tA, sA, r, t: tA + (sp.cT - sp.cA) / r }; }
/* 그 시간 안에 슬라이딩으로 닿는 빠르기(이분법) */
const slideSpeedFor = (Lf, t, k, sp) => { let lo = 3, hi = 12; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (slideArrive(Lf, m, k, sp).t > t) lo = m; else hi = m; } return hi; };
/* 주자(또는 타자) 하나를 슬라이딩으로 — 길 끝을 앞발 자리(베이스 앞쪽 끝)로 바꾸고 도착 시각을 다시 셈. kind = feet · flat */
const BAG_IN = 0.15;   /* 앞발이 베이스 가운데보다 이만큼 앞에서 멈춤(베이스 위) */
function slideRunner(r, kind = 'feet', through = false, foot = null) { const sp = SLIDE[kind], pts = r.path.slice(); if (through) pts.pop(); const n = pts.length, a = pts[n - 2], B = pts[n - 1], u = nrm(sub(B, a)); pts[n - 1] = foot || sub(B, mul(u, BAG_IN));
  const Lf = pathLen(pts), sa = slideArrive(Lf, r.v, r.k || 0.55, sp); r.path = pts;
  /* sEnd = 앞발 자리에서 거꾸로 잰 '미끄러지기 시작' 거리(장면은 실제 길 끝에서 이만큼 앞에서 시작 — 타자 길 첫 점이 엉덩이로 바뀌어도 맞음) */
  /* hold = 앞발이 닿은 뒤 엎드린 채 있는 시간(태그 · 송구를 기다림) — 그 뒤 일어남 */
  r.slide = { kind, clip: sp.clip, cA: sp.cA, cT: sp.cT, cE: sp.cE, sEnd: +(Lf - sa.sA).toFixed(3), r: +sa.r.toFixed(3), tA: +(r.t0 + sa.tA).toFixed(3), tT: +(r.t0 + sa.t).toFixed(3), hold: 0.2 };
  r.tArr = r.slide.tT; r.sStop = Lf; return r; }
/* 슬라이딩으로 목표 차이(m)를 빠르기 범위 안에서 맞춤 — fitRunner 의 슬라이딩 판 → { v, tArr, m } */
function fitSlide(Lf, tStart, tBall, m, vlo, vhi, k, sp) { const tFast = tStart + slideArrive(Lf, vhi, k, sp).t, tSlow = tStart + slideArrive(Lf, vlo, k, sp).t, want = clamp(tBall + m, tFast, tSlow), v = clamp(slideSpeedFor(Lf, want - tStart, k, sp), vlo, vhi); const t = tStart + slideArrive(Lf, v, k, sp).t; return { v, tArr: +t.toFixed(3), m: +(t - tBall).toFixed(2) }; }

/* ───────── 다이빙(12-08 받은 Mixamo 'Goalkeeper Diving Save' — 몸 오른쪽(백핸드)으로 날아감 · 왼쪽(포핸드)은 동작을 좌우로 뒤집어 씀) ─────────
   probe.mjs 로 잼(몸 공간 +z 앞 · −x 오른쪽). c0 디딤발 · cP 박차고 뜸 · cC 두 손을 가장 뻗음(공중) · cL 손이 땅 높이 · cG 엎드림 · cE 다 일어섬
   gl = 'root'(제자리에서 날아감 — 동작의 엉덩이 움직임 그대로) 글러브(왼손) 자리: c0 때 엉덩이에서 잰 [옆 x, 앞 z, 높이] · R 백핸드 · L 포핸드 / C = cC(공중) · L = cL(낮게)
   mom = '달리다 날아감'(외야 — 앞으로는 달려온 빠르기로 미끄러짐) 왼쪽 다이빙의 cC 때 엉덩이에서 잰 글러브 [x, z, 높이] */
export const DIVE = { clip: 'Goalkeeper Diving Save', c0: 0.40, cP: 0.55, cC: 1.0, cL: 1.3, cG: 1.45, cE: 3.2,
  gl: { R: { C: [-2.37, 1.22, 1.43], L: [-2.68, 1.445, 0.53] }, L: { C: [2.59, 0.97, 1.03], L: [2.845, 1.50, 0.35] } }, mom: [1.10, 0.31, 1.03] };
const rotY = (o, y) => [o[0] * Math.cos(y) + o[1] * Math.sin(y), -o[0] * Math.sin(y) + o[1] * Math.cos(y)];
/* 제자리 다이빙 — 글러브가 G([x, y, z])에 닿게: 어느 쪽(수비수가 홈을 볼 때 왼쪽 = 포핸드)으로 날지 · 몸 방향 · 출발 자리(P0) */
function diveRoot(S, G, low, side = null) { const y0 = Math.atan2(-S[0], -S[1]), dx = G[0] - S[0], dz = G[2] - S[1], lx = dx * Math.cos(y0) - dz * Math.sin(y0); side = side || (lx > 0 ? 'L' : 'R');
  const o = DIVE.gl[side][low ? 'L' : 'C'], yaw = Math.atan2(dx, dz) - Math.atan2(o[0], o[1]), w = rotY(o, yaw); return { side, yaw, P0: [G[0] - w[0], G[2] - w[1]], reach: hyp(o[0], o[1]), gy: o[2] }; }

/* ───────── 공 물리(무대 batted 와 같은 식 — 공기 저항 · 튐 · 굴러 느려짐 · 펜스 되튐) ───────── */
const KD = 0.0047, GR = 9.8, RB = 0.037, DT = 1 / 240;
export function flight(p0, ev, la, spray, o = {}) {
  const { secs = 12, e = 0.42, f = 0.78, roll = 5.5, wall = 0, stop = null } = o, pts = [];
  let x = p0[0], y = p0[1], z = p0[2], vx = Math.sin(spray) * Math.cos(la) * ev, vy = Math.sin(la) * ev, vz = Math.cos(spray) * Math.cos(la) * ev, t = 0, rl = false, land = null, wallT = null;
  const bounces = [];
  for (let i = 0; i < 240 * secs; i++) {
    pts.push([t, x, y, z]);
    if (!rl) { const sp = hyp(vx, vy, vz); vx -= KD * sp * vx * DT; vz -= KD * sp * vz * DT; vy -= (GR + KD * sp * vy) * DT; x += vx * DT; y += vy * DT; z += vz * DT;
      if (y <= RB && vy < 0) { y = RB; if (!land) land = { t: t + DT, x, z }; bounces.push(t + DT); vy = -vy * e; vx *= f; vz *= f; if (vy < 1.0) { rl = true; vy = 0; } } }
    else { const h = hyp(vx, vz); if (h > 0.05) { const q = Math.max(0, h - (roll + 0.0047 * h * h) * DT) / h; vx *= q; vz *= q; } else { vx = 0; vz = 0; } x += vx * DT; z += vz * DT; y = RB; }
    if (wall) { const d = hyp(x, z), fr = fence(angOf(x, z)) - 0.12; if (d >= fr && y < 3.4) { const nx = x / d, nz = z / d, vr = vx * nx + vz * nz; if (vr > 0) { vx -= (1 + wall) * vr * nx; vz -= (1 + wall) * vr * nz; vx *= 0.8; vz *= 0.8; if (wallT === null) wallT = t; } x = nx * fr; z = nz * fr; } }
    t += DT; if (stop && stop(t, x, y, z)) break;
  }
  return { pts, land, bounces: bounces.slice(0, 4), wallT, T: t };
}
export function atPts(pts, t) { if (t <= 0) return pts[0].slice(1); const i = Math.min(pts.length - 2, Math.floor(t * 240)), a = pts[i], b = pts[i + 1], u = clamp((t - a[0]) / (b[0] - a[0] || 1)); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; }
/* 내려오며 높이 yc 를 지날 때(뜬공 · 직선타를 잡는 곳) — { t, x, z, r } */
function carry(p0, ev, la, spray, yc) { let x = p0[0], y = p0[1], z = p0[2], vx = Math.sin(spray) * Math.cos(la) * ev, vy = Math.sin(la) * ev, vz = Math.cos(spray) * Math.cos(la) * ev, t = 0;
  for (let i = 0; i < 240 * 12; i++) { const sp = hyp(vx, vy, vz); vx -= KD * sp * vx * DT; vz -= KD * sp * vz * DT; vy -= (GR + KD * sp * vy) * DT; x += vx * DT; y += vy * DT; z += vz * DT; t += DT; if (vy < 0 && y <= yc) return { t, x, z, r: hyp(x, z) }; } return null; }
/* 홈런 — 관중석 바닥(줄 높이)에 떨어질 때 · 펜스를 넘는 높이 */
function carryStands(p0, ev, la, spray) { let x = p0[0], y = p0[1], z = p0[2], vx = Math.sin(spray) * Math.cos(la) * ev, vy = Math.sin(la) * ev, vz = Math.cos(spray) * Math.cos(la) * ev, t = 0, atFence = null;
  for (let i = 0; i < 240 * 12; i++) { const sp = hyp(vx, vy, vz); vx -= KD * sp * vx * DT; vz -= KD * sp * vz * DT; vy -= (GR + KD * sp * vy) * DT; x += vx * DT; y += vy * DT; z += vz * DT; t += DT;
    const d = hyp(x, z), a = angOf(x, z); if (atFence === null && d >= fence(a)) atFence = y; const fl = d > RFs(a) ? rowY(a, (d - RFs(a)) / RD) + 0.75 : 0;
    if (vy < 0 && y <= fl) return { t, x, y, z, r: d, atFence: atFence ?? -1 }; } return null; }
/* 거리 D 에 닿는 타구 속도(이분법) */
function evFor(fn, D, lo = 12, hi = 75) { let best = null; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2, c = fn(m); if (!c || c.r < D) lo = m; else { hi = m; best = c; } } return best ? { ev: hi, c: best } : null; }

/* ───────── 스윙 — 방향에 맞는 동작 시각(배트 수평각) ───────── */
function swingFor(S, sprayDeg) { const want = sprayDeg - S.off, tb = S.tab; let i = 0; while (i < tb.length - 2 && tb[i + 1][1] < want) i++;
  const a = tb[i], b = tb[i + 1], u = clamp((want - a[1]) / (b[1] - a[1]), -0.3, 1.3); return { clip: S.clip, tc: +lerp(a[0], b[0], u).toFixed(4), y: +(lerp(a[2], b[2], clamp(u)) + RIG.VROID_DY).toFixed(3), yaw: +lerp(a[1], b[1], u).toFixed(1) }; }

/* ───────── 경기 맥락 — 이닝 · 아웃 · 주자 · 점수 · 수비 · 오늘 기록 · 전광판 ───────── */
/* 타석 쪽 — 좌타 L · 우타 R · 양타는 투수 손 반대(엔진 c.bat_side 와 같은 규칙) */
export const batSide = (bh, ph) => (bh === '좌' ? 'L' : bh === '양' ? (ph === '좌' ? 'R' : 'L') : 'R');
export const boxOf = (P) => (P.bat.side === 'L' ? [-0.75, 0.3] : RIG.BOX.slice());
export function kindOf(p) { switch (p.ev) { case 'HR': return 'hr'; case 'K': return 'k'; case 'BB': return 'bb'; case 'HBP': return 'hbp'; case '1B': return '1b'; case '2B': return '2b'; case '3B': return '3b'; case 'GO': return p.dp ? 'dp' : 'go'; case 'FO': case 'PO': case 'LO': return 'fo'; case 'E': return 'e'; case 'sb': case 'cs': return 'sb'; default: return null; } }
export function context(game, n, me, opp, pOver = null) {
  const P = game.plays, p = pOver || P[n], off = p.h === 'T' ? 0 : 1, def = 1 - off, T = game.teams || [{}, {}];
  const clubs = [(T[0] && T[0].club) || (me && me.team) || '원정', (T[1] && T[1].club) || (opp && opp.team) || '홈'];   /* 엔진 teams[].club(P1-4)이 먼저 */
  const batE = (T[off].bats || []).find((b) => b.name === p.bat) || {}, pitE = (T[def].pitchers || []).find((x) => x.name === p.pit) || {};
  const D = { P: p.pit }; for (const b of T[def].bats || []) if (b.pos && b.pos !== 'DH') D[b.pos] = b.name;
  let ab = 0, h = 0, pc = 0, pa = 0; const line = [[], []], hits = [0, 0];
  for (let i = 0; i < n; i++) { const q = P[i]; if (!('bat' in q)) continue; const s = q.h === 'T' ? 0 : 1;
    /* 12-10: 같은 공격 차례(초 · 말)만 — 양 팀에 같은 이름 카드가 있으면 상대 팀 기록까지 합쳐지던 것 */
    if (q.bat === p.bat && q.h === p.h) { pa++; if (!['BB', 'HBP'].includes(q.ev) && !q.sf) ab++; if (['1B', '2B', '3B', 'HR'].includes(q.ev)) h++; }
    if (q.pit === p.pit && q.h === p.h) pc += q.pc || 0; if (['1B', '2B', '3B', 'HR'].includes(q.ev)) hits[s]++;
    const r = (q.s1 ? q.s1[s] : 0) - (q.s0 ? q.s0[s] : 0); line[s][q.i - 1] = (line[s][q.i - 1] || 0) + Math.max(0, r); }
  for (let i = 1; i <= p.i; i++) { if (line[0][i - 1] == null) line[0][i - 1] = 0; if (i < p.i || off === 1) { if (line[1][i - 1] == null) line[1][i - 1] = 0; } }
  if (off === 0) line[1].length = Math.min(line[1].length, p.i - 1);
  const last = P.slice(n + 1).every((q) => !('bat' in q) && !['sb', 'cs'].includes(q.ev)), gameEnd = last && (p.o1 >= 3 || !!p.walkoff || (p.h === 'B' && p.s1 && p.s1[1] > p.s1[0]));
  return { off, def, clubs, inn: { i: p.i, h: p.h, label: `${p.i}회${p.h === 'T' ? '초' : '말'}` }, o0: p.o0, o1: p.o1, b0: p.b0, b1: p.b1, s0: p.s0, s1: p.s1, rbi: p.rbi || 0, scored: p.scored || [], dp: !!p.dp, sf: !!p.sf, walkoff: !!p.walkoff, gameEnd, li: p.li ?? 1, wp: [p.wp0 ?? 0.5, p.wp1 ?? 0.5],
    bat: { card: p.bat, name: short(p.bat), hand: batE.hand || '우', side: batSide(batE.hand, pitE.hand), pos: batE.pos || '', slot: p.slot || batE.slot || 0, club: clubs[off], ab, h, pa },
    pit: { card: p.pit, name: short(p.pit), hand: pitE.hand || '우', side: pitE.hand === '좌' ? 'L' : 'R', role: pitE.role || '', club: clubs[def], pcBefore: Math.round(pc) },
    defense: D, board: { line, hits, final: game.score } };
}

/* 스킬 — 컷인은 상황 · 상대만(켜진 까닭과 함께) · 상시는 칩만(12-04 사용자 규칙) · '공마다'는 그리지 않음 */
const ICON_KEY = (role, nm) => role + '|' + String(nm).replace(/\(.*?\)/g, '').replace(/\s/g, '');
function skillsOf(game, p, C, heroCard) {
  /* 12-10: 엔진이 시리즈 2 ~ 5차전엔 teams 를 안 줌(콘텐츠 방 알림) → 없어도 멈추지 않게(역할은 '투' · 효과 글은 빈칸으로) */
  const TM = (side) => ((game.teams || [])[side]) || {};
  const roleOf = (side, who) => ((TM(side).bats || []).some((b) => b.name === who) ? '타' : '투');
  const textOf = (side, who, sk) => { const L = [...(TM(side).bats || []), ...(TM(side).pitchers || [])].find((x) => x.name === who); const s = L && (L.skills || []).find((x) => x.name === sk); return s ? s.text : ''; };
  const all = (p.skills || []).filter((s) => s.kind === '상황' || s.kind === '상대');
  const flip = new Set((p.cf || []).filter((c) => c.flip).map((c) => c.who + '|' + c.skill));
  const goodFor = (s) => (['1b', '2b', 'hr', 'bb'].includes(C.kind) ? s.side === C.off : s.side === C.def);
  const score = (s) => (flip.has(s.who + '|' + s.skill) ? 100 : 0) + (s.who === heroCard ? 20 : 0) + (goodFor(s) ? 10 : 0) + (s.who === p.bat || s.who === p.pit ? 5 : 0);
  const cut = all.slice().sort((a, b) => score(b) - score(a))[0] || null;
  const mk = (s) => s && { who: s.who, name: short(s.who), side: s.side, skill: s.skill, kind: s.kind, why: s.why || '', icon: ICON_KEY(roleOf(s.side, s.who), s.skill), eff: effLine(textOf(s.side, s.who, s.skill)), flip: flip.has(s.who + '|' + s.skill) };
  const chips = (p.skills || []).filter((s) => s.kind === '상시' && s.who === heroCard).slice(0, 2).map((s) => ({ skill: s.skill, icon: ICON_KEY(roleOf(s.side, s.who), s.skill) }));
  return { cut: mk(cut), chips };
}
/* 스킬 원문(게임 스킬도감 공개 글) → 숫자 없이 '무엇이 오르고 내리나' 한 줄 */
const ABIL = ['파워', '정확', '선구', '인내', '주루', '수비', '구속', '구위', '변화', '제구', '지구력', '모든 능력치'];
function effLine(text) { if (!text) return ''; const first = String(text).split(/\n|(?<=다\.)\s*/)[0] || ''; const up = [], dn = [];
  for (const seg of first.split(/[,.]|그리고/)) { const opp = /상대/.test(seg), has = ABIL.filter((a) => seg.includes(a)); if (!has.length) continue; const inc = /증가|상승|오릅/.test(seg), dec = /감소|하락|내립/.test(seg);
    if (inc) (opp ? dn : up).push(...has.map((a) => (opp ? '상대 ' : '') + a)); else if (dec) (opp ? dn : dn).push(...has.map((a) => (opp ? '상대 ' : '') + a)); }
  const u = [...new Set(up)].slice(0, 4), d = [...new Set(dn)].slice(0, 3); return [u.length ? u.join(' · ') + ' ↑' : '', d.length ? d.join(' · ') + ' ↓' : ''].filter(Boolean).join(' · '); }

/* 엔진 타구 방향(ang · 그래픽 약속 P1-2, 12-08 엔진에 들어옴) — 있으면 그대로(페어 결과는 ±44.5° 안으로), 없으면 영역 안에서 씨앗으로 짓는다(약속 5절) */
const angOr = (p, fallback, fair = true) => (p && p.ang != null && Number.isFinite(+p.ang) ? (fair ? clamp(+p.ang, -44.5, 44.5) : +p.ang) : fallback());

/* ───────── 대본 만들기 ───────── */
export function planPlay(game, n, o = {}) {
  let p = game.plays[n]; if (!p) return { ok: false, why: '줄 없음' };
  const kind = kindOf(p); if (!kind) return { ok: false, why: '아직 그림이 없는 결과 — ' + p.ev };
  if (kind === 'sb') { p = stealPlay(game, n); if (!p) return { ok: false, why: '도루 앞뒤 타석을 못 찾음' }; } else if (!('bat' in p)) return { ok: false, why: '타석 줄이 아님' };
  const seed = game.seed, R = (s) => rnd(seed, n, s), C = context(game, n, o.me, o.opp, kind === 'sb' ? p : null);
  const P = { ok: true, ver: PLAN_VER, n, seed, kind, ev: p.ev, type: p.type, pos: p.pos, distEngine: p.dist, ...C, notes: [], fielders: {}, runners: [], throws: [], umps: [] };
  Object.defineProperty(P, '_game', { value: game, enumerable: false });
  P.kind = kind; C.kind = kind;
  const mv = runnerMoves(p); P.moves = mv.moves;
  for (const pos of Object.keys(FIELDER)) P.fielders[pos] = { card: C.defense[pos] || '', name: short(C.defense[pos] || ''), start: (AUTO_FIELD[pos] || FIELDER[pos]).slice(), acts: [] };
  P.fielders.C.start = RIG.CAT.slice(); P.fielders.P.start = RIG.PIT.slice();
  /* 투구 */
  P.T = { REL: RIG.T_REL }; P.pitchV = lerp(38.5, 42, R('vp'));
  const run = { k: 'k', bb: 'bb', hbp: 'hbp', hr: 'hr', '1b': 'hit', '2b': 'hit', '3b': 'hit', go: 'go', dp: 'dp', fo: 'fo', e: 'e', sb: 'sb' }[kind];
  const fn = { k: planK, bb: planBB, hbp: planHBP, hr: planHR, hit: planHit, go: planGO, dp: planDP, fo: planFO, e: planE, sb: planSteal }[run];
  try { fn(P, p, R); } catch (e) { return { ok: false, why: '대본 계산 오류 — ' + (e && e.message), kind }; }
  if (!P.ok) return P;
  const hero = P.heroCard || p.bat; const sk = skillsOf(game, p, C, hero); P.cut = sk.cut; P.chips = sk.chips;
  if (P.cut && P.cut.flip) { const c = (p.cf || []).find((x) => x.flip && x.who === P.cut.who && x.skill === P.cut.skill); if (c && (c.gain || 0) >= 0.03) P.ifnot = ghostOf(P, c, R); }
  P.text = textPlan(P, p); P.shots = shotPlan(P); P.TOTAL = +P.shots[P.shots.length - 1].t1.toFixed(2);
  return P;
}

/* 투구 → 맞는 점(C0) · 맞는 시각 */
function contact(P, S, spray) { const L = P.bat.side === 'L', sw = swingFor(S, L ? -spray : spray), C0 = [L ? -0.2 : 0.2, sw.y, 0.45]; P.C0 = C0; P.T.HIT = +(RIG.T_REL + d3(RIG.REL_P, C0) / P.pitchV).toFixed(4); P.swing = { clip: sw.clip, tc: sw.tc, yaw: sw.yaw, mirror: L }; P.T.SW0 = +(P.T.HIT - sw.tc).toFixed(4); return C0; }   /* 좌타는 동작 좌우 뒤집기 — 그 방향은 우타가 반대로 친 것과 같은 동작 시각 */
/* 주자 한 명 — path · 출발 · 빠르기 · 멈출 거리 · 끝 자세 */
function runner(P, who, from, to, o) { const r = Object.assign({ card: who, name: short(who), from, to, k: 0.55, end: 'idle' }, o); P.runners.push(r); return r; }
const leadOf = (b) => LEADS[b].slice();

/* 좌타 상대면 투구 · 미트 자리를 좌우로 뒤집음(바깥쪽 · 몸쪽이 바뀜) */
const mirrorPitch = (P, o) => { if (P.bat.side !== 'L') return o; const r = { ...o }; for (const k of ['plate', 'aim', 'mitt', 'mittSet']) if (o[k]) r[k] = [-o[k][0], o[k][1], o[k][2]]; return r; };
/* ━━━━━━━━━ 삼진 ━━━━━━━━━ */
function planK(P, p, R) {
  const plate = [0.12, 0.58, 0.45], T = P.T; T.PLATE = +(RIG.T_REL + d3(RIG.REL_P, plate) / P.pitchV).toFixed(4); T.CATCH = +(T.PLATE + 0.032).toFixed(4); T.CALL = +(T.CATCH + 0.1 + (1.2 - 0.35) / 1.15).toFixed(4);
  P.kLooking = R('kk') < 0.27;   /* 루킹 삼진(꾸밈 — 엔진에 kk 없음, 그래픽 약속 P2-3) — 바깥쪽 낮은 모서리 공을 보냄 */
  P.pitch = mirrorPitch(P, P.kLooking ? { kind: 'corner', plate: [-0.24, 0.56, 0.45], aim: [-0.2, 0.7, 0.45], mitt: [-0.22, 0.5, -0.72], mittSet: [-0.1, 0.62, -0.7] } : { kind: 'drop', plate, aim: [0.08, 0.95, 0.45], mitt: [0.18, 0.48, -0.72], mittSet: [0.26, 0.62, -0.7] });
  P.swing = P.kLooking ? { clip: null, looking: true } : { clip: RIG.SWK.clip, tc: RIG.SWK.tcMiss, miss: true }; T.SW0 = +(T.PLATE - 0.012 - RIG.SWK.tcMiss).toFixed(4);
  const over = P.o1 >= 3, big = P.li >= 1.3 || P.gameEnd || (over && P.b0.some(Boolean));
  P.react = { def: over && big ? 'cheer' : over ? 'relax' : 'idle', pit: big ? 'cheer' : 'idle', T0: T.CALL };
  P.batter = { mode: 'walkout' }; P.heroCard = p.pit;
  /* 주자 — 2사면 투구와 함께 뛰다 삼진을 보고 멈춤, 아니면 리드에서 한두 걸음 */
  for (const m of P.moves) if (m.from >= 1) { const go2 = P.o0 === 2; const pts = go2 ? basePath(m.from, Math.min(4, m.from + 1), leadOf(m.from)) : [leadOf(m.from), add(leadOf(m.from), mul(nrm(sub(BASE_XZ[m.from + 1] || [0, 0], leadOf(m.from))), 2.2))];
    runner(P, m.who, m.from, m.from, { path: pts, t0: go2 ? RIG.T_REL - 0.25 : RIG.T_REL - 0.1, v: go2 ? 7.6 : 3.2, sStop: go2 ? Math.min(pathLen(pts) - 0.5, 9 + 4 * R('ks' + m.from)) : 1.6, dec: 6.5, end: over ? 'disappointed' : 'idle', stopAt: T.CATCH + 0.15 }); }
  P.umps.push({ at: RIG.UMP, call: T.CALL, kind: 'strike' });
  P.T.END = T.CALL + 3.2;
}

/* ━━━━━━━━━ 볼넷 ━━━━━━━━━ */
function planBB(P, p, R) {
  const plate = [-0.44, 1.22, 0.45], T = P.T; T.PLATE = +(RIG.T_REL + d3(RIG.REL_P, plate) / P.pitchV).toFixed(4); T.CATCH = +(T.PLATE + 0.03).toFixed(4);
  P.pitch = mirrorPitch(P, { kind: 'high', plate, mitt: [-0.28, 1.1, -0.74], mittSet: [0.1, 0.8, -0.72] });
  P.swing = R('chk') < 0.5 ? { clip: RIG.SWK.clip, check: [0.85, 1.0] } : { clip: null }; T.BB = +(T.CATCH + 0.65).toFixed(4); T.TOSS = +(T.CATCH + 0.75).toFixed(4);
  P.batter = { mode: 'jog', t0: T.TOSS + 0.25, path: [boxOf(P), [-18.4, 18.6]], v: 3.4 }; P.heroCard = p.bat;
  /* 밀려 가는 주자만 다음 루로 조깅(만루면 3루 주자 홈인) */
  for (const m of P.moves) if (m.from >= 1) { const forced = m.to > m.from, pts = forced ? basePath(m.from, m.to, leadOf(m.from)) : [leadOf(m.from), leadOf(m.from)];
    if (forced) runner(P, m.who, m.from, m.to, { path: pts, t0: T.TOSS + 0.1 + 0.1 * m.from, v: m.to === 4 ? 3.8 : 3.4, k: 0.6, sStop: pathLen(pts) - (m.to === 4 ? -1.5 : 0.3), dec: 2.5, end: m.to === 4 ? 'cheer' : 'idle', jog: true });
    else runner(P, m.who, m.from, m.from, { path: pts, t0: 99, v: 3, sStop: 0, end: 'idle' }); }
  const sc = P.runners.find((r) => r.to === 4); if (sc) T.SCORE = +(sc.t0 + runTime(pathLen(sc.path), sc.v, sc.k)).toFixed(3);
  /* 주심 — 다른 타석처럼 포수 뒤(12-09: 볼넷에만 빠져 있었음 · 장면 쪽 poseUmps 는 이미 볼넷 자세가 있음) */
  P.react = { def: 'idle', pit: 'disappointed', T0: T.BB }; P.umps.push({ at: RIG.UMP, call: null }); P.T.END = (T.SCORE || T.BB) + 4.5;
}

/* ━━━━━━━━━ 홈런 ━━━━━━━━━ */
function planHR(P, p, R) {
  const z = zoneOf(p.type === 'line' ? 'fly' : 'fly', OF.has(p.pos) ? p.pos : 'CF'); let phi = angOr(p, () => { const f = lerp(z[0], z[1], 0.12 + 0.76 * R('phi')); return P.bat.side === 'L' ? clamp(f, -37, 40) : clamp(f, -40, 37); });
  const F = fence(phi); let D = p.dist || 0; if (D < F + 2) { D = F + 2 + 7 * R('hrd'); P.notes.push(`홈런 거리 ${p.dist}m → ${D.toFixed(0)}m(펜스 ${F.toFixed(0)}m 넘게 고침)`); } D = Math.min(D, 152);
  const C0 = contact(P, RIG.SWH, phi), la = lerp(24, 33, R('hrla')) * RAD, spray = phi * RAD;
  let sol = null; for (let k = 0; k < 12 && !sol; k++) { sol = evFor((ev) => carryStands(C0, ev, la, spray), D); if (!sol) { D = Math.max(F + 2, D - 5); } } if (!sol) { P.ok = false; P.why = '홈런 궤적 못 찾음'; return; }
  const fl = flight(C0, sol.ev, la, spray, { secs: Math.min(12, sol.c.t + 0.05), stop: (t) => t >= sol.c.t }); fl.pts.push([sol.c.t, sol.c.x, sol.c.y, sol.c.z]);
  P.ball = { ev: +sol.ev.toFixed(2), la: +(la / RAD).toFixed(1), phi: +phi.toFixed(1), D: +D.toFixed(1), pts: fl.pts, land: [sol.c.x, sol.c.y, sol.c.z], fenceY: +sol.c.atFence.toFixed(2) };
  const T = P.T; T.LAND = +(T.HIT + sol.c.t).toFixed(3); P.phi = phi; P.D = D;
  P.batter = { mode: 'trot', t0: T.SW0 + RIG.SWH.dur, path: basePath(0, 4, boxOf(P)), v: 5.0, k: 0.4, flip: true };
  T.TROT_HOME = +(P.batter.t0 + runTime(pathLen(P.batter.path), 5.0, 0.4)).toFixed(3);
  for (const m of P.moves) if (m.from >= 1) { const pts = basePath(m.from, 4, leadOf(m.from)); runner(P, m.who, m.from, 4, { path: pts, t0: T.HIT + 0.06, v: 7.0 + 0.6 * R('hv' + m.from), sStop: pathLen(pts) + 1.0, dec: 5.0, end: 'cheer' }); }
  /* 외야 — 공이 가는 쪽 외야수는 펜스까지, 나머지는 몇 걸음 */
  const LAND2 = [sol.c.x, sol.c.z], nearOF = ['LF', 'CF', 'RF'].sort((a, b) => d2(FIELDER[a], LAND2) - d2(FIELDER[b], LAND2));
  { const f = P.fielders[nearOF[0]], wa = phi + (R('wa') - 0.5) * 3, W = [Math.sin(wa * RAD) * (fence(wa) - 1.0), Math.cos(wa * RAD) * (fence(wa) - 1.0)], t0 = T.HIT + 0.33, tA = T.LAND - 0.42;
    f.acts.push({ type: 'run', to: W, t0, v: clamp(speedFor(d2(f.start, W), tA - t0), 5.5, 9.5), end: 'wall', look: LAND2 }); }
  for (const pos of nearOF.slice(1)) { const f = P.fielders[pos], to = add(f.start, mul(nrm(sub(LAND2, f.start)), 4 + 5 * R('o' + pos))); f.acts.push({ type: 'run', to, t0: T.HIT + 0.45, v: 5 + 2 * R('ov' + pos), end: 'disappointed', look: LAND2 }); }
  P.react = { def: 'disappointed', pit: 'defeated', T0: T.LAND, look: LAND2 }; P.heroCard = p.bat;
  P.umps.push({ at: RIG.UMP, call: null });
  P.T.END = Math.max(T.TROT_HOME, T.LAND + 3.4);
}

/* ━━━━━━━━━ 공 잡기(뜬공 · 직선타 · 내야 뜬공) ━━━━━━━━━ */
function planFO(P, p, R) {
  const type = p.type || 'fly', pos = p.pos || 'CF', fdr = P.fielders[pos]; if (!fdr) { P.ok = false; P.why = '수비 자리 모름 ' + pos; return; }
  let z = zoneOf(type, pos); if (pos === 'C') z = [-75, 75];
  /* 거리 — 영역의 범위로 고침(내야수 뜬공이 외야 거리면 24 ~ 48m 로 눌러 담음) */
  const fixD = (phi0) => { let D0 = p.dist ?? 40; const [lo, hi] = pos === 'C' ? [3, 22] : distRange('FO', type, pos, phi0);
    if (!OF.has(pos) && pos !== 'C' && D0 > hi) return { D: lerp(Math.max(lo, 24), hi, clamp((D0 - hi) / 90)), note: '내야수 뜬공 거리' }; if (D0 < lo || D0 > hi) return { D: clamp(D0, lo, hi), note: '거리' }; return { D: D0 }; };
  const S0 = P.fielders[pos].start, isOF = OF.has(pos), laR = type === 'popup' ? [56, 74] : type === 'line' ? [8, 16] : [24, 42], yc = type === 'line' ? 1.25 : isOF ? 1.75 : 1.65;
  const react = isOF ? 0.22 : 0.15, vmax = isOF ? 8.6 : 7.2, vok = isOF ? 7.6 : 6.4;
  /* 방향 후보(영역 안 · 같은 씨앗 = 같은 차례) — 수비수가 무리 없이 닿는 방향을 먼저 */
  const ENG = p.ang != null && Number.isFinite(+p.ang);   /* 엔진 방향 · 거리가 있으면 그대로 — 후보는 그 방향 하나 */
  const cands = []; for (let a = z[0] + 1; a <= z[1] - 1 + 1e-9; a += 2) cands.push(a); if (pos === 'C') { cands.length = 0; for (let a = 30; a <= 75; a += 5) cands.push(a, -a); }
  cands.sort((x, y) => rnd(P.seed, P.n, 'fp' + x) - rnd(P.seed, P.n, 'fp' + y)); if (ENG) { cands.length = 0; cands.push(+p.ang); }
  let la0 = lerp(laR[0], laR[1], R('la')), pick = null, best = null;
  const tryAt = (phi0, laD, D0) => { const c0 = [0.2, swingFor(type === 'line' || type === 'popup' ? RIG.SW1 : RIG.SWH, clamp(phi0, -44, 44)).y, 0.45], s = evFor((ev) => carry(c0, ev, laD * RAD, phi0 * RAD, yc), D0); if (!s) return null;
    const bc = [s.c.x, yc, s.c.z], dir = nrm(sub([bc[0], bc[2]], S0)), left = [dir[1], -dir[0]], cpr = add(add([bc[0], bc[2]], mul(left, -0.22)), mul(dir, -0.12)); return { phi: phi0, la: laD, D: D0, s, bc, cpr, v: speedFor(d2(cpr, S0), s.c.t - react) }; };
  for (const a of cands.slice(0, 10)) { const { D: D0 } = pos === 'C' ? { D: lerp(4, 18, R('cd')) } : fixD(a); const r = tryAt(a, la0, D0); if (!r) continue; if (r.v <= vok) { pick = r; break; } if (!best || r.v < best.v) best = r; }
  if (!pick && best) { /* 공을 더 높이(체공 ↑) */ for (let laD = best.la; laD <= laR[1] + 8; laD += (laR[1] - laR[0]) / 5) { const r = tryAt(best.phi, laD, best.D); if (r && (!pick || r.v < pick.v)) pick = r; if (r && r.v <= vmax) break; } }
  if (!pick) { P.ok = false; P.why = '뜬공 궤적 못 찾음'; return; }
  /* 그래도 빠르기 상한을 넘으면 잡는 곳을 수비수 쪽으로 당김(수비 자리는 그대로 — 거리는 엔진이 '화면 연출용'이라 한 값) */
  /* 엔진 거리가 있으면 수비 출발 자리를 6m 까지 옮겨서라도 그 거리에서 잡음 — 그보다 멀면(얕은 직선타 등) 같은 방향 위에서 잡는 곳을 수비 쪽으로 당김 */
  const relocOf = (r) => d2(r.cpr, S0) - distRun(r.s.c.t - react, vmax), RELOC = ENG ? 6 : 0;
  if (pick.v > vmax && pos !== 'C' && (!ENG || relocOf(pick) > RELOC)) { const Dm = pick.D, Df = hyp(S0[0], S0[1]); let lo = 0, hi = 1, good = null; for (let it = 0; it < 14; it++) { const u = (lo + hi) / 2, r = tryAt(pick.phi, pick.la, lerp(Dm, Df, u)); if (r && (ENG ? relocOf(r) <= RELOC : r.v <= vmax * 0.97)) { good = r; hi = u; } else lo = u; }
    if (!good && ENG) { /* 같은 방향 위로는 안 됨(파울선 쪽 얕은 직선타 등) — 잡는 곳을 수비수 쪽으로 비스듬히 당김(방향도 조금 바뀜) */
      const B0 = [Math.sin(pick.phi * RAD) * Dm, Math.cos(pick.phi * RAD) * Dm]; lo = 0; hi = 1;
      for (let it = 0; it < 14; it++) { const u = (lo + hi) / 2, Q = lerp2(B0, S0, u), a2 = Math.atan2(Q[0], Q[1]) / RAD, r = tryAt(a2, pick.la, hyp(Q[0], Q[1])); if (r && relocOf(r) <= RELOC) { good = r; hi = u; } else lo = u; }
      if (good) P.notes.push(`엔진 방향 ${pick.phi.toFixed(1)}° → ${good.phi.toFixed(1)}°(수비가 못 닿는 얕은 공 — 비스듬히 당김)`); }
    if (good) { P.notes.push(`잡는 곳을 수비 쪽으로 ${Math.abs(good.D - Dm).toFixed(0)}m 당김`); pick = good; } }
  const phi = pick.phi, D = pick.D, la = pick.la, f0 = pos === 'C' ? {} : fixD(phi); if (f0.note) P.notes.push(`${f0.note} ${p.dist}m → ${D.toFixed(0)}m`);
  const C0 = contact(P, type === 'line' || type === 'popup' ? RIG.SW1 : RIG.SWH, clamp(phi, -44, 44));
  let sol = pick, CPR = null, BC = null, vNeed = 0, S = S0.slice();
  BC = sol.bc; CPR = sol.cpr; const hang = sol.s.c.t; vNeed = sol.v;
  if (vNeed > vmax) { const dd = nrm(sub(CPR, S)); S = sub(CPR, mul(dd, distRun(hang - react, vmax))); P.notes.push(`${pos} 출발 자리를 ${d2(S, S0).toFixed(1)}m 옮김(빠르기 상한)`); vNeed = vmax; P.fielders[pos].start = S; }
  const runD = d2(CPR, S), spare = hang - react - runTime(runD, Math.max(vNeed, 0.1)), comfy = isOF ? 6.4 : 5.4;
  const settle = vNeed < comfy * 0.92 && runD < 30, v = settle ? clamp(speedFor(runD, (hang - react) * 0.72), 2.5, comfy) : vNeed;
  const T = P.T;
  /* 다이빙 캐치 — 외야: 아슬아슬하게 닿는 뜬공 · 직선타(달리다 몸을 날림 — 글러브 높이 1.03m 에서 잡음) / 내야: 1.6m 넘게 옆인 직선타(제자리에서 몸을 날림).
     진루할 주자가 있으면(잡고 바로 던져야 함) 안 함 · 같은 씨앗 = 같은 결정 */
  const tagUp = P.o0 < 2 && P.moves.some((m) => m.from >= 1 && m.to > m.from), ballAt = (yc2) => carry(C0, sol.s.ev, la * RAD, phi * RAD, yc2);
  let dive = null;
  if (!tagUp && !settle && isOF && (type === 'line' || type === 'fly') && vNeed >= 8.2 && runD >= 12 && R('dvo') < 0.12) {   /* 거의 전력으로 12m 넘게 뛰어야 닿는 공 중 일부만(외야 뜬공의 약 5% — 대본이 잡는 곳을 빠르기 상한에 맞춰 당기는 일이 많아 '아슬아슬'이 흔함) */
    const o = DIVE.mom, c2 = ballAt(o[2]);
    if (c2) { const d = nrm(sub([c2.x, c2.z], S)), Hc = sub([c2.x, c2.z], mul(d, hyp(o[0], o[1]))), rD = 1.35, tauC = (DIVE.cC - DIVE.cP) / rD, aD = 8, tA = c2.t - tauC; let vA = vNeed, PA = null, vR = 99;
      for (let it = 0; it < 4; it++) { PA = sub(Hc, mul(d, Math.max(0.3, vA * tauC - 0.5 * aD * tauC * tauC))); const tRun = tA - react; vR = speedFor(d2(PA, S), tRun); vA = vR * (1 - Math.exp(-tRun / 0.55)); }
      if (vR <= vmax * 1.03 && vR >= 5.0) dive = { BC: [c2.x, o[2], c2.z], hang: c2.t, to: PA, v: vR, dive: { mode: 'mom', mir: true, c0: DIVE.cP, cX: DIVE.cC, r: rD, t0d: +(T.HIT + tA).toFixed(3), tX: +(T.HIT + c2.t).toFixed(3), vA: +vA.toFixed(2), aD, d, yaw: +(Math.atan2(d[0], d[1]) - Math.atan2(o[0], o[1])).toFixed(4) } }; } }
  else if (!tagUp && !isOF && type === 'line' && pos !== 'C' && pos !== 'P' && runD >= 1.6 && R('dvi') < 0.85) {
    const g0 = diveRoot(S, BC, false), c2 = ballAt(g0.gy);
    if (c2) { const G = [c2.x, g0.gy, c2.z], g = diveRoot(S, G, false, g0.side), need = (DIVE.cC - DIVE.c0) / (c2.t - 0.12), r = clamp(need, 1.0, 1.9);
      if (need <= 1.9 && d2(g.P0, S) <= 2.2) dive = { BC: G, hang: c2.t, start: g.P0, to: g.P0, v: 0, dive: { mode: 'root', mir: g.side === 'L', c0: DIVE.c0, cX: DIVE.cC, r: +r.toFixed(3), t0d: +(T.HIT + c2.t - (DIVE.cC - DIVE.c0) / r).toFixed(3), tX: +(T.HIT + c2.t).toFixed(3), yaw: +g.yaw.toFixed(4), P0: g.P0 } }; } }
  let hangF = hang; if (dive) { BC = dive.BC; hangF = dive.hang; if (dive.start) { P.notes.push(`${pos} 다이빙 출발 자리 ${d2(dive.start, S).toFixed(1)}m 옮김`); S = dive.start; P.fielders[pos].start = S; } }
  T.CATCH = +(T.HIT + hangF).toFixed(3); P.phi = phi; P.D = D;
  const fl = flight(C0, sol.s.ev, (la * RAD), phi * RAD, { secs: hangF + 0.05, stop: (t) => t >= hangF }); P.ball = { ev: +sol.s.ev.toFixed(2), la: +la.toFixed(1), phi: +phi.toFixed(1), D: +D.toFixed(1), pts: fl.pts, catchAt: BC };
  fdr.acts.push(dive ? { type: 'catch', t0: T.HIT + react, to: dive.to, v: dive.v, k: 0.55, BC, T: T.CATCH, settle: false, runD: +d2([BC[0], BC[2]], S0).toFixed(1), dive: dive.dive } : { type: 'catch', t0: T.HIT + react, to: CPR, v, k: 0.55, BC, T: T.CATCH, settle, runD: +runD.toFixed(1) });
  P.catchInfo = { vNeed: +vNeed.toFixed(2), runD: +(dive ? d2([BC[0], BC[2]], S0) : runD).toFixed(1), v: +(dive ? dive.v : v).toFixed(2), settle: dive ? false : settle, hang: +hangF.toFixed(2), running: dive ? true : !settle && spare < 0.35, dive: dive ? dive.dive.mode : null };
  /* 주자 — 2사면 맞자마자 뛰다 잡히면 멈춤 · 아니면 진루할 주자는 잡을 때까지 베이스(태그업), 나머지는 몇 걸음 나갔다 돌아옴 */
  const two = P.o0 === 2; let lead = null;
  for (const m of P.moves) { if (m.from === 0) continue;
    if (two) { const pts = basePath(m.from, Math.min(4, m.from + 2), leadOf(m.from)); runner(P, m.who, m.from, m.from, { path: pts, t0: T.HIT + 0.05, v: 7.6, sStop: 99, stopAt: T.CATCH + 0.15, dec: 6.0, end: 'disappointed' }); continue; }
    if (m.to > m.from) { const st = BASE_XZ[m.from], pts = basePath(m.from, m.to, add(st, mul(nrm(sub(BASE_XZ[m.from + 1] || [0, 0], st)), 0.4)), { through: m.to === 4 ? 4 : 0 });
      const r = runner(P, m.who, m.from, m.to, { path: pts, t0: T.CATCH + 0.12, v: 7.6 + 0.5 * R('tv' + m.from), sStop: toBag(pts, m.to === 4) + (m.to === 4 ? 2.5 : 0), dec: 6, end: m.to === 4 ? 'cheer' : 'idle', tagup: true, wait: st });
      r.tArr = +(r.t0 + runTime(toBag(pts, m.to === 4), r.v)).toFixed(3); if (!lead || m.to > lead.to) lead = r; }
    else { const L0 = leadOf(m.from), dir = nrm(sub(BASE_XZ[m.from + 1] || [0, 0], L0)), pts = [L0, add(L0, mul(dir, 3 + 2 * R('fs' + m.from)))]; runner(P, m.who, m.from, m.from, { path: pts, t0: T.HIT + 0.1, v: 4.5, sStop: pathLen(pts), dec: 5, back: T.CATCH + 0.3, end: 'idle' }); } }
  /* 진루 주자가 있으면 잡은 뒤 그 베이스로 송구(늦게 — 세이프) */
  if (lead) { const tgt = lead.to === 4 ? HOMEP : lead.to === 3 ? BAG3S : BAG2['SS'], rcv = lead.to === 4 ? 'C' : lead.to === 3 ? '3B' : (phi >= 0 ? 'SS' : '2B');
    const ths = isOF ? 1.45 : 1.8, tRel = T.CATCH + 0.25 + (RIG.TH.tcT - RIG.TH.tcW) / ths, dist = d2(CPR, tgt), vt = dist > 50 ? 30 : 26, tf = dist / vt;
    { const ls = slideRunner(JSON.parse(JSON.stringify(lead)), lead.to === 4 ? 'flat' : 'feet', lead.to === 4); if (Math.max(tRel + tf, ls.tArr + 0.3) - ls.tArr <= 1.0) Object.assign(lead, ls); }   /* 승부가 되면 슬라이딩 */
    let tThrow = tRel; if (tThrow + tf < lead.tArr + 0.3) tThrow = lead.tArr + 0.3 - tf;
    P.throws.push({ from: pos, to: rcv, tgt, t0: +tThrow.toFixed(3), t1: +(tThrow + tf).toFixed(3), v: vt, late: +(tThrow + tf - lead.tArr).toFixed(2), kind: 'after-catch' });
    P.fielders[rcv].acts.push({ type: 'receive', to: tgt, t0: T.HIT + 0.6, v: 6, T: tThrow + tf, from: CPR });
    if (lead.to === 4) T.SCORE = lead.tArr; }
  /* 타자 — 1루 쪽으로 뛰다 잡히면 멈춤(2사면 2루 쪽까지) */
  const bpts = basePath(0, 2, boxOf(P)), tb0 = type === 'line' || type === 'popup' ? T.SW0 + RIG.SW1.dur : T.SW0 + RIG.SWH.run;
  P.batter = { mode: 'run', t0: tb0, path: bpts, v: two ? 7.4 : 6.6, k: 0.45, sStop: 99, stopAt: T.CATCH + 0.1, dec: 5.5, end: 'disappointed' };
  /* 이웃 수비는 따라가 받치고 나머지는 봄 */
  for (const [q, f] of Object.entries(P.fielders)) { if (q === pos || q === 'C' || q === 'P' || f.acts.length) continue; const near = d2(f.start, [BC[0], BC[2]]);
    if (near < 45 && near > 6) f.acts.push({ type: 'run', to: add(f.start, mul(nrm(sub([BC[0], BC[2]], f.start)), Math.min(near * 0.55, 14))), t0: T.HIT + 0.35, v: 5.5, end: 'idle', look: [BC[0], BC[2]] }); }
  const over = P.o1 >= 3, big = P.li >= 1.3 || P.gameEnd || P.catchInfo.running;
  P.react = { def: over && big ? 'cheer' : 'idle', pit: over && big ? 'cheer' : 'idle', T0: T.CATCH, look: [BC[0], BC[2]] }; P.heroCard = C_card(P, pos);
  /* 태그업 송구가 1초 안쪽으로 늦으면 '승부' — 그 베이스 심판이 세이프 신호 */
  const thL = lead && P.throws.find((t) => t.kind === 'after-catch'), close = thL && thL.late <= 1.0, cT = lead && +(lead.tArr + 0.06).toFixed(3);
  P.umps.push(close && lead.to === 4 ? { at: RIG.UMP, call: cT, kind: 'safe', to: UMP_PLAY, t0: +(T.CATCH + 0.2).toFixed(3) } : { at: RIG.UMP, call: null });
  if (close && lead.to === 3) P.umps.push({ at: [24.5, 27.5], call: cT, kind: 'safe', look: BAG3, base: 3 });
  if (close && lead.to === 2) P.umps.push({ at: phi >= 0 ? [5.2, 31.0] : [-4.6, 31.4], call: cT, kind: 'safe', look: BAG2.SS, base: 2 });
  P.T.END = Math.max(T.CATCH + 3.2, T.SCORE ? T.SCORE + 2.2 : 0);
}
const C_card = (P, pos) => P.defense[pos] || P.pit.card;

/* ━━━━━━━━━ 땅볼 — 수비수가 공을 만나는 곳(가장 이른) ━━━━━━━━━ */
/* 몸 자리 = 공에서 홈 반대쪽 0.5m(오른손이 공 위 — 장면이 실제 손 자리로 다시 맞춤) · 숙여 줍기까지 crouch 초 */
function fieldGrounder(fl, S, react, v, crouch, tMin = 0.25, tMax = 9) {
  for (let t = tMin; t < tMax; t += 0.01) { const b = atPts(fl.pts, t), dirH = nrm([b[0], b[2]]), Q = add([b[0], b[2]], mul(dirH, 0.5)); if (react + runTime(d2(Q, S), v) + crouch <= t) return { t, M: b, Q }; } return null; }
function groundBall(C0, phi, ev, la) { return flight(C0, ev, la * RAD, phi * RAD, { secs: 10, wall: 0.25 }); }

function planGO(P, p, R) { planGround(P, p, R, false); }
function planDP(P, p, R) { planGround(P, p, R, true); }
function planGround(P, p, R, isDP) {
  const pos = p.pos || 'SS'; if (OF.has(pos)) { P.ok = false; P.why = '외야 땅볼 아웃 — 그림 규칙 없음'; return; }
  const T = P.T, z = zoneOf('ground', pos === 'C' ? 'P' : pos); let phi = angOr(p, () => (pos === 'C' ? lerp(-25, 25, R('cphi')) : lerp(z[0], z[1], 0.12 + 0.76 * R('phi'))));
  const C0 = contact(P, RIG.SW1, phi), S = P.fielders[pos].start, react = pos === 'C' ? 0.35 : 0.2, vF = pos === 'P' ? 5.2 : pos === 'C' ? 4.6 : 6.6, ths = pos === 'P' || pos === 'C' ? 1.6 : 1.8, crouch = (RIG.TH.tcP - RIG.TH.tcB) / ths, rel = (RIG.TH.tcT - RIG.TH.tcP) / ths;
  /* 잡는 곳 거리 — 수비 자리마다 그럴듯한 범위로(엔진 거리가 넘치면 눌러 담음) */
  const RNG = { P: [9, 20], C: [2, 8], '1B': [14, 36], '3B': [14, 36], '2B': [16, 44], SS: [16, 44] }[pos] || [12, 40];
  let D = p.dist ?? 25; if (D < RNG[0] || D > RNG[1]) { const D0 = D; D = D > RNG[1] ? lerp(RNG[0] + (RNG[1] - RNG[0]) * 0.6, RNG[1], clamp((D - RNG[1]) / 60)) : RNG[0]; P.notes.push(`땅볼 잡는 거리 ${D0}m → ${D.toFixed(0)}m`); }
  /* 누가 아웃 — 타자(1루) · 1루 주자(2루 포스) */
  const mBat = P.moves.find((m) => m.from === 0), m1 = P.moves.find((m) => m.from === 1), batOut = !mBat || mBat.to === null, r1Out = !!(m1 && m1.to === null), fc = !isDP && r1Out && !batOut;
  const tLeave = T.SW0 + RIG.SW1.dur, b1pts = basePath(0, 1, boxOf(P), { through: 6 }), L1 = toBag(b1pts, true);
  const cover2 = ['SS', '3B'].includes(pos) ? '2B' : 'SS', bag2 = BAG2[cover2], L0 = leadOf(1), FOOT_DP = [-0.95, 39.6], r1pts = [L0, FOOT_DP], Lr = d2(L0, FOOT_DP);   /* 1루 주자 — 2루 뒤(1루 · 외야 쪽)로 발부터 슬라이딩(병살 막기) */
  const tv = (d) => (d < 9 ? 15 : d < 20 ? 24 : d < 30 ? 28 : 31), PIV = 1.3;
  const la = lerp(-6, 1, R('gla'));
  const evalEv = (ev) => { const fl = groundBall(C0, phi, ev, la), pk = fieldGrounder(fl, S, react, vF, crouch); if (!pk) return null;
    const tPick = T.HIT + pk.t, tRel1 = tPick + rel; let t1 = null, t2 = null;
    if (isDP || fc) { t2 = tRel1 + d2(pk.Q, bag2) / tv(d2(pk.Q, bag2)); if (isDP) t1 = t2 + 0.12 + (RIG.TH.tcT - RIG.TH.tcW) / PIV + d2(bag2, BAG1) / 30; }
    else if (pos === '1B') t1 = tPick + 0.15 + runTime(d2(pk.Q, BAG1), 5.8); else t1 = tRel1 + d2(pk.Q, BAG1) / tv(d2(pk.Q, BAG1));
    const ok = (t1 === null || t1 + 0.08 <= tLeave + runTime(L1, 6.4, 0.4)) && (t2 === null || t2 + 0.1 <= T.HIT + 0.05 + slideArrive(Lr, 6.2, 0.55, SLIDE.feet).t);
    return { ev, fl, pk, ok, t1, t2, e: Math.abs(hyp(pk.M[0], pk.M[2]) - D) + Math.max(0, pk.t - 2.8) * 4 }; };
  let best = null, fast = null; for (let ev = 16; ev <= 46; ev += 0.75) { const c = evalEv(ev); if (!c) continue; if (c.ok && (!best || c.e < best.e)) best = c; const tt = c.t1 ?? c.t2; if (!fast || tt < (fast.t1 ?? fast.t2)) fast = c; }
  if (!best) { best = fast; if (!best) { P.ok = false; P.why = '땅볼 잡는 곳 못 찾음'; return; } P.notes.push('땅볼 — 아웃 타이밍 빠듯(가장 빠른 공으로)'); }
  const { fl, pk } = best; T.PICK = +(T.HIT + pk.t).toFixed(3); P.phi = phi; P.D = +hyp(pk.M[0], pk.M[2]).toFixed(1);
  P.ball = { ev: +best.ev.toFixed(2), la: +la.toFixed(1), phi: +phi.toFixed(1), pts: fl.pts.filter((q) => q[0] <= pk.t + 0.02), pick: pk.M };
  P.fielders[pos].acts.push({ type: 'pick', t0: T.HIT + react, to: pk.Q, v: vF, M: pk.M, T: T.PICK, ths, yaw: Math.atan2(-pk.M[0], -pk.M[2]) });
  const mg = (lo2, hi2, s) => lerp(lo2, hi2, Math.pow(R(s), 1.6));
  /* 목표 차이 m 을 그 빠르기 범위 안에서 맞춤 → { v, tArr, m } */
  const fitRunner = (L, tStart, tBall, m, vlo, vhi, k) => { const tFast = tStart + runTime(L, vhi, k), tSlow = tStart + runTime(L, vlo, k), want = clamp(tBall + m, tFast, tSlow), v = speedFor(L, want - tStart, k); return { v: clamp(v, vlo, vhi), tArr: +want.toFixed(3), m: +(want - tBall).toFixed(2) }; };
  const doThrow = (from, fromXZ, to, tgt, tRel) => { const d = d2(fromXZ, tgt), v = tv(d), tf = d / v; P.throws.push({ from, to, tgt, t0: +tRel.toFixed(3), t1: +(tRel + tf).toFixed(3), v, toss: d < 9 }); return tRel + tf; };
  const tRel1 = T.PICK + rel; let tBall1 = null;
  if (isDP || fc) {
    const tA1 = doThrow(pos, pk.Q, cover2, bag2, tRel1); T.ARR1 = +tA1.toFixed(3);
    P.fielders[cover2].acts.push({ type: 'cover2', to: bag2, t0: T.HIT + 0.25, v: 6.4, T: tA1 });
    const f1 = fitSlide(Lr, T.HIT + 0.05, tA1, mg(0.12, 0.7, 'm1'), 6.2, 8.6, 0.55, SLIDE.feet);
    const r1 = slideRunner(runner(P, m1.who, 1, 1, { path: r1pts, t0: T.HIT + 0.05, v: f1.v, end: 'disappointed', outAt: 2 }), 'feet', false, FOOT_DP); r1.margin = +(r1.tArr - tA1).toFixed(2); r1.slide.hold = 0.45;
    if (isDP) { /* 피벗 빠르기로 1루 차이를 맞춤 */
      const m2 = mg(0.08, 0.55, 'm2'), vbN = lerp(7.0, 8.4, R('brv')), tBagN = tLeave + runTime(L1, vbN, 0.4), dPiv = d2(bag2, BAG1);
      let ths2 = clamp((RIG.TH.tcT - RIG.TH.tcW) / Math.max(0.2, tBagN - m2 - dPiv / 30 - tA1 - 0.12), 0.9, 2.4);
      const tRel2 = tA1 + 0.12 + (RIG.TH.tcT - RIG.TH.tcW) / ths2, tA2 = doThrow(cover2, bag2, '1B', BAG1, tRel2); T.ARR2 = +tA2.toFixed(3); tBall1 = tA2;
      P.fielders[cover2].acts[0].pivot = { ths: +ths2.toFixed(3), tRel: +tRel2.toFixed(3) };
      const fb = fitRunner(L1, tLeave, tA2, m2, 6.4, 8.6, 0.4);
      P.batter = { mode: 'run', t0: tLeave, path: b1pts, v: fb.v, k: 0.4, sStop: L1 + 0.5, dec: 6, end: 'disappointed', out: true, tArr: fb.tArr };
      P.fielders['1B'].acts.push(pos === '1B' ? { type: 'cover1', to: BAG1, t0: tRel1 + 0.15, v: 6.2, T: tA2 } : { type: 'cover1', to: BAG1, t0: T.HIT + 0.25, v: 5.5, T: tA2 });
    } else { const vb = lerp(7.2, 8.2, R('brv')); P.batter = { mode: 'run', t0: tLeave, path: b1pts, v: vb, k: 0.4, sStop: L1 + 0.6, dec: 6, end: 'idle', tArr: +(tLeave + runTime(L1, vb, 0.4)).toFixed(3) };
      if (pos !== '1B') P.fielders['1B'].acts.push({ type: 'run', to: BAG1, t0: T.HIT + 0.25, v: 5.5, end: 'idle', look: pk.Q }); }
  } else {
    let tA; if (pos === '1B') { const dB = d2(pk.Q, BAG1); tA = T.PICK + 0.15 + runTime(dB, 5.8); P.fielders['1B'].acts[0].tag1 = { to: BAG1, t0: T.PICK + 0.15, v: 5.8, T: tA }; }
    else { tA = doThrow(pos, pk.Q, '1B', BAG1, tRel1); P.fielders['1B'].acts.push({ type: 'cover1', to: BAG1, t0: T.HIT + 0.25, v: 5.5, T: tA }); }
    T.ARR2 = +tA.toFixed(3); tBall1 = tA;
    const fb = fitRunner(L1, tLeave, tA, mg(0.1, 1.0, 'mg'), 6.4, 8.6, 0.4);
    P.batter = { mode: 'run', t0: tLeave, path: b1pts, v: fb.v, k: 0.4, sStop: L1 + 0.5, dec: 6, end: 'disappointed', out: true, tArr: fb.tArr };
  }
  /* 나머지 주자 — 엔진 결과대로 진루(송구는 안 감 → 세이프) */
  for (const m of P.moves) { if (m.from === 0 || (m.from === 1 && (isDP || fc))) continue;
    if (m.to === null && P.o1 >= 3) { /* 이닝이 끝나 엔진이 베이스를 비움(아웃 아님) — 다음 루 쪽으로 뛰다 멈춤 */ const pts = basePath(m.from, Math.min(4, m.from + 1), leadOf(m.from)); runner(P, m.who, m.from, m.from, { path: pts, t0: T.HIT + 0.08, v: 7.2, sStop: Math.min(pathLen(pts) - 1.5, 10 + 6 * R('st' + m.from)), stopAt: (P.T.OUT || T.ARR2 || T.PICK + 1.5) + 0.25, dec: 6, end: 'disappointed' }); continue; }
    if (m.to === null) { P.notes.push('땅볼 — 다른 주자 아웃(그림 규칙 밖)'); continue; }
    if (m.to > m.from) { const pts = basePath(m.from, m.to, leadOf(m.from), { through: m.to === 4 ? 3 : 0 }), t0 = T.HIT + 0.08; const r = runner(P, m.who, m.from, m.to, { path: pts, t0, v: 7.4 + 0.5 * R('gv' + m.from), sStop: toBag(pts, m.to === 4) + (m.to === 4 ? 2.5 : 0.3), dec: 6, end: m.to === 4 ? 'cheer' : 'idle' }); r.tArr = +(t0 + runTime(toBag(pts, m.to === 4), r.v)).toFixed(3); if (m.to === 4) T.SCORE = Math.min(T.SCORE || 99, r.tArr); }
    else { const L0b = leadOf(m.from), pts = [L0b, add(L0b, mul(nrm(sub(BASE_XZ[m.from + 1] || [0, 0], L0b)), 1.8))]; runner(P, m.who, m.from, m.from, { path: pts, t0: T.HIT + 0.1, v: 3.5, sStop: 1.8, back: T.PICK + 0.4, dec: 5, end: 'idle' }); } }
  P.T.OUT = tBall1 ?? T.ARR1; P.margin = P.batter.out && tBall1 ? +(P.batter.tArr - tBall1).toFixed(2) : null;
  for (const [q, f] of Object.entries(P.fielders)) if (!f.acts.length && q !== 'C' && q !== 'P') { const near = d2(f.start, pk.Q); if (near < 22 && near > 4) f.acts.push({ type: 'run', to: add(f.start, mul(nrm(sub(pk.Q, f.start)), Math.min(4, near * 0.3))), t0: T.HIT + 0.2, v: 5, end: 'idle', look: pk.Q }); }
  const over = P.o1 >= 3, big = P.li >= 1.3 || P.gameEnd || isDP;
  P.react = { def: over && big ? 'cheer' : 'idle', pit: (over && big) || isDP ? 'cheer' : 'idle', T0: P.T.OUT, look: pk.Q };
  P.umps.push({ at: RIG.UMP, call: null }); if (tBall1) P.umps.push({ at: [-24.5, 27.5], call: tBall1, kind: 'out', look: BAG1, base: 1 });
  if (isDP || fc) P.umps.push({ at: ['2B', '1B'].includes(pos) ? [5.2, 31.0] : [-4.6, 31.4], call: T.ARR1, kind: 'out', look: bag2, base: 2 });
  P.heroCard = C_card(P, pos);
  P.T.END = Math.max(P.T.OUT + 3.0, T.SCORE ? T.SCORE + 2 : 0);
}

/* ━━━━━━━━━ 안타(1루타 · 2루타) ━━━━━━━━━ */
const IF_POS = ['1B', '2B', 'SS', '3B', 'P'];
function planHit(P, p, R) {
  const type = p.type || 'ground', pos = p.pos || 'CF', T = P.T, two = P.o0 === 2, isDouble = p.ev === '2B' || p.ev === '3B', isTriple = p.ev === '3B';
  let C0, fl, phi, landT = null, landP = null, note = '';
  if (type === 'ground') {
    /* 땅볼 안타 — 그 영역 안에서 내야수가 못 닿는 방향 · 속도 */
    const z = zoneOf('ground', OF.has(pos) ? 'SS' : pos), cands = []; for (let a = z[0]; a <= z[1] + 1e-9; a += 1) cands.push(a); cands.sort((a, b) => rnd(P.seed, P.n, 'gh' + a) - rnd(P.seed, P.n, 'gh' + b));
    const ENGh = p.ang != null && Number.isFinite(+p.ang); if (ENGh) { cands.length = 0; cands.push(clamp(+p.ang, -44.5, 44.5)); }   /* 엔진 방향이 있으면 그 방향 하나 */
    let pick = null; const hla = lerp(-3, 3, R('hla'));
    const fieldQ = (q, f) => { const k = fieldGrounder(f, P.fielders[q].start, 0.2, q === 'P' ? 5.2 : 6.8, 0.2, 0.2, 2.6); return !!k && hyp(k.M[0], k.M[2]) < 44; }, canField = (f) => IF_POS.some((q) => fieldQ(q, f));
    for (const a of cands) { for (const ev of [44, 40, 47, 37]) { const c0 = contact(P, RIG.SW1, a), f = groundBall(c0, a, ev, hla);
        if (!canField(f)) { pick = { a, ev, f, c0 }; break; } } if (pick) break; }
    if (!pick && ENGh) { /* 엔진 방향이 내야수 정면 — 투수는 방향을 2°까지만 비켜 주고(몸이 마운드에 고정), 다른 내야수는 출발 자리를 공 길에서 옆으로 0.5m 씩 물림(최대 7m · 결과는 안타 그대로) */
      let a = cands[0]; const ev = 44; let c0 = contact(P, RIG.SW1, a), f = groundBall(c0, a, ev, hla);
      for (let k = 1; k <= 4 && fieldQ('P', f); k++) { const a2 = clamp(cands[0] + (cands[0] >= 0 ? 0.5 : -0.5) * k, -44.5, 44.5); c0 = contact(P, RIG.SW1, a2); const f2 = groundBall(c0, a2, ev, hla); a = a2; f = f2; }
      const u = [Math.sin(a * RAD), Math.cos(a * RAD)];
      for (const q of IF_POS.filter((x) => x !== 'P')) { let moved = 0; while (fieldQ(q, f) && moved < 7) { const S = P.fielders[q].start, along = S[0] * u[0] + S[1] * u[1], perp = sub(S, mul(u, along)), dir = hyp(perp[0], perp[1]) > 0.05 ? nrm(perp) : [u[1], -u[0]]; P.fielders[q].start = add(S, mul(dir, 0.5)); moved += 0.5; }
        if (moved) P.notes.push(`${q} 출발 자리를 공 길에서 ${moved.toFixed(1)}m 물림(엔진 방향)`); }
      if (Math.abs(a - cands[0]) > 1e-6) P.notes.push(`땅볼 안타 방향 ${cands[0]}° → ${a.toFixed(1)}°(투수 비킴)`);
      if (!canField(f)) pick = { a, ev, f, c0 }; }
    if (!pick) { const a = cands[0], c0 = contact(P, RIG.SW1, a); pick = { a, ev: 46, f: groundBall(c0, a, 46, 0), c0 }; note = '내야수가 닿는 방향 — 몸을 날림'; }
    phi = pick.a; C0 = pick.c0; fl = pick.f; if (note) P.notes.push(note);
    /* 빠지는 땅볼 — 가장 가까이 지나가는 내야수가 몸을 날림(낮은 다이빙 · 글러브는 공에 0.25m 넘게 못 미침). 같은 씨앗 = 같은 결정 */
    let bd = null; for (const q of ['3B', 'SS', '2B', '1B']) { const S = P.fielders[q].start; let dm = 99, tm = 0; for (let t = 0.3; t <= 1.6; t += 0.02) { const b = atPts(fl.pts, t); if (b[1] > 0.6) continue; const dd = d2([b[0], b[2]], S); if (dd < dm) { dm = dd; tm = t; } } if (dm <= 5.6 && (!bd || dm < bd.dm)) bd = { q, dm, tm, S }; }
    if (bd && R('dvh') < 0.65) { const b = atPts(fl.pts, bd.tm), g0 = diveRoot(bd.S, b, true), u = nrm(sub([b[0], b[2]], bd.S)), G = [bd.S[0] + u[0] * g0.reach, g0.gy, bd.S[1] + u[1] * g0.reach], g = diveRoot(bd.S, G, true, g0.side), need = (DIVE.cL - DIVE.c0) / (bd.tm + 0.06 - 0.12), r = clamp(need, 1.0, 1.9);
      if (bd.dm >= g0.reach + 0.25 && need <= 1.9) P.fielders[bd.q].acts.push({ type: 'dive', mode: 'root', mir: g.side === 'L', c0: DIVE.c0, cX: DIVE.cL, r: +r.toFixed(3), t0d: +(T.HIT + bd.tm + 0.06 - (DIVE.cL - DIVE.c0) / r).toFixed(3), tX: +(T.HIT + bd.tm + 0.06).toFixed(3), yaw: +g.yaw.toFixed(4), P0: g.P0, miss: +(bd.dm - g0.reach).toFixed(2), look: [b[0], b[2]] }); }
  } else {
    /* 뜬공 · 직선타 안타 — 영역 안 D 에 떨어짐. 방향은 수비수가 떨어지기 전에 못 닿는 곳(사이 · 앞)을 먼저 */
    const z = zoneOf(type, pos) || [-30, 30], laR = type === 'line' ? [10, 18] : type === 'popup' ? [40, 55] : [18, 30], cands = [];
    for (let a = z[0] + 1; a <= z[1] - 1 + 1e-9; a += 2) cands.push(a); cands.sort((x, y) => rnd(P.seed, P.n, 'hp' + x) - rnd(P.seed, P.n, 'hp' + y)); if (p.ang != null && Number.isFinite(+p.ang)) { cands.length = 0; cands.push(clamp(+p.ang, -44.5, 44.5)); }   /* 엔진 방향 그대로 */
    const la = lerp(laR[0], laR[1], R('la')), reachGap = (lp, lt) => Math.min(...['LF', 'CF', 'RF', ...IF_POS].map((q) => 0.22 + runTime(d2(P.fielders[q].start, lp), OF.has(q) ? 8.0 : 6.8) - lt));
    let pickH = null, bestH = null;
    for (const a of cands.slice(0, 12)) { let D = p.dist ?? 60; const [lo, hi0] = distRange(p.ev === '3B' ? '2B' : p.ev, type, pos, a), hi = isDouble ? Math.min(hi0, fence(a) - 4) : hi0, lo2 = isTriple ? Math.max(lo, fence(a) - 22) : OF.has(pos) ? Math.max(lo, 35) : lo; D = clamp(D, lo2, hi);
      const c0 = [0.2, swingFor(type === 'fly' ? RIG.SWH : RIG.SW1, clamp(a, -44, 44)).y, 0.45], s2 = evFor((ev) => carry(c0, ev, la * RAD, a * RAD, 0.04), D); if (!s2) continue;
      const lp = [s2.c.x, s2.c.z], g = reachGap(lp, s2.c.t), c = { a, D, s: s2, lp, lt: s2.c.t, g }; if (g > 0.25) { pickH = c; break; } if (!bestH || g > bestH.g) bestH = c; }
    if (!pickH) pickH = bestH; if (!pickH) { P.ok = false; P.why = '안타 궤적 못 찾음'; return; }
    phi = pickH.a; if (pickH.D !== p.dist) P.notes.push(`안타 거리 ${p.dist}m → ${pickH.D.toFixed(0)}m`);
    C0 = contact(P, type === 'fly' ? RIG.SWH : RIG.SW1, clamp(phi, -44, 44));
    fl = flight(C0, pickH.s.ev, la * RAD, phi * RAD, { secs: 10, wall: 0.3 }); landT = fl.land ? fl.land.t : pickH.lt; landP = fl.land ? [fl.land.x, fl.land.z] : pickH.lp;
    /* 그래도 떨어지기 전에 닿는 수비수는 출발 자리를 물림(결과는 안타 그대로) */
    for (const q of ['LF', 'CF', 'RF', ...IF_POS]) { const f = P.fielders[q]; const tReach = 0.22 + runTime(d2(f.start, landP), OF.has(q) ? 8.0 : 6.8); if (tReach < landT + 0.15) { const dd = nrm(sub(f.start, landP)), need = distRun(landT + 0.15 - 0.22, OF.has(q) ? 8.0 : 6.8); f.start = add(landP, mul(dd, need + 0.5)); P.notes.push(`${q} 출발 자리 조정(떨어지는 곳 ${d2(f.start, landP).toFixed(0)}m)`); } }
    P.ball0 = { land: landP, landT };
  }
  P.phi = phi;
  /* 공을 줍는 외야수 — 가장 이른 줍기 */
  const ofPick = (q) => { const f = P.fielders[q], isO = OF.has(q); return fieldGrounder(fl, f.start, isO ? 0.3 : 0.2, isO ? 7.6 : 6.6, (RIG.TH.tcP - RIG.TH.tcB) / (isO ? 1.45 : 1.8), landT ? Math.max(0.4, landT + 0.05) : 0.6, 10); };
  let who = null, pk = null; for (const q of ['LF', 'CF', 'RF', ...(landP && hyp(landP[0], landP[1]) < 50 ? ['SS', '2B', '3B', '1B'] : [])]) { const k = ofPick(q); if (k && (!pk || k.t < pk.t)) { who = q; pk = k; } }
  if (!pk) { P.ok = false; P.why = '외야수가 공을 못 주움'; return; }
  T.PICK = +(T.HIT + pk.t).toFixed(3); P.ball = { pts: fl.pts.filter((q) => q[0] <= pk.t + 0.02), pick: pk.M, phi: +phi.toFixed(1), land: landP, wallT: fl.wallT !== null && fl.wallT < pk.t ? +(T.HIT + fl.wallT).toFixed(3) : null };
  P.fielders[who].acts.push({ type: 'pick', t0: T.HIT + 0.3, to: pk.Q, v: 7.6, M: pk.M, T: T.PICK, ths: 1.45, yaw: Math.atan2(-pk.M[0], -pk.M[2]) });
  P.heroCard = p.bat;
  /* 주자 · 타자 — 엔진 결과대로(타자 to = 1 · 2) */
  const air = type !== 'ground', go = (b) => (air && !two ? Math.max(T.HIT + 0.05, T.HIT + (landT || 0.8) - 0.35) : T.HIT + 0.05);
  let leadR = null;
  for (const m of P.moves) { if (m.from === 0) continue; if (m.to === null) { P.notes.push('안타 — 주자 아웃(그림 규칙 밖)'); continue; }
    const to = m.to, pts = basePath(m.from, to, leadOf(m.from), { through: to === 4 ? 4 : 0 }), t0 = go(m.from), v = 7.5 + 0.6 * R('hv' + m.from);
    const r = runner(P, m.who, m.from, to, { path: pts, t0, v, sStop: toBag(pts, to === 4) + (to === 4 ? 2.5 : 0.25), dec: 6, end: to === 4 ? 'cheer' : 'idle' }); r.tArr = +(t0 + runTime(toBag(pts, to === 4), v)).toFixed(3);
    if (to === 4) T.SCORE = Math.min(T.SCORE || 99, r.tArr); if (!leadR || to > leadR.to) leadR = r; }
  const mb = P.moves.find((m) => m.from === 0), bto = (mb && mb.to) || (isDouble ? 2 : 1), tLeave = air && type === 'fly' ? T.SW0 + RIG.SWH.run : T.SW0 + RIG.SW1.dur;
  const bpts = basePath(0, bto, boxOf(P), { through: bto === 1 ? 6 : 0 }), vb = 7.5 + 0.5 * R('bv');
  P.batter = { mode: 'run', t0: tLeave, path: bpts, v: vb, k: 0.45, sStop: toBag(bpts, bto === 1) + (bto === 1 ? 0.8 : 0), dec: bto === 1 ? 6 : 5, end: 'cheer', to: bto, tArr: +(tLeave + runTime(toBag(bpts, bto === 1), vb, 0.45)).toFixed(3) };
  if (isTriple && bto === 3) slideRunner(P.batter, 'feet');   /* 3루타 — 중계 송구와 승부, 3루에 발부터 슬라이딩 */
  /* 송구 — 홈에서 승부가 될 만큼 늦지 않으면 홈(늦게 — 세이프), 아니면 중계(유격수 · 2루수) */
  const ths = 1.45, tRel = T.PICK + (RIG.TH.tcT - RIG.TH.tcP) / ths, from = pk.Q;
  if (isTriple) { /* 3루타 — 외야 → 중계(유격수 · 2루수) → 3루(늦게 — 세이프). 중계가 너무 빠르면 잠깐 쥠 */
    const cut = phi >= -5 ? 'SS' : '2B', cutM = cut === who ? (cut === 'SS' ? '2B' : 'SS') : cut, cp = add(from, mul(sub(BAG3, from), clamp(1 - 32 / Math.max(33, d2(from, BAG3)), 0.3, 0.7))), tf1 = d2(from, cp) / 28;
    const tA1 = tRel + tf1, rel2 = tA1 + 0.12 + (RIG.TH.tcT - RIG.TH.tcW) / 1.8, tf2 = d2(cp, BAG3S) / 28, want = P.batter.tArr + 0.25 + 0.35 * R('tl'), tRel2 = Math.max(rel2, want - tf2);
    P.throws.push({ from: who, to: cutM, tgt: cp, t0: +tRel.toFixed(3), t1: +tA1.toFixed(3), v: 28, kind: 'relay1' }, { from: cutM, to: '3B', tgt: BAG3S, t0: +tRel2.toFixed(3), t1: +(tRel2 + tf2).toFixed(3), v: 28, kind: 'relay2', late: +(tRel2 + tf2 - P.batter.tArr).toFixed(2) });
    P.fielders[cutM].acts.push({ type: 'receive', to: cp, t0: T.HIT + 0.4, v: 6.4, T: tA1, from, pivot: { ths: 1.8, tRel: +tRel2.toFixed(3) }, relay: true });
    P.fielders['3B'].acts.push({ type: 'cover3', to: BAG3S, t0: T.HIT + 0.5, v: 5.6, T: tRel2 + tf2 });
    const cov = (q, to) => { if (!P.fielders[q].acts.length) P.fielders[q].acts.push({ type: 'run', to, t0: T.HIT + 0.35, v: 5.6, end: 'idle', look: from }); }; cov('1B', [-18.2, 20.6]); cov('2B', [-1.4, 37.4]); cov('SS', [1.6, 37.6]);
    for (const q of ['LF', 'CF', 'RF']) if (q !== who && !P.fielders[q].acts.length) { const f = P.fielders[q], to = add(f.start, mul(nrm(sub(from, f.start)), Math.min(d2(f.start, from) * 0.6, 22))); f.acts.push({ type: 'run', to, t0: T.HIT + 0.4, v: 6.8, end: 'idle', look: from }); }
    P.react = { def: 'idle', pit: 'disappointed', T0: T.PICK, look: from }; P.umps.push({ at: RIG.UMP, call: null }, { at: [24.5, 27.5], call: +(P.batter.tArr + 0.06).toFixed(3), kind: 'safe', look: BAG3, base: 3 }); P.hitWho = who; P.T.DEC3 = P.batter.tArr;
    P.T.END = Math.max(P.batter.tArr + 2.0, (T.SCORE || 0) + 2.0, tRel2 + tf2 + 1.5); return; }
  const scR = P.runners.filter((r) => r.to === 4).sort((a, b) => b.tArr - a.tArr)[0];
  const dHome = d2(from, HOMEP), tfH = dHome / 31, scS = scR ? slideRunner(JSON.parse(JSON.stringify(scR)), 'flat', true) : null;   /* 홈 승부면 그 주자는 몸을 눕혀 슬라이딩 */
  if (scR && tRel + tfH > scS.tArr + 0.27 && tRel + tfH < scS.tArr + 1.4 && dHome < 95) {
    Object.assign(scR, scS); T.SCORE = Math.min(...P.runners.filter((r) => r.to === 4).map((r) => r.tArr));
    P.throws.push({ from: who, to: 'C', tgt: HOMEP, t0: +tRel.toFixed(3), t1: +(tRel + tfH).toFixed(3), v: 31, late: +(tRel + tfH - scR.tArr).toFixed(2), kind: 'home' }); P.fielders.C.acts.push({ type: 'receive', to: HOMEP, t0: T.HIT + 0.9, v: 3.6, T: tRel + tfH, from });
    P.fielders.P.acts.push({ type: 'run', to: [-2.7, -5.6], t0: T.HIT + 0.9, v: 6.5, end: 'idle', look: from }); P.homePlay = true; T.HOMEPLAY = scR.tArr;
  } else {
    let cut = phi >= 0 ? 'SS' : '2B'; if (cut === who) cut = cut === 'SS' ? '2B' : 'SS'; const tg = isDouble || bto === 2 ? BASE_XZ[2] : BASE_XZ[2], cp = add(from, mul(sub(tg, from), clamp(1 - 30 / Math.max(31, d2(from, tg)), 0.25, 0.7))), tf = d2(from, cp) / 28;
    P.throws.push({ from: who, to: cut, tgt: cp, t0: +tRel.toFixed(3), t1: +(tRel + tf).toFixed(3), v: 28, kind: 'cutoff' }); P.fielders[cut].acts.push({ type: 'receive', to: cp, t0: T.HIT + 0.4, v: 6.4, T: tRel + tf, from });
  }
  /* 베이스 커버 · 받치기 */
  const cov = (q, to, t0 = T.HIT + 0.35) => { if (!P.fielders[q].acts.length) P.fielders[q].acts.push({ type: 'run', to, t0, v: 5.6, end: 'idle', look: from }); };
  cov('1B', [-18.2, 20.6]); cov('2B', [-1.4, 37.4]); cov('SS', [1.6, 37.6]); cov('3B', [18.0, 20.8]);
  for (const q of ['LF', 'CF', 'RF']) if (q !== who && !P.fielders[q].acts.length) { const f = P.fielders[q], to = add(f.start, mul(nrm(sub(from, f.start)), Math.min(d2(f.start, from) * 0.6, 22))); f.acts.push({ type: 'run', to, t0: T.HIT + 0.4, v: 6.8, end: 'idle', look: from }); }
  P.react = { def: 'idle', pit: 'disappointed', T0: T.PICK, look: from };
  P.umps.push(P.homePlay ? { at: RIG.UMP, call: +(T.HOMEPLAY + 0.06).toFixed(3), kind: 'safe', to: UMP_PLAY, t0: +(T.HIT + 0.8).toFixed(3) } : { at: RIG.UMP, call: null });
  P.hitWho = who; P.T.END = Math.max(P.batter.tArr + 2.0, (T.SCORE || 0) + 2.0, T.PICK + 2.5);
}

/* ━━━━━━━━━ 몸에 맞는 공 ━━━━━━━━━ */
function planHBP(P, p, R) {
  const T = P.T, L = P.bat.side === 'L', part = ['arm', 'hip', 'back'][Math.floor(R('hbp') * 3)], hitP = [L ? -0.78 : 0.78, part === 'arm' ? 1.25 : part === 'hip' ? 0.95 : 1.12, 0.22];
  T.PLATE = +(RIG.T_REL + d3(RIG.REL_P, hitP) / P.pitchV).toFixed(4); T.CATCH = T.PLATE; T.SW0 = +(T.PLATE - 1.1725).toFixed(4);
  /* 맞고 튄 공 — 포수 · 1루 쪽 뒤로 조금 튀어 구름 */
  const fl = flight(hitP, 4.0 + 1.5 * R('hbv'), 0.25, (L ? -1 : 1) * (2.5 + 0.3 * R('hbd')), { secs: 3 }); P.ball = { pts2: fl.pts, hit: hitP, part };
  P.pitch = { kind: 'hbp', plate: hitP, part }; P.swing = { clip: null, hbp: true };
  T.BB = +(T.PLATE + 0.55).toFixed(3); T.TOSS = +(T.PLATE + 1.2).toFixed(3);
  P.batter = { mode: 'jog', t0: T.TOSS + 0.3, path: [boxOf(P), [-18.4, 18.6]], v: 3.4 }; P.heroCard = p.bat;
  for (const m of P.moves) if (m.from >= 1) { const forced = m.to > m.from, pts = forced ? basePath(m.from, m.to, leadOf(m.from)) : [leadOf(m.from), leadOf(m.from)];
    if (forced) runner(P, m.who, m.from, m.to, { path: pts, t0: T.TOSS + 0.1 + 0.1 * m.from, v: m.to === 4 ? 3.8 : 3.4, k: 0.6, sStop: pathLen(pts) - (m.to === 4 ? -1.5 : 0.3), dec: 2.5, end: m.to === 4 ? 'cheer' : 'idle', jog: true });
    else runner(P, m.who, m.from, m.from, { path: pts, t0: 99, v: 3, sStop: 0, end: 'idle' }); }
  const sc = P.runners.find((r) => r.to === 4); if (sc) T.SCORE = +(sc.t0 + runTime(pathLen(sc.path), sc.v, sc.k)).toFixed(3);
  P.react = { def: 'idle', pit: 'disappointed', T0: T.BB }; P.umps.push({ at: RIG.UMP, call: null }); P.T.END = (T.SCORE || T.BB) + 4.5;
}

/* ━━━━━━━━━ 실책 — 땅볼을 글러브로 튕김 · 뜬공을 놓침 → 다시 주워도 늦음(타자 1루 · 주자는 엔진대로) ━━━━━━━━━ */
function planE(P, p, R) {
  const pos = p.pos || 'SS', type = p.type || 'ground', T = P.T, f = P.fielders[pos]; if (!f) { P.ok = false; P.why = '수비 자리 모름 ' + pos; return; }
  const isO = OF.has(pos), S = f.start; let M, Q, tB, C0, phi, pts1;
  if (type === 'ground' && !isO) {
    const z = zoneOf('ground', pos === 'C' ? 'P' : pos); phi = angOr(p, () => lerp(z[0], z[1], 0.15 + 0.7 * R('phi'))); C0 = contact(P, RIG.SW1, phi);
    const la = lerp(-5, 1, R('gla')); let pk = null, fl = null; for (const ev of [34, 30, 38, 26, 42]) { fl = groundBall(C0, phi, ev, la); pk = fieldGrounder(fl, S, 0.2, pos === 'P' ? 5.2 : 6.6, 0.25, 0.25, 4); if (pk) break; }
    if (!pk) { P.ok = false; P.why = '실책 땅볼 잡는 곳 못 찾음'; return; } M = pk.M; Q = pk.Q; tB = pk.t; pts1 = fl.pts.filter((q) => q[0] <= tB + 0.02);
  } else {
    const z = zoneOf(type === 'ground' ? 'fly' : type, pos) || [-20, 20]; phi = angOr(p, () => lerp(z[0], z[1], 0.2 + 0.6 * R('phi')), false);
    const D = isO ? clamp(p.dist ?? 70, 55, fence(phi) - 8) : clamp(p.dist ?? 30, 18, 40), la = type === 'popup' ? 62 : type === 'line' ? 12 : 34, yc = 1.5;
    C0 = contact(P, type === 'line' || type === 'popup' ? RIG.SW1 : RIG.SWH, clamp(phi, -44, 44)); const sl = evFor((ev) => carry(C0, ev, la * RAD, phi * RAD, yc), D); if (!sl) { P.ok = false; P.why = '실책 뜬공 궤적 못 찾음'; return; }
    M = [sl.c.x, yc, sl.c.z]; tB = sl.c.t; const fl = flight(C0, sl.ev, la * RAD, phi * RAD, { secs: tB + 0.05, stop: (t) => t >= tB }); pts1 = fl.pts;
    const dir = nrm(sub([M[0], M[2]], S)); Q = add([M[0], M[2]], mul(dir, -0.35));
    const need = d2(Q, S), v = speedFor(need, tB - 0.2); if (v > (isO ? 8.6 : 7.2)) { f.start = sub(Q, mul(dir, distRun(tB - 0.2, isO ? 8.2 : 6.8))); }
  }
  T.BOBBLE = +(T.HIT + tB).toFixed(3); P.phi = phi; P.D = +hyp(M[0], M[2]).toFixed(1);
  /* 튄 공 — 글러브에 맞고 옆 · 앞으로 2 ~ 4m(뜬공은 발밑에 떨어짐) */
  const away = Math.atan2(M[0], M[2]) + (R('bs') < 0.5 ? -1 : 1) * lerp(0.5, 1.1, R('ba')), fl2 = flight([M[0], Math.max(0.3, M[1] * 0.6), M[2]], lerp(2.6, 4.2, R('bv')), type === 'ground' ? 0.5 : 0.15, away, { secs: 3 });
  const pk2 = fieldGrounder(fl2, Q, 0.35, isO ? 5.0 : 4.6, (RIG.TH.tcP - RIG.TH.tcB) / 1.8, 0.4, 3);
  const t2 = pk2 ? pk2.t : 1.4, M2 = pk2 ? pk2.M : atPts(fl2.pts, 1.4), Q2 = pk2 ? pk2.Q : [M2[0], M2[2]];
  T.PICK = +(T.BOBBLE + t2).toFixed(3); P.ball = { pts: pts1, pts2: fl2.pts.filter((q) => q[0] <= t2 + 0.02), bobble: M, pick: M2, phi: +phi.toFixed(1) };
  f.acts.push({ type: 'bobble', t0: T.HIT + 0.2, to: Q, v: isO ? 7.4 : 6.4, M, T: T.BOBBLE, Q2, M2, T2: T.PICK, air: type !== 'ground' || isO, yaw: Math.atan2(-M[0], -M[2]) });
  /* 타자 · 주자 — 엔진대로(송구 없음 · 다 살음) */
  const mb = P.moves.find((m) => m.from === 0), bto = (mb && mb.to) || 1, tLeave = (type === 'ground' && !isO) || type === 'line' || type === 'popup' ? T.SW0 + RIG.SW1.dur : T.SW0 + RIG.SWH.run;
  const bpts = basePath(0, bto, boxOf(P), { through: bto === 1 ? 6 : 0 }), vb = 7.3 + 0.6 * R('bv2');
  P.batter = { mode: 'run', t0: tLeave, path: bpts, v: vb, k: 0.45, sStop: toBag(bpts, bto === 1) + (bto === 1 ? 0.8 : 0), dec: 6, end: 'idle', to: bto, tArr: +(tLeave + runTime(toBag(bpts, bto === 1), vb, 0.45)).toFixed(3) };
  for (const m of P.moves) { if (m.from === 0) continue; if (m.to === null) continue; const to = m.to, t0 = type === 'ground' ? T.HIT + 0.08 : T.BOBBLE + 0.1, pts = basePath(m.from, Math.max(m.from, to), leadOf(m.from), { through: to === 4 ? 3 : 0 });
    if (to > m.from) { const r = runner(P, m.who, m.from, to, { path: pts, t0, v: 7.4, sStop: toBag(pts, to === 4) + (to === 4 ? 2.5 : 0.25), dec: 6, end: to === 4 ? 'cheer' : 'idle' }); r.tArr = +(t0 + runTime(toBag(pts, to === 4), 7.4)).toFixed(3); if (to === 4) T.SCORE = Math.min(T.SCORE || 99, r.tArr); }
    else runner(P, m.who, m.from, m.from, { path: [leadOf(m.from), add(leadOf(m.from), mul(nrm(sub(BASE_XZ[m.from + 1] || [0, 0], leadOf(m.from))), 1.8))], t0: T.HIT + 0.1, v: 3.5, sStop: 1.8, back: T.PICK + 0.3, dec: 5, end: 'idle' }); }
  if (!isO) P.fielders['1B'].acts.length || pos === '1B' || P.fielders['1B'].acts.push({ type: 'run', to: BAG1, t0: T.HIT + 0.25, v: 5.5, end: 'idle', look: [M[0], M[2]] });
  P.react = { def: 'idle', pit: 'disappointed', T0: T.BOBBLE + 0.3, look: [M[0], M[2]] }; P.umps.push({ at: RIG.UMP, call: null }, { at: [-24.5, 27.5], call: null, look: BAG1, base: 1 });
  P.heroCard = p.bat; P.errPos = pos; P.T.END = Math.max(P.batter.tArr + 2.0, T.PICK + 2.5, (T.SCORE || 0) + 2);
}

/* ━━━━━━━━━ 도루 · 도루 실패 — 엔진 줄 {ev:'sb'|'cs', runner, to:2, o1, s1} 앞뒤 타석으로 상황을 채움 ━━━━━━━━━ */
export function stealPlay(game, n) {
  const P = game.plays, q = P[n], same = (x) => x && 'bat' in x && x.i === q.i && x.h === q.h; let prev = null, next = null;
  for (let i = n - 1; i >= 0; i--) { if (P[i].ev === 'inn' && P[i].i === q.i && P[i].h === q.h) break; if (same(P[i])) { prev = P[i]; break; } }
  for (let i = n + 1; i < P.length; i++) { if (P[i].ev === 'inn') break; if (same(P[i])) { next = P[i]; break; } }
  if (!prev && !next) return null; const off = q.h === 'T' ? 0 : 1, T = game.teams || [{}, {}];
  let bat = next && next.bat, slot = next && next.slot; if (!bat && prev) { const bats = (T[off].bats || []).slice().sort((a, b) => a.slot - b.slot), k = bats.findIndex((b) => b.name === prev.bat); const nb = bats[(k + 1) % bats.length]; bat = nb && nb.name; slot = nb && nb.slot; }
  const b0 = prev ? prev.b1.slice() : [q.runner, null, null]; if (!b0.includes(q.runner)) b0[0] = q.runner;
  const o0 = prev ? Math.min(2, prev.o1) : (q.ev === 'cs' ? q.o1 - 1 : q.o1), b1 = b0.slice(); b1[0] = null; if (q.ev === 'sb') b1[1] = q.runner;
  return { i: q.i, h: q.h, o0, b0, s0: prev ? prev.s1 : q.s1, bat, slot, pit: (next || prev).pit, ev: q.ev, steal: true, runner: q.runner, o1: q.o1, b1, s1: q.s1, rbi: 0, scored: [], wp0: prev ? prev.wp1 : next ? next.wp0 : 0.5, wp1: next ? next.wp0 : prev ? prev.wp1 : 0.5, li: (next || prev).li ?? 1, skills: [], pc: 1 };
}
function planSteal(P, p, R) {
  const T = P.T, ok = p.ev === 'sb', L = P.bat.side === 'L', cover = L ? 'SS' : '2B', bag2 = [0.35, 39.35];   /* 받는 자리 = 베이스 뒤(외야 쪽) — 주자는 1루 쪽에서 베이스로 미끄러져 들어오고, 홈 쪽 카메라에서 주자가 앞에 보임 */
  /* 투구 — 높은 직구를 그냥 봄 → 포수가 받자마자 일어나 2루 송구(팝 타임 1.9 ~ 2.1초) */
  const plate = [L ? 0.15 : -0.15, 1.05, 0.45]; T.PLATE = +(RIG.T_REL + d3(RIG.REL_P, plate) / P.pitchV).toFixed(4); T.CATCH = +(T.PLATE + 0.03).toFixed(4); T.SW0 = +(T.PLATE - 1.1725).toFixed(4);
  P.pitch = mirrorPitch(P, { kind: 'steal', plate: [-0.15, 1.05, 0.45], mitt: [-0.12, 0.95, -0.74], mittSet: [0.05, 0.8, -0.72] }); P.swing = { clip: null, take: true };
  const pop = lerp(1.9, 2.1, R('pop')), tRel = T.CATCH + 0.72, tf = pop - 0.72, tArr = T.CATCH + pop; T.THROW = +tRel.toFixed(3); T.ARR1 = +tArr.toFixed(3);
  P.throws.push({ from: 'C', to: cover, tgt: bag2, t0: +tRel.toFixed(3), t1: +tArr.toFixed(3), v: +(d2([0.1, -0.9], bag2) / tf).toFixed(1), kind: 'steal' });
  P.fielders.C.acts.push({ type: 'cthrow', T: T.CATCH, tRel, ths: 2.0 });
  P.fielders[cover].acts.push({ type: 'cover2', to: bag2, t0: T.PLATE - 0.05, v: 6.6, T: tArr, tag: true });   /* 세이프여도 늦은 태그 */
  /* 주자 — 투수가 던지기 시작할 때 출발 · 세이프면 공보다 먼저, 아웃이면 공이 먼저(태그) */
  const L0 = leadOf(1), r1pts = [L0, BASE_XZ[2].slice()], t0 = RIG.T_REL - 1.05, m = ok ? -lerp(0.08, 0.35, R('m')) : lerp(0.12, 0.45, R('m'));   /* 투수가 움직이기 시작할 때 출발 · 2루에 발부터 슬라이딩 */
  const Lf = d2(L0, BASE_XZ[2]) - BAG_IN, v = clamp(slideSpeedFor(Lf, tArr + m - t0, 0.55, SLIDE.feet), 6.2, 9.2);
  const sr = slideRunner(runner(P, p.runner, 1, ok ? 2 : 1, { path: r1pts, t0, v, end: ok ? 'cheer' : 'disappointed', outAt: ok ? null : 2, steal: true }), 'feet'), tR = sr.tArr; sr.margin = +(tR - tArr).toFixed(2);
  sr.slide.hold = +(ok ? clamp(tArr + 0.3 - tR, 0.15, 0.9) : clamp(tArr + 0.8 - tR, 0.35, 1.3)).toFixed(2);   /* 세이프 = 늦은 태그를 받고 일어남 · 아웃 = 태그 뒤 잠시 엎드려 있다 일어남 */
  for (const [i, nm] of (p.b0 || []).entries()) if (nm && nm !== p.runner) runner(P, nm, i + 1, i + 1, { path: [leadOf(i + 1), leadOf(i + 1)], t0: 99, v: 3, sStop: 0, end: 'idle' });
  P.batter = { mode: 'take' }; P.margin = +(tR - tArr).toFixed(2); P.stealOk = ok; P.T.OUT = tArr;
  P.umps.push({ at: RIG.UMP, call: null }, { at: [-3.0, 42.0], call: ok ? +(Math.max(tR, tArr) + 0.08).toFixed(3) : tArr + 0.05, kind: ok ? 'safe' : 'out', look: BASE_XZ[2], base: 2 });   /* 2루심 = 베이스 뒤에서(내야 쪽 카메라에 보임) */
  P.react = { def: ok ? 'idle' : (P.o1 >= 3 ? 'cheer' : 'idle'), pit: 'idle', T0: tArr, look: bag2 }; P.heroCard = ok ? p.runner : P.defense.C;
  P.T.END = Math.max(tArr, tR) + 3.0;
}

/* ━━━━━━━━━ '없었다면' — 그 스킬이 없었을 때 엔진 같은 씨앗 결과(cf)의 공 길(그림) ━━━━━━━━━ */
const EV_WORD = { HR: '홈런', '1B': '안타', '2B': '2루타', '3B': '3루타', K: '삼진', BB: '볼넷', HBP: '몸에 맞는 공', GO: '땅볼 아웃', FO: '뜬공 아웃', LO: '직선타 아웃', PO: '내야 뜬공', E: '실책' };
function ghostOf(P, c, R) {
  const word = (c.dp ? '병살' : (c.pos && ['GO', 'FO', 'LO', 'PO', 'E'].includes(c.ev) ? (POS_KO[c.pos] || '') + ' ' : '') + (EV_WORD[c.ev] || c.ev)).trim();
  const g = { skill: c.skill.replace(/\(.*?\)/g, ''), who: short(c.who), ev: c.ev, text: word, wp: [P.wp[1], c.wp1 ?? P.wp[0]], gain: c.gain, pts: null };
  const C0g = P.C0 || [P.bat.side === 'L' ? -0.2 : 0.2, 0.9, 0.45];
  if (c.type) { try { const air = c.type !== 'ground', z = zoneOf(air ? c.type : 'ground', c.pos || 'CF') || [-30, 30], phi = angOr(c, () => lerp(z[0], z[1], 0.2 + 0.6 * R('gphi')), c.type !== 'popup');
      const dR = c.dist != null ? distRange(c.ev, c.type, c.pos, phi) : null;   /* 엔진 cf 거리(P1-3)가 있으면 그 거리 — 범위 밖이면 범위 안으로 */
      if (air) { const F = fence(phi), D = dR ? clamp(+c.dist, dR[0], dR[1]) : c.ev === 'HR' ? F + 6 : c.ev === 'FO' ? (OF.has(c.pos) ? Math.min(F - 8, 88) : 34) : c.ev === 'LO' ? (OF.has(c.pos) ? 62 : 28) : c.ev === 'PO' ? 24 : c.ev === '2B' || c.ev === '3B' ? F - 6 : 58,
          la = c.type === 'popup' ? 64 : c.type === 'line' ? 13 : 30, sl = evFor((ev) => carry(C0g, ev, la * RAD, phi * RAD, c.ev === 'HR' ? 0 : 1.6), D); if (sl) { const fl = flight(C0g, sl.ev, la * RAD, phi * RAD, { secs: sl.c.t + 0.02, stop: (t) => t >= sl.c.t }); g.pts = fl.pts.filter((_, i) => i % 6 === 0); } }
      else { const fl = groundBall(C0g, phi, c.ev === 'GO' ? 30 : 40, -2); let tEnd = c.ev === 'GO' ? 1.2 : 2.6; if (dR) { const Dg = clamp(+c.dist, dR[0], dR[1]), q = fl.pts.find((q) => hyp(q[1], q[3]) >= Dg); if (q) tEnd = Math.min(4, q[0]); } g.pts = fl.pts.filter((q, i) => q[0] <= tEnd && i % 6 === 0); }
    } catch (e) { g.pts = null; } }
  return g;
}

/* ───────── 화면 글자 ───────── */
const BASE_NAME = (b) => (b === 4 ? '홈' : b + '루');
export function basesText(b) { const on = [0, 1, 2].filter((i) => b && b[i]).map((i) => i + 1); return on.length === 0 ? '주자 없음' : on.length === 3 ? '만루' : on.join(' · ') + '루'; }
function dirWord(phi, of = true) { if (!of) return ''; return phi >= 25 ? '좌' : phi >= 8 ? '좌중' : phi > -8 ? '중' : phi > -25 ? '우중' : '우'; }
function textPlan(P, p) {
  const C = P, sc = (s) => `${C.clubs[0]} ${s[0]} : ${s[1]} ${C.clubs[1]}`, offC = C.clubs[C.off], before = C.s0[C.off] - C.s0[C.def], after = C.s1[C.off] - C.s1[C.def];
  /* 앞말 — 끝내기 · 역전 · 동점 · 선제(0 : 0 에서 첫 점) · 결승(이 점수로 앞선 뒤 끝까지 안 따라잡히고 이김 — 경기 끝을 보고 정함) */
  const holds = () => { const g = P._game; if (!g) return false; const s = C.off; for (const q of g.plays.slice(P.n + 1)) { if (!q.s1) continue; if (q.s1[s] <= q.s1[1 - s]) return false; } const f = g.score || C.s1; return f[s] > f[1 - s]; };
  const pre = C.walkoff ? '끝내기 ' : before < 0 && after > 0 ? '역전 ' : before < 0 && after === 0 ? '동점 ' : C.s0[0] === 0 && C.s0[1] === 0 && after > 0 ? '선제 ' : before === 0 && after > 0 && holds() ? '결승 ' : '';
  const runsTxt = C.scored.length ? C.scored.map((w) => short(w)).join(' · ') + ' 홈인' : '';
  const fn = short(P.heroCard), posKo = POS_KO[P.pos] || '';
  let big = '', sub2 = '', cap = '', board = ['', ''];
  switch (P.kind) {
    case 'hr': { const k = C.rbi === 1 ? '솔로' : C.rbi === 2 ? '투런' : C.rbi === 3 ? '3점' : '만루'; big = pre + k + ' 홈런!'; sub2 = `${dirWord(P.phi)}월 · 비거리 ${Math.round(P.D)}m · ${sc(C.s1)}`; cap = `${C.bat.name} — ${C.inn.label} ${pre}${k} 홈런`; board = ['HOME RUN', `${C.bat.name} · ${pre}${k} 홈런  ${sc(C.s1)}`]; break; }
    case 'k': { const kw = P.kLooking ? '루킹 삼진' : '헛스윙 삼진'; big = P.kLooking ? '루킹 삼진!' : '삼진!'; sub2 = `${kw}${C.o1 >= 3 ? ' · 이닝 끝' : ''}${C.o1 >= 3 && C.b0.some(Boolean) ? ' · ' + basesText(C.b0) + ' 위기 탈출' : ''}`; cap = `${C.pit.name} — ${C.inn.label} ${C.bat.name} ${kw}`; } board = ['STRIKE OUT', `${C.pit.name} · ${C.bat.name} 삼진`]; break;
    case 'bb': big = C.scored.length ? '밀어내기 볼넷!' : '볼넷'; sub2 = C.scored.length ? `${runsTxt} · ${sc(C.s1)}` : `${basesText(C.b1)}`; cap = `${C.bat.name} — ${C.inn.label} ${C.scored.length ? '밀어내기 볼넷' : '볼넷'}`; board = ['BASE ON BALLS', `${C.bat.name} 볼넷 · ${basesText(C.b1)}`]; break;
    case '1b': case '2b': case '3b': { const xb = P.ev === '2B' || P.ev === '3B', w = P.ev === '3B' ? '3루타' : P.ev === '2B' ? '2루타' : '안타', where = p.type === 'ground' ? (P.hitWho === 'LF' ? '좌전' : P.hitWho === 'RF' ? '우전' : '중전') : (dirWord(P.phi) + (xb ? (Math.abs(P.phi) > 30 ? '익선상' : '간') : '전')).replace('좌중전', '좌중간').replace('우중전', '우중간');
      big = C.walkoff ? '끝내기 ' + w + '!' : C.rbi ? pre + (xb ? (C.rbi > 1 ? C.rbi + '타점 ' + w + '!' : '적시 ' + w + '!') : '적시타!') : w + '!'; sub2 = [where + ' ' + w, runsTxt, C.rbi ? sc(C.s1) : ''].filter(Boolean).join(' · '); cap = `${C.bat.name} — ${C.inn.label} ${C.walkoff ? '끝내기 ' + w : pre + (C.rbi ? (xb ? '적시 ' + w : '적시타') : w)}`; board = [P.ev === '3B' ? (C.rbi ? 'RBI TRIPLE' : 'TRIPLE') : C.rbi ? (P.ev === '2B' ? 'RBI DOUBLE' : 'RBI HIT') : P.ev === '2B' ? 'DOUBLE' : 'HIT', `${C.bat.name} · ${where} ${w}${C.rbi ? '  ' + sc(C.s1) : ''}`]; break; }
    case 'hbp': big = C.scored.length ? '밀어내기 몸에 맞는 공!' : '몸에 맞는 공'; sub2 = C.scored.length ? `${runsTxt} · ${sc(C.s1)}` : basesText(C.b1); cap = `${C.bat.name} — ${C.inn.label} 몸에 맞는 공${C.scored.length ? '(밀어내기)' : ''}`; board = ['HIT BY PITCH', `${C.bat.name} · 몸에 맞는 공`]; break;
    case 'e': big = '실책!'; sub2 = `${posKo} 실책 · 타자 ${(P.batter && P.batter.to) || 1}루${runsTxt ? ' · ' + runsTxt : ''}`; cap = `${C.bat.name} — ${C.inn.label} ${posKo} 실책으로 출루`; board = ['ERROR', `${posKo} 실책 · ${C.bat.name} 출루`]; break;
    case 'sb': { const rn = short(p.runner), cn = short(C.defense.C || ''); big = P.stealOk ? '도루 성공!' : '도루 저지!'; sub2 = P.stealOk ? `${rn} 2루 도루` : `포수 ${cn} → 2루 태그 아웃${C.o1 >= 3 ? ' · 이닝 끝' : ''}`; cap = P.stealOk ? `${rn} — ${C.inn.label} 2루 도루` : `${cn} · 포수 — 도루 저지`; board = [P.stealOk ? 'STOLEN BASE' : 'CAUGHT STEALING', sub2]; break; }
    case 'go': { const fc = P.runners.some((r) => r.outAt === 2); big = fc ? '2루 포스 아웃' : (P.margin != null && P.margin < 0.3 ? '아웃!' : '땅볼 아웃'); sub2 = `${posKo} 땅볼${fc ? ' → 2루' : ' → 1루'}${runsTxt ? ' · ' + runsTxt : ''}${C.o1 >= 3 ? ' · 이닝 끝' : ''}`; cap = `${fn} · ${posKo}`; board = ['OUT', `${posKo} 땅볼 · ${C.o1}아웃`]; break; }
    case 'dp': big = '병살!'; sub2 = `${(DP_CHAIN[P.pos] || []).map((q) => ({ P: 1, C: 2, '1B': 3, '2B': 4, '3B': 5, SS: 6 }[q])).join('-')} 병살${C.o1 >= 3 ? ' · 이닝 끝' : ''}`; cap = `${fn} · ${posKo} — 병살`; board = ['DOUBLE PLAY', sub2]; break;
    case 'fo': { const ci = P.catchInfo || {}, nice = ci.running && ci.runD >= 14; const w = p.ev === 'PO' ? '내야 뜬공' : p.ev === 'LO' ? '직선타' : '뜬공';
      if (ci.dive) { big = '다이빙 캐치!'; sub2 = `${posKo} ${w} · 다이빙 캐치${C.o1 >= 3 ? ' · 이닝 끝' : ''}`; cap = `${fn} · ${posKo} — 다이빙 캐치`; board = ['DIVING CATCH', `${fn} · ${posKo} 다이빙 캐치`]; break; }
      big = C.sf ? '희생플라이' : nice ? '호수비!' : w + ' 아웃'; sub2 = `${posKo} ${C.sf ? '희생플라이 · ' + runsTxt : nice ? Math.round(ci.runD) + 'm 러닝 캐치' : w}${C.o1 >= 3 ? ' · 이닝 끝' : ''}`; cap = `${fn} · ${posKo}${nice ? ' — ' + Math.round(ci.runD) + 'm 러닝 캐치' : ''}`; board = [C.sf ? 'SAC FLY' : nice ? 'NICE CATCH' : 'OUT', `${fn} · ${posKo} ${w}`]; break; }
  }
  if (C.gameEnd) board = ['경기 종료', `${sc(C.s1)} · ${C.s1[0] > C.s1[1] ? C.clubs[0] : C.s1[0] < C.s1[1] ? C.clubs[1] : '무승부'}${C.s1[0] !== C.s1[1] ? ' 승' : ''}`];
  const sit = `${C.inn.label} ${C.o0}사 ${basesText(C.b0)}`;
  const steal = P.kind === 'sb';
  return { big, sub: sub2, cap, board, sit, title: steal ? `${sit} — ${short(p.runner)} 2루 도루 시도` : `${sit} — ${C.bat.name} vs ${C.pit.name}`, runSub: steal ? `1루 주자 · ${C.inn.label} ${C.o0}사` : '', catSub: steal ? `포수 · 팝 타임 ${(P.T.ARR1 - P.T.CATCH).toFixed(2)}초` : '', wpLabel: `${C.clubs[0]} 승리 확률`, li: C.li >= 2 ? `⚡ 승부처 · 중요도 ${C.li.toFixed(1)}` : C.li >= 1.2 && (C.b0[1] || C.b0[2]) ? `⚡ 득점권 · 중요도 ${C.li.toFixed(1)}` : '',
    batSub: `${C.bat.slot}번 · ${POS_KO[C.bat.pos] || C.bat.pos} · ${C.bat.pa ? `오늘 ${C.bat.ab}타수 ${C.bat.h}안타` : '오늘 첫 타석'}`, pitSub: `${C.pit.role === 'SP' ? '선발' : C.pit.role === 'CP' ? '마무리' : '불펜'} · ${C.inn.i}회 · 투구 수 ${C.pit.pcBefore}`,
    gameEnd: C.gameEnd ? `${sc(C.s1)}${C.s1[0] !== C.s1[1] ? ' · ' + (C.s1[0] > C.s1[1] ? C.clubs[0] : C.clubs[1]) + ' 승리' : ''}` : '' };
}

/* ───────── 카메라 장면 — 종류마다 틀, 시각은 대본에서 ───────── */
function shotPlan(P) {
  const T = P.T, S = [], push = (type, dur, tau0, rate, o = {}) => { const t0 = S.length ? S[S.length - 1].t1 : 0; S.push(Object.assign({ type, t0: +t0.toFixed(3), t1: +(t0 + dur).toFixed(3), tau0: +tau0.toFixed(3), rate }, o)); };
  push('open', 1.6, -1.6, 1);
  if (P.kind === 'k') { push('pitch', 1.9, 0, 1); push('slowK', 2.0, 1.46, 0.15, { slow: 0.15 }); push('call', 1.8, T.CATCH + 0.12, 0.9); push('pitcher', 2.1, T.CALL + 0.25, 1); push('replayHigh', 1.6, 1.42, 0.24, { replay: true }); }
  else if (P.kind === 'hbp') { push('pitch', 1.8, 0, 1); push('slowHBP', 2.0, T.PLATE - 0.3, 0.2, { slow: 0.2 }); push('batterFront', 2.0, T.PLATE + 0.25, 0.95); const tEnd = (T.SCORE || T.TOSS + 3.6); push('highHome', 2.6, T.TOSS + 0.6, Math.max(0.9, (tEnd - T.TOSS - 0.6) / 2.6)); push('hero', 1.6, tEnd + 0.4, 1, { who: 'bat' }); }
  else if (P.kind === 'sb') { const sr = P.runners.find((r) => r.steal), tK = Math.min(T.ARR1, sr ? sr.tArr : T.ARR1); push('pitch', 1.9, 0, 1); push('stealRun', 1.9, T.CATCH - 0.25, 1); push('stealSide', 2.2, tK - 1.25, 1); push('stealSlow', 2.0, tK - 0.42, 0.25, { replay: true, slow: 0.25 }); push('hero', 1.6, Math.max(T.ARR1, sr ? sr.tArr : 0) + 1.3, 1, { who: P.stealOk ? 'runner' : 'catcher' }); }
  else if (P.kind === 'e') { push('pitch', T.HIT + 0.1, 0, 1); push('fielder', 2.4, T.BOBBLE - 1.1, 0.95); push('bobbleSlow', 1.8, T.BOBBLE - 0.3, 0.3, { replay: true, slow: 0.3 }); push('first', 2.0, P.batter.tArr - 1.2, 1); if (T.SCORE) push('home', 2.0, T.SCORE - 1.1, 1); push('hero', 1.6, P.batter.tArr + 0.7, 1, { who: 'bat' }); }
  else if (P.kind === 'bb') { push('pitch', 1.8, 0, 1); push('slowBB', 2.0, T.PLATE - 0.32, 0.2, { slow: 0.2 }); push('batterFront', 2.0, T.CATCH + 0.3, 0.95); const tEnd = (T.SCORE || T.TOSS + 3.6); push('highHome', 2.6, T.TOSS + 0.6, Math.max(0.9, (tEnd - T.TOSS - 0.6) / 2.6)); push('hero', 1.6, tEnd + 0.4, 1, { who: 'bat' }); }
  else {
    push('pitch', T.HIT + 0.1, 0, 1);
    const slowOK = P.kind === 'hr' || P.kind === '1b' || P.kind === '2b' || P.kind === '3b' || (P.kind === 'fo' && P.D > 55);
    if (slowOK) push('slow', 1.3, T.HIT - 0.13, 0.2, { slow: 0.2 });
    if (P.kind === 'hr') { const tr0 = T.HIT + 0.11, tr1 = T.LAND - 1.45, d = 2.3; push('track', d, tr0, Math.max(0.6, (tr1 - tr0) / d)); push('wall', 3.1, T.LAND - 1.45, 0.98); push('replayBat', 2.0, T.HIT + 0.22, 0.6, { replay: true }); }
    else if (P.kind === 'fo') { const tc = T.CATCH, far = P.D > 50; if (far) { const tr0 = T.HIT + 0.11, tr1 = tc - 1.9, d = clamp(tr1 - tr0, 0.8, 2.8); push('track', d, tr0, Math.max(0.6, (tr1 - tr0) / d)); push('catch', 2.6, tc - 1.9, 1); } else { const hang = tc - T.HIT; push('catch', clamp(hang + (hang > 2.4 ? 0.8 : 1.4), 2.2, 5.0), T.HIT + 0.05, 1); }   /* 높은 팝업(체공 2.4초 넘음)은 잡는 데까지 보여 줌(12-08 — 예전 3.8초 상한이면 잡기 0.2초 전에 장면이 끝남) */
      if (P.catchInfo && P.catchInfo.running) push('catchSlow', 1.8, tc - 0.45, 0.3, { replay: true, slow: 0.3 });
      if (P.T.SCORE) { const sl = P.runners.some((r) => r.to === 4 && r.slide); push(sl ? 'homeSlide' : 'home', sl ? 2.4 : 2.2, P.T.SCORE - 1.3, 1); } push('hero', 1.6, tc + 1.3, 1, { who: 'fielder' }); }
    else if (P.kind === 'go' || P.kind === 'dp') { push('fielder', 2.3, T.PICK - 1.1, 0.95);
      const fcPlay = P.runners.some((r) => r.outAt === 2) && P.kind === 'go';
      if (P.kind === 'dp') { push('second', 1.6, T.ARR1 - 0.75, 1); push('first', 1.8, T.ARR2 - 0.9, 1); }
      else if (fcPlay) push('second', 2.0, T.ARR1 - 1.05, 1); else push('first', 2.0, T.OUT - 1.05, 1);
      if (!fcPlay && ((P.margin != null && P.margin < 0.35) || P.kind === 'dp')) push('firstSlow', 1.8, (P.kind === 'dp' ? T.ARR2 : T.OUT) - 0.32, 0.25, { replay: true, slow: 0.25 });
      if (P.T.SCORE) push('home', 2.0, P.T.SCORE - 1.1, 1);
      push(P.react.def === 'cheer' ? 'mound' : 'hero', 2.2, P.T.OUT + 0.9, 1, { who: 'fielder' }); }
    else { /* 안타 */ const dvA = Object.values(P.fielders).flatMap((q) => q.acts).find((a) => a.type === 'dive');
      if (dvA) push('diveHit', 1.7, Math.max(T.HIT + 0.1, dvA.tX - 0.85), 1);   /* 빠지는 땅볼에 몸을 날리는 내야수 — 가까이서 */
      const tr0 = dvA ? Math.max(T.HIT + 0.1, dvA.tX - 0.85) + 1.7 : T.HIT + 0.11, tr1 = Math.max(tr0 + 1.2, T.PICK - 0.5); push('track', clamp((tr1 - tr0) / 1.07, 1.4, 3.0), tr0, Math.max(1, (tr1 - tr0) / clamp((tr1 - tr0) / 1.07, 1.4, 3.0)));
      push('fielderHit', 2.0, T.PICK - 0.5, 1);
      if (P.homePlay) push('homeSlide', 2.4, T.HOMEPLAY - 1.3, 1); else if (T.SCORE) push('home', 2.0, T.SCORE - 1.1, 1);
      push(P.batter.to === 3 ? 'third' : P.batter.to === 2 ? 'second' : 'firstBat', 1.8, Math.max(P.batter.tArr - 1.0, (S[S.length - 1].tau0 + (S[S.length - 1].t1 - S[S.length - 1].t0) * S[S.length - 1].rate) - 0.3), 1, { who: 'bat' }); }
  }
  /* '없었다면' — 결과 뒤 · 마지막 주인공 장면 앞에 끼움(그 사이 시각은 결과 뒤 그대로) */
  if (P.ifnot) { const hero = S.pop(), d = 2.9, tA = hero.tau0; push('ifnot', d, tA, 0.12); S.push(Object.assign(hero, { t0: +(S[S.length - 1].t1).toFixed(3), t1: +(S[S.length - 1].t1 + (hero.t1 - hero.t0)).toFixed(3) })); }
  const last = S[S.length - 1], extra = {}; for (const [k, v] of Object.entries(last)) if (!['type', 't0', 't1', 'tau0', 'rate'].includes(k)) extra[k] = v;
  push(last.type, 0.6, last.tau0 + (last.t1 - last.t0) * last.rate, 0, Object.assign(extra, { fade: true }));
  return S;
}
