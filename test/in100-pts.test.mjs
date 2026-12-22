/* 데이터센터 in100 '내 덱 비교' · 스킬점수표 '내 라인업' — 포지션 특훈 스킬 보너스(+1)를 라인업처럼 넣는지 (2026-12-17 고객센터 03ac16fc)
   예전엔 effSkillLv 에 빈 목록([])을 넘겨 내 카드만 보너스가 빠졌다 → 그 자리 sdState["pts_" + 자리](slotPts)를 넘긴다.
   실행:  node test/in100-pts.test.mjs */
import fs from 'node:fs';
import * as C from './calc-extract.mjs';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dm = read('src/deck-manager.jsx');
const r2 = (x) => Math.round(x * 100) / 100;

console.log('[1. 화면 코드]');
const m = /function slotPts\(sd, slot\)\{ (return [^\n]*) \}/.exec(dm);
ok('slotPts 도우미가 있다', !!m);
const slotPts = m ? new Function('sd', 'slot', m[1]) : () => [];
ok('slotPts = 라인업 calcSDBonus 의 ptSkillList 와 같은 식', /var ptSkillList = \(sdState\["pts_" \+ slot\] \|\| \[\]\)\.filter\(function\(x\)\{ return !!x; \}\);/.test(dm) && /\(\(sd && sd\["pts_" \+ slot\]\) \|\| \[\]\)\.filter\(function\(x\)\{ return !!x; \}\)/.test(dm));
{
  const i1 = dm.indexOf('var skMine = React.useMemo'), i2 = dm.indexOf('var in100My = React.useMemo');
  const sk = dm.slice(i1, dm.indexOf('}, [dcTab, hasSkp, players, lineupMap', i1) + 60);
  const my = dm.slice(i2, dm.indexOf('return { slots: slots, own: own, cards: cards };', i2) + 120);
  ok('스킬점수표 내 라인업: 그 자리 pts 로 유효 레벨', /pts = slotPts\(sdState, sl\)/.test(sk) && /effSkillLv\(q\[0\], q\[1\], mn, lt, i \+ 1, cat, pts, awkLv\(x, i \+ 1\), x\)/.test(sk));
  ok('스킬점수표 내 라인업: sdState 가 바뀌면 다시 셈', /\}, \[dcTab, hasSkp, players, lineupMap, sdState\]\);/.test(sk));
  ok('in100 내 덱 비교: 그 자리 pts 로 유효 레벨 · 타자는 전업 지명타자 자리 줄', /pts = slotPts\(sdState, sl\)/.test(my) && /getSkillScore\(cat === "타자" \? dhSkillName\(q\[0\], x, sl\) : q\[0\], effSkillLv\(q\[0\], q\[1\], mn, lt, i \+ 1, cat, pts, awkLv\(x, i \+ 1\), x\), cat\)/.test(my));
  ok('in100 내 덱 비교: sdState 가 바뀌면 다시 셈', /\}, \[players, lineupMap, sdState\]\);/.test(my));
  ok('두 곳에 빈 목록([])을 넘기는 옛 줄이 없다', !/cat, \[\], awkLv\(x, i \+ 1\)/.test(dm));
}
ok('slotPts — 빈 칸 · null 은 빼고 자리마다 따로', JSON.stringify(slotPts({ pts_SS: ['정밀타격', '', null, '황금세대'] }, 'SS')) === '["정밀타격","황금세대"]'
  && slotPts({ pts_SS: ['a'] }, '2B').length === 0 && slotPts(null, 'SS').length === 0);

console.log('\n[2. 라인업 점수와 같은 값 — 하네스 calcBat · calcPit]');
const T = C.SKILLS_V11, keys = (cat) => Object.keys(T[cat]).filter((k) => !/,/.test(k));
/* 화면(in100My)과 같은 식 — 자리로 보직을 정하고, 타자는 dhSkillName */
const mine = (x, sl, sd) => {
  const cat = /^SP/.test(sl) ? '선발' : /^RP/.test(sl) ? '중계' : sl === 'CP' ? '마무리' : '타자';
  const mn = C.isLvManual(x), lt = C.cardLvType(x), pts = slotPts(sd, sl);
  let ss = 0;
  [[x.skill1, x.s1Lv], [x.skill2, x.s2Lv], [x.skill3, x.s3Lv]].forEach((q, i) => { if (q[0]) ss += C.getSkillScore(cat === '타자' ? C.dhSkillName(q[0], x, sl) : q[0], C.effSkillLv(q[0], q[1], mn, lt, i + 1, cat, pts, C.awkLv(x, i + 1), x), cat); });
  return ss;
};
const old = (x, sl) => mine(x, sl, {});     /* 예전 — 포특 목록 없이 */
const lineup = (x, sl, sd) => {
  const isBat = x.role === '타자';
  const sdB = isBat ? { p: 0, a: 0, e: 0, n: 0, ptSkills: slotPts(sd, sl), _slot: sl } : { c: 0, s: 0, ptSkills: slotPts(sd, sl) };
  return (isBat ? C.calcBat(x, x, sdB) : C.calcPit(x, x, sdB)).skillScore;
};
const B = keys('타자'), SP = keys('선발'), RP = keys('중계'), CP = keys('마무리');
const dhKey = Object.keys(T['타자']).find((k) => /^전업\s?지명타자/.test(k));
const cases = [
  ['SS 직접 레벨 · 포특 1개', { id: 'a', role: '타자', subPosition: 'SS', cardType: '시그니처', skill1: B[0], skill2: B[1], skill3: B[2], sLvManual: true, s1Lv: 6, s2Lv: 6, s3Lv: 8 }, 'SS', { pts_SS: [B[0], '', null] }],
  ['2B 자동 레벨 · 같은 스킬 포특 2개', { id: 'b', role: '타자', subPosition: '2B', cardType: '임팩트', sLvManual: false, skill1: B[3], skill2: B[4], skill3: B[5] }, '2B', { pts_2B: [B[3], B[3]] }],
  ['3B 포특이 카드 스킬과 다름(변화 없어야)', { id: 'c', role: '타자', subPosition: '3B', cardType: '골든글러브', skill1: B[0], skill2: B[1], skill3: B[2], sLvManual: true, s1Lv: 8, s2Lv: 8, s3Lv: 8 }, '3B', { pts_3B: [B[6]] }],
  ['DH 전업 지명타자 · 포특', { id: 'd', role: '타자', subPosition: 'DH', cardType: '임팩트', skill1: dhKey || B[0], skill2: B[1], skill3: B[2], sLvManual: true, s1Lv: 6, s2Lv: 7, s3Lv: 7 }, 'DH', { pts_DH: [dhKey || B[0]] }],
  ['SP 선발 · 포특 2개', { id: 'e', role: '투수', position: '선발', subPosition: 'SP1', cardType: '시그니처', skill1: SP[0], skill2: SP[1], skill3: SP[2], sLvManual: true, s1Lv: 6, s2Lv: 5, s3Lv: 5 }, 'SP1', { pts_SP1: [SP[1], SP[2]] }],
  ['RP 중계 자동 레벨 · 포특', { id: 'f', role: '투수', position: '중계', subPosition: 'RP1', cardType: '국가대표', sLvManual: false, skill1: RP[0], skill2: RP[1], skill3: RP[2] }, 'RP1', { pts_RP1: [RP[0]] }],
  ['CP 마무리 · 포특', { id: 'g', role: '투수', position: '마무리', subPosition: 'CP', cardType: '시그니처', skill1: CP[0], skill2: CP[1], skill3: CP[2], sLvManual: true, s1Lv: 7, s2Lv: 7, s3Lv: 5 }, 'CP', { pts_CP: [CP[2]] }],
  ['골글 12각성 각성+2 칸 · 포특', { id: 'h', role: '타자', subPosition: 'CF', cardType: '골든글러브', enhance: '12각성', awkSlot: 2, skill1: B[0], skill2: B[1], skill3: B[2], sLvManual: true, s1Lv: 6, s2Lv: 6, s3Lv: 6 }, 'CF', { pts_CF: [B[1]] }],
];
ok('전업 지명타자 줄이 스킬표에 있다', !!dhKey, dhKey);
{ /* 포특이 이미 든 게임 화면 레벨을 넣은 선수 — 두 번 안 더한다 (2026-12-22 사용자) */
  const x = { id: 'z', role: '타자', subPosition: 'SS', cardType: '시그니처', skill1: B[0], skill2: B[1], skill3: B[2], sLvManual: true, s1Lv: 7, s2Lv: 5, s3Lv: 5 }, sd = { pts_SS: [B[0]] };
  const same = Object.assign({}, x, { s1Lv: 6 });
  ok('게임 화면 레벨(7) = 기본 레벨(6) + 포특 — 라인업 · 내 덱 비교 모두 같은 점수', r2(lineup(x, 'SS', sd)) === r2(lineup(same, 'SS', sd)) && r2(mine(x, 'SS', sd)) === r2(lineup(x, 'SS', sd)));
}
for (const [label, x, sl, sd] of cases) {
  const a = r2(mine(x, sl, sd)), b = r2(lineup(x, sl, sd)), o = r2(old(x, sl));
  ok(label + ' — 내 카드 = 라인업(' + a + ')', a === b, { mine: a, lineup: b });
  const hit = slotPts(sd, sl).some((p) => [x.skill1, x.skill2, x.skill3].some((s) => String(s).replace(/\s+/g, '') === String(p).replace(/\s+/g, '')));
  ok(label + (hit ? ' — 예전 값(' + o + ')보다 커짐(고친 문제)' : ' — 예전 값과 같음'), hit ? a > o : a === o, { now: a, old: o });
}

console.log('\n통과', pass, '· 실패', fail);
process.exit(fail ? 1 : 0);
