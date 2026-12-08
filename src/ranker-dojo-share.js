/* ⚔️ 랭커 도장깨기 — 공유 그림 (2026-12-05 · 기획 v2 1차 '공유 카드')
   시리즈 결과 한 장(1080 × 1350 세로) — 도장 · 시리즈 점수 · 판별 점수 · 시리즈 MVP · 내 덱. 그려서 내려받는다(사이트의 다른 공유와 같은 방식).
   글꼴은 사이트가 받는 Noto Sans KR · Oswald · JetBrains Mono — 다 실린 뒤에 그린다(덜 실리면 네모로 나온다).
   선수 사진은 공개 저장소 그림(crossOrigin) — 못 받거나 그림이 막히면 사진 없이 그린다 */

var KR = '"Noto Sans KR", "Malgun Gothic", sans-serif', HD = 'Oswald, "Noto Sans KR", sans-serif', MO = '"JetBrains Mono", monospace';
var COL = { bg0: "#0d1219", bg1: "#151c29", line: "#253046", t1: "#eef2f8", t2: "#93a3ba", td: "#5d6b80", gold: "#FFD54F", good: "#81C784", bad: "#FF8A80", hot: "#FF5A5A" };
var TEAM = { "롯데": "#D00F31", "두산": "#3A3F8F", "기아": "#EA0029", "LG": "#C30452", "삼성": "#074CA1", "한화": "#FF6600", "SSG": "#CE0E2D", "NC": "#315288", "KT": "#6b7280", "키움": "#820024" };

function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function tx(x, s, X, Y, size, color, opt) {
  opt = opt || {};
  x.font = (opt.w || 700) + " " + size + "px " + (opt.f || KR); x.fillStyle = color; x.textAlign = opt.a || "left"; x.textBaseline = opt.b || "alphabetic";
  var t = String(s);
  if (opt.max) while (t.length > 1 && x.measureText(t).width > opt.max) t = t.slice(0, -2) + "…";
  x.fillText(t, X, Y);
  return x.measureText(t).width;
}
function chip(x, s, X, Y, fg, bg) {
  x.font = "800 26px " + KR; var w = x.measureText(s).width + 36;
  rr(x, X, Y, w, 48, 24); x.fillStyle = bg; x.fill();
  tx(x, s, X + 18, Y + 33, 26, fg, { w: 800 });
  return w;
}

/* info: { season, dojo, dojoKey, oppTeam, won, w, l, d, seq, games:[{r, sc, inn}], mvp, mvpLine, mvpWpa, team, tot, perfect, unbeaten, reverse, cleared, date, pred, predHit } */
export function drawShareCard(info, img, doc) {
  var D = doc || document, cv = D.createElement("canvas"); cv.width = 1080; cv.height = 1350;
  var x = cv.getContext("2d"), W = 1080, P = 72;
  var g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, COL.bg1); g.addColorStop(1, COL.bg0); x.fillStyle = g; x.fillRect(0, 0, W, 1350);
  /* 빛 — 이기면 금빛, 지면 붉은빛 */
  var glow = x.createRadialGradient(W * 0.78, 300, 20, W * 0.78, 300, 620); glow.addColorStop(0, info.won ? "rgba(255,213,79,0.20)" : "rgba(255,138,128,0.14)"); glow.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = glow; x.fillRect(0, 0, W, 1350);
  x.strokeStyle = "rgba(255,255,255,0.035)"; x.lineWidth = 2;
  for (var s = -1350; s < W; s += 46) { x.beginPath(); x.moveTo(s, 0); x.lineTo(s + 1350, 1350); x.stroke(); }
  /* 머리 */
  tx(x, "⚔️ 랭커 도장깨기", P, 112, 38, COL.t1, { w: 900 });
  tx(x, "시즌 " + info.season + (info.date ? " · " + info.date : ""), W - P, 110, 26, COL.t2, { a: "right", w: 600, f: KR });
  x.fillStyle = COL.line; x.fillRect(P, 142, W - 2 * P, 2);
  /* 도장 · 결과 */
  x.fillStyle = TEAM[info.oppTeam] || "#888"; rr(x, P, 196, 12, 56, 6); x.fill();
  tx(x, info.dojo + " · " + info.oppTeam + " · 5판 3승", P + 30, 238, 40, COL.t1, { w: 800, max: W - 2 * P - 40 });
  tx(x, info.won ? "도장 격파!" : "도장 주인이 버텼다", P, 360, info.won ? 104 : 80, info.won ? COL.gold : COL.t1, { w: 900 });
  tx(x, info.w + " : " + info.l, P, 560, 210, info.won ? COL.gold : COL.bad, { w: 700, f: HD });
  /* 이기면 빨간 '격파' 도장(印) — '도장깨기'의 도장 */
  if (info.won) {
    x.save(); x.translate(W - P - 175, 455); x.rotate(-0.24); x.globalAlpha = 0.92;
    x.strokeStyle = "#E53935"; x.lineWidth = 11; x.beginPath(); x.arc(0, 0, 138, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 118, 0, Math.PI * 2); x.stroke();
    tx(x, "격파", 0, 22, 92, "#E53935", { a: "center", w: 900 });
    tx(x, (info.dojoKey === "1" ? "1위" : (info.dojoKey || "") + "등") + " 도장", 0, 78, 30, "#E53935", { a: "center", w: 800 });
    x.restore();
  }
  /* 배지 */
  var bx = P, by = 600;
  if (info.perfect) bx += chip(x, "5전 전승", bx, by, "#fff", COL.hot) + 12;
  else if (info.unbeaten) bx += chip(x, "무패 격파", bx, by, "#1a1300", COL.gold) + 12;
  if (info.reverse) bx += chip(x, "역스윕", bx, by, "#fff", COL.hot) + 12;
  if (info.predHit) bx += chip(x, "예측 적중", bx, by, "#1a1300", COL.gold) + 12;
  if (info.cleared) chip(x, "도장 " + info.cleared + " / 6 격파", bx, by, COL.t1, "rgba(255,255,255,0.08)");
  /* 판별 점수 */
  var gs = info.games || [], n = Math.max(5, gs.length), gw = (W - 2 * P - (n - 1) * 14) / n, gy = 690;
  for (var i = 0; i < n; i++) {
    var gm = gs[i], X = P + i * (gw + 14);
    rr(x, X, gy, gw, 150, 18);
    x.fillStyle = gm ? (gm.r === "W" ? "rgba(129,199,132,0.13)" : gm.r === "L" ? "rgba(255,138,128,0.10)" : "rgba(255,255,255,0.05)") : "rgba(255,255,255,0.025)"; x.fill();
    x.strokeStyle = gm ? (gm.r === "W" ? COL.good : gm.r === "L" ? COL.bad : COL.line) : COL.line; x.lineWidth = 2; x.stroke();
    tx(x, (i + 1) + "차전", X + gw / 2, gy + 40, 24, COL.t2, { a: "center", w: 700 });
    if (gm) {
      tx(x, gm.sc[0] + ":" + gm.sc[1], X + gw / 2, gy + 104, 50, COL.t1, { a: "center", w: 700, f: HD });
      tx(x, (gm.r === "W" ? "승" : gm.r === "L" ? "패" : "무") + (gm.inn > 9 ? " · " + gm.inn + "회" : ""), X + gw / 2, gy + 136, 22, gm.r === "W" ? COL.good : gm.r === "L" ? COL.bad : COL.t2, { a: "center", w: 800 });
    } else tx(x, "—", X + gw / 2, gy + 104, 44, COL.td, { a: "center", w: 700, f: HD });
  }
  /* MVP */
  var my = 890;
  rr(x, P, my, W - 2 * P, 240, 24); x.fillStyle = "rgba(255,255,255,0.045)"; x.fill(); x.strokeStyle = COL.line; x.lineWidth = 2; x.stroke();
  var px = P + 28, phW = 168, phH = 184;
  rr(x, px, my + 28, phW, phH, 16); x.fillStyle = "rgba(255,255,255,0.06)"; x.fill();
  if (img) {
    try {
      x.save(); rr(x, px, my + 28, phW, phH, 16); x.clip();
      var sc = phW / img.width, h = img.height * sc; x.drawImage(img, px, my + 28, phW, h); x.restore();
    } catch (e) { x.restore(); }
  } else tx(x, "⭐", px + phW / 2, my + 140, 70, COL.gold, { a: "center", w: 400 });
  var tx0 = px + phW + 32, tw = W - P - 28 - tx0;
  tx(x, "시리즈 MVP", tx0, my + 70, 26, COL.t2, { w: 700 });
  tx(x, info.mvp || "—", tx0, my + 130, 56, COL.t1, { w: 900, max: tw });
  if (info.mvpLine) tx(x, info.mvpLine, tx0, my + 178, 28, COL.t1, { w: 600, max: tw });
  if (info.mvpWpa) tx(x, "WPA " + (info.mvpWpa >= 0 ? "+" : "") + Number(info.mvpWpa).toFixed(2), tx0, my + 216, 24, COL.gold, { w: 700, f: MO });
  /* 내 덱 */
  x.fillStyle = TEAM[info.team] || "#888"; rr(x, P, 1176, 10, 44, 5); x.fill();
  tx(x, "내 덱 " + (info.team || "") + (info.tot ? " · TOTAL " + Math.round(info.tot).toLocaleString() : ""), P + 26, 1208, 32, COL.t1, { w: 800, max: W - 2 * P - 30 });
  x.fillStyle = COL.line; x.fillRect(P, 1250, W - 2 * P, 2);
  tx(x, "컴투스 프로야구 v26 덱 매니저 · 연구소 › 랭커 도장깨기", P, 1300, 24, COL.t2, { w: 600 });
  tx(x, "경기는 시뮬레이션 엔진 결과예요", W - P, 1300, 22, COL.td, { a: "right", w: 500 });
  return cv;
}

function loadImg(url, ms) {
  return new Promise(function (resolve) {
    if (!url || typeof Image === "undefined") { resolve(null); return; }
    var img = new Image(), t = setTimeout(function () { resolve(null); }, ms || 6000);
    img.crossOrigin = "anonymous";
    img.onload = function () { clearTimeout(t); resolve(img); };
    img.onerror = function () { clearTimeout(t); resolve(null); };
    try { img.src = url; } catch (e) { clearTimeout(t); resolve(null); }
  });
}
function toBlob(cv) { return new Promise(function (resolve, reject) { try { cv.toBlob(function (b) { b ? resolve(b) : reject(new Error("그림을 만들지 못했어요")); }, "image/png"); } catch (e) { reject(e); } }); }

/* 그려서 내려받기 — 사진 때문에 그림이 막히면(보안) 사진 없이 한 번 더 */
export async function saveShareCard(info, photoUrl) {
  var f = typeof document !== "undefined" && document.fonts;
  var chars = "⚔️ 랭커 도장깨기 시즌 격파 도장 주인이 버텼다 역스윕 무패 전승 예측 적중 차전 승패무 회 판 시리즈 MVP 내 덱 TOTAL 컴투스 프로야구 덱 매니저 연구소 경기는 시뮬레이션 엔진 결과예요 0123456789:·" +
    [info.dojo, info.oppTeam, info.mvp, info.mvpLine, info.team].join(" ");
  if (f) await Promise.race([Promise.all([f.load("900 40px " + KR, chars), f.load("700 40px " + KR, chars), f.load("700 40px Oswald", "0123456789:"), f.load("700 24px " + MO, "WPA+-.0123456789")]).catch(function () {}),
    new Promise(function (r) { setTimeout(r, 3000); })]);
  var img = await loadImg(photoUrl);
  var blob;
  try { blob = await toBlob(drawShareCard(info, img)); }
  catch (e) { blob = await toBlob(drawShareCard(info, null)); }
  var url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = "도장깨기_" + String(info.dojo || "").replace(/\s+/g, "") + "_" + (info.won ? "격파" : "도전") + "_" + (info.date || "") + ".png";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  return blob;
}
