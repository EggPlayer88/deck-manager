/* 스킬 계산기 '📥 내 선수' 불러오기 · 지금 ↔ 새 비교 시험 (2026-12-17 고객센터 563473f4 · 12-18 사용자 B안)
   실행:  node test/skill-calc-compare.test.mjs */
import fs from 'node:fs';
import * as C from './calc-extract.mjs';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dm = read('src/deck-manager.jsx'), guide = read('src/help-guide.jsx');
const a = dm.indexOf('function SkillCalculator(p) {'), b = dm.indexOf('/* ─── 훈재분 계산기 ─── */', a);
const sc = dm.slice(a, b);

console.log('[1. 불러오기]');
ok('데이터센터가 계산기에 내 선수 · 라인업을 넘김', /<SkillCalculator mobile=\{mob\} skills=\{skills\} players=\{players\} lineupMap=\{lineupMap\} \/>/.test(dm));
ok('라인업 선수 먼저(자리 차례) · 스킬 있는 선수만 · 계산기 카드 종류만', /SLOT_SEQ\.indexOf\(a\.slot\)/.test(sc) && /\(x\.skill1 \|\| x\.skill2 \|\| x\.skill3\)/.test(sc) && /CARD_TYPES_SC\.indexOf\(r\.ct\) >= 0/.test(sc));
ok('카드 종류 = cardLvType(2025 올스타 → 올스타25)', /ct: cardLvType\(m\)/.test(sc));
ok('포지션 = 라인업 자리(SP 선발 · RP 중계 · CP 마무리), 없으면 역할', /var ps = isBat \? "타자" : \/\^SP\/\.test\(sl\) \? "선발" : \/\^RP\/\.test\(sl\) \? "중계" : sl === "CP" \? "마무리"/.test(sc));
ok('포수 = 포수 자리(라인업 밖이면 카드 포지션) · 지명 = 지명타자 카드', /isCatcher: isBat && \(sl \? sl === "C" : x\.subPosition === "C"\)/.test(sc) && /isDH: isBat && x\.subPosition === "DH"/.test(sc));
ok('레벨 = 카드 레벨(포특 보너스 빼고 · 각성+2 넣고)', /effSkillLv\(nm, x\["s" \+ k \+ "Lv"\], mn, ct, k, ps, \[\], awkLv\(x, k\)\)/.test(sc));
ok('불러온 값이 지금(base) · 같은 길(evalSk)로 셈', /var r = evalSk\(c, list\);/.test(sc) && /setBase\(r\.none \? null : \{/.test(sc));

console.log('\n[2. 견주기 — B안]');
ok('계산 단추도 같은 길(evalSk)', /var r = evalSk\(curCond, sks\);/.test(sc));
ok('같은 조건(분포 열쇠)일 때만 견줌', /var cmpOn = !!\(base && result && !result\.isBase && result\.key === base\.r\.key\);/.test(sc));
ok("조건이 다르면 '견주지 않아요' 안내", /condOff && <div/.test(sc));
ok("결과 '📌 지금 | 🎲 새' 두 칸 + 가운데 차이", /\{cmpOn && \(<div style=\{\{display:"grid"/.test(sc) && sc.includes('"📌 지금"') && sc.includes('"🎲 새"') && /sameAsBase\?"같음":sgn\(dScore\)/.test(sc));
ok("'↺ 지금 스킬' 되돌리기 단추", /\{base && \(<button type="button" onClick=\{restoreBase\}/.test(sc) && sc.includes('"↺ 지금 스킬"'));
ok('그래프에 지금 · 새 두 표시', /var isBase = cmpOn && inBin\(base\.r\.myScore\);/.test(sc) && sc.includes('"▲ 지금"') && sc.includes('"▲ 새"'));
ok('점수 기준 한 줄(포특 보너스 전)', sc.includes('카드 레벨 기준 · 포특 보너스 전(라인업 점수와 다를 수 있음)'));
ok('시안용 A안 · 주소 스위치는 없음', !/CMPV|skcmp|baseBand/.test(dm));
ok("불러오지 않으면 예전 결과 그대로('내 스킬 점수' · '▲ 내 점수')", /\{!cmpOn && \(<div style=\{\{textAlign:"center",marginBottom:16\}\}>/.test(sc) && sc.includes('"내 스킬 점수: "') && sc.includes('"▲ 내 점수"'));

console.log('\n[3. 레벨 — 하네스 effSkillLv]');
{
  const T = C.SKILLS_V11['타자'], B = Object.keys(T).filter((k) => !/,/.test(k));
  const x = { role: '타자', cardType: '시그니처', skill1: B[3], skill2: B[0], sLvManual: true, s1Lv: 7, s2Lv: 6 };
  ok('직접 넣은 레벨 그대로(포특 목록 없이)', C.effSkillLv(x.skill1, x.s1Lv, C.isLvManual(x), C.cardLvType(x), 1, '타자', [], C.awkLv(x, 1)) === 7);
  const g = { role: '타자', cardType: '골든글러브', enhance: '12각성', awkSlot: 1, skill1: B[3], sLvManual: true, s1Lv: 6 };
  ok('골글 12각성 각성 칸은 +2', C.effSkillLv(g.skill1, g.s1Lv, true, C.cardLvType(g), 1, '타자', [], C.awkLv(g, 1)) === 8);
  ok('2025 올스타는 올스타25', C.cardLvType({ cardType: '올스타', year: 2025 }) === '올스타25' || C.cardLvType({ cardType: '올스타', year: '2025' }) === '올스타25');
}

console.log('\n[4. 설명서]');
ok('설명서 스킬 계산기에 📥 내 선수 · 점수 기준', guide.includes("📥 내 선수: 내 선수를 고르면") && guide.includes('포지션 특훈 보너스가 빠져 있어, 라인업 화면의 스킬 점수와 다를 수 있어요'));

console.log('\n통과', pass, '· 실패', fail);
process.exit(fail ? 1 : 0);
