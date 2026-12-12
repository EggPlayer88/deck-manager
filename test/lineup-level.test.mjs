/* 라인업 수준(상위 %) · 스킬 등급 칩 시험 (src/deck-manager.jsx · 2026-12-10 A+ — 고객센터 2ebe7a1b · 459150d3)
   실행:  node test/lineup-level.test.mjs */
import fs from 'node:fs';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dm = read('src/deck-manager.jsx'), guide = read('src/help-guide.jsx');
/* 소스에서 함수 하나를 중괄호 짝으로 떼어 낸다 */
function cut(src, head) {
  const i = src.indexOf(head); if (i < 0) throw new Error('없음: ' + head);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}

console.log('[1. 구간 · 표기 — 색과 숫자가 어긋나지 않게]');
{
  const tiers = /var LV_TIERS = \[[^\n]*\];/.exec(dm)[0];
  const f = new Function(tiers + '\n' + cut(dm, 'function lvTier(pct)') + '\n' + cut(dm, 'function lvPctNum(pct)') + '\nreturn { lvTier: lvTier, lvPctNum: lvPctNum };')();
  const T = (p) => f.lvTier(p).cut, N = f.lvPctNum;
  ok('경계: 1 → 1% 구간 · 1.04 → 5% 구간', T(1) === 1 && T(1.04) === 5);
  ok('경계: 5 → 5% · 5.1 → 20% · 20 → 20% · 20.1 → 50% · 50.1 → 그 아래', T(5) === 5 && T(5.1) === 20 && T(20) === 20 && T(20.1) === 50 && T(50.1) === 100);
  ok('1 % 이상은 올림 — 1.04 → 2% (5% 구간 색과 맞음)', N(1.04) === '2%');
  ok('1 % 아래는 소수 한 자리 — 0.4 → 0.4% · 0.1 → 0.1% (별표 없음)', N(0.4) === '0.4%' && N(0.1) === '0.1%');
  ok('맨 아래는 99% 까지 — 99.4 · 100 → 99%', N(99.4) === '99%' && N(100) === '99%');
  ok('분포가 없으면 표시 안 함(null)', f.lvTier(null) === null && f.lvTier(undefined) === null);
}

console.log('[2. 칸 폭 — 좁은 화면에서 옆으로 안 밀림]');
{
  const cols = /var LINEUP_COLS = "([^"]+)"/.exec(dm)[1].split(/\s+(?=minmax)/);
  ok('라인업 칸 10개', cols.length === 10, cols);
  ok('이름 칸만 minmax(56px,1fr) · 나머지는 모두 minmax(0, …) (C안처럼 고정 폭이면 1100px 아래에서 표가 넘침)', cols.every((c, i) => i === 2 ? c === 'minmax(56px,1fr)' : /^minmax\(0,\d+px\)$/.test(c)), cols);
  const sp = /var LINEUP_COLS_SPLIT = "([^"]+)"/.exec(dm)[1].split(/\s+(?=minmax)/);
  ok('스킬분해 칸도 10개 · 훈련 · 특훈 폭이 보통 칸과 같음(켜고 끌 때 안 튐)', sp.length === 10 && sp[5] === cols[5] && sp[6] === cols[6], sp);
  ok('TOTAL 숫자는 점수 칸 폭에 맞춰 줄어듦(768px 등에서 끝자리 잘림 막기) · 옛 브라우저는 28px 그대로', (dm.match(/className="gs-fit-box"/g) || []).length === 2 && /@supports \(font-size:1cqi\)\{\.gs-fit-box\{container-type:inline-size;\}\.gs-fit\{font-size:clamp\(16px,35cqi,28px\)!important;\}\}/.test(dm));
}

console.log('[3. 스킬 칩 — 누르면 줄 편집(단추 아님) · 등급 · 풀이]');
{
  const sk = cut(dm, 'function SkBadge(p)'), mini = cut(dm, 'function MiniSk(p)');
  ok('PC · 내 선수 칩은 단추가 아님 → 누르면 예전처럼 줄 편집', !/<button/.test(sk) && !/stopPropagation/.test(sk));
  ok('폰 칩도 단추가 아님', !/<button/.test(mini) && !/stopPropagation/.test(mini));
  ok('칩 마우스 올림 풀이 = 이름 · 등급 · 경고', /title=\{tip\}/.test(sk) && /p\.warn/.test(sk) && /p\.note/.test(sk));
  ok('등급 띠(왼쪽 3px) · 한 글자 등급(국 · 메 · 마 · 루 · 아)은 없음(12-11 사용자)', /borderLeft: "3px solid "/.test(sk) && !/g\.short/.test(sk) && !/SK_GRADE_SHORT/.test(dm));
  ok('레벨 상자 색은 예전 그대로(10 분홍 · 9 보라 · 8 금 · 7 빨강 · 6 하늘 · 5 초록)', /var SK_LV_COLOR = \{10:"#FF4081",9:"#E040FB",8:"#FFD700",7:"#FF6B6B",6:"#4FC3F7",5:"#81C784"\};/.test(dm));
  ok('시안 고르기 스위치(window.__skux)는 남지 않음', !/__skux/.test(dm));
  ok('스킬 칸이 좁으면 칩을 압축(태블릿 세로에서 이름 자리)', /\.skcol\{container-type:inline-size;\}@container \(max-width:110px\)\{\.skc\{/.test(dm) && (dm.match(/className="skcol"/g) || []).length === 3);
  ok('폰 능력치 줄 — 한 줄 152px 로 좁힘 · 정보 칸이 더 좁으면 두 줄(320 ~ 340px 폰)', /\.luinfo\{container-type:inline-size;\}@container \(max-width:151px\)\{\.stbx-mini\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important;\}\}/.test(dm) && (dm.match(/className="luinfo"/g) || []).length === 2 && /columnGap:p\.mini\?4:10/.test(dm) && /width:p\.mini\?22:28/.test(dm));
}

console.log('[4. 색 · 설명]');
{
  const root = /:root\{[^}]*\}/.exec(dm)[0], light = /\.light\{[^}]*\}/.exec(dm)[0];
  const need = ['--lv1:', '--lv1-bg:', '--lv5:', '--lv20:', '--lv50:', '--lv-low:', '--chip-bg:', '--chip-bd:', '--chip-tx:', '--chip-sub:', '--gr0:', '--gr4:'];
  ok('다크 색 변수 모두', need.every((k) => root.includes(k)), need.filter((k) => !root.includes(k)));
  ok('라이트 색 변수 모두', need.every((k) => light.includes(k)), need.filter((k) => !light.includes(k)));
  ok('1 % 만 옅은 금 바탕', /background: top \? "var\(--lv1-bg\)"/.test(dm));
  ok('스킬점수 숫자는 중립색(라인업 안 상대 진하기 pctColor 는 없앰)', !/pctColor\(/.test(dm));
  ok('표 위 설명 — 전체 유저 순위가 아님', /전체 유저 순위나 선수 종합 순위가 아니에요/.test(dm));
  ok('설명서 — 라인업 수준 · 등급 색 항목(한 글자 약자 설명 없음)', /수준\(상위 %\) · 스킬 등급 색/.test(guide) && !/오른쪽 글자는 등급/.test(guide));
  ok('설명서 — 스킬 고르기 초성', /'ㅈㅁㅌㄱ'만 쳐도 정밀타격/.test(guide));
  ok('세트덱 탭 — 899px 이하에서 20 × 64px(오른쪽 여백 23px 안 · 라인업을 안 가림 · 12-12)', /className="sd-tab"/.test(dm) && /@media \(max-width:899px\)\{\.sd-tab\{width:20px!important;height:64px!important;/.test(dm));
  ok('창 바탕 불투명(--pop) — 선수 선택 · 도감에서 추가 · 직접 등록 · 시트 가져오기 창에 뒤 목록이 비치지 않게(12-11)', (dm.match(/background: "var\(--pop\)"/g) || []).length === 4 && /:root\{[^}]*--pop:#141923;/.test(dm) && /\.light\{[^}]*--pop:#ffffff;/.test(dm));
}

console.log('\n통과 ' + pass + ' · 실패 ' + fail);
process.exit(fail ? 1 : 0);
