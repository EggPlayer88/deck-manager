/* 3D 하이라이트 재생기(사이트 판) — index.js 가 🎬 를 누를 때 부른다. three.js · 무대(stage_core) · 자동 장면(scene_auto)이 여기에 딸려 온다.
   순서: 대본(prepare — 엔진 결과 그대로) → 글꼴 → 무대 만들기(자산 받기) → 화질 고르기(PC) → 재생 → 끝나면 '다시 보기'.
   같은 경기 · 같은 n = 같은 그림(씨앗) · 움직임 줄이기 = 한 장면 정지 + 재생 단추 · 닫기(dispose) = 그리기 멈춤 + WebGL 컨텍스트 돌려줌. */
import { boot } from './stage_core.mjs';
import { prepare } from './scene_auto.mjs';
import { ICONS } from '../skill-icons.js';
import { FONTS } from './assets.mjs';

const BASE_CLIPS = ['Baseball Idle', 'Baseball Pitching (Pitching A Baseball)', 'Air Squat Bent Arms', 'Baseball Umpire', 'Goalkeeper Idle', 'Sprint', 'Disappointed', 'Defeated', 'Cheering'];   /* 무대가 늘 받는 동작(진행 막대 셈용) */
const TW = { high: 1920, mid: 1600, low: 1280 };   /* 화질 단계마다 그림 폭 상한 */
const ICON_DIR = '/skill-icons/l/';   /* 사이트 스킬 아이콘(src/skill-icons.js 와 같은 번호) */

let FONT_P = null;
function loadFonts(base) {   /* 자산 폴더의 글꼴(있을 때만 — assets.mjs) · 한 번만 */
  if (FONT_P) return FONT_P;
  FONT_P = Promise.all(FONTS.map(([fam, file, d]) => { try { const f = new FontFace(fam, `url("${base}${file}")`, d); document.fonts.add(f); return f.load().catch(() => null); } catch (e) { return null; } })).catch(() => null);
  return FONT_P; }
function netErr(r, url) { return new Error('받기 실패 ' + r.status + ' — ' + decodeURIComponent(String(url).split('/').pop())); }
async function getBytes(url) { const r = await fetch(url); if (!r.ok) throw netErr(r, url);
  const b = new Uint8Array(await r.arrayBuffer());
  if (b[0] === 0x1f && b[1] === 0x8b) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();   /* 압축본(호스팅이 이미 풀어 줬으면 그대로) */
  return b.buffer; }
async function getJson(url) { const r = await fetch(url); if (!r.ok) throw netErr(r, url); return r.json(); }
const frame = () => new Promise((res) => requestAnimationFrame(() => res()));

export async function start(ui, opts, env) {
  const mob = !!opts.mobile, base = env.base, T0 = performance.now(), PH = {}, mark = (k) => { PH[k] = Math.round(performance.now() - T0); };   /* 단계별 걸린 때(ms) — info().ph */
  const rm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const photo = typeof opts.photo === 'function' ? opts.photo : null;
  /* 1. 대본 — 엔진 결과 그대로(점수 · 주자 · 아웃), 꾸밈은 씨앗 + n 으로만 */
  const PREP = prepare({ game: opts.game, me: opts.me || {}, opp: opts.opp || {} }, opts.n, { photo, icons: ICONS, iconDir: ICON_DIR });
  mark('대본'); const P = PREP.PLAN; ui.label(`${P.bat.name} — ${(P.text && (P.text.title || P.text.big)) || '하이라이트'}`);
  /* 2. 글꼴 · 무대(자산 받기 — 진행 막대) */
  const bodies = mob ? 3 : 8, total = 1 + new Set([...BASE_CLIPS, ...PREP.CLIPS]).size + bodies; let got = 0;
  const tick = () => { got++; ui.step('선수 · 동작 받는 중', 0.06 + 0.74 * Math.min(1, got / total)); };
  ui.step('선수 · 동작 받는 중', 0.06);
  await loadFonts(base); if (env.dead()) return null;
  let tierKey = mob ? 'low' : 'mid';
  /* 폰 글자 배율 — 그릇이 좁으면(760px 아래) 점수판 · 카드 · 자막을 키움(390px 폭 ≈ 1.6배) */
  const uikFor = () => { const cw = ui.box.clientWidth || 960; return +opts.uik > 0 ? +opts.uik : cw >= 760 ? 1 : Math.min(1.6, +(1 + (760 - cw) / 600).toFixed(2)); }; let uik = uikFor();   /* opts.uik = 시안 · 시험용 고정값 */
  const sizeFor = (k) => { const cw = Math.max(320, ui.box.clientWidth || 960), dpr = Math.min(window.devicePixelRatio || 1, 2); let w = Math.round(Math.min(TW[k], Math.max(640, cw * dpr)) / 16) * 16; return [w, Math.round((w * 9) / 16)]; };
  let [w, h] = sizeFor(tierKey);
  const Q = new URLSearchParams({ scene: 'auto', body: 'vroid', look: 'anime', gfx: tierKey, bodies: String(bodies), vgz: '1', mgz: '1', play: '1', w: String(w), h: String(h), uik: String(uik) });
  mark('글꼴'); const core = await boot({ Q, canvas: ui.canvas, scene: PREP, cors: true, glyphs: '', mark, dead: env.dead, keepMs: opts.keepMs,
    url: (p) => base + p, bytes: (p) => getBytes(base + p).then((x) => { tick(); return x; }), json: (p) => getJson(base + p).then((x) => { tick(); return x; }), tick });
  mark('무대'); if (env.dead()) { core.dispose(); return null; }
  /* 3. 화질 — 폰은 낮음 고정, PC 는 보통에서 재 보고 빠르면 높음 · 느리면 낮음(그래픽 칩까지 기다린 한 장면 시간) */
  ui.step('장면 준비 중', 0.85); await frame(); if (env.dead()) { core.dispose(); return null; }
  const gl = core.renderer.getContext(), SH = core.SC.SHOTS;
  const measure = () => { const ms = []; for (let r = 0; r < 2; r++) for (const s of SH) { const a = performance.now(); core.renderFrame(s.t0 + (s.t1 - s.t0) * (0.3 + 0.4 * r)); gl.finish(); ms.push(performance.now() - a); } ms.sort((a, b) => a - b); return ms[Math.floor(ms.length * 0.6)]; };
  const useTier = (k) => { tierKey = k; core.applyTier(k); [w, h] = sizeFor(k); core.resize(w, h); core.warmShots(); gl.finish(); };
  core.warmShots(); gl.finish(); mark('미리 그림'); let bench = measure(); mark('재기');
  if (!mob) {
    if (bench > 26) { ui.step('화질 맞추는 중', 0.9); await frame(); if (env.dead()) { core.dispose(); return null; } useTier('low'); bench = measure(); } }   /* 높음으로 올리기는 뺌(12-08 — 다시 준비에 3 ~ 6초) */
  if (env.dead()) { core.dispose(); return null; }
  mark('화질'); const cap = !mob && bench <= 13 ? 60 : 30, gov = new core.HQ.Governor({ fps: cap, minScale: core.tier().minScale, scale: 1, onScale: core.setScale });
  /* 4. 재생 — 끝나면 마지막 그림에 '다시 보기', 화면을 누르면 멈춤 · 이어서 */
  const TOTAL = core.TOTAL; let t = 0, last = 0, raf = 0, paused = false, ended = false, endedOnce = false, dead = false;
  const loop = (now) => { raf = 0; if (dead || paused || ended) return; raf = requestAnimationFrame(loop);
    const iv = 1000 / cap; if (last && now - last < iv - 4) return; const dt = last ? Math.min(100, now - last) : iv; last = now; t += dt / 1000;   /* 탭을 떠났다 오면 0.1초만 진행 */
    if (t >= TOTAL - 1e-3) { t = TOTAL - 1e-3; core.renderFrame(t); finish(); return; }
    core.renderFrame(t); gov.frame(now, dt); };
  const run = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(loop); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  function finish() { ended = true; stop(); ui.button('↻ 다시 보기', replay); if (!endedOnce) { endedOnce = true; try { if (opts.onEnd) opts.onEnd(); } catch (e) { /* 무시 */ } } }
  function replay() { if (dead) return; t = 0; ended = false; paused = false; ui.paused(false); ui.button(null); core.renderFrame(0); run(); }
  ui.box.onclick = () => { if (dead || ended) return; paused = !paused; ui.paused(paused); if (paused) stop(); else run(); };
  /* 그릇 크기가 많이 바뀌면(폰 돌림 등) 그림 크기를 다시 맞춤 */
  let rzT = 0; const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { clearTimeout(rzT); rzT = setTimeout(() => { if (dead) return; const [w2, h2] = sizeFor(tierKey), k2 = uikFor(); if (k2 !== uik) { uik = k2; core.setUik(uik); } if (Math.abs(w2 - w) / w > 0.12) { w = w2; h = h2; core.resize(w, h); } if (paused || ended) core.renderFrame(t); }, 160); }) : null;
  if (ro) ro.observe(ui.box);
  if (rm) {   /* 움직임 줄이기 — 느린 화면(없으면 공 따라가기) 한 장면 정지 + 재생 단추 */
    const s = SH.find((x) => x.type === 'slow') || SH.find((x) => x.type === 'track') || null; t = s ? s.t0 + (s.t1 - s.t0) * 0.5 : TOTAL * 0.35;
    core.renderFrame(t); ui.ready(); ended = true; ui.button('▶ 움직이는 장면 보기', replay); }
  else { core.renderFrame(0); ui.ready(); run(); }
  return {
    replay,
    seek(tt) { if (dead) return null; stop(); ended = false; paused = true; ui.paused(false); ui.button(null); t = Math.max(0, Math.min(TOTAL - 1e-3, +tt || 0)); core.renderFrame(t); return t; },   /* 점검용 */
    shots: () => SH.map((s) => ({ type: s.type, t0: s.t0, t1: s.t1, replay: !!s.replay })),
    imgs: () => core.imgs(),
    dispose() { if (dead) return; dead = true; stop(); clearTimeout(rzT); if (ro) ro.disconnect(); ui.box.onclick = null; ui.button(null); core.dispose(); },
    info: () => ({ ph: PH, uik, tier: tierKey, bench: +bench.toFixed(1), cap, w, h, scale: +core.scale().toFixed(2), t: +t.toFixed(2), TOTAL, ended, paused, kind: P.kind, n: P.n, gov: gov.hist.slice(-5), keep: core.keep ? core.keep() : null })
  };
}
