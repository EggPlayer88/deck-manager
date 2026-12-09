/* ⚔️ 랭커 도장깨기 — 3D 하이라이트(그래픽 방). 약속: data/rc_sim/content/그래픽_자리_약속_20261206.md
   이 파일은 작게 둔다 — 경기 화면을 열면 사이트가 미리 받는다. three.js · 장면 코드(player.mjs 아래)는 🎬 를 누를 때만 받는다.
   만든 곳: data/mockups/ranker_1204/src3d_mx/site(make_site.mjs) — 고칠 땐 거기서 고쳐 다시 만들 것. */
/* 3D 자산(구운 동작 · 선수 몸) 주소 = 뿌리 + 버전 폴더(12-09 — 1년 보관 · 콘텐츠 방 요청).
   뿌리 기본 /rc3d/(사이트 public/rc3d/) · 다른 곳에 두면 빌드 환경 변수 VITE_RC3D_BASE(뿌리만 — 버전은 여기서 붙임).
   RC3D_VER = make_site 가 모든 자산 내용으로 정한 지문 8자리 — 파일 하나라도 바뀌면 새 폴더(같은 주소에 다른 내용을 올리지 않음) */
var RC3D_VER = "b373da92";
export var GFX_INFO = { ver: "3d-2", modes: ["3d", "stage"], assets: RC3D_VER };
var BASE = ((import.meta.env && import.meta.env.VITE_RC3D_BASE) || "/rc3d/").replace(/\/?$/, "/") + RC3D_VER + "/";
var KO = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
var CSS = [
  ".rcg{position:absolute;inset:0;overflow:hidden;background:#05070a;color:#eef2f7;font-family:" + KO + ";font-size:13px;line-height:1.45;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}",
  ".rcg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}",
  ".rcg-cover{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;background:radial-gradient(ellipse at 50% 62%,#16294a 0,#070b13 72%);transition:opacity .35s}",
  ".rcg-cover.off{opacity:0;pointer-events:none}",
  ".rcg-ball{font-size:30px;line-height:1;animation:rcg-spin 1.1s linear infinite}",
  "@keyframes rcg-spin{to{transform:rotate(360deg)}}",
  ".rcg-msg{font-weight:800;font-size:15px;letter-spacing:-.2px;text-align:center;padding:0 16px}",
  ".rcg-sub{font-size:12px;opacity:.72;text-align:center;padding:0 16px}",
  ".rcg-bar{width:min(240px,62%);height:4px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden}",
  ".rcg-bar i{display:block;height:100%;width:0;background:#FFD54F;transition:width .25s}",
  ".rcg-cover.err .rcg-ball,.rcg-cover.err .rcg-bar{display:none}",
  ".rcg-cover.err .rcg-msg{color:#ffc2b8}",
  ".rcg-end{position:absolute;left:0;right:0;top:61%;display:flex;justify-content:center;opacity:0;pointer-events:none;transition:opacity .3s}",
  ".rcg-end.on{opacity:1;pointer-events:auto}",
  ".rcg-btn{-webkit-appearance:none;appearance:none;border:0;border-radius:999px;padding:9px 18px;font-family:inherit;font-weight:800;font-size:14px;line-height:1;background:#FFD54F;color:#1a1300;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}",
  ".rcg-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}",
  ".rcg-pz{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;opacity:0;transition:opacity .2s;pointer-events:none}",
  ".rcg-pz.on{opacity:1}",
  "@media (prefers-reduced-motion: reduce){.rcg-ball{animation:none}.rcg-cover,.rcg-end,.rcg-pz,.rcg-bar i{transition:none}}"
].join("");

function addCss() { if (typeof document === "undefined" || document.getElementById("rcg-css")) return; var st = document.createElement("style"); st.id = "rcg-css"; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }
function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
/* 오류를 짧은 말로 — 자세한 까닭은 콘솔에 */
function why(e) { var m = String((e && e.message) || e || "");
  if (/webgl|context/i.test(m)) return "이 기기(브라우저)에서는 3D 그림을 쓸 수 없어요";
  if (/받기 실패|fetch|network|load/i.test(m)) return "그림 자료를 받지 못했어요 — 잠시 뒤 다시 열어 주세요";
  if (/대본 실패/.test(m)) return "이 장면은 아직 그림으로 그리지 못해요";
  return "잠시 뒤 다시 열어 주세요"; }

/* 그릇 안 화면 — 캔버스 · 준비 덮개(진행 막대) · 끝 단추 · 멈춤 표시 */
function shell(el) {
  addCss();
  var box = mk("div", "rcg"), cv = mk("canvas"), pz = mk("div", "rcg-pz"), end = mk("div", "rcg-end"), btn = mk("button", "rcg-btn"),
    cover = mk("div", "rcg-cover"), ball = mk("div", "rcg-ball", "⚾"), msg = mk("div", "rcg-msg", "하이라이트 준비 중"), sub = mk("div", "rcg-sub", ""), bar = mk("div", "rcg-bar"), barI = mk("i");
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "3D 하이라이트"); btn.type = "button"; pz.setAttribute("aria-hidden", "true");
  bar.appendChild(barI); cover.append(ball, msg, sub, bar); end.appendChild(btn); box.append(cv, pz, end, cover); el.appendChild(box);
  return {
    box: box, canvas: cv,
    step: function (text, k) { sub.textContent = text || ""; if (k != null) barI.style.width = Math.round(Math.max(0, Math.min(1, k)) * 100) + "%"; },
    ready: function () { cover.classList.add("off"); },
    fail: function (e) { cover.classList.remove("off"); cover.classList.add("err"); msg.textContent = "⚠️ 그래픽을 열지 못했어요"; sub.textContent = why(e); end.classList.remove("on"); },
    button: function (label, fn) { if (!label) { end.classList.remove("on"); return; } btn.textContent = label; btn.onclick = function (ev) { ev.stopPropagation(); fn(); }; end.classList.add("on"); },
    paused: function (on) { pz.textContent = "▶"; pz.classList.toggle("on", !!on); },
    label: function (s) { cv.setAttribute("aria-label", s); },
    destroy: function () { box.onclick = null; btn.onclick = null; end.classList.remove("on"); if (box.parentNode) box.parentNode.removeChild(box); }   /* 단추 함수가 무대를 붙잡지 않게(움직임 줄이기에서 열 때마다 쌓이던 것 — 12-09) */
  };
}

/* 필수 — 한 타석 하이라이트를 el 안에 그린다. 손잡이는 바로 돌려줌(받기 · 준비는 안에서, 실패하면 그릇 안에 알림) */
export function mountHighlight(el, opts) {
  opts = opts || {};
  var g = opts.game, n = opts.n;
  if (!el || !el.appendChild) throw new Error("그림 자리가 없어요");
  if (!g || !Array.isArray(g.plays) || !g.plays.length) throw new Error("경기 자료가 없어요");
  var p = g.plays[n];
  if (typeof n !== "number" || !p || !(p.bat || p.ev === "sb" || p.ev === "cs")) throw new Error("그릴 타석을 찾지 못했어요");   /* 도루 · 도루 저지 줄은 타자 칸이 없음 */
  var ui = shell(el), st = { dead: false, h: null };
  ui.step("그래픽 받는 중", 0.03);
  import("./player.mjs").then(function (m) {
    if (st.dead) return null;
    return m.start(ui, opts, { base: opts.base || BASE, dead: function () { return st.dead; } });
  }).then(function (h) {
    if (!h) return;
    if (st.dead) { try { h.dispose(); } catch (e) { /* 무시 */ } return; }
    st.h = h;
  }).catch(function (e) {
    if (st.dead) return;
    try { console.warn("[rc-graphics] 하이라이트를 열지 못함:", e); } catch (x) { /* 무시 */ }
    ui.fail(e);
  });
  return {
    dispose: function () { if (st.dead) return; st.dead = true; var h = st.h; st.h = null; try { if (h) h.dispose(); } catch (e) { /* 무시 */ } ui.destroy(); },
    replay: function () { if (st.h) st.h.replay(); },
    info: function () { return st.h && st.h.info ? st.h.info() : null; },   /* 점검용(화질 · 크기 · 재생 시각) */
    seek: function (t) { return st.h && st.h.seek ? st.h.seek(t) : null; },   /* 점검용 — 그 시각 한 장면만 그림(재생 멈춤) */
    shots: function () { return st.h && st.h.shots ? st.h.shots() : null; },
    imgs: function () { return st.h && st.h.imgs ? st.h.imgs() : null; }
  };
}

/* 선택 — 그림 무대(문자 중계 위 16:6 띠, 12-09). 손잡이는 바로 돌려줌 — 그림 코드(stage.mjs · 2D, gzip 약 12KB)는 그때 받음.
   받는 동안 온 update 는 마지막 값만 기억했다가 그 값으로 그림. 받지 못하면 띠를 숨김(문자 중계는 그대로) */
export function mountStage(el, opts) {
  opts = opts || {};
  if (!el || !el.appendChild) throw new Error("그림 자리가 없어요");
  if (!opts.game || !Array.isArray(opts.game.plays)) throw new Error("경기 자료가 없어요");
  var st = { dead: false, h: null, upto: opts.upto || 0 };
  el.style.display = "";
  import("./stage.mjs").then(function (m) {
    if (st.dead) return;
    var o = {}; for (var k in opts) o[k] = opts[k]; o.upto = st.upto;
    st.h = m.mountStage(el, o);
  }).catch(function (e) {
    if (st.dead) return;
    try { console.warn("[rc-graphics] 그림 무대를 열지 못함:", e); } catch (x) { /* 무시 */ }
    el.style.display = "none";
  });
  return {
    update: function (upto) { st.upto = upto; if (st.h) st.h.update(upto); },
    dispose: function () { if (st.dead) return; st.dead = true; var h = st.h; st.h = null; try { if (h) h.dispose(); } catch (e) { /* 무시 */ } }
  };
}
