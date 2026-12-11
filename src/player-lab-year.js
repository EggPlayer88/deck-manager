/* 🧑‍🔬 선수 연구소 '연도덱' — 타자 · 투수 연도를 따로 기억한다 (2026-12-11 고객센터 2c4ae7b0 · 사용자: 보통 한 연도덱 기준으로 목록을 본다)
   - 연도를 고르면 지금 쪽(타자 / 투수)의 기억도 같이 바꾼다. '연도덱 없음'을 고르면 그 쪽 기억도 빈다
   - 포지션을 바꾸면 같은 쪽에 기억한 연도를 그대로 쓴다 — 타자 ↔ 투수를 오가면 각자 기억한 연도로
   - 새 포지션 연도 목록(그 포지션 카드의 연도 · 임팩트 빼고)에 그 해가 없을 때만 '연도덱 없음' — 기억은 남겨서 그 해가 있는 포지션으로 가면 다시 켜진다
   - 기억은 다른 필터처럼 화면 메모리(KEEP)에만 — 새로고침하면 처음으로 */
export var plabYearKey = function (isBat) { return isBat ? "yearBat" : "yearPit"; };

/* 연도를 고를 때 — 바꿀 값 묶음 */
export function plabYearPick(isBat, year) {
  var o = { year: String(year || "") };
  o[plabYearKey(isBat)] = o.year;
  return o;
}

/* 포지션을 바꿀 때 — st = 지금 상태, isBat = 새 포지션이 타자인지, years = 새 포지션 연도 목록 */
export function plabPosChange(st, pos, isBat, years) {
  var y = String((st && st[plabYearKey(isBat)]) || "");
  return { pos: pos, year: y && (years || []).map(String).indexOf(y) >= 0 ? y : "" };
}
