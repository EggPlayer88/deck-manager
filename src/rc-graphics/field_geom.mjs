/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 field_geom.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* ※ 3D 자동 장면용 사본(12-07 그래픽 방) — 원본 data/mockups/ranker_1204/gfx_common/field_geom.mjs + 관중석 높이(RFs · rowY) 더함. 원래 폴더로 옮길 때 gfx_common 과 맞출 것 */
/* 랭커전 그래픽 공용 — 표준 구장 · 좌표 · 수비 자리 · 타구 방향 영역 · 거리 범위 · 꾸밈 난수(같은 씨앗 = 같은 그림).
   2D 하이라이트 · 3D · 중계 미니맵 · 점검 도구가 모두 이 파일 하나를 쓴다(그림마다 숫자가 달라지지 않게).
   좌표: 홈 = (0,0,0) · +z 중견수 쪽 · +x 3루(좌익) 쪽 · 위 +y · 단위 m (3D 시험판 src3d 와 같음)
   방향 φ(도): 0 = 중견수, +45 = 좌익선(3루 쪽 파울선), −45 = 우익선. |φ| > 45 는 파울 */
export const RAD = Math.PI / 180;
export const BASE = 27.43, MOUND = 18.44;
export const pol = (a, r) => [Math.sin(a * RAD) * r, Math.cos(a * RAD) * r];
export const angOf = (x, z) => Math.atan2(x, z) / RAD;
/* 펜스 — 양 끝 98m · 가운데 122m (3D 시험판과 같음) · 높이 3.7m */
export const fence = (a) => 98 + 24 * Math.cos(2 * a * RAD);
export const FENCE_H = 3.7;
export const BASES = { 0: [0, 0], 1: pol(-45, BASE), 2: [0, BASE * Math.SQRT2], 3: pol(45, BASE) };
/* 수비 기본 자리(x, z) — 3D 시험판과 같음 */
export const FIELDER = { P: [0, MOUND], C: [0, -1.0], '1B': [-21, 25], '2B': [-10.5, 40.5], SS: [10.5, 40.5], '3B': [21, 25], LF: [42, 92], CF: [2, 104], RF: [-48, 88] };
export const OF = new Set(['LF', 'CF', 'RF']);
export const IF = new Set(['1B', '2B', '3B', 'SS', 'P', 'C']);

/* 엔진 pos(그 공을 처음 맡은 수비 자리 · 영역) → 방향 φ 범위. 엔진이 ang 를 주면 검사에만 쓴다 */
export const ZONE = {
  ground: { '3B': [28, 45], SS: [8, 28], P: [-8, 8], '2B': [-28, -8], '1B': [-45, -28] },
  air_of: { LF: [15, 45], CF: [-15, 15], RF: [-45, -15] },
  air_if: { '3B': [25, 50], SS: [5, 30], P: [-8, 8], '2B': [-30, -5], '1B': [-50, -25], C: [-90, 90] },
};
export function zoneOf(type, pos) {
  if (!pos) return null;
  if (type === 'ground') return ZONE.ground[pos] || null;
  if (OF.has(pos)) return ZONE.air_of[pos];
  return ZONE.air_if[pos] || null;
}

/* 결과마다 dist(m)가 그림에서 말이 되는 범위 [아래, 위] — φ 마다 다르다(펜스).
   dist 뜻(약속): 안타 = 처음 땅에 닿은 곳(땅볼은 내야를 지난 곳) · 아웃 = 잡은 곳 · 홈런 = 떨어진 곳, 홈에서 수평 거리 */
const HIT = new Set(['1B', '2B', '3B']);
export function distRange(ev, type, pos, phi) {
  const F = fence(phi);
  if (ev === 'HR') return [F + 2, 160];
  if (type === 'ground') return HIT.has(ev) ? [5, F - 5] : [5, 48];   // 땅볼 안타는 외야까지 굴러감 · 땅볼 아웃은 내야수가 잡은 곳
  if (type === 'popup') return pos === 'C' ? [2, 35] : [3, 48];
  // 뜬공 · 직선타
  if (ev === '1B') return [20, F - 1];                                 // 내야 너머 ~ 담장 맞고
  if (HIT.has(ev)) return [25, F - 0.3];                               // 2루타 · 3루타 — 사이 · 담장 · 선상
  return OF.has(pos) ? [50, F - 1] : [3, 48];                          // 아웃(실책 포함) — 외야수 / 내야수가 잡은 곳
}
/* 안 맞는 까닭 한 줄 */
export function whyBad(ev, type, pos, dist) {
  const z = zoneOf(type, pos); if (!z) return '영역 모름';
  let lo = Infinity, hi = -Infinity; for (let a = z[0]; a <= z[1] + 1e-9; a += 0.5) { const r = distRange(ev, type, pos, a); lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]); }
  const air = type === 'fly' || type === 'line' || type === 'popup';
  if (ev === 'HR') return '홈런인데 펜스 앞에 떨어짐';
  if (dist > hi) return HIT.has(ev) && air ? '홈런 아닌 안타인데 펜스 너머' : air && !OF.has(pos) ? '내야수가 잡은 뜬공 · 직선타인데 외야 거리' : air ? '홈런 아닌 뜬공 아웃인데 펜스 너머' : '땅볼 아웃인데 외야 거리';
  return air && OF.has(pos) && !HIT.has(ev) ? '외야수가 잡은 아웃인데 너무 가까움' : '너무 가까움';
}
/* 그 영역 안에서 dist 가 맞는 φ 들(0.5도 간격) → { ok: 모두 맞음, some: 일부만, none: 하나도 없음, phis } */
export function feasible(ev, type, pos, dist) {
  const z = zoneOf(type, pos); if (!z || dist == null) return { state: 'unknown', phis: [] };
  const phis = [];
  for (let a = z[0]; a <= z[1] + 1e-9; a += 0.5) { const [lo, hi] = distRange(ev, type, pos, a); if (dist >= lo && dist <= hi) phis.push(a); }
  const n = Math.round((z[1] - z[0]) / 0.5) + 1;
  return { state: phis.length === 0 ? 'none' : phis.length === n ? 'ok' : 'some', phis, zone: z };
}

/* 병살 · 땅볼 아웃 수비 사슬(엔진 주루 규칙에 맞춘 그림 쪽 풀이) */
export const DP_CHAIN = { SS: ['SS', '2B', '1B'], '2B': ['2B', 'SS', '1B'], '3B': ['3B', '2B', '1B'], '1B': ['1B', 'SS', '1B'], P: ['P', 'SS', '1B'] };
export const GO_CHAIN = (pos) => (pos === '1B' ? ['1B'] : [pos, '1B']);

/* 꾸밈 난수 — 같은 (씨앗, 타석 번호, 쓰임) = 늘 같은 값. 구종 · 코스 · 카메라 · 관중 · 영역 안 방향(엔진 ang 가 없을 때) */
export function hash32(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }
export const rnd = (seed, n, salt) => hash32(`${seed}|${n}|${salt}`) / 4294967296;

/* 주자 풀이 — b0 · b1 · scored(이름)로 누가 어디서 어디로(아웃 포함) 갔는지. 엔진 주루 규칙상 루 사이 아웃은 병살 · 야수 선택 · 도루 실패뿐 */
export function runnerMoves(p) {
  const pos0 = new Map(); (p.b0 || []).forEach((nm, i) => { if (nm) pos0.set(nm, i + 1); });
  const pos1 = new Map(); (p.b1 || []).forEach((nm, i) => { if (nm) pos1.set(nm, i + 1); });
  const sc = new Set(p.scored || []), moves = [];
  const who = [...pos0.keys()]; if (p.bat && !pos0.has(p.bat)) who.push(p.bat);
  for (const nm of who) {
    const from = nm === p.bat ? 0 : pos0.get(nm);
    const to = sc.has(nm) ? 4 : pos1.has(nm) ? pos1.get(nm) : null;   // 4 = 홈, null = 아웃(또는 이닝 끝 · 끝내기로 멈춤)
    moves.push({ who: nm, from, to });
  }
  const outsMade = (p.o1 ?? 0) - (p.o0 ?? 0), gone = moves.filter((m) => m.to === null).length;
  return { moves, outsMade, gone, consistent: p.o1 >= 3 || p.walkoff ? gone >= outsMade : gone === outsMade };
}

/* 관중석(3D 무대 index.html 과 같은 식) — 앞줄 거리 RFs(a) · 줄 높이 rowY(a, k) · 줄 간격 RD — 홈런 공이 떨어지는 자리 */
const nA = (a) => ((((a + 180) % 360) + 360) % 360) - 180, lerp = (a, b, u) => a + (b - a) * u;
export const RD = 0.92, RH = 0.58, NR = 40;
export const RFs = (a) => { const A = Math.abs(nA(a)); if (A <= 45) return fence(a) + 0.4; if (A <= 70) return lerp(fence(45) + 0.4, 46, (A - 45) / 25); if (A <= 115) return lerp(46, 24, (A - 70) / 45); return lerp(24, 20.5, (A - 115) / 65); };
const H0 = (a) => { const A = Math.abs(nA(a)); return A <= 46 ? 3.7 : A >= 56 ? 1.3 : lerp(3.7, 1.3, (A - 46) / 10); };
export const rowY = (a, k) => H0(a) + k * RH;
