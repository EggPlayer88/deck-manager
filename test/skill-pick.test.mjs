/* 스킬 고르기 창 — 창 자리 · 높이 · 검색 · 방향키 셈과, 스크롤에 닫히지 않게 고친 것이 그대로인지 (2026-12-25 고객센터 c5f2abb8). node test/skill-pick.test.mjs */
import fs from 'node:fs';
import { findSkills, splitSkill, sheetHeight, placePicker, moveCell } from '../src/skill-pick.js';
import { SKILLS_V11 } from './calc-extract.mjs';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('  ✗ ' + n + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); } };
const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

console.log('[1. 검색]');
const bat = Object.keys(SKILLS_V11['타자']);
ok('빈 검색은 그대로', findSkills(bat, '') === bat);
ok('ㅈㅁㅌㄱ → 정밀타격 맨 앞', findSkills(bat, 'ㅈㅁㅌㄱ')[0] === '정밀타격');
ok('앞부분이 맞는 것 먼저 · 가운데는 뒤', JSON.stringify(findSkills(['우타해결사', '해결사', '좌타해결사'], '해결')) === JSON.stringify(['해결사', '우타해결사', '좌타해결사']));
ok('없는 말은 0개', findSkills(bat, '없는스킬이름').length === 0);

console.log('[2. 이름 나누기 — 이어 붙이면 원래 이름]');
['타자', '선발', '중계', '마무리'].forEach((c) => { const n = Object.keys(SKILLS_V11[c]); ok(c + ' ' + n.length + '개', n.every((s) => splitSkill(s).join('') === s && splitSkill(s)[0].length > 0)); });
ok('조건이 없으면 뒤가 빔', splitSkill('정밀타격')[1] === '');

console.log('[3. 폰 창 높이 — 늘 보이는 화면 안]');
for (const h of [230, 310, 390, 514, 640, 664, 740, 844, 932, 1024, 1180]) { const s = sheetHeight(h); ok('보이는 높이 ' + h, s <= h - 7 && s >= Math.min(h - 8, 160) && (h < 520 || s >= 500), s); }

console.log('[4. PC 창 자리 — 늘 화면 안 · 쓸 만한 높이]');
for (const [vw, vh] of [[1440, 950], [1280, 560], [1920, 1080], [1024, 768], [700, 480]]) for (const v0 of [0, 120]) {
  const v = { t: v0, l: 0, w: vw, h: vh }; let bad = null, low = 9999;
  for (let y = -300; y <= vh + 300; y += 20) for (const x of [0, 300, vw - 95]) {
    const r = { left: x, top: v0 + y, bottom: v0 + y + 22 }, p = placePicker(r, v); low = Math.min(low, p.h);
    if (p.top < v.t + 7 || p.top + p.h > v.t + v.h - 7 || p.left < 7 || p.left + p.w > vw - 7) bad = [x, y, p];
  }
  ok(vw + '×' + vh + ' 밀림 ' + v0, !bad && low >= 320, [bad, low]);
}
ok('아래가 넉넉하면 바로 아래', placePicker({ left: 10, top: 100, bottom: 122 }, { t: 0, l: 0, w: 1440, h: 950 }).top === 126);
const up = placePicker({ left: 10, top: 800, bottom: 822 }, { t: 0, l: 0, w: 1440, h: 950 });
ok('아래쪽 끝이면 단추 위에 붙고 높이를 붙박음', up.top + up.h === 796 && up.fix === true, up);

console.log('[5. 방향키 — 두 줄 칸, 묶음 제목이 끼고 끝이 홀수여도]');
const B = [[28, 0], [28, 230], [58, 0], /* 일반 */ [116, 0], [116, 230], [146, 0]].map(([t, l]) => ({ t, l }));
ok('↓ 같은 줄 아래', moveCell(B, 0, 'down') === 2);
ok('↓ 오른쪽 줄에서 빈칸이면 가까운 칸', moveCell(B, 1, 'down') === 2);
ok('↓ 묶음을 넘어감', moveCell(B, 2, 'down') === 3);
ok('↑ 묶음을 넘어감', moveCell(B, 4, 'up') === 2);
ok('맨 위 · 맨 아래에서 제자리', moveCell(B, 0, 'up') === 0 && moveCell(B, 5, 'down') === 5);
ok('← → 한 칸', moveCell(B, 0, 'right') === 1 && moveCell(B, 0, 'left') === 0 && moveCell(B, 5, 'right') === 5);
ok('아직 고른 칸이 없으면 첫 칸 · 결과가 없으면 -1', moveCell(B, -1, 'down') === 0 && moveCell([], -1, 'down') === -1);

console.log('[6. 소스 — 스크롤에 닫지 않음 · 네 군데가 같은 창]');
const sp = read('src/skill-picker.jsx'), dm = read('src/deck-manager.jsx');
ok('스크롤은 자리만 다시 잡음', /var onScroll = function \(e\) \{[^\n]*redo\(\); \};/.test(sp) && !/onScroll[^\n]*(close|setOpen)/.test(sp));
ok('폭이 바뀔 때만 닫음', /Math\.abs\(pageW\(\) - w0\) > 50\) closeRef\.current\(\); else redo\(\)/.test(sp));
ok('휴대폰 뒤로가기로 닫음', /useBackClose\(true, close\)/.test(sp));
ok('폰 검색칸 16px(아이폰 확대 막기)', /fontSize: touch \? 16 :/.test(sp));
ok('deck-manager 는 새 창을 씀 · 네 군데', /import SkillPicker from "\.\/skill-picker\.jsx"/.test(dm) && !/function SkillPicker/.test(dm) && (dm.match(/<SkillPicker/g) || []).length === 4);

console.log('\n통과 ' + pass + ' · 실패 ' + fail);
process.exit(fail ? 1 : 0);
