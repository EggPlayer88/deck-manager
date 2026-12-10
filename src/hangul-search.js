/* 한글 초성 검색 — 스킬 고르기 창 · 📋 스킬점수표 · 🔒 비공개 스킬표가 같이 쓴다 (2026-12-10 고객센터 2a7a064e '스킬 초성 검색').
   - 자음만 쳐도 찾는다: ㅈㅁㅌㄱ → 정밀타격 · ㅈㅅㅅㅈ → 좌승사자
   - 섞어 쳐도 찾는다: 정ㅁㅌ → 정밀타격
   - 띄어쓰기는 안 본다: ㅂㅌㅂㅎㄹ → 백투백 홈런
   - PC 한글 입력기는 자음 둘을 겹받침 한 글자로 묶는다(ㄱ + ㅅ → ㄳ, ㅂ + ㅅ → ㅄ) — 풀어서 본다
   - 마지막 글자는 아직 치는 중일 수 있다: '좌스'(승을 치는 중) · '조'(좌를 치는 중) · '정밀탁'(타 + 다음 글자 ㄱ) 도 맞는 것으로 본다 */
var CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
/* 받침 번호(1 ~ 27) → 다음 글자의 첫소리로 넘어갈 때의 자음(겹받침은 뒤 자음이 넘어감) */
var JONG_NEXT = [null, "ㄱ", "ㄲ", "ㅅ", "ㄴ", "ㅈ", "ㅎ", "ㄷ", "ㄹ", "ㄱ", "ㅁ", "ㅂ", "ㅅ", "ㅌ", "ㅍ", "ㅎ", "ㅁ", "ㅂ", "ㅅ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
/* 겹받침이 넘어갈 때 남는 앞 받침 번호(ㄳ → ㄱ 등). 홑받침은 0(받침 없음) */
var JONG_KEEP = [0, 0, 0, 1, 0, 4, 4, 0, 0, 8, 8, 8, 8, 8, 8, 8, 0, 0, 17, 0, 0, 0, 0, 0, 0, 0, 0, 0];
/* 치는 중인 겹모음: ㅗ → ㅘ ㅙ ㅚ · ㅜ → ㅝ ㅞ ㅟ · ㅡ → ㅢ (모음 번호) */
var JUNG_GROW = { 8: [9, 10, 11], 13: [14, 15, 16], 18: [19] };
var SPLIT = { "ㄳ": "ㄱㅅ", "ㄵ": "ㄴㅈ", "ㄶ": "ㄴㅎ", "ㄺ": "ㄹㄱ", "ㄻ": "ㄹㅁ", "ㄼ": "ㄹㅂ", "ㄽ": "ㄹㅅ", "ㄾ": "ㄹㅌ", "ㄿ": "ㄹㅍ", "ㅀ": "ㄹㅎ", "ㅄ": "ㅂㅅ" };

function syl(ch) { var c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c <= 11171 ? { cho: (c / 588) | 0, jung: ((c % 588) / 28) | 0, jong: c % 28 } : null; }
function isJamo(ch) { var c = ch.charCodeAt(0); return c >= 0x3131 && c <= 0x314E; }
/* 글자 하나의 첫소리 — 한글이 아니면 그대로 */
export function choOf(ch) { var s = syl(ch); return s ? CHO[s.cho] : ch; }
/* 겹자음 한 글자(ㄳ 등)를 두 자음으로 — 선수 초성 검색도 쓴다(띄어쓰기는 그대로 둠) */
export function splitJamo(q) { return String(q || "").replace(/[ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ]/g, function (m) { return SPLIT[m]; }); }
/* 검색어 다듬기 — 띄어쓰기 빼고 · 소문자 · 겹자음 풀기 */
export function normQuery(q) { return splitJamo(String(q || "").replace(/\s+/g, "").toLowerCase()); }

/* 검색어 글자 a 가 이름 글자 b(와 그다음 글자 nx)에 맞는가 — last = 검색어의 마지막 글자(아직 치는 중일 수 있음) */
function same(a, b, nx, last) {
  if (a === b) return true;
  if (isJamo(a)) return choOf(b) === a;
  if (!last) return false;
  var x = syl(a), y = syl(b);
  if (!x || !y || x.cho !== y.cho) return false;
  var jungOk = x.jung === y.jung || (JUNG_GROW[x.jung] || []).indexOf(y.jung) >= 0;
  if (!jungOk) return false;
  if (!x.jong) return true;                                       /* 스 → 승 · 조 → 좌 */
  if (x.jung !== y.jung) return false;
  if (x.jong === y.jong) return true;
  /* 탁 → 타 + 다음 글자 ㄱ(정밀타격) · 닭 → 달 + 다음 글자 ㄱ */
  return y.jong === JONG_KEEP[x.jong] && !!nx && choOf(nx) === JONG_NEXT[x.jong];
}

/* name 에서 q(normQuery 를 거친 것)가 처음 맞는 자리 — 없으면 -1. 이름의 띄어쓰기는 안 본다 */
export function hangulIndex(name, q) {
  if (!q) return 0;
  var t = String(name || "").replace(/\s+/g, "").toLowerCase();
  for (var i = 0; i + q.length <= t.length; i++) {
    var ok = true;
    for (var j = 0; j < q.length && ok; j++) ok = same(q.charAt(j), t.charAt(i + j), t.charAt(i + j + 1), j === q.length - 1);
    if (ok) return i;
  }
  return -1;
}
