/* 🧑‍🔬 선수 연구소 '랭커 사용' — in100 최신 판(public/in100/<id>.json)의 덱이 라인업에 쓴 카드를 센다 (2026-12-01 사용자)
   덱 연구소 '많이 씀' 자료(LAB_USAGE)는 이 사이트 저장 덱에서 뽑은 것이라 in100 이 아니다 — 여기서는 쓰지 않는다.
   - 전체 = 그 판의 모든 덱, 구단을 고르면 그 구단 덱만. 타선 · 선발 · 불펜 · 마무리 어느 자리든 쓴 덱 수(후보는 뺀다)
   - 구단 덱이 PLAB_USE_MIN 개보다 적으면 숨긴다 — 시즌 243 은 KT 2덱 · NC 3덱이라 비율이 50 · 100% 처럼만 나온다.
     여러 시즌을 합치지 않는다: 같은 덱이 시즌마다 되풀이돼 표본이 거의 늘지 않는다(시즌 239 ~ 243 을 합치면 NC 13덱이지만 실제로는 3덱쯤)
   - 새 시즌은 deck-manager.jsx 의 IN100_LATEST · IN100_SEASON 만 바꾸면 여기도 따라간다 */
export var PLAB_USE_MIN = 5;

/* in100 판 → { season, teams: { 구단: { n: 덱 수, use: { 도감 id: 그 카드를 쓴 덱 수 } } } } */
export function plabUseCount(snap) {
  var teams = {};
  ((snap && snap.decks) || []).forEach(function (d) {
    if (!d || !d.team) return;
    var t = teams[d.team] = teams[d.team] || { n: 0, use: {} }, seen = {};
    t.n++;
    Object.keys(d.slots || {}).forEach(function (sl) {
      var id = d.slots[sl]; if (!id || seen[id]) return;
      seen[id] = 1; t.use[id] = (t.use[id] || 0) + 1;
    });
  });
  return { season: snap && snap.season, teams: teams };
}

/* 고른 구단(빈 값 = 전체)의 덱 수 n · 카드마다 쓴 덱 수 cnt. few = 구단 덱이 적어 숨길 때. canon = 도감에서 바뀐 카드 id 를 지금 id 로 */
export function plabUseOf(data, team, canon) {
  var T = (data && data.teams) || {}, n = 0, cnt = {};
  (team ? [team] : Object.keys(T)).forEach(function (t) {
    var u = T[t]; if (!u) return;
    n += u.n;
    Object.keys(u.use).forEach(function (id) { var k = canon ? canon(id) : id; cnt[k] = (cnt[k] || 0) + u.use[id]; });
  });
  return { n: n, cnt: cnt, few: !!team && n < PLAB_USE_MIN };
}
