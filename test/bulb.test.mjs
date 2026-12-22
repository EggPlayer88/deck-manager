/* 💡 전구갈이 추천 시험 (src/bulb-calc.js) — 나올 스킬 · 칸 고르기 · TOTAL 기댓값(자리 가중치 · 포특 · 포수리드) · 추천 순서 · 덱은 그대로 · 단추가 사라지는 날
   실행:  node test/bulb.test.mjs
   점수 함수는 calc.test.mjs 와 같은 계산 사본(calc-extract.mjs)을 쓴다 */
import fs from 'node:fs';
import * as H from './calc-extract.mjs';
import { makeBulb, BULB } from '../src/bulb-calc.js';
import { ICONS } from '../src/skill-icons.js';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const near = (a, b, t = 0.02) => Math.abs(a - b) <= t;
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

H.__setSkillData(H.DEFAULT_SKILLS); H.__setScoreVer('v11');
const iconRow = (n, cat) => ICONS[(cat === '타자' ? '타|' : '투|') + H.skillBaseName(n).replace(/\s+/g, '')];
const gradeOf = (n, cat) => { const x = iconRow(n, cat); return x ? x[1] : -1; };
const api = Object.assign({}, H, { SKILLS: () => H.skillTables(), bpcAt: H.bpcAt || ((i) => H.BPC[i === undefined ? 4 : i] || H.BPC[4]) });
const bulb = makeBulb(api, gradeOf);

/* ── 시험용 덱 (스킬은 자리마다 넣는다) */
const BATS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'], SPS = ['SP1', 'SP2', 'SP3', 'SP4', 'SP5'], RPS = ['RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6'];
const bat = (slot, sk, o) => Object.assign({ id: slot, name: '타자' + slot, role: '타자', subPosition: slot === 'DH' ? '1B' : slot, hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2024', enhance: '9각성',
  power: 95, accuracy: 90, eye: 85, patience: 80, trainP: 16, trainA: 15, trainE: 14, trainN: 12, launchAngle: 0, sLvManual: false, skill1: sk[0], skill2: sk[1], skill3: sk[2] }, o || {});
const pit = (slot, pos, sk, o) => Object.assign({ id: slot, name: '투수' + slot, role: '투수', position: pos, subPosition: slot, hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2024', enhance: '9각성',
  change: 90, stuff: 88, control: 80, speed: 80, stamina: 70, trainC: 16, trainS: 16, trainCtl: 12, sLvManual: false, skill1: sk[0], skill2: sk[1], skill3: sk[2] }, o || {});
const M3B = ['정밀타격', '저니맨', '워크에식'], M3P = ['저니맨', '빅게임헌터', '파이어볼'];
function deck(change, sdAdd) {
  const P = {};
  BATS.forEach((s) => { P[s] = bat(s, M3B); });
  SPS.forEach((s, i) => { P[s] = pit(s, '선발', M3P, { change: 94 - i * 2 }); });
  RPS.forEach((s) => { P[s] = pit(s, '중계', M3P); });
  P.CP = pit('CP', '마무리', M3P);
  Object.assign(P, change || {});
  const sd = Object.assign({ teamName: '기아', bpcIdx: 4, batOrder: ['CF', 'SS', '1B', 'DH', 'LF', 'RF', '3B', 'C', '2B'], liveSetPo: 0 }, sdAdd || {});
  return { P, sd, pick: (s) => P[s] || null };
}
const ctx = (d, over) => bulb.context(d.pick, d.sd, over || null);
/* 덱을 통째로 다시 센 TOTAL 변화 */
const whole = (d, slot, q, sd0) => { const sd = Object.assign({}, sd0 || d.sd), pk = (s) => (q && s === slot ? q : d.pick(s)); return H.calcLineupTotal(pk, sd, H.lineupOpts(sd, H.computeLineupSetDeck(pk, sd))); };

console.log('[1. 나올 수 있는 메이저]');
{
  const n = (cat, o, c) => Object.keys(bulb.poolOf(cat, Object.assign({ hand: '우', cardType: '골든글러브' }, o || {}), c));
  ok('타자 45 · 포수 46(포수리드) · 선발 40 · 중계 39 · 마무리 39 (게임 스킬도감 + 백투백 홈런 + 연결 고리)', [n('타자').length, n('타자', null, true).length, n('선발').length, n('중계').length, n('마무리').length].join() === '45,46,40,39,39',
    [n('타자').length, n('타자', null, true).length, n('선발').length, n('중계').length, n('마무리').length]);
  ok('포수리드는 포수만', n('타자', null, true).includes('포수리드') && !n('타자').includes('포수리드'));
  ok('원투펀치는 선발만', n('선발').includes('원투펀치') && !n('중계').includes('원투펀치') && !n('마무리').includes('원투펀치'));
  ok('마당쇠는 불펜만 · 소방수는 마무리만', !n('선발').includes('마당쇠') && n('중계').includes('마당쇠') && n('마무리').includes('소방수') && !n('중계').includes('소방수'));
  const bad = [];
  ['타자', '선발', '중계', '마무리'].forEach((cat) => ['골든글러브', '국가대표', '임팩트'].forEach((ct) => Object.values(bulb.poolOf(cat, { hand: '우', cardType: ct }, true)).forEach((x) => { if (gradeOf(x, cat) !== 1 || !iconRow(x, cat)) bad.push(cat + ' ' + x); })));
  ok('모두 게임 등급이 메이저이고 아이콘이 있다 (국가대표 등급은 국대 카드에도 안 나온다)', bad.length === 0, bad);
  const pl = (cat, o) => bulb.poolOf(cat, Object.assign({ hand: '우', cardType: '골든글러브' }, o));
  ok('손에 맞는 변형', pl('선발', { hand: '좌' })['좌승사자'] === '좌승사자(좌투)' && pl('선발', {})['좌승사자'] === '좌승사자(우투)' && pl('타자', { hand: '양' })['스위치히터'] === '스위치히터(양타)');
  ok('카드 종류에 맞는 패기', pl('타자', { cardType: '임팩트' })['패기'] === '패기(임팩)' && pl('타자', {})['패기'] === '패기(골글)');
}

console.log('\n[2. 고를 수 있는 칸]');
{
  const d = deck({ '1B': bat('1B', M3B, { cardType: '임팩트', stars: 4 }), '2B': bat('2B', M3B, { cardType: '올스타', year: '2026' }), '3B': bat('3B', ['정밀타격', '타점기계', '저니맨']),
    SS: bat('SS', ['투쟁심', '정밀타격', '스윗스팟'], { cardType: '국가대표' }) });
  const X = ctx(d), can = (s) => bulb.card(X, s).can.join();
  ok('골글은 세 칸 모두', can('LF') === '1,2,3');
  ok('임팩트 · 올스타는 1옵션이 잠겨 2 · 3옵션만', can('1B') === '2,3' && can('2B') === '2,3' && bulb.card(X, '1B').skills[0].locked && bulb.card(X, '2B').skills[0].locked);
  ok('메이저가 아닌 칸은 못 고른다', can('3B') === '1,3' && bulb.card(X, '3B').nMajor === 2);
  ok('국대 등급 스킬은 못 고르지만 메이저 수에는 넣는다', can('SS') === '2' && bulb.card(X, 'SS').nMajor === 2, [can('SS'), bulb.card(X, 'SS').nMajor]);
}

console.log('\n[3. 자리 가중치]');
{
  const d = deck(null, { rpOrder: ['RP2', 'RP1', 'RP3', 'RP4', 'RP5', 'RP6'] }), X = ctx(d), w = (s) => bulb.weightOf(X, s);
  ok('타순 가중치 = 그 밖(스킬) 줄', ['CF', 'SS', '1B', 'DH', 'LF', 'RF', '3B', 'C', '2B'].every((s, i) => w(s).w === H.BAT_ORDER_W.etc[i] && w(s).label === (i + 1) + '번 타자'));
  ok('선발은 강함 순위 배율', SPS.every((s, i) => w(s).w === H.SP_MULT['기본'][i] && w(s).label === '선발 강함 ' + (i + 1) + '위'), SPS.map((s) => w(s)));
  ok('중계는 자리가 아니라 등판 차례 (RP2 가 승리조 1번째)', w('RP2').label === '승리조 1번째' && w('RP1').label === '승리조 2번째' && w('RP2').w === H.getRPWeight(4, 'RP2', '기본', d.sd.rpOrder) && w('RP2').w > w('RP1').w, [w('RP1'), w('RP2')]);
  ok('추격조 · 롱릴리프 이름', w('RP3').label === '추격조 1번째' && w('RP5').label === '롱릴리프 1번째', [w('RP3'), w('RP5')]);
  ok('마무리 0.85', w('CP').w === 0.85 && w('CP').label === '마무리');
}

console.log('\n[4. 결과와 기댓값 = 덱을 통째로 다시 센 값]');
{
  const weak = ['저니맨', '빅게임헌터', '타선지원'];
  const d = deck({ '1B': bat('1B', ['정밀타격', '저니맨', '빠른발'], { launchAngle: 16, power: 96 }), LF: bat('LF', ['핵타선(타순O)', '정밀타격', '저니맨']), SP3: pit('SP3', '선발', weak, { change: 91 }), RP3: pit('RP3', '중계', weak), CP: pit('CP', '마무리', weak) });
  const before = JSON.stringify([d.P, d.sd]), X = ctx(d), t0 = whole(d);
  ok('TOTAL = 라인업과 같은 계산', near(X.total, t0, 1e-9), [X.total, t0]);
  for (const [slot, k, n] of [['1B', 3, 42], ['LF', 1, 42], ['SP3', 3, 37], ['RP3', 3, 36], ['CP', 3, 36], ['SP5', 1, 37]]) {
    const op = bulb.outcomes(X, slot, k); let worst = 0, sum = 0;
    op.list.forEach((x) => { const q = Object.assign({}, d.P[slot], { ['skill' + k]: x.put }); const t = whole(d, slot, q) - t0; sum += t; worst = Math.max(worst, Math.abs(t - x.d)); });
    ok(slot + ' ' + k + '옵션 — ' + n + '가지 모두 덱 전체 계산과 같다 · 기댓값도', op.n === n && worst <= 0.02 && near(op.ev, sum / op.n), [op.n, worst, op.ev, sum / op.n]);
    ok(slot + ' — 지금 있는 세 스킬은 안 나오고, 좋은 순서로 번호가 붙는다', [1, 2, 3].every((i) => !op.list.some((x) => x.base === H.skillBaseName(d.P[slot]['skill' + i]))) && op.list.every((x, i) => x.rank === i + 1 && (!i || x.d <= op.list[i - 1].d)));
    ok(slot + ' — 점수 차 × 가중치 + 그 밖 = 기댓값', near(op.main + op.rest, op.ev, 1e-9) && near(op.main, (op.avg - op.cur.score) * op.w, 1e-9));
  }
  const lf = bulb.outcomes(X, '1B', 3).list.find((x) => x.base === '핵타선');
  ok('타순 스킬은 그 타순의 모습으로 (3번 타자의 핵타선 = 타순O)', lf && lf.name === '핵타선(타순O)', lf);
  ok('지금 스킬도 그 타순의 모습으로 (5번 타자의 핵타선 = 타순O, 8번이면 타순X)', bulb.card(X, 'LF').skills[0].name === '핵타선(타순O)'
    && bulb.card(ctx(deck({ C: bat('C', ['핵타선(타순O)', '정밀타격', '저니맨']) })), 'C').skills[0].name === '핵타선(타순X)');
  ok('덱 · 설정을 바꾸지 않는다', JSON.stringify([d.P, d.sd]) === before);
}

console.log('\n[5. 포지션 특훈 스킬 보너스]');
{
  const mk = (pts) => { const d = deck({ SP2: pit('SP2', '선발', ['저니맨', '빅게임헌터', '타선지원']) }, pts ? { pts_SP2: pts } : {}); return bulb.outcomes(ctx(d), 'SP2', 3); };
  const a = mk(null), up = mk(['파이어볼', '파이어볼']), cur = mk(['타선지원']);
  const f = (op) => op.list.find((x) => x.base === '파이어볼');
  ok('새 스킬이 포특에 있으면 그만큼 레벨이 오른다 (+2)', f(up).lv === f(a).lv + 2 && f(up).bonus === 2 && f(a).bonus === 0, [f(a), f(up)]);
  ok('→ 기댓값이 오른다', up.ev > a.ev + 0.1, [a.ev, up.ev]);
  ok('지금 스킬에 걸린 포특은 사라지는 것으로 → 기댓값이 내려간다', cur.cur.bonus === 1 && cur.cur.lv === a.cur.lv + 1 && cur.ev < a.ev - 0.3, [a.ev, cur.ev]);
  ok('카드에 그 자리 포특이 +개수로 모인다', JSON.stringify(bulb.card(ctx(deck(null, { pts_SP2: ['파이어볼', '', '저니맨', '파이어볼', '', ''] })), 'SP2').pts) === '[{"name":"파이어볼","n":2},{"name":"저니맨","n":1}]');
  ok('다른 자리의 포특은 안 본다', near(bulb.outcomes(ctx(deck({ SP2: pit('SP2', '선발', ['저니맨', '빅게임헌터', '타선지원']) }, { pts_SP1: ['파이어볼', '파이어볼'] })), 'SP2', 3).ev, a.ev, 0.3));
}

console.log('\n[6. 포수리드 팀 버프]');
{
  const C = bat('C', ['정밀타격', '포수리드', '저니맨']);
  const auto = deck({ C }), man = deck({ C }, { catchLead: '6렙' }), off = deck({ C }, { catchLead: '없음' });
  const ev = (d) => bulb.outcomes(ctx(d), 'C', 2);
  const a = ev(auto), m = ev(man), o = ev(off);
  ok('포수리드를 바꾸면 투수 버프가 사라지는 것까지 센다 (기댓값 −5 아래)', a.ev < -5, a.ev);
  ok('세트덱에서 포수리드를 직접 고른 덱도 같은 값 (고른 값이 남아 있어도)', near(m.ev, a.ev, 0.02) && near(o.ev, a.ev, 0.02), [a.ev, m.ev, o.ev]);
  const plain = deck({ C: bat('C', ['정밀타격', '빠른발', '저니맨']) }), p = bulb.outcomes(ctx(plain), 'C', 2), lead = p.list.find((x) => x.base === '포수리드'), mid = p.list.find((x) => near(x.score, lead.score, 1.5) && x.base !== '포수리드');
  ok('포수에게 포수리드가 나오면 팀 버프만큼 더 오른다', lead && (!mid || lead.d > mid.d + 5), [lead, mid]);
  ok('포수리드를 바꾸라고 추천하지 않는다', !bulb.recommend(ctx(man)).top.some((x) => x.cur.base === '포수리드'));
  /* 저장 덱 점검(12-01): 타자만 넣은 덱은 사라질 버프가 0 이라 포수리드를 바꾸라고 했다 */
  const noPit = deck(Object.assign({ C: bat('C', ['정밀타격', '포수리드', '저니맨']) }, Object.fromEntries(SPS.concat(RPS, ['CP']).map((s) => [s, null])))), N = ctx(noPit), RN = bulb.recommend(N);
  ok('투수가 없어 버프가 0 으로 세어져도 포수리드는 추천 · 목록에 없다', bulb.outcomes(N, 'C', 2).ev > 1 && !RN.top.some((x) => x.cur.base === '포수리드') && !RN.all.some((x) => x.cur.base === '포수리드'), [bulb.outcomes(N, 'C', 2).ev, RN.top.map((x) => x.cur.name)]);
  ok('투수가 한 자리만 비어도 목록에서 뺀다', !bulb.recommend(ctx(deck({ C: bat('C', ['정밀타격', '포수리드', '저니맨']), RP6: null }))).all.some((x) => x.cur.base === '포수리드'));
  ok('투수가 다 찼으면 목록에는 손해로 보인다', bulb.recommend(ctx(auto)).all.some((x) => x.cur.base === '포수리드' && x.ev < -5 && !x.best));
  ok('포수의 다른 칸은 그대로 추천한다', (() => { const e = deck({ C: bat('C', ['정밀타격', '포수리드', '빠른발']) }), x = bulb.recommend(ctx(e)).top[0]; return x && x.slot === 'C' && x.k === 3; })());
}

console.log('\n[7. 대박 · 이득 · 그대로 · 손해]');
{
  const X = ctx(deck({ SP2: pit('SP2', '선발', ['저니맨', '빅게임헌터', '타선지원']), '1B': bat('1B', ['정밀타격', '저니맨', '빠른발']) }));
  const all = bulb.outcomes(X, 'SP2', 3).list.concat(bulb.outcomes(X, '1B', 3).list);
  ok('대박은 TOTAL +15점 이상', BULB.jackpot === 15 && all.every((x) => (x.kind === 'jackpot') === (x.d >= 15)) && all.some((x) => x.kind === 'jackpot'));
  ok('오르면 이득 · 내리면 손해', all.every((x) => (x.kind === 'up') === (x.d > 0.005 && x.d < 15) && (x.kind === 'down') === (x.d < -0.005)));
  const zero = bulb.outcomes(X, '1B', 3).list.find((x) => x.base === '리그의강자');
  ok('0점 → 0점은 손해가 아니라 그대로', zero && zero.kind === 'same' && Math.abs(zero.d) <= 0.005, zero);
  const q = bulb.outcomes(X, '1B', 3); ok('확률의 합은 1 · 오를 확률 = 대박 + 이득', near(q.p.jackpot + q.p.up + q.p.same + q.p.down, 1, 1e-9) && near(q.pUp, q.p.jackpot + q.p.up, 1e-9));
}

console.log('\n[8. 추천 순서]');
{
  const none = deck(), RN = bulb.recommend(ctx(none));
  ok('좋은 스킬만 있으면 추천이 없고 까닭을 알린다', RN.top.length === 0 && RN.why === 'loss', [RN.top.length, RN.why]);
  /* 3메이저 하나(기댓값이 작음) + 2메이저 하나(기댓값이 큼 · 스킬이 좋은 편) */
  const d = deck({ DH: bat('DH', ['정밀타격', '워크에식', '승부사']), '1B': bat('1B', ['정밀타격', '타선연결', '빠른발'], { s1Lv: 10, s2Lv: 10, s3Lv: 6, sLvManual: true }) });
  const R = bulb.recommend(ctx(d)), a = R.top[0], b = R.top[1], evOf = (s) => Math.max(...R.all.filter((x) => x.slot === s).map((x) => x.ev));
  ok('3메이저를 먼저 (2메이저의 기댓값이 더 커도)', a && a.slot === 'DH' && a.card.nMajor === 3 && b && b.slot === '1B' && b.card.nMajor === 2 && evOf('1B') > evOf('DH'), R.top.map((x) => [x.slot, x.card.nMajor, x.ev, x.card.pct]));
  ok('2메이저는 지금 스킬이 상위 10% 안일 때만', b && b.card.pct <= 10 && (() => { const e = deck({ '1B': bat('1B', ['컨택트히터(타순X)', '타선연결', '빠른발']) }), r = bulb.recommend(ctx(e)); return r.top.length === 0 && r.why === 'normal' && r.next.slot === '1B'; })());
  ok('기댓값이 1점이 안 되는 칸만 남으면 그렇게 알린다', (() => { const e = deck({ RP2: pit('RP2', '중계', ['저니맨', '빅게임헌터', '타선지원']) }), r = bulb.recommend(ctx(e)); return r.all[0].slot === 'RP2' ? (r.all[0].ev >= 1 ? r.top[0].slot === 'RP2' : r.why === 'small') : false; })());
  const many = deck({ SP1: pit('SP1', '선발', ['저니맨', '리그의강자', '타선지원'], { change: 94 }), SP2: pit('SP2', '선발', ['저니맨', '빅게임헌터', '흐름끊기(선발)'], { change: 92 }), DH: bat('DH', ['정밀타격', '저니맨', '빠른발']), SS: bat('SS', ['정밀타격', '저니맨', '리그의강자']) });
  const RM = bulb.recommend(ctx(many));
  ok('최대 3명 · 카드마다 가장 이득인 칸 하나 · 기댓값 순', RM.top.length === 3 && new Set(RM.top.map((x) => x.slot)).size === 3 && RM.top.every((x, i) => !i || x.ev <= RM.top[i - 1].ev) && RM.top.every((x) => x.ev === Math.max(...RM.all.filter((y) => y.slot === x.slot).map((y) => y.ev))), RM.top.map((x) => [x.slot, x.k, x.ev]));
  ok('선발의 0점 스킬은 타자의 0점 스킬보다 위 (가중치가 커서)', RM.top[0].slot === 'SP1', RM.top.map((x) => [x.slot, x.ev]));

  /* 선수 화면 — 칸마다 1 ~ 3순위에 없는 까닭 (12-01) */
  const why = (r) => r.all.every((x) => r.top.includes(x) ? x.no === '' : x.lead ? x.no === 'lead' : x.ev <= -0.05 ? x.no === 'loss' : x.ev < BULB.minGain ? x.no === 'small' : !x.best ? x.no === 'other' : ['', 'normal', 'major3'].includes(x.no));
  ok('추천 칸은 까닭이 비어 있고, 나머지는 손해 · 1점 미만 · 같은 선수의 더 나은 칸으로 나뉜다', [RN, R, RM].every(why) && RN.all.some((x) => x.no === 'loss') && RM.all.some((x) => x.no === ''), [RN, R, RM].map((r) => [...new Set(r.all.map((x) => x.no))]));
  const two = deck({ '1B': bat('1B', ['리그의강자', '저니맨', '빠른발']) }), r2 = bulb.recommend(ctx(two)), sec = r2.all.find((x) => x.slot === '1B' && !x.best && x.ev >= 1);
  ok('같은 선수에게 더 나은 칸이 있으면 그렇게 알린다', sec && sec.no === 'other' && r2.all.filter((x) => x.slot === '1B' && x.best).length === 1, r2.all.filter((x) => x.slot === '1B').map((x) => [x.cur.name, x.ev, x.no]));
  const low = bulb.recommend(ctx(deck({ '1B': bat('1B', ['컨택트히터(타순X)', '타선연결', '빠른발']) }))).all.find((x) => x.slot === '1B' && x.best);
  ok('스킬이 아쉬운 2메이저는 일반 스킬 변경이 먼저라고 알린다', low.ev >= 1 && low.no === 'normal', [low.ev, low.card.pct, low.no]);
  /* 3메이저 셋이 자리를 채워 더 이득인 2메이저가 밀린 덱 */
  const m3 = { DH: bat('DH', ['정밀타격', '워크에식', '승부사']), SS: bat('SS', ['정밀타격', '워크에식', '승부사']), CF: bat('CF', ['정밀타격', '워크에식', '승부사']), '1B': bat('1B', ['정밀타격', '타선연결', '빠른발'], { s1Lv: 10, s2Lv: 10, s3Lv: 6, sLvManual: true }) };
  const r3 = bulb.recommend(ctx(deck(m3))), p2 = r3.all.find((x) => x.slot === '1B' && x.best);
  ok('더 이득인 2메이저가 3메이저에 밀렸으면 그렇게 알린다', r3.top.length === 3 && r3.top.every((x) => x.card.nMajor === 3) && p2.card.pct <= 10 && p2.ev > r3.top[2].ev && p2.no === 'major3', [r3.top.map((x) => [x.slot, x.ev]), p2.ev, p2.card.pct, p2.no]);
  ok('포수리드 칸은 까닭이 포수리드', bulb.recommend(ctx(deck({ C: bat('C', ['정밀타격', '포수리드', '저니맨']) }))).all.find((x) => x.cur.base === '포수리드').no === 'lead');
  /* 목록에 없는 선수 — 메이저가 없거나 · 국대 스킬이거나 · 잠긴 칸뿐 */
  const nd = deck({ RP5: pit('RP5', '중계', ['국대에이스(버프X)', '위기관리', '투쟁심'], { cardType: '국가대표' }), RP6: pit('RP6', '중계', ['저니맨', '위기관리', '평정심'], { cardType: '올스타' }) }), rn = bulb.recommend(ctx(nd));
  ok('바꿀 메이저가 없는 선수를 따로 모은다', rn.none.join() === 'RP5,RP6' && !rn.all.some((x) => x.slot === 'RP5' || x.slot === 'RP6') && RN.none.length === 0, rn.none);
  const solo = { P: { RP1: nd.P.RP5 }, sd: nd.sd, pick: (s) => (s === 'RP1' ? nd.P.RP5 : null) }, rs = bulb.recommend(ctx(solo));
  ok('아무도 바꿀 메이저가 없으면 손해라고 하지 않고 그렇게 알린다', rs.why === 'none' && rs.all.length === 0 && rs.none.join() === 'RP1', [rs.why, rs.all.length, rs.none]);
}

console.log('\n[9. 이어서 돌리기 — 사본에만]');
{
  const d = deck({ SP2: pit('SP2', '선발', ['저니맨', '빅게임헌터', '타선지원']) }), before = JSON.stringify([d.P, d.sd]);
  const X = ctx(d), op = bulb.outcomes(X, 'SP2', 3), good = op.list[0], badR = op.list[op.n - 1];
  const o1 = bulb.applyTo(X, 'SP2', 3, good.put), X1 = ctx(d, o1);
  ok('나온 스킬을 넣으면 TOTAL 이 그 결과만큼 바뀐다', near(X1.total - X.total, good.d, 0.02), [X1.total - X.total, good.d]);
  ok('좋은 결과 뒤에는 그 칸을 다시 추천하지 않는다', !bulb.recommend(X1).top.some((x) => x.slot === 'SP2' && x.k === 3));
  const o2 = bulb.applyTo(X, 'SP2', 3, badR.put), X2 = ctx(d, o2), r2 = bulb.recommend(X2);
  ok('나쁜 결과 뒤에는 같은 칸이 다시 1순위', r2.top[0] && r2.top[0].slot === 'SP2' && r2.top[0].k === 3, r2.top.map((x) => [x.slot, x.k]));
  const o3 = bulb.applyTo(X2, 'SP2', 3, good.put);
  ok('이어서 바꾸면 마지막 결과만 남는다 · 다른 자리 결과는 쌓인다', ctx(d, o3).P.SP2.skill3 === good.put && Object.keys(bulb.applyTo(ctx(d, o3), 'CP', 1, '철완(134139)')).sort().join() === 'CP,SP2');
  ok('덱 · 설정은 그대로', JSON.stringify([d.P, d.sd]) === before && d.P.SP2.skill3 === '타선지원');
  ok('기회는 4번', BULB.chances === 4);
}

console.log('\n[10. 덜 찬 덱]');
{
  const d = deck({ '1B': bat('1B', ['정밀타격', '저니맨', '']), SP5: null, RP6: null });
  const X = ctx(d);
  ok('스킬 3개를 다 넣은 선수만 본다', !X.ready.includes('1B') && X.filled.includes('1B') && !X.filled.includes('SP5') && X.ready.length === X.filled.length - 1);
  ok('빈 자리가 있어도 계산된다', Number.isFinite(X.total) && bulb.recommend(X).all.length > 0 && bulb.recommend(X).all.every((x) => Number.isFinite(x.ev)));
  const mix = deck({ SS: pit('SS', '중계', M3P), DH: bat('DH', ['정밀타격', '저니맨', '빠른발']) }), Xm = ctx(mix), rm = bulb.recommend(Xm);
  ok('타자 자리에 투수가 있으면 그 선수는 보지 않는다', !Xm.ready.includes('SS') && Xm.filled.includes('SS'));
  ok('그래서 TOTAL 을 셀 수 없는 덱이면 추천 대신 안내', Xm.ok ? rm.top.length > 0 : rm.why === 'broken' && rm.top.length === 0 && rm.all.length === 0, [Xm.ok, Xm.total, rm.why]);
  const e = { sd: { teamName: '기아' }, pick: () => null }, E = ctx(e), r = bulb.recommend(E);
  ok('아무도 없으면 빈 추천', E.ready.length === 0 && r.top.length === 0 && r.all.length === 0);
  ok('스킬 이름이 표에 없거나 레벨이 비어도 멈추지 않는다', Number.isFinite(bulb.recommend(ctx(deck({ DH: bat('DH', ['없는스킬', '정밀타격', '빠른발']), SS: bat('SS', M3B, { sLvManual: true }) }))).all[0].ev));
}

console.log('\n[11. 사이트 연결 · 단추가 사라지는 날]');
{
  const src = read('src/deck-manager.jsx'), calc = read('src/bulb-calc.js'), ui = read('src/bulb-swap.jsx');
  const used = [...new Set([...calc.matchAll(/\bapi\.([A-Za-z_]+)/g)].map((m) => m[1]))], lit = /BULB_API = (\{[\s\S]*?\});\n  return BULB_API;/.exec(src);
  const given = lit ? [...lit[1].matchAll(/([A-Za-z_]+): ([A-Za-z_]+)/g)] : [];
  ok('계산이 쓰는 함수를 라인업이 모두 넘긴다', lit && used.length > 20 && used.every((n) => given.some((m) => m[1] === n)), used.filter((n) => !given.some((m) => m[1] === n)));
  ok('넘기는 이름과 함수가 같다 (SKILLS 는 skillTables)', given.every((m) => m[1] === m[2] || (m[1] === 'SKILLS' && m[2] === 'skillTables')), given.filter((m) => m[1] !== m[2]).map((m) => m[0]));
  const end = /var BULB_END = Date\.parse\("([^"]+)"\)/.exec(src), fn = /function bulbOn\(now\) \{[^}]+\}/.exec(src);
  const bulbOn = end && fn ? new Function('BULB_END', 'return ' + fn[0])(Date.parse(end[1])) : null, at = (s) => Date.parse(s + '+09:00');
  ok('지금부터 바로 보인다 (이벤트 시작 전에도)', bulbOn && bulbOn(at('2026-12-01T12:00:00')) && bulbOn(at('2026-12-02T00:00:00')));
  ok('12월 22일 23시 59분까지 보이고, 23일 0시(한국 시각)에 사라진다', bulbOn && bulbOn(at('2026-12-22T23:59:59')) && !bulbOn(at('2026-12-23T00:00:00')) && !bulbOn(at('2027-03-01T00:00:00')));
  ok('창에는 덱을 저장하는 함수를 넘기지 않는다', /<BulbSwapView view=\{bulbView\} api=\{bulbApi\(\)\} photoOf=\{bulbPhoto\} mobile=\{mob\} onClose=\{bulbClose\} \/>/.test(src) && !/save|supabase|localStorage/i.test(ui.replace(/덱 저장 함수/g, '').replace(/save\(\);|g\.save\(\)/g, '')));
  ok('선수 사진은 야구장 카드와 같은 전체 목록에서 찾는다 (막 연 직후에도 빠지지 않게) · 작은 사진이 있으면 그것(12-07)', /var bulbPhoto = function \(pl\) \{ return cardPhoto\(pickedPhoto\(pl\) \|\| getPhotoUrl\(pl\.name, pl\.team\)\); \};/.test(src));
  const gf = /function grpOf\(slot\) \{[^}]+\}/.exec(ui), g = gf ? new Function('return ' + gf[0])() : () => '';
  ok('목록 가려 보기 — 타자 9 · 선발 5 · 불펜(마무리 포함)', BATS.every((s) => g(s) === 'bat') && SPS.every((s) => g(s) === 'sp') && RPS.concat(['RP7', 'RP8', 'CP']).every((s) => g(s) === 'rp'));
  const why = (n) => new Set([...(new RegExp('var ' + n + ' = \\{([\\s\\S]*?)\\n\\};').exec(ui) || ['', ''])[1].matchAll(/^  ([a-z0-9]+):/gm)].map((m) => m[1]));
  ok('계산이 내는 까닭마다 보여 줄 말이 있다', ['lead', 'loss', 'small', 'other', 'normal', 'major3'].every((k) => why('NO').has(k) && calc.includes('"' + k + '"')) && ['small', 'normal', 'loss', 'none'].every((k) => why('WHY').has(k) && calc.includes('"' + k + '"')), [[...why('NO')], [...why('WHY')]]);
  ok('체험판 전용 도구가 남아 있지 않다', !/체험판 전용|나올 결과|기댓값만|바꿔 보기/.test(ui));
}

console.log(`\n결과: ${pass} 통과 / ${fail} 실패\n`);
process.exit(fail ? 1 : 0);
