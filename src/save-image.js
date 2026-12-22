/* 그림 저장 — 전력공유 · 스쿼드 공유 · 도장깨기 결과 카드가 같이 쓴다 (2026-12-22, 고객센터 04bd361e).
   보통 브라우저는 예전처럼 바로 내려받는다. 카카오톡 · 네이버 앱처럼 앱 안에서 연 브라우저는 파일 내려받기를 막아서
   ('지원하지 않는 파일 형식입니다' 만 뜨고 끝) 그림을 화면에 띄우고 저장하는 길을 알려 준다:
   ① 그림을 길게 눌러 저장 ② 공유 창(그림 공유가 되는 브라우저만) ③ 카카오톡은 기본 브라우저로 열기 */

/* 앱 안 브라우저 이름 — 아니면 "" */
export function inAppName(ua) {
  var u = String(ua || "");
  if (/KAKAOTALK/i.test(u)) return "카카오톡";
  if (/NAVER\(inapp/i.test(u)) return "네이버";
  if (/DaumApps/i.test(u)) return "다음";
  if (/\bBAND\//i.test(u)) return "밴드";
  if (/Instagram/i.test(u)) return "인스타그램";
  if (/FBAN|FBAV|FB_IAB/i.test(u)) return "페이스북";
  if (/\bLine\//i.test(u)) return "라인";
  if (/Android/i.test(u) && /;\s*wv\)/.test(u)) return "앱";
  return "";
}

/* 바로 내려받기 */
function saveByLink(blob, name) {
  var url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
}

function el(tag, css, text) {
  var e = document.createElement(tag);
  if (css) e.style.cssText = css;
  if (text) e.textContent = text;
  return e;
}

/* 그림 보여 주기 창 */
function showImage(blob, name, app) {
  var old = document.getElementById("save-image-box"); if (old) old.remove();
  var box = el("div", "position:fixed;top:0;right:0;bottom:0;left:0;z-index:100000;background:rgba(4,6,10,.94);display:flex;flex-direction:column;align-items:center;padding:14px 14px 18px;box-sizing:border-box;font-family:'Noto Sans KR','Malgun Gothic',sans-serif;color:#f3f4f6");
  box.id = "save-image-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "그림 저장");
  var top = el("div", "display:flex;align-items:center;width:100%;max-width:560px;margin-bottom:8px");
  var title = el("div", "flex:1;min-width:0;font-size:15px;font-weight:800;line-height:1.45", "그림을 길게 눌러 저장하세요");
  var x = el("button", "width:44px;height:44px;border:0;background:transparent;color:#cbd5e1;font-size:22px;cursor:pointer;flex:none", "×");
  x.type = "button"; x.setAttribute("aria-label", "닫기");
  top.appendChild(title); top.appendChild(x);
  var tip = el("div", "width:100%;max-width:560px;font-size:12.5px;line-height:1.6;color:#cbd5e1;margin-bottom:10px",
    (app === "앱" ? "앱" : app) + " 안에서 연 화면은 파일 내려받기가 막혀 있어요. 길게 눌러도 저장이 안 되면 " + (app === "카카오톡" ? "아래 '기본 브라우저로 열기'를 누르거나, " : "이 화면을 크롬 · 사파리 같은 브라우저로 열거나, ") + "화면을 캡처해 주세요.");
  var wrap = el("div", "flex:1;min-height:0;width:100%;max-width:560px;overflow:auto;text-align:center;border-radius:10px;-webkit-overflow-scrolling:touch");
  var img = el("img", "max-width:100%;height:auto;border-radius:10px;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto");
  img.alt = name; wrap.appendChild(img);
  var row = el("div", "display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;max-width:560px;margin-top:12px");
  var bCss = "min-height:44px;padding:0 16px;border-radius:9px;border:1px solid #ffd54f;background:#ffd54f;color:#1a1a1a;font-size:14px;font-weight:800;cursor:pointer;font-family:inherit";
  var url = "";
  var close = function () { document.removeEventListener("keydown", onKey); box.remove(); if (url) URL.revokeObjectURL(url); };
  var onKey = function (e) { if (e.key === "Escape") close(); };
  x.onclick = close; document.addEventListener("keydown", onKey);
  var file = null;
  try { file = new File([blob], name, { type: "image/png" }); } catch (e) { file = null; }
  if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
    var s = el("button", bCss, "공유 · 저장"); s.type = "button";
    s.onclick = function () { navigator.share({ files: [file] }).catch(function () { /* 이용자가 닫음 */ }); };
    row.appendChild(s);
  }
  if (app === "카카오톡") {
    var o = el("button", bCss, "기본 브라우저로 열기"); o.type = "button";
    o.onclick = function () { window.location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(window.location.origin + "/"); };
    row.appendChild(o);
  }
  box.appendChild(top); box.appendChild(tip); box.appendChild(wrap); if (row.childNodes.length) box.appendChild(row);
  document.body.appendChild(box);
  /* 앱 안 브라우저는 blob: 주소 그림을 길게 눌러도 저장 못 하는 경우가 있어 data: 주소로 */
  var fr = new FileReader();
  fr.onload = function () { img.src = fr.result; };
  fr.onerror = function () { url = URL.createObjectURL(blob); img.src = url; };
  fr.readAsDataURL(blob);
}

/* 그림 저장 — blob(PNG) · 파일 이름 */
export function saveImage(blob, name) {
  var app = inAppName(typeof navigator !== "undefined" ? navigator.userAgent : "");
  if (app) showImage(blob, name, app); else saveByLink(blob, name);
}
