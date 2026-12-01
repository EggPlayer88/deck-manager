/* 선수 연구소 '랭커 사용' 시험 (src/player-lab-usage.js) — in100 판에서 카드마다 쓴 덱 수를 센다
   실행:  node test/player-lab-usage.test.mjs */
import fs from 'node:fs';
import { PLAB_USE_MIN, plabUseCount, plabUseOf } from '../src/player-lab-usage.js';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const id = (x) => x;

console.log('[1. 세기]');
{
  const snap = { season: 999, decks: [
    { team: '한화', slots: { SS: 'a', DH: 'b', SP1: 'c' }, bench: { BN1: 'z' } },
    { team: '한화', slots: { SS: 'a', DH: 'a', SP1: '', RP1: null } },
    { team: '롯데', slots: { DH: 'a' } },
    { team: '롯데' }, null, { slots: { SS: 'a' } }] };
  const d = plabUseCount(snap);
  ok('시즌', d.season === 999);
  ok('구단마다 덱 수 (구단이 없거나 빈 줄은 빼고, 자리가 빈 덱도 센다)', d.teams['한화'].n === 2 && d.teams['롯데'].n === 2 && Object.keys(d.teams).length === 2, d.teams);
  ok('한 덱에 같은 카드가 두 번 있어도 한 덱', d.teams['한화'].use.a === 2, d.teams['한화'].use);
  ok('후보 · 빈 자리는 안 센다', !('z' in d.teams['한화'].use) && !('' in d.teams['한화'].use) && !('null' in d.teams['한화'].use));
  const all = plabUseOf(d, '', id), han = plabUseOf(d, '한화', id);
  ok('전체 = 모든 구단 합 · 자리 상관없이', all.n === 4 && all.cnt.a === 3 && all.cnt.b === 1 && all.cnt.c === 1, all);
  ok('구단을 고르면 그 구단만', han.n === 2 && han.cnt.a === 2 && plabUseOf(d, '롯데', id).cnt.a === 1);
  ok('바뀐 카드 id 는 지금 id 로 합친다', plabUseOf(d, '', (x) => (x === 'b' ? 'c' : x)).cnt.c === 2);
  ok('원래 자료는 안 바뀐다', d.teams['한화'].use.a === 2 && d.teams['롯데'].use.a === 1);
  ok('없는 자료도 멈추지 않는다', plabUseOf(null, '', id).n === 0 && plabUseOf(null, '한화', id).n === 0 && Object.keys(plabUseCount(null).teams).length === 0);
}

console.log('[2. 덱이 적은 구단 숨기기]');
{
  const mk = (n) => plabUseCount({ season: 1, decks: Array.from({ length: n }, () => ({ team: 'KT', slots: { C: 'a' } })) });
  ok('기준은 5덱 (사용자 지정)', PLAB_USE_MIN === 5);
  ok('4덱은 숨김 · 5덱은 보임', plabUseOf(mk(4), 'KT', id).few === true && plabUseOf(mk(5), 'KT', id).few === false);
  ok('한 덱도 없는 구단도 숨김', plabUseOf(mk(5), 'NC', id).few === true && plabUseOf(mk(5), 'NC', id).n === 0);
  ok('전체는 숨기지 않는다', plabUseOf(mk(4), '', id).few === false);
}

console.log('[3. 실제 자료 — 시즌 243]');
{
  const s = JSON.parse(read('public/in100/s243.json')), d = plabUseCount(s);
  const all = plabUseOf(d, '', id), KANG = '5ab23123-24a4-428f-898a-e048b56a5494';
  ok('덱 100개 = 구단 합', all.n === 100 && Object.values(d.teams).reduce((a, t) => a + t.n, 0) === s.decks.length, all.n);
  ok('강정호(골글 14) — 전체 58덱 · 한화 12덱 중 8덱', all.cnt[KANG] === 58 && plabUseOf(d, '한화', id).n === 12 && plabUseOf(d, '한화', id).cnt[KANG] === 8,
    [all.cnt[KANG], plabUseOf(d, '한화', id).n, plabUseOf(d, '한화', id).cnt[KANG]]);
  ok('숨기는 구단은 KT(2덱) · NC(3덱)뿐', Object.keys(d.teams).filter((t) => plabUseOf(d, t, id).few).sort().join() === 'KT,NC' && d.teams.KT.n === 2 && d.teams.NC.n === 3);
  ok('카드마다 쓴 덱 수는 1 이상, 덱 수 이하', Object.values(d.teams).every((t) => Object.values(t.use).every((c) => c >= 1 && c <= t.n)));
}

console.log('[4. 화면이 받는 판 — 코드의 최신 판과 파일이 맞는지]');
{
  const src = read('src/deck-manager.jsx');
  const m = /var IN100_LATEST = "(s\d+)", IN100_SEASON = (\d+);/.exec(src);
  ok('최신 판 이름 · 시즌이 코드에 있다', !!m);
  const snap = m ? JSON.parse(read('public/in100/' + m[1] + '.json')) : null;
  ok('그 판 파일이 있고 시즌이 같다', !!snap && snap.id === m[1] && snap.season === Number(m[2]) && snap.decks.length > 0);
  const teams = JSON.parse(/^var KBO_TEAMS = (\[[^\]]*\]);/m.exec(src)[1]);
  ok('구단 이름이 구단 고르기 칸과 같다', !!snap && snap.decks.every((x) => teams.includes(x.team)));
  const lab = read('src/player-lab.jsx');
  ok('선수 연구소는 저장 덱 자료(LAB_USAGE)를 받지 않는다', !/usageAt|tools\.usage/.test(lab) && !/usage: LAB_USAGE/.test(src) && /in100: \{ id: IN100_LATEST, season: IN100_SEASON \}/.test(src));
}

console.log('\n통과', pass, '· 실패', fail);
process.exit(fail ? 1 : 0);
