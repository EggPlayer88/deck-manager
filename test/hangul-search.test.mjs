/* 한글 초성 검색 시험 (src/hangul-search.js — 스킬 고르기 창 · 스킬점수표 · 비공개 스킬표, 2026-12-10 고객센터 2a7a064e)
   실행:  node test/hangul-search.test.mjs */
import fs from 'node:fs';
import { choOf, splitJamo, normQuery, hangulIndex } from '../src/hangul-search.js';

let pass = 0, fail = 0;
function ok(label, cond, info) {
  if (cond) { pass++; console.log('  ok  ', label); }
  else { fail++; console.log('  FAIL', label, info === undefined ? '' : JSON.stringify(info)); }
}
const hit = (name, q) => hangulIndex(name, normQuery(q));
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

console.log('[1. 초성]');
ok('ㅈㅁㅌㄱ → 정밀타격 (글 원문)', hit('정밀타격', 'ㅈㅁㅌㄱ') === 0);
ok('ㅈㅅㅅㅈ → 좌승사자 (글 원문)', hit('좌승사자', 'ㅈㅅㅅㅈ') === 0);
ok('가운데부터: ㅌㄱ → 정밀타격 2번째 자리', hit('정밀타격', 'ㅌㄱ') === 2);
ok('안 맞으면 -1: ㅈㅁㅌㅂ', hit('정밀타격', 'ㅈㅁㅌㅂ') === -1);
ok('쌍자음: ㄲ 은 ㄲ 만 (ㄱ 은 안 맞음)', hit('꿀벌', 'ㄲㅂ') === 0 && hit('꿀벌', 'ㄱㅂ') === -1);
ok('괄호 · 숫자 · 영문 그대로: 5ㅌㅍㄹㅇㅇ → 5툴플레이어(234249)', hit('5툴플레이어(234249)', '5ㅌㅍㄹㅇㅇ') === 0);
ok('대소문자 무시: 닥터k ← ㄷㅌK', hit('닥터K', 'ㄷㅌk') === 0 && hit('닥터K', 'ㄷㅌK') === 0);
ok('choOf: 한글 아니면 그대로', choOf('A') === 'A' && choOf('김') === 'ㄱ');

console.log('[2. 섞어 치기 · 띄어쓰기]');
ok('정ㅁㅌ → 정밀타격', hit('정밀타격', '정ㅁㅌ') === 0);
ok('ㅂㅌㅂㅎㄹ → 백투백 홈런 (이름 띄어쓰기 무시)', hit('백투백 홈런', 'ㅂㅌㅂㅎㄹ') === 0);
ok('ㅂㅌㅂ ㅎㄹ → 백투백 홈런 (검색어 띄어쓰기 무시)', hit('백투백 홈런', 'ㅂㅌㅂ ㅎㄹ') === 0);
ok('글자 그대로도 예전처럼: 해결 → 좌타해결사', hit('좌타해결사(좌타)', '해결') === 2);

console.log('[3. PC 입력기 겹자음]');
ok('splitJamo: ㄳ → ㄱㅅ · ㅄ → ㅂㅅ · ㅀ → ㄹㅎ', splitJamo('ㄳㅄㅀ') === 'ㄱㅅㅂㅅㄹㅎ');
ok('ㅎㄳ (ㅎ + ㄱ + ㅅ) → 해결사', hit('해결사', 'ㅎㄳ') === 0);
ok('ㅄㅇ (ㅂ + ㅅ + ㅇ) → 박세웅', hit('박세웅', 'ㅄㅇ') === 0);
ok('splitJamo 는 띄어쓰기를 그대로 둔다(선수 검색은 여러 칸을 본다)', splitJamo('기아 ㄳ') === '기아 ㄱㅅ');

console.log('[4. 마지막 글자 — 아직 치는 중]');
ok('좌스 (승을 치는 중) → 좌승사자', hit('좌승사자', '좌스') === 0);
ok('조 (좌를 치는 중) → 좌타해결사', hit('좌타해결사', '조') === 0);
ok('정밀탁 (타 + 다음 ㄱ) → 정밀타격', hit('정밀타격', '정밀탁') === 0);
ok('흐 (흔을 치는 중) → 흔들기', hit('흔들기', '흐') === 0);
ok('가운데 글자는 치는 중으로 안 봄: 조타 ↛ 좌타', hit('좌타해결사', '조타') === -1);
ok('치는 중이라도 모음이 다르면 안 맞음: 자 ↛ 좌타', hit('좌타', '자') === -1);
ok('정밀탁 ↛ 정밀타선 (다음 글자 첫소리가 ㄱ 아님)', hit('정밀타선', '정밀탁') === -1);

console.log('[5. 화면에 붙었나 — 소스]');
const dm = read('src/deck-manager.jsx'), st = read('src/skill-table.jsx'), sp = read('src/skill-preview.jsx');
ok('스킬 고르기 창이 hangulIndex 로 거름', /findSkills\(/.test(read('src/skill-picker.jsx')) && /function findSkills[\s\S]{0,400}hangulIndex\(/.test(read('src/skill-pick.js')));
ok('스킬점수표가 hangulIndex 로 거름', /hangulIndex\(x\.r\.k, qq\)/.test(st));
ok('비공개 스킬표가 hangulIndex 로 거름', /hangulIndex\(x\.r\.k, qq\)/.test(sp));
ok('선수 도감 검색도 겹자음을 풂', /splitJamo\(String\(q \|\| ""\)\.trim\(\)\.toLowerCase\(\)\)/.test(dm));

console.log('\n통과 ' + pass + ' · 실패 ' + fail);
process.exit(fail ? 1 : 0);
