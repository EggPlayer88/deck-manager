/* 선수 연구소 '연도덱' 기억 시험 (src/player-lab-year.js) — 포지션을 바꿔도 타자 · 투수 연도를 따로 유지 (2026-12-11 고객센터 2c4ae7b0)
   실행:  node test/player-lab-year.test.mjs */
import fs from 'node:fs';
import { plabYearKey, plabYearPick, plabPosChange } from '../src/player-lab-year.js';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

/* 화면과 같은 길 — 상태에 바꿀 값을 덮어쓴다(player-lab.jsx 의 set) */
const PIT = ['선발', '중계', '마무리'];
const isBat = (pos) => PIT.indexOf(pos) < 0;
const YEARS = {   /* 포지션마다 연도 목록(가짜) — 포수엔 2015 없음, 마무리엔 2021 없음 */
  SS: ['2024', '2021', '2015'], '2B': ['2024', '2021', '2015'], C: ['2024', '2021'], ALL: ['2024', '2021', '2015'],
  '선발': ['2024', '2021', '2015'], '중계': ['2024', '2021'], '마무리': ['2024', '2015'] };
const set = (st, o) => Object.assign({}, st, o);
const pos = (st, v) => set(st, plabPosChange(st, v, isBat(v), YEARS[v]));
const year = (st, y) => set(st, plabYearPick(isBat(st.pos), y));
const START = { pos: 'SS', top: 10, team: '', year: '', yearBat: '', yearPit: '', ct: '', mine: false, noFa: false };

console.log('[1. 기억 칸]');
ok('타자 = yearBat · 투수 = yearPit', plabYearKey(true) === 'yearBat' && plabYearKey(false) === 'yearPit');
{
  const o = plabYearPick(true, '2021');
  ok('타자 연도를 고르면 year · yearBat 둘 다', o.year === '2021' && o.yearBat === '2021' && !('yearPit' in o), o);
  const p = plabYearPick(false, '');
  ok("투수에서 '연도덱 없음'을 고르면 yearPit 도 빈다", p.year === '' && p.yearPit === '' && !('yearBat' in p), p);
  ok('연도가 숫자여도 글자로', plabYearPick(true, 2021).year === '2021');
}

console.log('\n[2. 같은 쪽 포지션끼리 — 연도 그대로]');
{
  let st = year(START, '2021');                 /* 유격 2021 */
  st = pos(st, '2B');
  ok('유격 → 2루: 2021 그대로', st.pos === '2B' && st.year === '2021', st);
  st = pos(st, 'ALL');
  ok('2루 → 타자 전체: 2021 그대로', st.year === '2021', st);
  st = pos(st, '선발'); st = year(st, '2024');  /* 선발 2024 */
  st = pos(st, '중계');
  ok('선발 → 중계: 2024 그대로', st.year === '2024' && st.yearPit === '2024', st);
  ok('top · team · 종류 같은 다른 필터는 안 건드림', st.top === 10 && st.team === '' && st.ct === '' && st.mine === false && st.noFa === false, st);
}

console.log('\n[3. 타자 ↔ 투수 — 각자 기억한 연도로]');
{
  let st = year(START, '2015');                 /* 유격 2015 */
  st = pos(st, '선발');
  ok('처음 투수로 가면 투수 연도는 아직 없음', st.year === '' && st.yearBat === '2015', st);
  st = year(st, '2024');                        /* 선발 2024 */
  st = pos(st, 'SS');
  ok('다시 타자: 2015', st.year === '2015' && st.yearPit === '2024', st);
  st = pos(st, '선발');
  ok('다시 투수: 2024', st.year === '2024', st);
}

console.log('\n[4. 그 포지션에 그 해 카드가 없을 때만 비움 — 기억은 남김]');
{
  let st = year(START, '2015');                 /* 유격 2015 */
  st = pos(st, 'C');
  ok('포수엔 2015 가 없어 연도덱 없음', st.year === '' && st.yearBat === '2015', st);
  st = pos(st, 'SS');
  ok('2015 가 있는 포지션으로 가면 다시 2015', st.year === '2015', st);
  st = pos(st, 'C'); st = year(st, '2024');     /* 포수에서 직접 2024 를 고르면 기억도 2024 */
  st = pos(st, 'SS');
  ok('포수에서 직접 고른 2024 가 새 기억', st.year === '2024' && st.yearBat === '2024', st);
  st = pos(st, '선발'); st = year(st, '2021');  /* 선발 2021 */
  st = pos(st, '마무리');
  ok('마무리엔 2021 이 없어 비움 · 투수 기억은 2021', st.year === '' && st.yearPit === '2021', st);
  st = pos(st, '중계');
  ok('중계엔 2021 이 있어 다시 2021', st.year === '2021', st);
  st = year(st, '');
  st = pos(st, '선발');
  ok("'연도덱 없음'을 직접 고르면 투수 쪽은 계속 없음", st.year === '' && st.yearPit === '', st);
  ok('그동안 타자 기억은 그대로', st.yearBat === '2024', st);
}

console.log('\n[5. 이상한 값]');
ok('상태가 없어도 됨', plabPosChange(null, 'SS', true, ['2024']).year === '');
ok('목록이 없으면 비움', plabPosChange({ yearBat: '2024' }, 'SS', true, null).year === '');
ok('목록 값이 숫자여도 맞춤', plabPosChange({ yearBat: '2024' }, 'SS', true, [2024]).year === '2024');

console.log('\n[6. 화면 코드가 이 길을 쓴다]');
{
  const lab = read('src/player-lab.jsx');
  ok('포지션을 바꿀 때 연도를 그냥 비우지 않는다', !/pos:\s*[^,}]+,\s*year:\s*""/.test(lab));
  ok('폰 고르기 칸 · PC 단추 둘 다 pickPos', /aria-label="포지션"[^>]*onChange=\{function \(e\) \{ pickPos\(e\.target\.value\); \}\}/.test(lab) && /<Seg label="포지션"[^>]*onChange=\{pickPos\}/.test(lab));
  ok('pickPos 는 새 포지션 연도 목록으로 plabPosChange', /var pickPos = function \(v\) \{ set\(plabPosChange\(st, v, isBatPos\(v\), yearsOf\(tools\.dex\(\), v\)\)\); \};/.test(lab));
  ok('연도 고르기는 plabYearPick', /aria-label="연도덱"[^>]*onChange=\{function \(e\) \{ set\(plabYearPick\(isBat, e\.target\.value\)\); \}\}/.test(lab));
  ok("연도 칸 테두리 색을 늘 줌 — '없음'으로 돌아갈 때 border 묶음이 지워져 회색 기본 테두리가 되던 것(React 'Removing borderColor')",
    /\{ borderColor: year \? "var\(--acc\)" : "var\(--bd\)", color: year \? "var\(--acc\)" : "var\(--t1\)" \}/.test(lab) && !/year \? \{ borderColor/.test(lab));
  ok('KEEP 에 yearBat · yearPit', /var KEEP = \{[^}]*yearBat: ""[^}]*yearPit: ""/.test(lab));
  ok('연도 목록과 포지션 바꿀 때 목록이 같은 함수(yearsOf)', /var years = React\.useMemo\(function \(\) \{ return yearsOf\(tools\.dex\(\), pos\); \}, \[dv, pos\]\);/.test(lab));
}

console.log('\n통과', pass, '· 실패', fail);
process.exit(fail ? 1 : 0);
