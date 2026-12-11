/* 라이브 카드 '종류' ↔ 도감 카드 잇기 시험 (liveTwin · 2026-12-11 고객센터 b71f63f3 — 힐리어드 V3 셋포 8)
   실행:  node test/live-twin.test.mjs */
import fs from 'node:fs';
import { __setSeed, mergePl, liveTwin, cardSetScore, labDeckSlots, setCustomPlayers } from './calc-extract.mjs';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const live = (o) => Object.assign({ cardType: '라이브', role: '타자', name: '힐리어드', team: 'KT', year: '2026', stars: 5, subPosition: 'LF', power: 80, accuracy: 80, eye: 70, patience: 70 }, o);
const V1 = live({ id: 'h-v1', liveType: 'V1', stars: 3, setScore: 4, power: 70 });
const V2 = live({ id: 'h-v2', liveType: 'V2', setScore: 8, power: 85 });
const V3 = live({ id: 'h-v3', liveType: 'V3', setScore: 10, power: 92 });
const P2 = live({ id: 'p-v2', name: '투수갑', role: '투수', liveType: 'V2', setScore: 8, subPosition: '', position: '선발' });
const GG = { id: 'gg', cardType: '골든글러브', role: '타자', name: '힐리어드', team: 'KT', year: '2026', liveType: '', setScore: 0 };
setCustomPlayers([]);
__setSeed([V1, V2, V3, P2, GG]);

const user = (o) => Object.assign({ id: 'u1', dbId: 'h-v2', name: '힐리어드', cardType: '라이브', liveType: 'V2', enhance: '10강', setScore: 0 }, o);

console.log('[1. 종류대로 도감 카드]');
{
  const m = mergePl(user({ liveType: 'V3' }));
  ok('V2 에 이어진 카드를 V3 로 바꾸면 V3 능력치', m.power === 92, m.power);
  ok('셋포도 V3 값(10) — 손님 제보 8 이 아니라', m.setScore === 10 && cardSetScore(m, 'KT') === 10, [m.setScore, cardSetScore(m, 'KT')]);
  ok('저장된 dbId · 선수 id 는 그대로', m.dbId === 'h-v2' && m.id === 'u1');
  ok('종류 칸은 고른 값', m.liveType === 'V3');
  ok('내 선수 값(강화)은 그대로 유지', m.enhance === '10강');
  const d = mergePl(user({ liveType: 'V1' }));
  ok('V2 → V1 로 낮춰 고르면 V1 카드(별 3 · 셋포 4)', d.power === 70 && d.setScore === 4 && d.stars === 3, [d.power, d.setScore, d.stars]);
}

console.log('[2. 바꾸지 않는 경우]');
{
  ok('종류가 같으면 이은 카드 그대로', mergePl(user()).power === 85);
  ok('종류가 비어 있으면 이은 카드 그대로', mergePl(user({ liveType: '' })).power === 85);
  const noTwin = mergePl({ id: 'u2', dbId: 'p-v2', cardType: '라이브', liveType: 'V3' });
  ok('그 종류 카드가 도감에 없으면 이은 카드 그대로(값 V2 · 종류 글자는 V3)', noTwin.setScore === 8 && noTwin.liveType === 'V3', [noTwin.setScore, noTwin.liveType]);
  ok('라이브가 아니면 손대지 않음', liveTwin(GG, 'V3') === GG);
  ok('카드 없음 · 종류 없음', liveTwin(null, 'V3') === null && liveTwin(V2, '') === V2);
  __setSeed([V1, V2, V3, Object.assign({}, V3, { id: 'h-v3b' }), P2]);
  ok('같은 종류가 두 장이면(가려낼 수 없음) 이은 카드 그대로', liveTwin(V2, 'V3') === V2);
  __setSeed([V1, V2, V3, P2, GG]);
  ok('도감이 새로 들어오면 다시 찾음', liveTwin(V2, 'V3') === V3);
}

console.log('[3. 연구소 내 덱 불러오기도 같은 카드]');
{
  const s = labDeckSlots([{ id: 'u1', dbId: 'h-v2', liveType: 'V3', cardType: '라이브' }], { LF: 'u1' });
  ok('연구소 자리값이 V3 카드', s && s.slots && s.slots.LF === 'h-v3', s && s.slots);
}

console.log('[4. 소스 — 사이트와 시험 사본이 같은 식 · 종류 칸이 dbId 도 바꿈]');
{
  const dm = read('src/deck-manager.jsx'), ex = read('test/calc-extract.mjs');
  const body = (s) => { const i = s.indexOf('function liveTwin(card, lt) {'); const j = s.indexOf('\n}', i); return s.slice(i, j).replace(/\r/g, ''); };
  ok('liveTwin 본문 같음', body(dm) === body(ex) && body(dm).length > 100);
  ok('mergePl 이 liveTwin 을 거침(사이트 · 사본)', /seed = liveTwin\(seed, userPl\.liveType\)/.test(dm) && /seed = liveTwin\(seed, userPl\.liveType\)/.test(ex));
  ok('내 선수 종류 칸: 그 종류 카드가 있으면 dbId 도 같이 바꿈', /tw=liveTwin\(findCard\(pl\.dbId\),v\)/.test(dm) && /upd\(pl\.id,"liveType",v,"dbId",tw\.id\)/.test(dm));
}

console.log('\n' + pass + ' 통과 · ' + fail + ' 실패');
if (fail) process.exit(1);
