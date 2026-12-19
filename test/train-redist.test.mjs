/* 훈련 재분배 — 남은 묶음을 풀지 않고 통째로 섞어 나눠 준다 (2026-12-20 고객센터 e0229d6a) */
import fs from 'node:fs';
import { trainRedist, buildDist, getPercentile, distValueAt, PREBUILT_DIST, PEAK_TRAIN, TRAIN_POINTS, getW, getPW, shareTrainPct } from './calc-extract.mjs';
import { PLAB_SETS } from '../src/player-lab-sets.js';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('  ✗', n, x === undefined ? '' : x); } };
const BAT = ['파워', '정확', '선구', '인내', '주루', '수비'], PIT = ['구속', '변화', '구위', '제구', '지구력', '수비'];

/* ① 한 번 나누기 — 총합 그대로 · 고정 칸은 늘 가장 낮다(같은 값은 괜찮음) · 점수 칸에 고르게 */
for (const [nm, list, fix, T] of [['임팩트 타자', BAT, ['수비'], 54], ['시그 타자', BAT, ['주루', '수비'], 75], ['시그 투수', PIT, ['구속', '수비'], 75], ['올스타 투수', PIT, ['수비'], 90]]) {
  let sumBad = 0, low = 0, miss = 0; const N = 40000, m = {}; list.forEach((s) => { m[s] = 0; });
  for (let i = 0; i < N; i++) { const d = trainRedist(T, list, fix); if (Object.keys(d).length !== 6 || list.some((s) => !Number.isInteger(d[s]))) miss++; if (list.reduce((a, s) => a + d[s], 0) !== T) sumBad++;
    const f = Math.max(...fix.map((s) => d[s])); if (list.some((s) => !fix.includes(s) && d[s] < f)) low++; list.forEach((s) => { m[s] += d[s] / N; }); }
  const free = list.filter((s) => !fix.includes(s)).map((s) => m[s]);
  ok(nm + ' 여섯 칸 정수', miss === 0, miss); ok(nm + ' 총합 ' + T, sumBad === 0, sumBad); ok(nm + ' 고정 칸보다 낮은 칸 없음', low === 0, low); ok(nm + ' 남은 칸은 평균이 같음', Math.max(...free) - Math.min(...free) < 0.15, free);
}
/* ② 손님이 계산한 값 — 타자 임팩트 28.65점 이상 1.831% (예전 방식은 2.9%) */
ok('임팩트 타자 28.65점 = 상위 1.8 ~ 1.9%', Math.abs(getPercentile(PREBUILT_DIST['train_bat_임팩트'], 28.65) - 1.85) <= 0.1, getPercentile(PREBUILT_DIST['train_bat_임팩트'], 28.65));
ok('전력공유 · 라인업 상위 %도 같은 표', shareTrainPct({ role: '타자', cardType: '임팩트', trainP: 14, trainA: 12, trainE: 9, trainN: 6 }) === getPercentile(PREBUILT_DIST['train_bat_임팩트'], 28.7));
/* ③ 구워 둔 분포(정확 계산) = 앱 모델로 추첨한 분포 */
{ const D = buildDist({}, 60000), far = []; for (const k of Object.keys(PREBUILT_DIST).filter((x) => x.startsWith('train_'))) for (const top of [1, 5, 20, 50, 80]) { const a = D[k], g = a[Math.floor((100 - top) / 100 * (a.length - 1))] - distValueAt(PREBUILT_DIST[k], top); if (Math.abs(g) > 0.25) far.push(k + ' ' + top + '% ' + g.toFixed(2)); }
  ok('분포 18개 × 5자리가 추첨과 0.25점 안', far.length === 0, far); ok('분포는 1000칸 · 오름차순', Object.entries(PREBUILT_DIST).filter(([k]) => k.startsWith('train_')).every(([, a]) => a.length === 1000 && a.every((v, i) => !i || v >= a[i - 1]))); }
/* ④ 고점 배분 = 새 분포의 상위 0.1% 자리 */
{ const w = getW(), W = { bat: [w.p, w.a, w.e, w.n || 0], pit: ['c', 's', 'ctl'].map((k) => getPW('선발')[k]), rp: ['c', 's', 'ctl'].map((k) => getPW('중계')[k]) }, bad = [];
  for (const [k, v] of Object.entries(PEAK_TRAIN)) { const r = k.split('_')[0], sc = Math.round(v.reduce((s, x, i) => s + x * W[r][i], 0) * 100) / 100, g = Math.abs(sc - PREBUILT_DIST['train_' + k][999]); if (g > 0.06) bad.push(k + ' ' + g.toFixed(2)); }
  ok('고점 배분 18개가 0.1% 점수와 0.06점 안', bad.length === 0, bad); ok('연구소 배분 18개', Object.keys(PLAB_SETS.train).length === 18); }
/* ⑤ in100 자료에 적힌 상위 % · 색 구간도 새 분포 */
{ const dir = new URL('../public/in100/', import.meta.url), q = (a) => { const v = a.slice().sort((x, y) => x - y); return [0.1, 0.25, 0.5, 0.75].map((f) => v[Math.min(v.length - 1, Math.floor(v.length * f))]); }; const all = Object.keys(PREBUILT_DIST).filter((k) => k.startsWith('train_'));
  for (const f of fs.readdirSync(dir).filter((x) => /^s\d+\.json$/.test(x))) { const S = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')); let odd = 0, n = 0, col = 0; const pool = [];
    for (const d of S.decks) for (const [sl, e] of Object.entries(d.det || {})) { if (!e.ts || e.ts[1] == null) continue; n++; if (!sl.startsWith('BN')) pool.push(e.ts[1]);
      const keys = all.filter((k) => /^(SP|RP|CP)/.test(sl) ? !k.startsWith('train_bat') : sl.startsWith('BN') || k.startsWith('train_bat')); if (!keys.some((k) => getPercentile(PREBUILT_DIST[k], e.ts[0]) === e.ts[1])) odd++; }
    const c = q(pool); for (const d of S.decks) for (const e of Object.values(d.det || {})) if (e.qt) { const v = e.ts && e.ts[1], i = v == null ? -1 : c.findIndex((t) => v <= t); if (e.qt[1] !== (v == null ? -1 : i < 0 ? 4 : i)) col++; }
    ok(f + ' 훈재분 상위 % ' + n + '칸이 새 분포의 값', odd === 0 && n > 2000, odd); ok(f + ' 색 구간', col === 0 && JSON.stringify(c) === JSON.stringify(S.tierCut.ts), col); } }
/* ⑥ 사이트 코드 = 시험 사본 */
{ const a = fs.readFileSync(new URL('../src/deck-manager.jsx', import.meta.url), 'utf8'), b = fs.readFileSync(new URL('./calc-extract.mjs', import.meta.url), 'utf8'); const cut = (s, h, e) => { const i = s.indexOf(h); return i < 0 ? h + ' 없음' : s.slice(i, s.indexOf(e, i)); };
  for (const [h, e] of [['function trainRedist(', '\r\n}'], ['var PREBUILT_DIST = ', '};'], ['var PEAK_TRAIN = ', '};'], ['var TRAIN_POINTS = ', '};'], ['function buildDist(', '\r\n}']]) ok('같은 코드 — ' + h, cut(a, h, e) === cut(b, h, e) && a.includes(h));
  ok('훈재분 계산기도 trainRedist 를 쓴다', /scores\.push\(statScore\(trainRedist\(totalPts, stats, fixStats\)\)\)/.test(a)); ok('예전 방식(1씩 다시 흩뿌리기)은 남아 있지 않다', !/newDist\[free/.test(a) && !/newDist\[free/.test(b)); }
console.log('훈련 재분배 시험', pass, '통과 ·', fail, '실패'); if (fail) process.exit(1);
