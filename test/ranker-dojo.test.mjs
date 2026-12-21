/* ⚔️ 랭커 도장깨기 시험 (src/ranker-dojo-data.js · deck-manager.jsx 의 rcDeckSnapshot · 화면 연결)
   실행:  node test/ranker-dojo.test.mjs
   덱 → 엔진 입력 덱은 calc.test.mjs 와 같은 계산 사본(calc-extract.mjs)으로 센다 — 라인업 화면 값과 같아야 한다 */
import fs from 'node:fs';
import * as H from './calc-extract.mjs';
import {
  RC, DOJO_KEYS, DOJO_RANK, rcDay, gameR, seriesState, seriesFlags, clearProb, clearToday, engineRank, snapHash, playText, baseText, pName, pCard, skName,
  gameSummary, seriesMvp, seriesTurn, spRotation, seriesTop, batCalc, pitCalc, pythag, ipText, rcEmpty, rcNormalize, applyRun, dojoStatus, clearedCount, triesLeft,
  dayStreak, ACH, ACH_BY, ACH_GROUP, achProgress, nextDojo, oddsWord, alwaysOf, isIn100, isStrongOpp,
  RC_CAP, rcTotAtRank, rcCapOf, rcGate, vidOf, vidGame, rosterOf, skillWorth, manyAwards
} from '../src/ranker-dojo-data.js';
import { context as gfxContext } from '../src/rc-graphics/play_plan.mjs';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const G = (rs, sc) => rs.split('').map((r, i) => ({ n: i + 1, r, score: sc || (r === 'W' ? [3, 1] : r === 'L' ? [1, 3] : [2, 2]), innings: 9, bat: [], pit: [], dec: {}, dsk: [], wpa: [], hr: [0, 0], worst: 0, rare: [] }));

console.log('[1. 5판 3승]');
{
  const bin = (p) => [3, 4, 5].reduce((a, k) => a + [1, 5, 10, 10, 5, 1][k] * p ** k * (1 - p) ** (5 - k), 0);
  ok('늘 5판 · 3승 이상이면 격파', RC.games === 5 && RC.need === 3);
  ok('성공 확률 = 5판 중 3승 이상(이항) · 66% → 78%', [0.1, 0.37, 0.5, 0.66, 0.96].every((p) => near(clearProb(p), bin(p))) && Math.round(clearProb(0.66) * 100) === 78 && near(clearProb(0.5), 0.5));
  ok('숫자가 아니면 0 · 1 넘으면 1', clearProb(null) === 0 && clearProb(NaN) === 0 && near(clearProb(1.2), 1));
  ok('하루 3번이면 오늘 깰 확률 = 1 − (1 − c)^3', near(clearToday(0.34, 3), 1 - 0.66 ** 3) && clearToday(0.5, 0) === 0);
  const a = seriesState('WWWLL'.split('')), b = seriesState('WWW'.split('')), c = seriesState('WLDLW'.split('')), e = seriesState('LLL'.split(''));
  ok('5판을 다 해야 끝 · 3승 2패 = 격파', a.done && a.won && a.w === 3 && a.n === 5);
  ok('3연승이면 격파 확정(남은 판도 함)', b.clinched && !b.done && !b.won);
  ok('2승 2패 1무 = 실패(무승부는 승이 아님)', c.done && !c.won && c.d === 1);
  ok('3패면 이번엔 격파 못 함(out)', e.out && !e.done);
  const f1 = seriesFlags('WWWWW'.split('')), f2 = seriesFlags('WWWDD'.split('')), f3_ = seriesFlags('LLWWW'.split('')), f4 = seriesFlags('LWLWW'.split(''));
  ok('5전 전승 · 무패 격파(무승부 있어도) · 역스윕', f1.perfect && f1.unbeaten && !f2.perfect && f2.unbeaten && f3_.reverse && !f3_.unbeaten && !f4.reverse);
  ok('엔진 win → 결과(0 = 원정 = 내 덱)', gameR({ win: 0 }) === 'W' && gameR({ win: 1 }) === 'L' && gameR({ win: null }) === 'D');
}

console.log('\n[1-2. 엔진으로 본 실력 등수]');
{
  const L = (ws) => DOJO_KEYS.map((k, i) => ({ rank: DOJO_RANK[k], wr: ws[i] }));
  const r = engineRank(L([0.95, 0.88, 0.84, 0.66, 0.41, 0.37]));
  ok('10등 41% · 100등 66% → 50% 가 되는 상대 = 약 25등(log 등수로 잇기)', r && r.rank === 25 && r.text === '약 25등', r);
  ok('1위에게도 반 넘게 이기면 1위급', engineRank(L([0.99, 0.98, 0.97, 0.9, 0.7, 0.55])).top === true);
  ok('1000등에게도 반을 못 이기면 1000등 밖', engineRank(L([0.4, 0.3, 0.2, 0.1, 0.05, 0.02])).below === true);
  ok('승률이 다 없으면 없음', engineRank([{ rank: 1, wr: 0.4 }]) === null && engineRank(null) === null);
}

console.log('\n[2. 하루 3번 · 날짜 · 도장 진행]');
{
  ok('한국 시각 0시에 날이 바뀐다', rcDay(Date.parse('2026-12-05T14:59:59Z')) === '2026-12-05' && rcDay(Date.parse('2026-12-05T15:00:00Z')) === '2026-12-06');
  let st = rcEmpty(243);
  const at = (h) => new Date(Date.parse('2026-12-05T00:00:00Z') + h * 3600e3).toISOString();
  const run = (id, h, rs) => ({ id, at: at(h), kind: 'dojo', season: 243, dojo: '1000', opp: 'v243_1000', oppTeam: 'SSG', oppLabel: '1000등 도장 · SSG', snap: 'x', games: G(rs) });
  st = applyRun(st, run('a', 1, 'LLWLL')).state;
  st = applyRun(st, run('b', 2, 'WLWLL')).state;
  ok('도전마다 하루 남은 번이 준다', triesLeft(st, '1000', Date.parse(at(3))) === 1);
  const again = applyRun(st, run('b', 2, 'WLWLL'));
  ok('같은 기록(id)은 두 번 세지 않는다 — 여러 기기 · 탭 저장이 겹쳐도', again.state.dojo['1000'].runs === 2 && again.fresh.length === 0 && again.state.rec.g === st.rec.g);
  ok('다음 날(한국 0시 뒤)이면 다시 3번', triesLeft(st, '1000', Date.parse('2026-12-05T15:00:01Z')) === 3);
  ok('못 깼으면 1000등이 열린 도장 · 500등은 잠김', dojoStatus(st, '1000') === 'now' && dojoStatus(st, '500') === 'lock' && nextDojo(st) === '1000');
  const r3 = applyRun(st, run('c', 4, 'WWWWW'));
  st = r3.state;
  ok('깨면 격파 · 다음 도장이 열림 · 5전 전승 · 무패', dojoStatus(st, '1000') === 'ok' && dojoStatus(st, '500') === 'now' && clearedCount(st) === 1 && st.dojo['1000'].clearTry === 3
    && st.dojo['1000'].perfect && st.dojo['1000'].unbeaten && st.dojo['1000'].clearScore.join() === '5,0');
  ok('업적: 첫 도장 · 무패 격파 · 5전 전승 · 완봉승은 아님(1점 줌)', ['d1000', 'unbeaten', 'perfect'].every((x) => r3.fresh.includes(x)) && !r3.fresh.includes('shutout'));
  ok('오늘 세 번 다 씀', triesLeft(st, '1000', Date.parse(at(5))) === 0);
  ok('최근 시리즈는 새것이 앞', st.series[0].id === 'c' && st.series[0].won && st.series[0].seq === 'WWWWW' && st.series[0].perfect && st.series.length === 3);
  ok('연승 — 무승부는 끊지 않고 패는 끊는다', st.rec.streak.best === 5 && st.rec.streak.cur === 5);
  const pr = applyRun(st, { id: 'p-c', at: at(4.1), kind: 'pred', series: 'c', pred: 5, actual: 5 });
  ok('승부 예측 — 맞히면 적중 · 연속 · 그 시리즈에 표시 · 날짜 세기엔 안 들어감', pr.state.pred.hit === 1 && pr.state.pred.streak === 1 && pr.state.series[0].predHit === true && pr.state.days.length === st.days.length);
  const pr2 = applyRun(pr.state, { id: 'p-x', at: at(5), kind: 'pred', series: 'zz', pred: 1, actual: 4 });
  ok('빗나가면 연속이 끊김', pr2.state.pred.n === 2 && pr2.state.pred.hit === 1 && pr2.state.pred.streak === 0 && pr2.state.pred.best === 1);
  ok('연속 도전 일수', dayStreak(['2026-12-03', '2026-12-04', '2026-12-05'], Date.parse('2026-12-05T03:00:00Z')) === 3 && dayStreak(['2026-12-03'], Date.parse('2026-12-05T03:00:00Z')) === 0
    && dayStreak(['2026-12-04'], Date.parse('2026-12-05T03:00:00Z')) === 1);
  const s2 = rcNormalize(st, 244);
  ok('시즌이 바뀌면 도장 진행은 새로 · 지난 시즌 격파는 past 에 · 통산 기록 · 업적은 그대로', s2.season === 244 && !Object.keys(s2.dojo).length && s2.past[243].cleared.join() === '1000'
    && s2.rec.g === st.rec.g && !!s2.ach.d1000 && dojoStatus(s2, '1000') === 'now');
  ok('빈 저장본 · 이상한 값 · 옛 모양(예측 · 명예의 전당 없음)도 받는다', rcNormalize(null, 243).season === 243 && Array.isArray(rcNormalize({ series: 'x', dojo: [] }, 243).series)
    && !Array.isArray(rcNormalize({ dojo: [] }, 243).dojo) && rcNormalize({ rec: { g: 3 } }, 243).rec.streak.best === 0 && rcNormalize({}, 243).pred.n === 0);
}

console.log('\n[3. 경기 요약 · MVP · 로테이션 · 명장면 · 기록]');
{
  const B = (name, pos, o) => Object.assign({ name, pos, PA: 4, AB: 4, R: 0, H: 1, '1B': 1, '2B': 0, '3B': 0, HR: 0, RBI: 0, BB: 0, HBP: 0, K: 1, SB: 0, CS: 0, GIDP: 0, SF: 0 }, o || {});
  const Pp = (name, role, o) => Object.assign({ name, role, outs: 18, bf: 24, h: 5, r: 2, er: 2, bb: 2, k: 6, hr: 1, pc: 90 }, o || {});
  const res = {
    seed: 's:0', score: [5, 4], innings: 10, line: [[1, 0, 0, 0, 0, 0, 0, 3, 0, 1], [0, 4, 0, 0, 0, 0, 0, 0, 0, 0]], win: 0, sp: ['류현진 골글06', '폰세 골글25'],
    dec: { W: '오승환 골글05', L: '구대성 임팩(빅게임헌터)', S: null, H: ['정우람 시그15'], BS: [] },
    box: { bat: [[B('김도영 골글24', '3B', { H: 3, '1B': 1, '2B': 1, HR: 1, RBI: 3, PA: 5, AB: 5 }), B('이종범 골글94', 'SS')], [B('노시환 골글23', '3B', { HR: 1 })]],
      pit: [[Pp('류현진 골글06', 'SP'), Pp('정우람 시그15', 'RP', { outs: 6 }), Pp('오승환 골글05', 'CP', { outs: 6, er: 0, r: 0, hr: 0 })], [Pp('폰세 골글25', 'SP')]] },
    plays: [{ ev: 'inn', i: 1, h: 'T', score: [0, 0] }, { i: 2, h: 'B', bat: '노시환 골글23', s1: [1, 4] }, { i: 8, h: 'T', bat: '김도영 골글24', s1: [4, 4] }, { i: 10, h: 'T', bat: '김도영 골글24', s1: [5, 4] }],
    wpa: [{ who: '김도영 골글24', wpa: 0.61 }, { who: '폰세 골글25', wpa: 0.2 }, { who: '오승환 골글05', wpa: 0.3 }],
    highlights: [{ text: '8회초 1사 — 김도영 골글24: 홈런(118m, 3타점)', i: 8, h: 'T', wp0: 0.2, wp1: 0.62, ev: 'HR', bat: '김도영 골글24' }],
    decisive_skills: [{ side: 0, who: '김도영 골글24', skill: '백전노장', why: '7회 이후 · 2점 뒤짐', i: 8, h: 'T', bat: '김도영 골글24', ev: 'HR', ev_without: 'FO', gain: 0.31 }],
    rare: [{ kind: '사이클링 히트', side: 1, who: [] }]
  };
  const gsum = gameSummary(res, 2);
  ok('요약: 점수 · 결과 · 연장 · 안타 · 홈런 · 내 선수 줄만', gsum.r === 'W' && gsum.innings === 10 && gsum.hits.join() === '4,1' && gsum.hr.join() === '1,1' && gsum.bat.length === 2 && gsum.pit.length === 3 && gsum.n === 2);
  ok('요약: 가장 크게 뒤진 점수 · 상대 드문 기록은 뺌', gsum.worst === -3 && gsum.rare.length === 0);
  ok('요약: WPA 는 내 선수만', gsum.wpa.map((x) => x.who).join() === '김도영 골글24,오승환 골글05');
  const mvp = seriesMvp([gsum, Object.assign({}, gsum, { n: 3 })]);
  ok('시리즈 MVP = WPA 합 최고 · 한 줄', mvp.who === '김도영 골글24' && near(mvp.wpa, 1.22, 1e-9) && mvp.line === '10타수 6안타 2홈런 6타점');
  const turn = seriesTurn([Object.assign({}, gsum, { r: 'L', dsk: [{ side: 1, who: 'x', skill: 'y', gain: 0.2 }] }), gsum]);
  ok('승부를 바꾼 스킬 — 이긴 판의 내 스킬 먼저', turn && turn.skill === '백전노장' && !turn.opp && turn.n === 2);
  const turn2 = seriesTurn([Object.assign({}, gsum, { r: 'L', dsk: [{ side: 1, who: '폰세 골글25', skill: '필승카드', gain: 0.2 }] })]);
  ok('없으면 진 판의 상대 스킬(상대 스킬이 승부를 바꿨다)', turn2 && turn2.opp && turn2.skill === '필승카드');
  const rot = spRotation([gsum, Object.assign({}, gsum, { n: 3, r: 'L', dec: { W: 'x', L: '류현진 골글06' } })]);
  ok('선발 로테이션 — 판마다 첫 투수 · 승패 · 퀄리티 스타트(6이닝 3자책 이하)', rot.length === 2 && rot[0].name === '류현진 골글06' && rot[0].qs && rot[0].dec === '' && rot[1].dec === '패');
  const tops = seriesTop([gsum, Object.assign({}, gsum, { n: 4, hl: [{ t: 'x', d: -0.5 }, { t: 'y', d: 0.05 }] })], 2);
  ok('시리즈 명장면 — 다섯 판에서 승리 확률이 가장 크게 움직인 순(− 도)', tops.length === 2 && tops[0].d === -0.5 && tops[0].n === 4 && tops[1].n === 2);
  let st = rcEmpty(243);
  const r = applyRun(st, { id: 'o1', at: '2026-12-05T03:00:00Z', kind: 'one', opp: 's243_001', oppTeam: '한화', oppLabel: '시즌 243 1위 한화', games: [gsum] });
  st = r.state;
  const x = st.rec.pit['오승환 골글05'], y = st.rec.pit['정우람 시그15'];
  ok('통산: 승패 · 득실 · 구단별 · 결정(승 · 홀드) · WPA', st.rec.w === 1 && st.rec.rf === 5 && st.rec.byTeam['한화'].w === 1 && x.W === 1 && y.HLD === 1 && st.rec.pit['류현진 골글06'].GS === 1
    && near(st.rec.bat['김도영 골글24'].WPA, 0.61) && near(x.WPA, 0.3));
  ok('명예의 전당 — 한 경기 최다 홈런 · 탈삼진 · 득점 · 점수 차 · WPA (누가 · 언제 · 누구 상대)', st.rec.best.hr.v === 1 && st.rec.best.hr.who === '김도영 골글24' && st.rec.best.k.v === 6
    && st.rec.best.runs.v === 5 && st.rec.best.margin.v === 1 && near(st.rec.best.wpa.v, 0.61) && st.rec.best.wpa.opp === '시즌 243 1위 한화');
  ok('통산: 연장승 · 1점 차 승 · 3점 차 역전은 대역전(4점) 아님 · 연습 1경기 수', st.rec.extraW === 1 && st.rec.oneRunW === 1 && st.rec.comeback === 0 && st.practice.one === 1);
  ok('업적: 연장 승부사 · 클러치 히어로(WPA 0.5 이상) · 스킬 1번(10번 목표)', r.fresh.includes('extra') && r.fresh.includes('clutch') && achProgress(st, ACH_BY.flip10).join() === '1,10');
  const cg = gameSummary(Object.assign({}, res, { score: [3, 0], box: { bat: res.box.bat, pit: [[Pp('류현진 골글06', 'SP', { outs: 27, er: 0, r: 0 })], res.box.pit[1]] } }), 1);
  const rc = applyRun(rcEmpty(243), { id: 'o2', at: '2026-12-05T03:00:00Z', kind: 'one', opp: 'v243_1000', oppTeam: 'SSG', games: [cg] });
  ok('완투승 · 완봉승', rc.state.rec.cgW === 1 && rc.state.rec.sho === 1 && rc.fresh.includes('cg') && rc.fresh.includes('shutout'));
  /* 희귀 · 전설 업적은 강한 상대만 — 100등 이상 도장(가상 덱) · in100 덱 */
  const big = Object.assign({}, gsum, { score: [12, 0], hr: [3, 0], rare: ['노히트노런', '한 경기 3홈런', '팀 완봉'] });
  const vsLow = applyRun(rcEmpty(243), { id: 'r1', at: '2026-12-05T03:00:00Z', kind: 'one', opp: 'v243_1000', oppTeam: 'SSG', games: [big] });
  const vsTop = applyRun(rcEmpty(243), { id: 'r2', at: '2026-12-05T03:00:00Z', kind: 'one', opp: 'v243_10', oppTeam: '삼성', games: [big] });
  ok('약한 도장 상대 — 완봉승은 세고 타선 폭발 · 홈런 쇼 · 진기록은 안 셈', vsLow.fresh.includes('shutout') && !vsLow.fresh.some((z) => ['ten', 'hr3', 'rare'].includes(z)) && vsLow.state.rec.rare === 0);
  ok('강한 상대 — 셋 다 · 진기록은 노히트 · 3홈런만(팀 완봉은 아님)', ['ten', 'hr3', 'rare'].every((z) => vsTop.fresh.includes(z)) && vsTop.state.rec.rare === 2);
  ok('강한 상대 판정 — in100 덱 · 100 · 10 · 1위 도장', isIn100('s243_001') && isStrongOpp('s243_001') && isStrongOpp('v243_100') && isStrongOpp('v243_1') && isStrongOpp('v243_10')
    && !isStrongOpp('v243_1000') && !isStrongOpp('v243_300') && !isStrongOpp('bd_E') && !isStrongOpp(''));
  const bc = batCalc({ PA: 10, AB: 8, H: 3, '2B': 1, '3B': 0, HR: 1, BB: 2, HBP: 0, SF: 0, K: 2 });
  ok('타격: 타율 · 출루율 · 장타율 · BABIP · OPS+', near(bc.avg, 0.375) && near(bc.obp, 0.5) && near(bc.slg, 0.875) && near(bc.babip, 2 / 5) && bc.opsP === Math.round(100 * (0.5 / 0.271 + 0.875 / 0.322 - 1)));
  const pc = pitCalc({ outs: 27, er: 3, h: 6, bb: 2, k: 9, hr: 1 });
  ok('투구: 평균자책 · WHIP · K/9 · FIP', near(pc.era, 3) && near(pc.whip, 8 / 9) && near(pc.k9, 9) && near(pc.fip, (13 + 6 - 18) / 9 + 2.25));
  ok('득실로 본 승률(1.83)', near(pythag(100, 100), 0.5) && pythag(0, 0) === null && pythag(120, 100) > 0.5);
  ok('이닝 글', ipText(20) === '6.2' && ipText(18) === '6');
}

console.log('\n[3-2. 이 경기에서 늘 켜진 스킬(화면 거르기)]');
{
  const S = (side, who, skill, kind) => ({ side, who, skill, kind, why: '' });
  const pa = (bat, pit, sk) => ({ bat, pit, ev: 'GO', skills: sk });
  const plays = [];
  for (let i = 0; i < 5; i++) plays.push(pa('A', 'P', [S(0, 'A', '우타해결사(우타)', '상대'), ...(i < 2 ? [S(0, 'A', '백전노장', '상황')] : []), S(0, 'A', '정밀타격', '상시')]));
  for (let i = 0; i < 3; i++) plays.push(pa('B', 'P', [S(0, 'B', '집중력', '상황')]));
  const al = alwaysOf({ plays });
  ok('그 선수 타석 90% 이상(4타석 이상) 켜진 상황 · 상대 스킬만 거른다', al['0|A|우타해결사(우타)'] === 1 && !al['0|A|백전노장'] && !al['0|A|정밀타격'] && !al['0|B|집중력']);
  ok('빈 경기도 받는다', Object.keys(alwaysOf({})).length === 0 && Object.keys(alwaysOf(null)).length === 0);
}

console.log('\n[4. 글 · 이름]');
{
  ok('문자 중계 — 엔진 문장 틀과 같음', playText({ ev: 'HR', b0: [1, 1, 1], dist: 121, rbi: 4 }) === '만루 홈런(121m, 4타점)'
    && playText({ ev: '1B', pos: 'LF', rbi: 1 }) === '좌익수 쪽 안타, 1타점' && playText({ ev: 'GO', pos: 'SS', dp: true }) === '유격수 땅볼 (병살)'
    && playText({ ev: 'FO', pos: 'CF', sf: true, rbi: 1 }) === '중견수 뜬공 (희생플라이, 1타점)' && playText({ ev: 'K' }) === '삼진' && playText({ ev: 'BB', rbi: 1 }) === '볼넷, 1타점'
    && playText({ ev: 'sb', runner: '김도영 골글24' }) === '김도영 2루 도루 성공' && playText({ ev: '2B', pos: 'RF', walkoff: true }) === '우익수 쪽 2루타 — 끝내기!');
  ok('주자 · 아웃', baseText(1, [null, 'a', 'b']) === '1사 2·3루' && baseText(0, ['a', 'b', 'c']) === '0사 만루' && baseText(2, [null, null, null]) === '2사');
  ok('이름표 나누기 · 스킬 꼬리 떼기', pName('김도영 골글24') === '김도영' && pCard('김도영 골글24') === '골글24' && skName('정밀타격(타순O)') === '정밀타격' && skName('백전노장') === '백전노장');
  ok('해설 한 줄', oddsWord(0.75).includes('한 수 위') && oddsWord(0.5).includes('팽팽') && oddsWord(0.2).includes('업적') && oddsWord(null) === '');
}

console.log('\n[5. 업적 25]');
{
  ok('25개 · 이름 겹침 없음 · 희귀도 세 가지', ACH.length === 25 && new Set(ACH.map((a) => a[0])).size === 25 && ACH.every((a) => ['일반', '희귀', '전설'].includes(a[4])));
  ok('묶음(도장 · 시리즈 · 경기 · 꾸준함)이 빠짐없이 이어진다', ACH_GROUP[0][1] === 0 && ACH_GROUP.every((g, i) => !i || g[1] === ACH_GROUP[i - 1][2]) && ACH_GROUP[ACH_GROUP.length - 1][2] === ACH.length);
  const st = rcEmpty(243);
  ok('빈 기록이면 아무것도 안 됨 · 진행은 [0, 목표]', ACH.every((a) => { const p = achProgress(st, a); return p[0] === 0 && p[1] >= 1; }));
  ok('1위 도장은 전설 · 도장 6개 업적', ACH_BY.d1[4] === '전설' && DOJO_KEYS.every((k) => ACH_BY['d' + k]));
}

console.log('\n[6. 지금 덱 → 엔진 입력 덱 (rcDeckSnapshot)]');
{
  H.__setSkillData(H.DEFAULT_SKILLS); H.__setScoreVer('v11');
  const BATS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'], SPS = ['SP1', 'SP2', 'SP3', 'SP4', 'SP5'];
  const players = [], lm = {};
  BATS.forEach((s, i) => { const id = 'b' + s; lm[s] = id; players.push({ id, name: '타자' + i, role: '타자', subPosition: s === 'DH' ? '1B' : s, hand: i === 3 ? '좌' : '우', stars: 5, cardType: '골든글러브', team: '기아', year: 2024,
    power: 95 + i, accuracy: 90, eye: 85, patience: 80, running: 70 + i, defense: 75, trainP: 16, trainA: 15, trainE: 14, trainN: 12, launchAngle: i === 0 ? 0 : 15, sLvManual: false,
    skill1: '정밀타격', skill2: '저니맨', skill3: '워크에식', pot1: 'S', pot2: 'A', potType1: '풀스윙', potType2: '클러치', pot3: 'B', potType3: '좌투선호', enhance: '9각성' }); });
  const pit = (s, pos, i) => { const id = 'p' + s; lm[s] = id; players.push({ id, name: '투수' + s, role: '투수', position: pos, subPosition: s, hand: i % 2 ? '좌' : '우', stars: 5, cardType: '시그니처', team: '기아', year: 2015,
    change: 90 + i, stuff: 88, control: 80, speed: 80, stamina: 60 + i, defense: 70, trainC: 16, trainS: 16, trainCtl: 12, sLvManual: false, skill1: '저니맨', skill2: '빅게임헌터', skill3: '파이어볼', pot1: 'A', pot2: 'B', enhance: '9각성' }); };
  SPS.forEach((s, i) => pit(s, '선발', i));
  ['RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6'].forEach((s, i) => pit(s, '중계', i));
  pit('CP', '마무리', 0);
  const sd = { teamName: '기아', bpcIdx: 4, batOrder: ['CF', 'SS', '1B', 'DH', 'LF', 'RF', '3B', 'C', '2B'], rpOrder: ['RP2', 'RP1', 'RP3', 'RP4', 'RP6', 'RP5'], rpOrderBpc: '2/2/2', natPit: '6렙', liveSetPo: 0 };
  const sd0 = JSON.stringify(sd);
  const r = H.rcDeckSnapshot(players, lm, sd);
  ok('다 찼으면 ok · 덱은 읽기만(sdState 안 바뀜)', r.ok && r.deck && JSON.stringify(sd) === sd0, r.missing);
  const pk = (s) => (lm[s] ? H.deckPl(H.mergePl(players.find((p) => p.id === lm[s])), Object.assign({}, sd)) : null);
  const sdc = Object.assign({}, sd), tsp = H.computeLineupSetDeck(pk, sdc), o = H.lineupOpts(sdc, tsp);
  ok('TOTAL = 라인업 화면 TOTAL', near(r.tot, H.calcLineupTotal(pk, sdc, o), 1e-6), [r.tot, H.calcLineupTotal(pk, sdc, o)]);
  const d = r.deck;
  const lb = H.lineupBat(pk('CF'), 'CF', sdc, o);
  ok('타순대로 · 첫 타자 능력치 = 라인업 화면 값(타순 스킬까지)', d.batters.map((b) => b.slot).join() === sd.batOrder.join() && near(d.batters[0].P, lb.power, 0.006) && near(d.batters[0].C, lb.accuracy, 0.006) && near(d.batters[0].site_score, lb.total, 0.006));
  ok('엔진 칸이 다 있다 (타자 P · C · E · Pa · Sp · D · LA, 투수 V · M · S · Ct · St · D)', d.batters.every((b) => ['P', 'C', 'E', 'Pa', 'Sp', 'D', 'LA', 'ovr'].every((k) => typeof b[k] === 'number'))
    && d.sp.concat(d.rp, [d.cp]).every((p) => ['V', 'M', 'S', 'Ct', 'St', 'D', 'ovr'].every((k) => typeof p[k] === 'number')));
  /* 주루 · 수비 · 지구력 — 기본 + 강화(인내 · 변화 줄) + 훈련 평균 + 덧붙이기 × 비 (12-06: 기본 + 강화만 넣던 첫 판은 게임 값보다 40 ~ 60 낮았다) */
  const cf = players.find((p) => p.id === 'bCF'), enhN = H.getEnhVal('골든글러브', '인내', '9각성'), enhC = H.getEnhVal('시그니처', '변화', '9각성');
  ok('주루 · 수비 — 기본 + 인내 강화 + 훈련(9 · 8)보다 크고 덧붙이기(세트덱 등)만큼 더', d.batters[0].Sp >= cf.running + enhN + 9 && d.batters[0].D >= cf.defense + enhN + 8 && d.batters[0].Sp - (cf.running + enhN + 9) < 40);
  const sp1 = players.find((p) => p.id === 'pSP1');
  ok('지구력 · 투수 수비 — 기본 + 변화 강화 + 훈련(9 · 6) 이상', d.sp[0].St >= sp1.stamina + enhC + 9 && d.sp[0].D >= sp1.defense + enhC + 6 && Number.isInteger(d.sp[0].St));
  ok('발사각을 모르면 12(엔진 기본) · 잠재 6칸 = [1, 2, , , , 각성]', d.batters.find((b) => b.slot === 'C').LA === 12 && d.batters[0].pots.join('|') === 'S|A||||B');
  ok('스킬 = [이름, 실제 레벨] · 이름표 = 이름 + 카드 줄임말 + 연도', d.batters[0].skills.length === 3 && d.batters[0].skills.every((s) => typeof s[0] === 'string' && s[1] > 0) && d.batters[0].name === '타자6 골글24' && d.sp[0].name === '투수SP1 시그15');
  ok('중계 = 등판 순서대로 · 조 = 편성 구간(2/2/2 → W W C C L L)', d.rp.map((p) => p.slot).join() === 'RP2,RP1,RP3,RP4,RP6,RP5' && d.rp.map((p) => p.group).join('') === 'WWCCLL' && d.bpc.join() === '2,2,2');
  ok('팀 버프 레벨 숫자 · 전술 두 칸 · 마무리', d.buffs.natPit === 6 && d.buffs.natBat === 0 && d.tactic.length === 2 && d.cp.role === 'CP' && d.sp.every((p) => p.role === 'SP'));
  const h1 = snapHash(d), d2 = JSON.parse(JSON.stringify(d)); d2.batters[2].P += 1;
  ok('스냅숏 열쇠 — 같은 덱이면 같고, 능력치 1 이 달라도 바뀐다', h1 === snapHash(JSON.parse(JSON.stringify(d))) && h1 !== snapHash(d2) && /^[0-9a-f]{8}$/.test(h1));
  const lm2 = Object.assign({}, lm); delete lm2.SS; delete lm2.SP3;
  const r2_ = H.rcDeckSnapshot(players, lm2, sd);
  ok('빈 자리가 있으면 ok 아님 · 빈 자리 목록', !r2_.ok && r2_.missing.join() === 'SS,SP3');
  /* 옛 이름 · 띄어쓰기만 다른 이름은 사이트 점수 계산과 같은 이름으로 보낸다(12-07 — 실제 저장 덱 3,988벌: 엔진이 모르는 스킬이 있는 덱 4.3% → 1.9%) */
  const old = players.map((p) => (p.id === 'pSP2' ? Object.assign({}, p, { skill1: '언터처블' }) : p.id === 'bCF' ? Object.assign({}, p, { skill3: '홈어드벤티지' }) : p));
  const r3 = H.rcDeckSnapshot(old, lm, sd), nm3 = (x) => (x.skills || []).map((s) => s[0]);
  ok('옛 스킬 이름은 사이트 표 이름으로(언터처블 → 언터쳐블 · 홈어드벤티지 → 홈어드밴티지)', r3.ok && nm3(r3.deck.sp[1]).includes('언터쳐블') && !nm3(r3.deck.sp[1]).includes('언터처블')
    && nm3(r3.deck.batters.find((b) => b.slot === 'CF')).includes('홈어드밴티지') && nm3(r3.deck.sp[0]).join() === nm3(d.sp[0]).join(), [nm3(r3.deck.sp[1]), nm3(r3.deck.batters.find((b) => b.slot === 'CF'))]);
}

console.log('\n[7. 화면 연결]');
{
  const dm = read('src/deck-manager.jsx'), ui = read('src/ranker-dojo.jsx'), api = read('src/ranker-dojo-api.js'), sql = read('supabase/ranker_dojo.sql'), help = read('src/help-guide.jsx');
  const list = JSON.parse(read('public/rc/dojo.json'));
  ok('연구소 하위 탭 · 지연 받기 · NEW 는 공개된 뒤에만(그 전엔 선수 연구소 NEW 그대로)', /\["dojo", "⚔️ 랭커 도장깨기"/.test(dm) && /import\("\.\/ranker-dojo\.jsx"\)/.test(dm)
    && /var LAB_LATEST = RC_PUBLIC \? "dojo-1205" : "player-1130";/.test(dm) && /t\[0\] === LAB_NEW_TAB && p\.labNew/.test(dm) && /subV === LAB_NEW_TAB && p\.labNew/.test(dm));
  ok('도장깨기 탭은 공개됐거나 관리자일 때만 · 관리자 혼자 볼 땐 딱지 · 화면에 미리 보기 알림', /\.filter\(function \(t\) \{ return t\[0\] !== "dojo" \|\| dojoOn; \}\)/.test(dm) && /var dojoOn = rcVisible\(p\.isAdmin\)/.test(dm)
    && /<LabHub guest=\{isGuestUid\(userId\)\} isAdmin=\{isAdmin\}/.test(dm) && /preview=\{!RC_PUBLIC\}/.test(dm) && /if \(p\.preview\) notes\.push/.test(ui) && /미니게임 — 5판 3승 · 문자 중계/.test(dm) && !/3선승/.test(dm));
  ok('설명서 — 도장깨기 항목은 공개됐을 때만(꺼진 항목은 빠짐)', /RC_PUBLIC && \{ h: "⚔️ 랭커 도장깨기/.test(help) && /GUIDE\.forEach\(function \(s\) \{ s\.items = s\.items\.filter\(Boolean\); \}\);/.test(help) && /intro: RC_PUBLIC \? "세 탭이 있어요/.test(help) && !/TOTAL 이 같은 덱|가상 덱/.test(help) && !/가상 덱/.test(ui));
  ok('앱이 연구소에 덱 설정 · 계정을 넘긴다', /<LabHub [^\n]*sdState=\{sdStateWithTeam\} userId=\{userId\}/.test(dm));
  ok('도장 목록 — 6곳 순서 · 가상 덱 id(v{시즌}_) · 연습 상대 100(s{시즌}_) · 대역 표시 없음 · 시즌 ' + list.season, list.dojos.map((d) => d.key).join() === DOJO_KEYS.join()
    && list.dojos.every((d) => d.deck === 'v' + list.season + '_' + d.key && d.team && d.bats.length === 9 && !('standin' in d) && !('rank' in d))
    && list.practice.length === 100 && list.practice.every((x) => new RegExp('^s' + list.season + '_\\d{3}$').test(x.deck)));
  ok('도장 목록 시즌 244(12-08 사용자) · 1000등 → 1위 TOTAL 이 차례로 높아짐', list.season === 244 && list.dojos.every((d, i) => !i || d.tot > list.dojos[i - 1].tot), list.dojos.map((d) => d.tot));
  ok('도장 목록엔 능력치 · 스킬 효과가 없다(엔진 서버 전용)', !/"P":|"site_score"|"skills"/.test(read('public/rc/dojo.json')));
  ok('엔진 주소는 빌드 값(VITE_RC_ENGINE_URL) · 없으면 /api/rc · 시리즈는 5판', /VITE_RC_ENGINE_URL/.test(api) && /"\/api\/rc"/.test(api) && /op: "series"[^\n]*games: games/.test(api));
  ok('저장 표는 본인 줄만(RLS) · 권한을 따로 준다', /enable row level security/.test(sql) && (sql.match(/user_id = auth\.uid\(\)/g) || []).length >= 3 && /grant select on public\.rc_dojo to authenticated/.test(sql));
  ok('상시 스킬은 타석마다 안 띄운다(상황 · 상대만 — 12-04 규칙)', /isCut = function \(s\) \{ return s && \(s\.kind === "상황" \|\| s\.kind === "상대"\)/.test(ui));
  ok('하루 3번은 결과를 받자마자 기록(차감) · 그다음 승부 예측 · 업적 알림은 다 공개한 뒤(미리 알려 주지 않게)', /var startSeries = [\s\S]{0,1800}return commit\(run, true\)/.test(ui) && /reveal: 0, pred: null/.test(ui) && /S\.reveal < S\.sums\.length\) return;\s+setSeries\(Object\.assign\(\{\}, S, \{ toastShown: true \}\)\); setToast\(S\.fresh\)/.test(ui));
  ok('게스트는 로그인 안내 한 장만 · 화면 글에 게스트 말이 없다', /if \(p\.guest \|\| !p\.userId\) return <DojoGate/.test(ui) && !/"[^"\n]*게스트[^"\n]*"/.test(ui) && !/게스트/.test(help.split('⚔️ 랭커 도장깨기 — ')[1].split(']')[0]));
  ok('선발 결과는 선발승 · 선발패(승투 아님) · 상대 공격(말) 장면엔 "상대" — 명장면 4곳', /x\.dec === "승" \? " · 선발승"/.test(ui) && !/"투"/.test(ui)
    && /var hlTxt = function \(t, h\) \{ var s = clean\(t\); return h === "B" \? s\.replace\("— ", "— 상대 "\)/.test(ui) && (ui.match(/hlTxt\(/g) || []).length >= 4 && !/\{clean\(h\.t\)\}|clean\(hl\.t\)|\{clean\(h\.text\)\}/.test(ui));
  ok('배치 폭은 바깥 폭으로 잰다(안쪽 폭이면 768 근처에서 폰 ↔ 태블릿 배치가 떨림)', /new ResizeObserver\(function \(\) \{ var w = el\.getBoundingClientRect\(\)\.width;/.test(ui) && !/contentRect/.test(ui));
  ok('예측 고르는 동안 다섯 판은 봉인(선발 매치업 · ? : ?) · 공개 중엔 다음 판만 눌러서 연다', /aria-label=\{asking \? "봉인된 다섯 판" : "다섯 판"\}/.test(ui) && /"\? : \?"/.test(ui)
    && /nxt = !asking && i === S\.reveal/.test(ui) && /className="rcd-gm seal next" onClick=\{function \(\) \{ setSeries\(Object\.assign\(\{\}, S, \{ reveal: S\.reveal \+ 1 \}\)\); \}\}/.test(ui));
  ok('허브 — 다음 도장 큰 단추가 바로 도전 · 도장 길 · 처음 안내(한 번 닫으면 이 기기에선 안 나옴)', /<NextDojo d=\{nd\}[^\n]*\n\s*onStart=\{function \(\) \{ startSeries\(nd\); \}\}/.test(ui) && /<DojoPath list=\{list\}/.test(ui)
    && /localStorage\.getItem\("rcd-intro"\) !== "1"/.test(ui) && /localStorage\.setItem\("rcd-intro", "1"\)/.test(ui) && /showIntro = intro && !st\.series\.length/.test(ui));
  ok('경기 전 — VS · 선발 맞대결(1 ~ 5차전 + 마무리) · 타순 맞대결(1 ~ 9번)', /function MatchTables\(p\)/.test(ui) && /\[0, 1, 2, 3, 4\]\.map\(function \(i\) \{ var a = me\.sp\[i\], b = os\[i\];/.test(ui) && /me\.batters\.map\(function \(a, i\) \{ var b = ob\[i\];/.test(ui) && /className="rcd-vs"/.test(ui));
  ok('시리즈 결과 — 격파면 큰 도장 · 실패면 가장 아까운 판 · 다시 도전 성공 확률', /all && fin\.won \? <div className="rcd-bigseal"/.test(ui) && /가장 아까운 판 — /.test(ui) && /다시 도전하면 성공 확률 /.test(ui));
  ok('그래픽 자리 — src/rc-graphics/index.js 가 있을 때만 🎬 · 무대(없으면 안 보임) · 시리즈 명장면은 타석으로 다시 찾는다(h.n = 몇 차전)', /import\.meta\.glob\(\["\.\/rc-graphics\/index\.js", "\.\/rc-graphics\/index\.jsx"\]\)/.test(ui)
    && /var GFX_ON = !!GFX_LOAD;/.test(ui) && /\{GFX_ON \? <GfxStage /.test(ui) && /var openGfx = GFX_ON \?/.test(ui) && /playIdx\(gm\.plays \|\| \[\], \{ i: h\.i, h: h\.h, bat: h\.bat, ev: h\.ev \}\)/.test(ui)
    && /m\.mountHighlight\(ref\.current, \{ game: p\.game, n: p\.n,/.test(ui));
  ok('스킬이 켜진 이유 글도 카드 줄임말을 뺀다(로맥 시그18 → 로맥) — 4곳', (ui.match(/clean\((s|c|d|turn)\.why\)/g) || []).length === 4);
  ok('게임에서 나올 수 없는 덱(TOTAL > 10,500)은 엔진에 안 보내고 고쳐 달라고 알린다', RC.totMax === 10500 && /tooBig = !!\(deck0 && deck0\.tot > RC\.totMax\)/.test(ui) && /var deck = tooBig \? null : deck0;/.test(ui) && /📋 덱 숫자 확인하러 가기/.test(ui));
  ok('5판 3승 — 화면 · 설명서에 3선승이 남지 않음', !/3선승/.test(ui) && !/3선승/.test(help) && /5판 3승/.test(ui) && /5판 3승/.test(help));
}

console.log('\n[8. 공개 스위치 · 상황판 · 명장면 찾기]');
{
  const src = read('src/rc-flag.js');
  const flag = async (env) => {
    const f = new URL('./_rcflag_' + Math.random().toString(36).slice(2) + '.mjs', import.meta.url);
    fs.writeFileSync(f, src.replace('(typeof import.meta !== "undefined" && import.meta.env)', '(' + JSON.stringify(env) + ')'));
    try { return await import(f.href); } finally { fs.unlinkSync(f); }
  };
  const a = await flag({}), b = await flag({ VITE_RC_ENGINE_URL: 'https://rc.example/api' }), c = await flag({ VITE_RC_ENGINE_URL: 'https://rc.example/api', VITE_RC_OPEN: '0' }), e = await flag({ VITE_RC_OPEN: '1' });
  ok('엔진 주소가 없으면 관리자만 · 있으면 모두 · OPEN=0 이면 엔진이 있어도 관리자만 · OPEN=1 이면 모두', !a.RC_PUBLIC && !a.rcVisible(false) && a.rcVisible(true) && b.RC_PUBLIC && b.rcVisible(false)
    && !c.RC_PUBLIC && !c.rcVisible(false) && c.rcVisible(true) && e.RC_PUBLIC && !e.RC_ENGINE_SET);
  const g = await flag({ VITE_RC_ENGINE_URL: ' https://rc.example/api ', VITE_RC_OPEN: ' 0 ' }), h = await flag({ VITE_RC_ENGINE_URL: '   ' });
  ok('값 앞뒤 빈칸은 무시 — OPEN " 0 " 도 관리자만 · 빈칸뿐인 엔진 주소는 없는 것(12-08)', g.RC_ENGINE_SET && !g.RC_PUBLIC && !g.rcVisible(false) && g.rcVisible(true) && !h.RC_ENGINE_SET && !h.RC_PUBLIC);
  const ui = read('src/ranker-dojo.jsx');
  const grab = (name) => { const i = ui.indexOf('function ' + name + '('); let d = 0, j = ui.indexOf('{', i); for (let k = j; k < ui.length; k++) { if (ui[k] === '{') d++; else if (ui[k] === '}') { d--; if (!d) return ui.slice(i, k + 1); } } return ''; };
  const sitAt = new Function(grab('sitAt') + '; return sitAt;')(), playIdx = new Function(grab('playIdx') + '; return playIdx;')();
  const plays = [
    { ev: 'inn', i: 1, h: 'T', p: 'P1', score: [0, 0] },
    { i: 1, h: 'T', o0: 0, b0: [null, null, null], bat: 'A', pit: 'P1', ev: '1B', o1: 0, b1: ['A', null, null], s1: [0, 0] },
    { i: 1, h: 'T', o0: 0, b0: ['A', null, null], bat: 'B', pit: 'P1', ev: 'HR', o1: 0, b1: [null, null, null], s1: [2, 0] },
    { i: 1, h: 'T', o0: 0, b0: [null, null, null], bat: 'C', pit: 'P1', ev: 'K', o1: 1, b1: [null, null, null], s1: [2, 0] },
    { ev: 'inn', i: 1, h: 'B', p: 'Q1', score: [2, 0] },
    { i: 1, h: 'B', o0: 0, b0: [null, null, null], bat: 'X', pit: 'Q1', ev: '2B', o1: 0, b1: [null, 'X', null], s1: [2, 0] }];
  const s0 = sitAt({ plays }, 0), s2 = sitAt({ plays }, 3), s4 = sitAt({ plays }, 5), s6 = sitAt({ plays }, 6);
  ok('상황판 — 시작 전 0 : 0 · 홈런 뒤 2 : 0 주자 없음 · 말 공격 시작 = 0아웃 빈 루 · 2루타 뒤 2루', s0.sc.join() === '0,0' && !s0.last && s2.sc.join() === '2,0' && s2.b.every((x) => !x) && s2.last.bat === 'B'
    && s4.h === 'B' && s4.o === 0 && !s4.last && s6.b[1] === 'X' && s6.o === 0 && s6.last.ev === '2B');
  ok('명장면 → 타석 순번 — n 이 있으면 그것, 없으면 이닝 · 초말 · 타자 · 결과로 · 없으면 −1', playIdx(plays, { n: 3 }) === 3 && playIdx(plays, { i: 1, h: 'T', bat: 'B', ev: 'HR' }) === 2
    && playIdx(plays, { i: 1, h: 'B', bat: 'X' }) === 5 && playIdx(plays, { i: 2, h: 'T', bat: 'B', ev: 'HR' }) === -1);
}

console.log('\n[9. 이용 자격 — 인증 계정 · 인증 등수로 덱 점수 상한 (12-07 사용자)]');
{
  /* 사이트 랭챌 예상 구간표(코드 표)를 그대로 읽어 쓴다 — 표를 바꾸면 상한도 같이 바뀐다 */
  const dm = read('src/deck-manager.jsx');
  const blk = dm.slice(dm.indexOf('var RANK_TIERS_CODE = ['), dm.indexOf('];', dm.indexOf('var RANK_TIERS_CODE = [')));
  const rows = [...blk.matchAll(/\{ n: "(in\d+)", cut: (\d+), safe: (\d+) \}/g)].map((m) => ({ n: m[1], cut: +m[2], safe: +m[3] }));
  ok('구간표 13줄을 읽음(in10 ~ in3000 · 12-21 in70 · in1500 더함)', rows.length === 13 && rows[0].n === 'in10' && rows[12].n === 'in3000', rows.map((r) => r.n));
  ok('구간표 커트 위치의 값 그대로(in1000 = 8510 · in3000 = 8200)', near(rcTotAtRank(1000, rows), 8510) && near(rcTotAtRank(3000, rows), 8200) && rcTotAtRank(5, rows) === null);
  const caps = [60, 100, 300, 1000, 3000, 10000, 50000].map((r) => rcCapOf(r, rows));
  ok('상한은 등수가 낮을수록 낮다(모두 10점 단위)', caps.every((c, i) => i === 0 || c < caps[i - 1]) && caps.every((c) => c % 10 === 0), caps);
  ok('사용자 결정 — 인증 등수 그 자리 보통 점수 + 300: 1,000위 8,810 · 3,000위 8,500 · 10,000위 8,150 (12-21 구간표)', RC_CAP.F === 1 && RC_CAP.plus === 300 && rcCapOf(1000, rows) === 8810 && rcCapOf(3000, rows) === 8500 && rcCapOf(10000, rows) === 8150, [rcCapOf(1000, rows), rcCapOf(3000, rows), rcCapOf(10000, rows)]);
  ok('최상위(인증 10위 안)는 상한 없음 · 11위부터 상한 · 인증 등수가 없으면 ' + RC_CAP.noRank + '위로 셈', rcCapOf(10, rows) === Infinity && rcCapOf(1, rows) === Infinity && rcCapOf(11, rows) < Infinity && rcCapOf(null, rows) === rcCapOf(RC_CAP.noRank, rows));
  const G9 = (o) => rcGate(Object.assign({ rows }, o));
  ok('관리자는 늘 통과(인증 · 상한 없음)', G9({ admin: true }).st === 'ok' && G9({ admin: true, login: true, verified: false, tot: 9999 }).st === 'ok');
  ok('로그인 안 됨 → login · 인증 안 됨 → verify · 심사 중 → pending', G9({}).st === 'login' && G9({ login: true }).st === 'verify' && G9({ login: true, pending: true }).st === 'pending');
  ok('인증 계정 · 상한 안 → ok(상한도 알려 줌 · 딱 상한이면 통과)', G9({ login: true, verified: true, rank: 3000, tot: 8450 }).st === 'ok' && G9({ login: true, verified: true, rank: 3000, tot: 8500 }).st === 'ok' && G9({ login: true, verified: true, rank: 3000, tot: 8500 }).cap === 8500);
  ok('상한을 넘으면 reverify(등수 갱신 심사 중이면 pending 표시)', G9({ login: true, verified: true, rank: 3000, tot: 8510 }).st === 'reverify' && G9({ login: true, verified: true, rank: 3000, tot: 9000, pending: true }).pending === true);
  ok('덱 TOTAL 을 아직 모르면(빈 라인업) 막지 않음 — 라인업 안내가 따로 뜬다', G9({ login: true, verified: true, rank: 90000 }).st === 'ok');
}

console.log('\n[10. 화면 연결 — 이용 자격 · 등수 갱신 (12-07)]');
{
  const dm = read('src/deck-manager.jsx'), rd = read('src/ranker-dojo.jsx'), av = read('src/account-verify.jsx'), va = read('src/verify-api.js'), api = read('src/ranker-dojo-api.js');
  const sql = read('supabase/ranker_dojo_verify.sql');
  ok('연구소 → 도장깨기에 관리자 · 인증 창 열기 · 인증 다시 읽기 · 구간표를 넘김', /<RankerDojoPage[^>]*isAdmin=\{p\.isAdmin\} onVerify=\{p\.onVerify\} verifySeq=\{p\.verifySeq\} rankTiers=\{rankTiersOf\(p\.skills \|\| SKILL_DATA\)\}/.test(dm));
  ok('App → 연구소: 구글 로그인일 때만 인증 창 열기 · 창을 닫으면 verifySeq 가 오름', /onVerify=\{isGoogle\?function\(start\)\{openVerify\(false,start\);\}:null\} verifySeq=\{verifySeq\}/.test(dm) && /setVerifySeq\(function\(n\)\{return n\+1;\}\)/.test(dm) && /<VerifyModal open=\{verifyOpen\}[^>]*start=\{verifyStart\}/.test(dm));
  ok('도장깨기 — rcGate 로 판정 · 막히면 문(renderGate) · 기록 · 업적은 볼 수 있음 · 엔진 계산(ready · 승률)은 통과했을 때만', /rcGate\(\{ login: acct\.login/.test(rd) && /body = renderGate\(\)/.test(rd) && /view\.k !== "records" && view\.k !== "ach"/.test(rd) && /list && st && allowed\)/.test(rd) && /snapKey && allowed \?/.test(rd));
  ok('도장깨기 — 엔진이 auth 로 막으면 그 까닭으로 문을 닫고 다시 읽음(승률 · 도전 · 연습 4곳)', (rd.match(/authStop\(e\)/g) || []).length === 4);
  ok('도장깨기 — 기록 시즌은 도장 목록(dojo.json)의 시즌(사이트 in100 최신 시즌과 따로 — 12-08 사이트 244 · 도장 243) · 목록 전엔 안 읽음', /var season = \(list && list\.season\) \|\| 0;/.test(rd) && !/p\.tools && p\.tools\.season/.test(rd) && /if \(!season\) return function \(\) \{ alive = false; \};/.test(rd));
  ok('계정 인증 창 — start 로 바로 열기 · 등수 갱신 화면 · 심사 카드에 표시', /p\.start === "form" \|\| p\.start === "reverify"/.test(av) && /view === "reverify" && acc/.test(av) && /a\.checks && a\.checks\.reverify/.test(av) && /📈 등수 갱신/.test(av));
  ok('verify-api — gv_reverify 부름 · 내 신청에 checks · 심사 목록에 지금 인증 등수(prev)', /rpc\('gv_reverify', \{ p_shot: path, p_checks: checks \|\| null \}\)/.test(va) && /created_at,reviewed_at,checks'/.test(va) && /linked_at,prev'\)/.test(va));
  ok('엔진 부르기 — 로그인 정보(Authorization · apikey)를 붙임 · rcMyAccount 는 본인 연결 · 마지막 신청만', /h\.Authorization = "Bearer " \+ t/.test(api) && /h\.apikey = ENV\.VITE_SUPABASE_ANON_KEY/.test(api) && /from\("game_accounts"\)\.select\("prev,linked_at"\)\.eq\("user_id", u\.id\)/.test(api));
  ok('SQL — gv_reverify 는 연결된 사람만 · 닉네임 · 구단은 연결 그대로 · checks.reverify · 로그인한 사람만 부름', /if not found then raise exception '게임 계정 인증을 먼저/.test(sql) && /values \(me, acc\.nickname, acc\.team, p_shot, chk \|\| jsonb_build_object\('reverify', true\)\)/.test(sql) && /grant execute on function public\.gv_reverify\(text, jsonb\) to authenticated/.test(sql));
}

console.log('\n[9. 12-09 개선 — 승부 스킬 값어치 · 기록 명장면 · 화면]');
{
  // 4번 — '이 스킬이 승부를 바꿨다' = 승리 확률 몫 × 스킬 값어치(사이트 스킬 점수 ÷ 20, 0.3 ~ 1.5)
  ok('스킬 값어치 배율 — 점수 ÷ 20 · 0.3 ~ 1.5 · 모르면 1', skillWorth(20) === 1 && skillWorth(2) === 0.3 && skillWorth(60) === 1.5 && skillWorth(null) === 1 && skillWorth(0) === 1);
  const g2 = { n: 1, r: 'W', score: [3, 2], dsk: [{ side: 0, who: 'a', skill: '낮은스킬', gain: 0.3 }, { side: 0, who: 'b', skill: '높은스킬', gain: 0.2 }] };
  const val = (d) => (d.skill === '낮은스킬' ? 5 : 30);
  ok('값어치를 모르면 예전처럼 몫이 큰 스킬', seriesTurn([g2]).skill === '낮은스킬');
  ok('값어치를 알면 낮은 스킬(5점)보다 높은 스킬(30점) — 0.3 × 0.3 < 0.2 × 1.5', seriesTurn([g2], val).skill === '높은스킬');
  // 5번 — 기록에 남기는 명장면 한 줄 + 합계 → 작은 경기가 그래픽 셈(context)과 같은 숫자
  const P = [{ ev: 'inn', i: 1, h: 'T' },
    { i: 1, h: 'T', bat: 'A', pit: 'X', ev: '1B', s0: [0, 0], s1: [0, 0], pc: 4.2 },
    { i: 1, h: 'T', bat: 'B', pit: 'X', ev: 'HR', s0: [0, 0], s1: [2, 0], pc: 3.4 },
    { i: 1, h: 'B', bat: 'C', pit: 'Y', ev: 'GO', s0: [2, 0], s1: [2, 0], pc: 3.1 },
    { i: 2, h: 'T', bat: 'A', pit: 'X', ev: 'GO', s0: [2, 0], s1: [2, 0], pc: 2.6 },
    { i: 2, h: 'B', bat: 'D', pit: 'Y', ev: '2B', s0: [2, 0], s1: [2, 1], pc: 4.0 },
    { i: 3, h: 'T', bat: 'B', pit: 'X', ev: 'BB', s0: [2, 1], s1: [2, 1], pc: 5.5 },
    { i: 3, h: 'T', bat: 'A', pit: 'X', ev: 'HR', s0: [2, 1], s1: [4, 1], pc: 3.3, skills: [{ side: 0, who: 'A', skill: '백전노장', kind: '상황' }], wp0: 0.5, wp1: 0.8 },
    { i: 3, h: 'B', bat: 'C', pit: 'Y', ev: 'K', s0: [4, 1], s1: [4, 1], pc: 4.1 }];
  P.forEach((x, k) => { x.n = k; });
  const game = { seed: 't:1', score: [4, 1], plays: P, highlights: [{ n: 7, wp0: 0.5, wp1: 0.8 }],
    teams: [{ club: '기아', bats: [{ name: 'A', pname: 'A', club: '기아', pos: 'CF', slot: 1, skills: [{ name: '백전노장', lv: 8, kind: '상황', text: '…' }] }, { name: 'B', pname: 'B', club: '기아', pos: 'SS', slot: 2 }], pitchers: [{ name: 'Z', role: 'SP' }] },
      { club: '두산', bats: [{ name: 'C', pname: 'C', club: '두산', pos: 'C', slot: 1 }], pitchers: [{ name: 'X', pname: 'X', club: '두산', role: 'SP', hand: '좌' }, { name: 'Y', role: 'RP' }] }] };
  const v = vidOf(game, game.highlights[0]);
  ok('기록 명장면 — 그 타석 줄 + 합계(이닝 점수 · 팀 안타 · 그 타자 오늘 타수 · 안타 · 투구 수 · 뒤 타석 · 결승)', v && v.n === 7 && v.p.bat === 'A' && v.pre.line[0].join() === '2' && v.pre.line[1].join() === '0,1'
    && v.pre.hits.join() === '2,1' && v.pre.ab === 2 && v.pre.h === 1 && v.pre.pc === 16 && v.pre.tail === 1 && v.pre.hold === 1, v && v.pre);
  const ros = rosterOf(game.teams, [v]);
  ok('기록 선수 칸 — 타자는 모두 · 투수는 장면에 나온 사람만 · 스킬은 켜진 것만(글 포함)', ros[0].bats.length === 2 && ros[0].bats[0].skills[0].name === '백전노장' && !ros[0].bats[1].skills
    && ros[1].pitchers.length === 1 && ros[1].pitchers[0].name === 'X' && ros[1].pitchers[0].hand === '좌' && ros[0].pitchers.length === 0);
  const mini = vidGame(v, ros, game.seed, game.score);
  const a = gfxContext(game, 7, { team: '기아' }, { team: '두산' }), b = gfxContext(mini.game, mini.n, { team: '기아' }, { team: '두산' });
  const pick = (c) => JSON.stringify([c.board, c.bat.ab, c.bat.h, c.pit.pcBefore, c.pit.hand, c.gameEnd, c.s0, c.s1]);
  ok('작은 경기 = 원래 경기의 그래픽 셈(점수판 · 오늘 기록 · 투구 수 · 손 · 경기 끝) · 장면 순번도 같음', pick(a) === pick(b) && mini.n === 7, [pick(a), pick(b), mini.n]);
  // 양 팀에 같은 카드(같은 이름)가 있으면 그래픽은 둘 다 그 타자로 셈 — 안타는 팀마다 따로 남겨 팀 안타 수가 어긋나지 않게
  const P2 = [{ i: 1, h: 'T', bat: 'S', pit: 'Y', ev: '1B', s0: [0, 0], s1: [0, 0], pc: 4 }, { i: 1, h: 'B', bat: 'Q', pit: 'X', ev: 'GO', s0: [0, 0], s1: [0, 0], pc: 3 },
    { i: 2, h: 'T', bat: 'R', pit: 'Y', ev: 'GO', s0: [0, 0], s1: [0, 0], pc: 3 }, { i: 2, h: 'B', bat: 'S', pit: 'X', ev: 'HR', s0: [0, 0], s1: [0, 1], pc: 3, wp0: 0.5, wp1: 0.3 }];
  P2.forEach((x, k) => { x.n = k; });
  const game2 = { seed: 't:2', score: [0, 1], plays: P2, teams: [{ club: '기아', bats: [{ name: 'S', pos: 'LF', slot: 1 }, { name: 'R', pos: 'C', slot: 2 }], pitchers: [{ name: 'X', role: 'SP' }] },
    { club: '두산', bats: [{ name: 'S', pos: 'RF', slot: 1 }, { name: 'Q', pos: 'SS', slot: 2 }], pitchers: [{ name: 'Y', role: 'SP' }] }] };
  const v2 = vidOf(game2, { n: 3 }), m2 = vidGame(v2, rosterOf(game2.teams, [v2]), game2.seed, game2.score);
  ok('같은 이름 타자가 양 팀에 — 팀 안타 · 오늘 기록이 그래픽 셈과 같음', pick(gfxContext(game2, 3, {}, {})) === pick(gfxContext(m2.game, m2.n, {}, {})) && v2.pre.bh.join() === '1,0',
    [pick(gfxContext(game2, 3, {}, {})), pick(gfxContext(m2.game, m2.n, {}, {}))]);
  // 기록 — 연습 1경기도 최근 경기에 · 🎬 묶음은 최근 RC.keepVid 번만
  let st = rcEmpty(244);
  for (let k = 0; k < RC.keepVid + 2; k++) {
    const sum = gameSummary(Object.assign({}, game, { seed: 'o:' + k }), 1);
    st = applyRun(st, { id: 'o-' + k, at: '2026-12-09T0' + k + ':00:00Z', kind: 'one', season: 244, opp: 's244_001', oppTeam: '두산', oppLabel: '연습 · 두산', games: [sum], ros: ros }).state;
  }
  ok('연습 1경기 기록 — 새것이 앞 · 명장면 글 · 🎬 묶음은 최근 ' + RC.keepVid + '경기만', st.ones.length === RC.keepVid + 2 && st.ones[0].id === 'o-' + (RC.keepVid + 1) && !!st.ones[0].hl
    && st.ones.filter((x) => x.vid && x.ros).length === RC.keepVid && !st.ones[RC.keepVid].vid && !!st.ones[RC.keepVid].hl && st.practice.one === RC.keepVid + 2);
  // 100경기 분석 — 어워드(한 선수 여러 상은 'n관왕' 한 칸) · 약한 고리 · 진기록 묶음
  const B2 = (PA, AB, H, HR, RBI, SB, BB, OPS, AVG) => ({ PA, AB, H, '2B': 0, '3B': 0, HR, RBI, SB, BB, HBP: 0, K: 0, OPS, AVG });
  const m100 = { n: 100, batters: { 'A x': B2(420, 380, 130, 40, 110, 2, 40, 1.05, 0.342), 'B y': B2(410, 370, 100, 10, 60, 12, 40, 0.75, 0.27), 'C z': B2(400, 380, 80, 5, 40, 0, 20, 0.52, 0.211), 'D w': B2(30, 28, 5, 0, 1, 0, 2, 0.4, 0.18) },
    pitchers: { 'P1 a': { G: 20, GS: 20, outs: 390, er: 30, k: 150, ERA: 2.08 }, 'P2 b': { G: 20, GS: 20, outs: 360, er: 60, k: 120, ERA: 4.5 }, 'R1 c': { G: 60, GS: 0, outs: 180, er: 20, k: 70, ERA: 3.0 } },
    rare: [{ kind: '완봉', who: ['P1 a'] }, { kind: '완봉', who: ['P1 a'] }, { kind: '사이클링 히트', who: ['B y'] }] };
  const mA = manyAwards(m100, { batters: [{ name: 'C z', pos: '2B' }], sp: [{ name: 'P2 b', slot: 'SP2' }] });
  ok('100경기 어워드 — A 가 MVP · 홈런왕 · 타격왕 · 타점왕 = 4관왕 한 칸 · 도루왕 B · 탈삼진왕 · 에이스 P1 은 2관왕', mA.awards[0].who === 'A x' && mA.awards[0].multi === 4 && /^4관왕/.test(mA.awards[0].t)
    && mA.awards.some((x) => x.who === 'B y' && x.t === '도루왕') && mA.awards.some((x) => x.who === 'P1 a' && x.multi === 2), mA.awards.map((x) => x.t + ':' + x.who));
  ok('약한 고리 — 규정 타석 OPS 꼴찌(자리) · 선발 평균자책 꼴찌(번호) · 불펜 / 진기록은 종류마다 몇 번 · 누가', mA.weak[0].who === 'C z' && mA.weak[0].pos === '2B' && mA.weak[1].who === 'P2 b' && mA.weak[1].pos === 'SP2'
    && mA.weak[2].k === 'pen' && mA.rare[0].kind === '완봉' && mA.rare[0].n === 2 && mA.rare[0].who[0].join() === 'P1 a,2', [mA.weak, mA.rare]);
  // 화면 연결
  const dm = read('src/deck-manager.jsx'), ui = read('src/ranker-dojo.jsx');
  ok('라인업 위 — 가중치 세 줄(WeightRows) · 도장깨기 단추(볼 수 있는 사람만, 아니면 in100)', /<WeightRows w=\{wNow\} sp=\{wSp\} rp=\{wRp\}/.test(dm) && /var dojoBtnOn=rcVisible\(isAdmin\);/.test(dm)
    && /p\.onDojo \? <DojoBtn isNew=\{p\.dojoNew\} onClick=\{p\.onDojo\} \/> : p\.onIn100 && <In100Btn/.test(dm) && /onDojo=\{dojoBtnOn \? openDojo : null\}/.test(dm));
  ok('그래픽엔 작은 사진 · 스킬 값어치는 사이트 점수(getSkillScore)', /gphoto: function \(n, t\) \{ return cardPhoto\(getPhotoUrl\(n, t\)\); \}/.test(dm) && /skVal: function \(nm, lv, pt\) \{ return getSkillScore\(nm, lv, pt, false\); \}/.test(dm)
    && /function gfxPhoto\(t\)/.test(ui));
  ok('시리즈 2 ~ 5차전 그래픽에 선수 칸(+ 그 판 선발) — 명장면 · 중계 · 무대', /function withTeams\(g, teams\)/.test(ui) && /setGfx\(\{ game: withTeams\(gm, \(S\.games\[0\] \|\| \{\}\)\.teams\)/.test(ui)
    && /<GfxStage res=\{gres\}/.test(ui) && /<GfxModal game=\{gres\}/.test(ui) && /g\.sps/.test(ui));
  ok('중계 화면 PC — 위 한 줄 · 문자 중계 메인 · 오른쪽 🎬 창(자동 재생 · 30초 안전망) · 폰은 덮개 창', /className="rcd-gv"/.test(ui) && /<GfxInline key=\{vid\.key\}/.test(ui) && /localStorage\.getItem\("rcd-auto"\)/.test(ui)
    && /30000/.test(ui) && /<WpChart res=\{res\} upto=\{upto\} mob=\{p\.mob\} mini \/>/.test(ui) && /prefers-reduced-motion: reduce/.test(ui) && /inf\.paused && !inf\.ended/.test(ui));
  ok('기록 — 최근 경기(경기마다 명장면 · 🎬)', /<RecentGames st=\{st\}/.test(ui) && /vidGame\(g\.vid, ros, g\.seed, g\.sc\)/.test(ui));
}

console.log(`\n결과: ${pass} 통과 / ${fail} 실패\n`);
process.exit(fail ? 1 : 0);
