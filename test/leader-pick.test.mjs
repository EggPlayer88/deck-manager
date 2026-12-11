/* 라커룸 주장 · 투수 주장 고르기 목록 시험 (src/leader-pick.jsx · deck-manager.jsx 라커룸) — 후보마다 '영향 +x' 오른쪽 정렬
   (2026-12-11 고객센터 2c4ae7b0 ② · 사용자 시안 2 확정)
   실행:  node test/leader-pick.test.mjs */
import fs from 'node:fs';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const lp = read('src/leader-pick.jsx'), dm = read('src/deck-manager.jsx'), guide = read('src/help-guide.jsx');

console.log('[1. 숫자 모양]');
{
  const m = /var fmt = (function \(v\) \{[^\n]*\});/.exec(lp);
  ok('fmt 함수가 있다', !!m);
  const fmt = m ? new Function('return ' + m[1])() : () => '';
  ok('0.05 미만은 0', fmt(0) === '0' && fmt(0.049) === '0' && fmt(-0.04) === '0');
  ok('양수는 + 와 소수 한 자리', fmt(17) === '+17.0' && fmt(0.06) === '+0.1' && fmt(23.14) === '+23.1');
  ok('음수는 − (빼기 기호)', fmt(-1.25) === '−1.3' || fmt(-1.25) === '−1.2');
}

console.log('\n[2. 목록 부품]');
ok('단추 = aria-haspopup listbox · aria-expanded', /aria-haspopup="listbox" aria-expanded=\{open\}/.test(lp));
ok("단추 이름 '주장 고르기 — 선수'", /aria-label=\{p\.label \+ " 고르기 — " \+/.test(lp));
ok('목록 = role listbox · 줄 = role option + aria-selected', /role="listbox"/.test(lp) && (lp.match(/role="option" aria-selected=/g) || []).length === 3);
ok('Esc · 바깥 누르면 닫힘(열 때만 듣고 닫으면 뗌)', /e\.key === "Escape"/.test(lp) && /addEventListener\("mousedown", off\)/.test(lp) && /removeEventListener\("mousedown", off\)/.test(lp) && /removeEventListener\("keydown", esc\)/.test(lp));
ok('↑↓ · Home · End 로 줄 이동 · Tab 이면 닫힘', /"ArrowDown"/.test(lp) && /"ArrowUp"/.test(lp) && /"Home"/.test(lp) && /"End"/.test(lp) && /e\.key === "Tab"\) \{ setOpen\(false\)/.test(lp));
ok('영향 칸은 오른쪽 같은 폭(58px · 오른쪽 정렬)', /width: 58, flexShrink: 0, textAlign: "right"/.test(lp));
ok('showInf 가 아니면 영향 칸을 아예 안 그림', /if \(!show\) return null;/.test(lp));
ok('타팀(bad) 줄은 고를 수 없음', /p\.bad && \(<button[^>]*disabled/.test(lp));
ok('같은 선수를 다시 고르면 바꾸지 않음', /if \(id !== p\.value\) p\.onChange\(id\)/.test(lp));
ok('목록 머리줄 풀이(⭐ = TOTAL 최고 · 영향 = 같은 쪽 선수 오름 몫)', lp.includes('⭐ = TOTAL 최고 · 영향 = 같은 쪽 선수 오름 몫'));

console.log('\n[3. 라커룸이 이 목록을 씀]');
ok('LeaderPick 를 불러옴', /import LeaderPick from "\.\/leader-pick\.jsx";/.test(dm));
ok('주장 · 투수 주장 두 곳', /<LeaderPick label="주장" /.test(dm) && /<LeaderPick label="투수 주장" /.test(dm));
ok('예전 고르기 칸(select value={batCapId} · {pitCapId})은 없음', !/<select value=\{batCapId\}/.test(dm) && !/<select value=\{pitCapId\}/.test(dm));
ok('두 곳 모두 showInf = infOn · rows = pickRows', /showInf=\{infOn\("bat"\)\}/.test(dm) && /showInf=\{infOn\("pit"\)\}/.test(dm) && /rows=\{pickRows\("bat", capCands,/.test(dm) && /rows=\{pickRows\("pit", pitCands,/.test(dm));
ok('타팀 리더는 bad 로 넘김(경고 줄 그대로)', /bad=\{batCap && !capOwn\(batCap\)/.test(dm) && /bad=\{pitCap && !capOwn\(pitCap\)/.test(dm) && /타팀 카드라 주장을 맡을 수 없어요/.test(dm));
ok("다른 리더를 맡은 선수는 숫자 대신 '투수 주장' / '주장'", /tag: on && !has && pl\.id === other \? \(side === "bat" \? "투수 주장" : "주장"\) : ""/.test(dm));

console.log('\n[4. 영향 계산 — capRec]');
ok('후보마다 그 후보를 리더로 둔 TOTAL 과 그 리더 영향력만 뺀 TOTAL', /if \(lv >= 5\) \{ var y = \{ _noLead: \{\} \}; y\[key\] = pl\.id; y\._noLead\[pl\.id\] = 1; need\(side \+ "n" \+ pl\.id, y\); \}/.test(dm));
ok('inf = t − 영향력 뺀 t', /if \(lv >= 5\) inf\[pl\.id\] = t - T\[side \+ "n" \+ pl\.id\];/.test(dm));
ok('레벨은 주장 = capLv · 투수 주장 = capPitLv', /var lvBat = leaderLv\(sdState\.capLv\), lvPit = leaderLv\(sdState\.capPitLv\);/.test(dm));
ok('다른 리더는 후보에서 뺌(추천과 같음)', /plan\("b", "capBatId", capCands, sdState\.capPitId, lvBat\)/.test(dm) && /plan\("p", "capPitId", pitCands, sdState\.capBatId, lvPit\)/.test(dm));
ok('0.35초 미룬 뒤 12ms 씩 나눠 셈 · 값이 바뀌면 멈춤', /Date\.now\(\) - t0 < 12/.test(dm) && /timer = setTimeout\(step, 0\)/.test(dm) && /return function \(\) \{ alive = false; clearTimeout\(timer\); \};/.test(dm) && /\}, 350\);\r?\n    return function \(\) \{ alive = false/.test(dm));
ok('레벨 칸 옆 영향력 +x점은 그대로(infBat · infPit)', /infBat: infOf\("nb"\), infPit: infOf\("np"\)/.test(dm) && /capRec\.infBat : capRec\.infPit/.test(dm));

console.log('\n[5. 설명서]');
ok('설명서 라커룸에 고르기 목록 영향 · ⭐ 추천 설명', guide.includes('고르기 목록에는 후보마다 그 선수를 리더로 세웠을 때의 영향') && guide.includes('⭐ 추천은 본인 보너스까지 더한 TOTAL 이 가장 높은 선수예요'));

console.log('\n통과', pass, '· 실패', fail);
process.exit(fail ? 1 : 0);
