/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-13 02:10 · site/make_site.mjs 가 무대 index.html 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */

/* 랭커전 3D 하이라이트 시험판 — 무대(경기장 · 관중 · 선수 몸 · 배트 · 공 · 화면 글자 도구)는 이 파일, 장면 대본(선수 배치 · 동작 · 공 · 카메라 · 글자)은 scene_*.mjs.
   ?scene=hr(홈런 · 기본) · k(삼진) · 1b(안타) · 동작 계산은 Mixamo Y Bot 뼈대 · ?body=vroid 면 VRoid 몸 · ?look=anime 면 선수 사진 화풍. renderFrame(t) 하나로 그린다(같은 t = 같은 그림). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import * as MX from './mx_rig.mjs';
import * as HQ_M from './hq.mjs';
import * as AL_M from './anime_look.mjs';
import * as VB_M from './vrm_body.mjs';
/* 다시 열 때 빠르게(12-09) — 한 번 받아 푼 VRoid 몸(CPU 쪽 자료)을 마지막 창을 닫은 뒤 잠깐(기본 3분 · cfg.keepMs) 쥐고 있다가 다음 창에서 다시 씀.
   그래픽 칩 자원(형상 · 재질 · 그림)은 창마다 새 렌더러로 다시 올리고 닫을 때 놓음. 몸 원본은 늘 복제해서 쓰므로(vrm_body makeBody) 원본은 안 바뀜 */
const KEEP_ON = true, KEEP = { vrm: new Map(), timer: 0, hit: 0, miss: 0 };
function keepVrm(url) { if (!KEEP_ON) return VB_M.loadVrm(url); clearTimeout(KEEP.timer); let p = KEEP.vrm.get(url);
  if (p) { KEEP.hit++; return p; } KEEP.miss++; p = VB_M.loadVrm(url); KEEP.vrm.set(url, p); p.catch(() => KEEP.vrm.delete(url)); return p; }
function keepLater(cfg) { if (!KEEP_ON) return; clearTimeout(KEEP.timer); KEEP.timer = setTimeout(() => { KEEP.vrm.clear(); }, (cfg && cfg.keepMs) || 180000); }
/* cfg = { Q: URLSearchParams(무대 주소 값과 같은 뜻), canvas: 보이는 2D 캔버스, scene: scene_auto.prepare(…) 결과, bytes(경로) · json(경로) · url(경로): 자산 받기, tick(): 받은 파일 하나마다, cors, glyphs, keepMs }
   돌려줌 = { renderFrame(t), TOTAL, SC, HQ, renderer, warmShots, applyTier(키), setScale(k), resize(w, h), tier(), scale(), dispose(), info } */
export async function boot(cfg) {
const DBG = {};

/* ───────── 기본 도구 ───────── */
const Q = cfg.Q;
/* 고화질 판(12-07) — ?gfx=ultra(최고) · high(높음) · mid(보통) · low(낮음) · auto(재생 때 기기에 맞춰 고름). 없으면 지금 그림 그대로(옛 판) */
const NOLIFE = Q.get('life') === '0';   /* 12-12 생기 끄기(전후 비교 · 문제 때) */
const GFXQ = Q.get('gfx') || '', HQ = GFXQ ? HQ_M : null; let TIER = HQ ? HQ.TIERS[GFXQ] || HQ.TIERS.high : null;
let W = +(Q.get('w') || (TIER ? TIER.w : 1920)), H = +(Q.get('h') || (TIER ? TIER.h : 1080)), S = W / 1280;
/* 성능 점검 스위치(기본은 모두 켜짐 = 지금 그림 그대로): ?off=msaa,bloom,bokeh,shadow,crowd,outline,hud · ?cull=1(화면 밖 선수 안 그림) · ?crowd=0.35(관중 몫) · ?shadow=2048(그림자 지도 크기) */
const OFF = new Set((Q.get('off') || '').split(',').filter(Boolean)), CROWD_K = +(Q.get('crowd') || 1), SHADOW_N = +(Q.get('shadow') || 4096);
/* 폰 설정 스위치(SETQ 로 그 자리에서 바꿈): cull = 화면 밖 선수 안 그림 · skip = 그 선수 동작 옮기기(VRM)도 건너뜀 · olod = 먼 선수 외곽선 · 눈 조각 뺌 · blob = 그림자 지도 대신 발밑 둥근 그림자 · crowdq = 관중을 판(삼각형 2개)으로 */
const FX = { cull: Q.get('cull') === '1', skip: false, olod: false, blob: false, crowdq: false }, PHONE = 'off=bokeh,shadow,msaa&cull=1&skip=1&olod=1&blob=1&crowdq=1';
const LOOK = Q.get('look') || '', AL = LOOK === 'anime' ? AL_M : null;
const BODY = Q.get('body') || '', VB = BODY === 'vroid' ? VB_M : null;
/* 고화질 판 + VRoid 몸: 행렬 다시 셈 줄이기(CPU 의 약 40% 가 같은 행렬을 한 장면에 2 ~ 3번 다시 세는 데 쓰였음) — 선수 묶음은 그릴 때 훑지 않고(동작을 옮길 때 한 번), 보이지 않는 Y Bot 뼈대는 필요할 때만 */
const FASTM = !!(HQ && VB);   /* ?body=vroid → VRoid 로 만든 애니풍 몸(동작 계산은 보이지 않는 Y Bot 뼈대) */   /* ?look=anime → 선수 사진 화풍(선 그림 · 단계 채색 · 일반 애니 얼굴) */
const out = cfg.canvas; out.width = W; out.height = H; const o2 = out.getContext('2d');
/* 장면 대본을 먼저 부름 — 자동 장면(scene_auto)은 경기 자료를 읽어 STAGE(두 구단 응원석 · 관중 색)를 알려 줌. 손 대본 장면은 STAGE 없음 = 기아 · 한화 그대로 */
const SCENE = Q.get('scene') || 'hr', SCN = cfg.scene, STG = SCN.STAGE || null;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, GOLD = '#FFD54F';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const smooth = (u) => ((u = clamp(u)), u * u * (3 - 2 * u)), ease = (u) => ((u = clamp(u)), u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2), out3 = (u) => 1 - Math.pow(1 - clamp(u), 3);
const back = (u) => { u = clamp(u); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const pol = (a, r) => [Math.sin(a * RAD) * r, Math.cos(a * RAD) * r];   // a: 0 = 중견수 쪽, + = 3루(좌익) 쪽 · 1루는 −x
const R = (a) => 98 + 24 * Math.cos(2 * a * RAD);                         // 펜스: 양 끝 98m · 가운데 122m
/* 키프레임(시간마다 값) — 에르미트 보간, 'h' 는 그 키에서 멈춤 */
function track(keys) {
  const n = keys.length, arr = Array.isArray(keys[0][1]), cmp = (i, k) => (arr ? keys[i][1][k] : keys[i][1]);
  const tan = (i, k) => (i <= 0 || i >= n - 1 || keys[i][2] === 'h' ? 0 : (cmp(i + 1, k) - cmp(i - 1, k)) / (keys[i + 1][0] - keys[i - 1][0]));
  return (t) => {
    if (t <= keys[0][0]) return arr ? keys[0][1].slice() : keys[0][1];
    if (t >= keys[n - 1][0]) return arr ? keys[n - 1][1].slice() : keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++;
    const t0 = keys[i][0], d = keys[i + 1][0] - t0, u = (t - t0) / d, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    const f = (k) => h00 * cmp(i, k) + h10 * d * tan(i, k) + h01 * cmp(i + 1, k) + h11 * d * tan(i + 1, k);
    if (!arr) return f(0); const r = new Array(keys[i][1].length); for (let k = 0; k < r.length; k++) r[k] = f(k); return r;
  };
}

/* ───────── 받기 — 맨 앞에서 한꺼번에 시작(12-09 첫 열기 빠르게) ─────────
   뼈대 · 몸 · 동작 받기를 여기서 시작해 두고, 아래 '불러오기' 자리(경기장 · 관중을 다 만든 뒤)에서 기다림 — 받는 동안 경기장을 만듦.
   전엔 뼈대 → (경기장 · 관중) → 몸 8개 → 동작 11개 차례였음. 실패하면 아래 기다리는 자리에서 그대로 오류(.catch 는 '처리 안 된 실패' 경고만 막음) */
const loadFbx = () => Promise.reject(new Error('FBX 없음 — 사이트 판은 구운 동작만'));
const BAKED = !!VB && Q.get('fbx') !== '1';
const MGZ = Q.get('mgz') === '1' && typeof DecompressionStream !== 'undefined';   /* ?mgz=1 = 구운 동작 압축본(.mot.gz) */
const BODIES = [['player_base', 1], ['player_v2', 1], ['player_v3', 1], ['player_v4', 1], ['player_v5', 0.887], ['player_v6', 0.984], ['player_v7', 0.948], ['player_v8', 1]], NB = Math.max(1, Math.min(8, +(Q.get('bodies') || 8)));   /* ?bodies=3 = 폰(몸 종류를 줄여 받기 — 선수는 남은 몸을 돌려 씀) */
const BASE_P = (async () => { const BASE = BAKED ? buildSkeleton(await cfg.json('motions/skeleton.json')) : await loadFbx('Y Bot'); BASE.updateMatrixWorld(true); return BASE; })();
const VRS_P = VB ? Promise.all([0, 2, 4, 6, 7, 1, 3, 5].slice(0, NB).sort((a, b) => a - b).map((i) => BODIES[i]).map(async ([n, s]) => { const vrm = await keepVrm(cfg.url('vroid/' + n + '.vrm' + (Q.get('vgz') === '1' ? '.gz' : '')));   /* ?vgz=1 = 압축본(가벼운 판 assets_vroid_lite) */ const BASE = await BASE_P; cfg.tick(); return { n, s, vrm, R: VB.prepRetarget(BASE, vrm) }; })) : Promise.resolve(null);
const CLIP_P = (async () => { const C = {};
await Promise.all([...new Set(['Baseball Idle', 'Baseball Pitching (Pitching A Baseball)', 'Air Squat Bent Arms', 'Baseball Umpire', 'Goalkeeper Idle', 'Sprint', 'Disappointed', 'Defeated', 'Cheering', ...(SCN.CLIPS || [])])].map(async (n) => { C[n] = BAKED ? await loadMot(n) : MX.retarget((await loadFbx(n)).animations[0], await BASE_P); }));
  return C; })();
for (const p of [BASE_P, VRS_P, CLIP_P]) p.catch(() => {});

/* ───────── 렌더러 · 장면 ───────── */
const PLAY = Q.get('play') === '1';
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: !PLAY, powerPreference: 'high-performance' });   /* 재생 때는 그린 즉시 2D 캔버스로 옮기므로 보존 필요 없음(폰에서 복사 한 번 줄임) */
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.debug.checkShaderErrors = !!cfg.debug;   /* 운영: 셰이더 점검 끔(콘솔 경고 · 첫 그림 빨라짐) */
const ABORT = () => { if (cfg.dead && cfg.dead()) { try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* 무시 */ } try { disposeScene(scene); } catch (e) { /* 아직 장면 전 */ } keepLater(cfg); throw new Error("창 닫힘"); } };   /* 받는 중에 창을 닫으면 다음 단계에서 멈춤(뒤에서 계속 준비하며 다음 창을 늦추지 않게) */
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = TIER ? TIER.shadow > 0 : !OFF.has('shadow'); renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;   /* 그리기 수 · 삼각형은 한 장면(여러 패스) 합계로 */
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x0a1322, 0.0011); if (FASTM) scene.matrixAutoUpdate = false;   /* 장면 자체는 안 움직임 → 그릴 때 자식에게 '다 다시 셈'을 강제하지 않음 */
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 3000);
cfg.mark && cfg.mark('렌더러');
/* 그리기 단계 — 옛 판: 장면 → (배경 흐림: 장면을 한 번 더) → 빛 번짐 → 출력 / 고화질 판: 장면(깊이 함께) → 깊이로 배경 흐림 → 빛 번짐 → 색 보정 → (FXAA) */
let composer, bokeh = null, bloom, DOF = null, GRADE = null, FXAA = null;
if (HQ) { const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: TIER.msaa }); rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType;
  composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera));
  DOF = new HQ.DepthDofPass(camera, TIER.dof || 24); DOF.enabled = false; composer.addPass(DOF);
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.55, 0.86); composer.addPass(bloom); bloom.enabled = TIER.bloom;
  GRADE = HQ.gradePass(); composer.addPass(GRADE); FXAA = HQ.fxaaPass(); FXAA.setRes(W, H); FXAA.enabled = TIER.fxaa; composer.addPass(FXAA); }
else { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: OFF.has('msaa') ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  bokeh = new BokehPass(scene, camera, { focus: 4.5, aperture: 0.00016, maxblur: 0.0065 }); bokeh.enabled = false; composer.addPass(bokeh);
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.55, 0.86); composer.addPass(bloom); bloom.enabled = !OFF.has('bloom');
  composer.addPass(new OutputPass()); }
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const ANISO = renderer.capabilities.getMaxAnisotropy();

/* 빛: 홈 뒤 1루 쪽 높은 조명(그림자) + 맞은편 채움 + 뒤쪽 테두리 */
scene.add(new THREE.HemisphereLight(0x9fb6ff, 0x1a2e1c, 0.5));
const key = new THREE.DirectionalLight(0xfff0dc, 2.7); key.castShadow = true; const SHN = TIER ? TIER.shadow || 1024 : SHADOW_N; key.shadow.mapSize.set(SHN, SHN); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.025; scene.add(key, key.target);
const KEYDIR = V(-0.42, 0.84, -0.34).normalize();
const fill = new THREE.DirectionalLight(0xd6e2ff, 1.0); fill.position.set(80, 110, 150); scene.add(fill);
const rim = new THREE.DirectionalLight(0xfff4e0, 0.75); rim.position.set(70, 90, -120); scene.add(rim);
function setShadow(c, half, kd = KEYDIR) { key.target.position.set(c[0], c[1], c[2]); key.position.set(c[0], c[1], c[2]).addScaledVector(kd, 170); const sc = key.shadow.camera; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 20; sc.far = 400; sc.updateProjectionMatrix(); key.target.updateMatrixWorld(); }

/* 캔버스 텍스처 */
function canvasTex(w, h, draw, opt = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opt.repeat[0], opt.repeat[1]); } t.userData = { c, g }; return t; }
function noise(g, w, h, amp, seed, tint = [1, 1, 1]) { const im = g.getImageData(0, 0, w, h), d = im.data, r = rng(seed); for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amp; d[i] += n * tint[0]; d[i + 1] += n * tint[1]; d[i + 2] += n * tint[2]; } g.putImageData(im, 0, 0); }
const std = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.72, metalness: 0, envMapIntensity: 0.28 }, o));

cfg.mark && cfg.mark('그리기 단계');
/* ───────── 경기장 ───────── */
function grassTexture(rep) { return canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#2d7a37'; g.fillRect(0, 0, w, h);
  for (const [ang, a1, a2] of [[Math.PI / 4, 'rgba(255,255,255,.065)', 'rgba(0,0,0,.055)'], [-Math.PI / 4, 'rgba(255,255,255,.04)', 'rgba(0,0,0,.035)']]) { g.save(); g.translate(w / 2, h / 2); g.rotate(ang); for (let i = -12; i < 12; i++) { g.fillStyle = i % 2 ? a1 : a2; g.fillRect(i * 181.02, -1600, 181.02, 3200); } g.restore(); }
  noise(g, w, h, HQ ? 14 : 30, 3, [0.55, 1, 0.4]); }, { repeat: rep }); }
/* 흙 — 옛 판: 거친 잡음 · 고화질 판: 애니 배경처럼 큰 얼룩(이어 붙여도 이음매 없게) + 옅은 결 + 둥근 알갱이 */
const dirtTex = HQ ? canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#a66d3e'; g.fillRect(0, 0, w, h); const r = rng(7);
    for (let i = 0; i < 110; i++) { const x = r() * w, y = r() * h, rad = 50 + r() * 170, lt = r() < 0.5; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, lt ? 'rgba(200,146,98,0.16)' : 'rgba(116,70,36,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } }
    noise(g, w, h, 8, 7, [1, 0.8, 0.62]); for (let i = 0; i < 1100; i++) { g.fillStyle = `rgba(${r() < 0.62 ? '218,176,132' : '104,62,34'},${0.1 + r() * 0.14})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.2, 0, 7); g.fill(); } }, { repeat: [1 / 5, 1 / 5] })
  : canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#a2693f'; g.fillRect(0, 0, w, h); noise(g, w, h, 36, 7, [1, 0.78, 0.6]); const r = rng(11); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '72,40,20' : '205,160,118'},${0.1 + r() * 0.16})`; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); } }, { repeat: [1 / 3, 1 / 3] });
const grassMat = std(0xffffff, { map: grassTexture([700 / 24, 700 / 24]), roughness: 0.97, name: 'field-grass' }), grassMat2 = std(0xffffff, { map: grassTexture([1 / 24, 1 / 24]), roughness: 0.97, name: 'field-grass2' });   /* name field… = 고화질 판 빛 웅덩이 */
const dirtMat = std(0xffffff, { map: dirtTex, roughness: 1, side: THREE.DoubleSide, name: 'field-dirt' }), white = std(0xf4f4f0, { roughness: 0.55 });
{ const gnd = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), grassMat); gnd.receiveShadow = true; scene.add(gnd); }
const S2 = (x, z) => new THREE.Vector2(x, -z);
function flat(shape, mat, y, segs = 64) { const g = new THREE.ShapeGeometry(shape, segs); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; }
{ // 내야 흙(마운드 중심 29m 호) · 홈 둘레 · 안쪽 잔디
  const s = new THREE.Shape(); s.moveTo(0, 0.8); s.lineTo(27.54, -27.54); s.absarc(0, -18.44, 29, -0.3194, -2.822, true); s.lineTo(0, 0.8); flat(s, dirtMat, 0.012);
  const c = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64).rotateX(-Math.PI / 2), dirtMat); c.position.y = 0.03; c.receiveShadow = true; scene.add(c);
  const gpts = [[0, 1.4], [16.5, 17.9], [16.5, 20.9], [3.5, 33.9], [-3.5, 33.9], [-16.5, 20.9], [-16.5, 17.9]].map(([x, z]) => S2(x, z)); flat(new THREE.Shape(gpts), grassMat2, 0.022);
}
const hM = (x, z) => { const r = Math.hypot(x, z - 18.44); return 0.254 * (1 - smooth((r - 0.55) / 2.2)); };
{ const prof = []; for (let r = 0; r <= 2.8; r += 0.1) prof.push(new THREE.Vector2(Math.max(r, 0.001), hM(r, 18.44) + 0.004)); const mt = dirtTex.clone(); mt.repeat.set(2, 2); mt.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 48), std(0xffffff, { map: mt, roughness: 1, name: 'field-mound' })); m.position.set(0, 0.02, 18.44); m.receiveShadow = true; scene.add(m);
  const rub = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.04, 0.15), white); rub.position.set(0, 0.27, 18.44); scene.add(rub); }
function strip(x0, z0, x1, z1, w, y = 0.04) { const len = Math.hypot(x1 - x0, z1 - z0); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.01, len), white); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); m.receiveShadow = true; scene.add(m); }
{ const [fx, fz] = pol(45, R(45)); strip(0, 0, fx, fz, 0.1); strip(0, 0, -fx, fz, 0.1);
  for (const sx of [1, -1]) { const x0 = sx * 0.366, x1 = sx * 1.586, z0 = -0.815, z1 = 1.015; strip(x0, z0, x0, z1, 0.08); strip(x1, z0, x1, z1, 0.08); strip(x0, z0, x1, z0, 0.08); strip(x0, z1, x1, z1, 0.08); }
  strip(-0.55, -0.9, -0.55, -3.0, 0.08); strip(0.55, -0.9, 0.55, -3.0, 0.08); strip(-0.55, -3.0, 0.55, -3.0, 0.08);
  for (const [x, z] of [[-19.4, 19.4], [0, 38.8], [19.4, 19.4]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.38), white); b.position.set(x, 0.045, z); b.rotation.y = Math.PI / 4; b.castShadow = b.receiveShadow = true; scene.add(b); }
  flat(new THREE.Shape([S2(-0.216, 0.216), S2(0.216, 0.216), S2(0.216, 0), S2(0, -0.216), S2(-0.216, 0)]), white, 0.045); }
function bandGeo(a0, a1, rIn, rOut, y, step = 0.75) { const pos = [], uv = [], idx = []; let i = 0; for (let a = a0; a <= a1 + 1e-6; a += step) { const [x1, z1] = pol(a, rIn(a)), [x2, z2] = pol(a, rOut(a)); pos.push(x1, y, z1, x2, y, z2); uv.push(x1, z1, x2, z2); if (i) { const b = (i - 1) * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } i++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
{ const wt = new THREE.Mesh(bandGeo(-45, 45, (a) => R(a) - 4.6, (a) => R(a) + 0.05, 0.02), dirtMat); wt.receiveShadow = true; scene.add(wt); }

/* 관중석(계단) · 관중 · 조명탑 · 전광판 */
const NR = 40, RD = 0.92, RH = 0.58, LAMPS = [];   /* LAMPS = 조명탑 빛판 자리(고화질 판 빛무리) */
const nA = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const RF = (a) => { const A = Math.abs(nA(a)); if (A <= 45) return R(a) + 0.4; if (A <= 70) return lerp(R(45) + 0.4, 46, (A - 45) / 25); if (A <= 115) return lerp(46, 24, (A - 70) / 45); return lerp(24, 20.5, (A - 115) / 65); };
const H0 = (a) => { const A = Math.abs(nA(a)); return A <= 46 ? 3.7 : A >= 56 ? 1.3 : lerp(3.7, 1.3, (A - 46) / 10); };
const rowR = (a, k) => RF(a) + k * RD, rowY = (a, k) => H0(a) + k * RH;
const AWAY = (a) => a >= 6 && a <= 40;   // 왼쪽 외야 = 원정(기아) 응원석
{ const pos = [], col = [], STEP = 1.0, quad = (p1, p2, p3, p4, c) => { pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4); for (let i = 0; i < 6; i++) col.push(...c); };
  for (let a = -180; a < 180; a += STEP) { const b = a + STEP;
    for (let k = 0; k < NR; k++) { const ya = rowY(a, k), yb = rowY(b, k), [ax0, az0] = pol(a, rowR(a, k)), [ax1, az1] = pol(a, rowR(a, k) + RD), [bx0, bz0] = pol(b, rowR(b, k)), [bx1, bz1] = pol(b, rowR(b, k) + RD);
      const sc = AWAY(a) ? (STG ? STG.standAway : [0.42, 0.05, 0.07]) : Math.abs(a) > 115 ? [0.1, 0.13, 0.24] : (STG ? STG.standHome : [0.55, 0.2, 0.05]), sh = k % 2 ? 0.82 : 1;
      quad([ax0, ya, az0], [ax1, ya, az1], [bx1, yb, bz1], [bx0, yb, bz0], sc.map((v) => v * sh));
      const ypa = k ? rowY(a, k - 1) : 0, ypb = k ? rowY(b, k - 1) : 0; quad([ax0, ypa, az0], [ax0, ya, az0], [bx0, yb, bz0], [bx0, ypb, bz0], [0.13, 0.14, 0.17]); }
    const ya = rowY(a, NR - 1), yb = rowY(b, NR - 1), [ax, az] = pol(a, rowR(a, NR)), [bx, bz] = pol(b, rowR(b, NR)); quad([ax, ya, az], [ax, ya + 8, az], [bx, yb + 8, bz], [bx, yb, bz], [0.08, 0.09, 0.12]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.15 }))); }
cfg.mark && cfg.mark('관중석');
const crowd = [], CROWD = (() => {
  const body = new THREE.CylinderGeometry(0.15, 0.19, 0.56, 7, 1).toNonIndexed(); body.translate(0, 0.28, 0); const head = new THREE.IcosahedronGeometry(0.105, 0); head.translate(0, 0.68, 0);
  body.setAttribute('color', new THREE.BufferAttribute(new Float32Array(body.attributes.position.count * 3).fill(1), 3));
  const hc = new Float32Array(head.attributes.position.count * 3); for (let i = 0; i < hc.length; i += 3) { hc[i] = 0.45; hc[i + 1] = 0.36; hc[i + 2] = 0.3; } head.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  const geo = mergeGeometries([body, head]), r = rng(42);
  const homeCols = STG ? STG.homeCols : [0xff7a1a, 0xff7a1a, 0xf0f0f0, 0x222222, 0xffffff, 0xd9d9d9, 0x3b5998, 0xff8c2e, 0x111111, 0x9aa3ad], awayCols = STG ? STG.awayCols : [0xd81e2b, 0xd81e2b, 0xd81e2b, 0x1a1a1a, 0xf0f0f0, 0xb3121f, 0xffffff];
  for (let k = 0; k < NR; k++) { let a = -180; while (a < 180) { const rr = rowR(a, k) + RD * 0.55, st = 0.8 / rr / RAD; a += st * (0.92 + r() * 0.16); if (r() > 0.8 || (CROWD_K < 1 && r() > CROWD_K) || (Math.floor(a / 6) % 4 === 0 && r() < 0.15)) continue;
    const away = AWAY(a), cols = away ? awayCols : homeCols; crowd.push({ a, r: rr, y: rowY(a, k) + 0.12, away, ph: r(), col: cols[Math.floor(r() * cols.length)] }); } }
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.12 }), crowd.length), m = new THREE.Matrix4(), c = new THREE.Color();
  crowd.forEach((p, i) => { const [x, z] = pol(p.a, p.r); m.makeRotationY((p.a + 180) * RAD); m.setPosition(x, p.y, z); im.setMatrixAt(i, m); im.setColorAt(i, c.setHex(p.col)); p.x = x; p.z = z; });
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); return im; })();
cfg.mark && cfg.mark('옛 관중');
/* 고화질 판: 그림 관중(판 · 움직임은 그래픽 칩에서) — 옛 관중은 숨기고 매 장면 갱신도 안 함 */
const HQC = HQ ? HQ.makeCrowd(scene, crowd, { k: TIER.crowdK, dim: AL ? 0.74 : 0.92 }) : null; if (HQC) CROWD.visible = false; cfg.mark && cfg.mark('구장 · 관중');
if (HQ) Object.assign(FX, { cull: true, skip: true, blob: true });   /* 화면 밖 선수 빼기 · 동작 옮기기 건너뜀(그림 같음) · 발밑 둥근 그림자(그림자 지도와 함께 연하게) */
const dotTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const FLASH_N = 1400, flashGeo = new THREE.BufferGeometry(), flashIdx = [];
{ const p = new Float32Array(FLASH_N * 3), r = rng(9); for (let i = 0; i < FLASH_N; i++) { const c = crowd[Math.floor(r() * crowd.length)]; flashIdx.push(c); p[i * 3] = c.x; p[i * 3 + 1] = c.y + 0.85; p[i * 3 + 2] = c.z; }
  flashGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); flashGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FLASH_N * 3), 3)); }
const flashes = new THREE.Points(flashGeo, new THREE.PointsMaterial({ size: 0.9, map: dotTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); flashes.frustumCulled = false; scene.add(flashes);
{ const towerMat = std(0x2a2f38, { roughness: 0.6 });
  const lampTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#16181e'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const cx = 16 + x * 32, cy = 16 + y * 32, gr = g.createRadialGradient(cx, cy, 1, cx, cy, 15); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#fff3d6'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(x * 32, y * 32, 32, 32); } });
  const lampMat = new THREE.MeshBasicMaterial({ map: lampTex, color: new THREE.Color(5, 5, 5) });
  for (const a of [-150, -100, -62, -27, 27, 62, 100, 150]) { const y0 = rowY(a, NR - 1) + 8, [x, z] = pol(a, rowR(a, NR) + 1);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 22, 10), towerMat); pole.position.set(x, y0 + 11, z); scene.add(pole);
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), lampMat); bank.position.set(x, y0 + 24, z); bank.lookAt(0, 0, 45); scene.add(bank); LAMPS.push(bank.position.clone().addScaledVector(V(0, 0, 1).applyQuaternion(bank.quaternion), 0.8));
    const bk = new THREE.Mesh(new THREE.BoxGeometry(12.6, 6.6, 0.6), towerMat); bk.position.copy(bank.position); bk.quaternion.copy(bank.quaternion); bk.translateZ(-0.34); scene.add(bk); } }
cfg.mark && cfg.mark('관중 불빛');
/* 하늘 · 별 */
{ const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x02050c) }, mid: { value: new THREE.Color(0x0a1730) }, low: { value: new THREE.Color(0x1d2c48) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = mix(mid, top, smoothstep(0.02, 0.55, h)); c = mix(low, c, smoothstep(-0.02, 0.12, h)); gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(sky); const p = [], r = rng(77); for (let i = 0; i < 900; i++) { const u = 0.08 + r() * 0.9, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); p.push(s * Math.cos(th) * 1300, u * 1300, s * Math.sin(th) * 1300); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0x9fb0d0, fog: false }))); }

cfg.mark && cfg.mark('하늘');
/* 외야 펜스(광고 · 거리) · 폴 — 글꼴이 필요해 준비 뒤에 만든다 */
let board = null;
function buildWallAndBoard() {
  const A0 = 45, A1 = -45, STEP = 0.5; let len = 0, prev = pol(A0, R(A0)); const at = [[A0, 0]];
  for (let a = A0 - STEP; a >= A1 - 1e-6; a -= STEP) { const p = pol(a, R(a)); len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; at.push([a, len]); }
  const uOf = (a) => { for (let i = 1; i < at.length; i++) if (at[i][0] <= a) { const [a0, l0] = at[i - 1], [a1, l1] = at[i]; return lerp(l0, l1, (a0 - a) / (a0 - a1)) / len; } return 1; };
  const WT = canvasTex(16384, 320, (g, w, h) => { g.fillStyle = '#163f2d'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 136) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, 0, 3, h); }
    const ads = [[44, 31, '#b3121f', '#ffffff', '⚔️ 랭커 도장깨기'], [29, 16, '#10203d', GOLD, '덱 매니저'], [14, 1.5, '#0e3b2a', '#9fe7b8', 'IN100 LEAGUE'], [-1.5, -14, '#3a1350', '#ffd8ff', 'SKILL LAB'], [-16, -29, '#10203d', GOLD, 'DECK MANAGER'], [-31, -44, '#7a2e05', '#ffe2c4', '도장깨기 · 연구소']];   /* 12-08 사이트 이름(랭커 도장깨기 · 연구소)에 맞춤 — 옛 '랭커전' */
    for (const [a0, a1, bg, fg, s] of ads) { const x0 = uOf(a0) * w, x1 = uOf(a1) * w; g.fillStyle = bg; g.fillRect(x0 + 10, 40, x1 - x0 - 20, h - 80); g.fillStyle = fg; g.font = '900 150px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, (x0 + x1) / 2, h / 2 + 6, x1 - x0 - 80); }
    for (const [a, s] of [[43.5, '98m'], [22.5, '115m'], [0, '122m'], [-22.5, '115m'], [-43.5, '98m']]) { const x = uOf(a) * w; g.fillStyle = '#163f2d'; g.fillRect(x - 160, 30, 320, h - 60); g.font = '700 120px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#0a1a12'; g.strokeText(s, x, h / 2 + 6); g.fillStyle = '#ffffff'; g.fillText(s, x, h / 2 + 6); } });   /* 거리 표지 — 12-08 점검: 글자 약 1.5m → 0.9m(펜스 앞 수비 장면에서 화면을 덮고 큰 글자와 겹치던 것) */
  const pos = [], uv = [], idx = []; at.forEach(([a, l], i) => { const [x, z] = pol(a, R(a)); pos.push(x, 0, z, x, 3.5, z); uv.push(l / len, 0, l / len, 1); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const wall = new THREE.Mesh(g, std(0xffffff, { map: WT, roughness: 0.85, side: THREE.DoubleSide })); wall.receiveShadow = true; scene.add(wall);
  const cap = new THREE.Mesh(bandGeo(-45, 45, (a) => R(a) - 0.02, (a) => R(a) + 0.35, 3.52), std(0xf2c230, { emissive: 0x3a2a00, roughness: 0.5, side: THREE.DoubleSide })); scene.add(cap);
  for (const s of [1, -1]) { const [x, z] = pol(45 * s, R(45)); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 30, 10), std(0xffd21a, { emissive: 0x3a2c00 })); p.position.set(x, 15, z); scene.add(p); }
  /* 홈 뒤 펜스(백스톱) — 중견수 카메라 뒤 배경이 되는 광고 벽 */
  { const B0 = 262, B1 = 98, at2 = [[B0, 0]]; let bl = 0, bp = pol(B0, RF(B0) - 0.7);
    for (let a = B0 - 1; a >= B1 - 1e-6; a -= 1) { const p = pol(a, RF(a) - 0.7); bl += Math.hypot(p[0] - bp[0], p[1] - bp[1]); bp = p; at2.push([a, bl]); }
    const BT2 = canvasTex(8192, 256, (g, w, h) => { g.fillStyle = '#0f1a30'; g.fillRect(0, 0, w, h); const items = ['⚔️ 도장깨기', 'DECK MANAGER', '덱 매니저', 'IN100 LEAGUE', 'SKILL LAB'], n = 15;
      for (let i = 0; i < n; i++) { const x0 = (i / n) * w, x1 = ((i + 1) / n) * w; g.fillStyle = i % 2 ? '#111c33' : '#17264a'; g.fillRect(x0 + 6, 24, x1 - x0 - 12, h - 48); g.fillStyle = i % 2 ? '#c9a94a' : '#b9c6de'; g.font = '900 84px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(items[i % items.length], (x0 + x1) / 2, h / 2 + 4, x1 - x0 - 60); } });
    const pos = [], uv = [], idx = []; at2.forEach(([a, l], i) => { const [x, z] = pol(a, RF(a) - 0.7); pos.push(x, 0, z, x, 3.2, z); uv.push(l / bl, 0, l / bl, 1); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setIndex(idx); g2.computeVertexNormals();
    const bw = new THREE.Mesh(g2, std(0xffffff, { map: BT2, roughness: 0.8, side: THREE.DoubleSide })); bw.receiveShadow = true; scene.add(bw); }
  /* 전광판 */
  const BT = canvasTex(1280, 448, () => {}); const [bx, bz] = pol(0, rowR(0, NR) + 3), by = rowY(0, NR - 1) + 22;
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(42, 14.7), new THREE.MeshBasicMaterial({ map: BT, color: new THREE.Color(1.5, 1.5, 1.5) })); bm.position.set(bx, by, bz); bm.lookAt(0, 12, 0); scene.add(bm);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(44, 16.7, 1), std(0x1b1f27)); fr.position.copy(bm.position); fr.quaternion.copy(bm.quaternion); fr.translateZ(-0.55); scene.add(fr);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(3, 22, 1.5), std(0x2a2f38)); legs.position.set(bx, by - 18, bz + 1.5); scene.add(legs);
  board = { tex: BT, last: '' };
}
/* 전광판 글자 — 장면이 그린다(SC.boardKey 가 바뀔 때만 다시 그림) */
function drawBoard(tau) { const key = SC.boardKey(tau); if (board.last === key) return; board.last = key; SC.drawBoard(board.tex.userData.g, 1280, 448, tau, key); board.tex.needsUpdate = true; }

/* 불꽃놀이 */
const FW_N = 10, FW_P = 240, fwGeo = new THREE.BufferGeometry();
fwGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FW_N * FW_P * 3), 3)); fwGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FW_N * FW_P * 3), 3));
const fw = new THREE.Points(fwGeo, new THREE.PointsMaterial({ size: 2.6, map: dotTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); fw.frustumCulled = false; scene.add(fw);
const FW = []; { const r = rng(5); for (let b = 0; b < FW_N; b++) { const [x, z] = pol(-26 + r() * 56, 148 + r() * 22), dirs = []; for (let i = 0; i < FW_P; i++) { const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); dirs.push([s * Math.cos(th), u, s * Math.sin(th), 0.78 + r() * 0.3]); }
  FW.push({ c: [x, 36 + r() * 20, z], t: 0.35 + b * 0.27 + r() * 0.1, col: [[1, 0.82, 0.35], [1, 0.25, 0.28], [1, 1, 1], [1, 0.6, 0.2], [0.65, 0.85, 1]][b % 5], dirs, sp: 22 + r() * 8 }); } }
function updateFireworks(tf) {   /* tf = 불꽃 시작 뒤 시간(초) — 장면이 정함, 없으면 −99 */ const P = fwGeo.attributes.position.array, C = fwGeo.attributes.color.array, k = 1.7;
  for (let b = 0; b < FW_N; b++) { const f = FW[b], t = tf - f.t; for (let i = 0; i < FW_P; i++) { const j = (b * FW_P + i) * 3; if (t < 0 || t > 2.6) { C[j] = C[j + 1] = C[j + 2] = 0; continue; }
      const d = f.dirs[i], s = f.sp * d[3], e = (1 - Math.exp(-k * t)) / k; P[j] = f.c[0] + d[0] * s * e; P[j + 1] = f.c[1] + d[1] * s * e - 2.7 * t * t; P[j + 2] = f.c[2] + d[2] * s * e;
      const a = Math.pow(1 - t / 2.6, 1.5) * (t < 0.06 ? t / 0.06 : 1) * 2.6 * (0.65 + 0.35 * Math.sin(t * 34 + i)); C[j] = f.col[0] * a; C[j + 1] = f.col[1] * a; C[j + 2] = f.col[2] * a; } }
  fwGeo.attributes.position.needsUpdate = true; fwGeo.attributes.color.needsUpdate = true; }

cfg.mark && cfg.mark('펜스 · 전광판');
/* ───────── 선수 — Mixamo Y Bot(사람 모델) + 모션캡처 동작 · 유니폼 · 헬멧 · 모자 · 글러브 · 보호대는 코드로(mx_rig.mjs) ───────── */
const KIT = MX.KITS; if (AL) { Object.assign(KIT.KIA, AL.ANIME_KITS.KIA); Object.assign(KIT.HH, AL.ANIME_KITS.HH); }
if (VB) { Object.assign(KIT.HH, { stripes: true, under: 0x1d1d22 }); Object.assign(KIT.UMP, { under: 0x1f2735 }); }   /* VRoid 몸: 한화 줄무늬 · 검은 속소매 · 주심 남색 소매 */
const pathAt = (pts, s) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === pts.length - 2) { const u = clamp(s / L); return V(lerp(a[0], b[0], u), 0, lerp(a[1], b[1], u)); } s -= L; } };
const pathDir = (pts, s) => { const a = pathAt(pts, Math.max(0, s - 0.6)), b = pathAt(pts, s + 1.6); return b.sub(a).setY(0).normalize(); };
const distRun = (t, vmax, k = 0.55) => (t <= 0 ? 0 : vmax * (t - k * (1 - Math.exp(-t / k))));
const runTime = (d, vmax, k = 0.55) => { let lo = 0, hi = 60; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (distRun(m, vmax, k) < d) lo = m; else hi = m; } return hi; };
const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const pathLen = (pts) => pts.reduce((a, q, i) => (i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
/* 장면 대본 — ?scene=hr(홈런) · k(삼진) · 1b(안타). 장면이 더 쓰는 동작은 SCN.CLIPS */
/* 불러오기(맨 먼저 — 아래 경기 대본이 타자 자세로 맞는 점을 정한다). 원본 FBX 는 저장소 밖 assets_mixamo 에서 */
/* 무게 줄이기(12-08): VRoid 몸이면 구운 뼈대(motions/skeleton.json — 몸 메시 · 겹친 뼈 없음)와 구운 동작(motions/*.mot)을 씀 — Y Bot FBX(1.9MB) · Mixamo FBX(동작마다 0.3 ~ 1.2MB)를 안 받음. ?fbx=1 이면 예전처럼 */
function buildSkeleton(J) { const objs = J.nodes.map((n) => { const o = n.bone ? new THREE.Bone() : new THREE.Group(); o.name = n.name; o.position.fromArray(n.p); o.quaternion.fromArray(n.q); o.scale.fromArray(n.s); return o; });
  J.nodes.forEach((n, i) => { if (n.parent >= 0) objs[n.parent].add(objs[i]); }); return objs[0]; }
async function loadMot(n) { const b = await cfg.bytes('motions/' + encodeURIComponent(n) + '.mot' + (MGZ ? '.gz' : '')), dv = new DataView(b), hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, hl)));
  let off = 8 + hl; off += (4 - (off % 4)) % 4; const tracks = [];
  for (const t of head.tracks) { const k = t.p === 'q' ? 4 : 3, cnt = t.n * k, times = new Float32Array(t.n); for (let i = 0; i < t.n; i++) times[i] = t.times ? t.times[i] : t.t0 + i * t.dt; const vals = new Float32Array(cnt);
    if (t.p === 'q') { const a = new Int16Array(b, off, cnt); for (let i = 0; i < t.n; i++) { let x = a[i * 4] / 32767, y = a[i * 4 + 1] / 32767, z = a[i * 4 + 2] / 32767, w = a[i * 4 + 3] / 32767; const l = Math.hypot(x, y, z, w) || 1; vals[i * 4] = x / l; vals[i * 4 + 1] = y / l; vals[i * 4 + 2] = z / l; vals[i * 4 + 3] = w / l; } off += cnt * 2; }
    else if (t.n === 1 && !t.s) { vals.set(new Float32Array(b, off, 3)); off += 12; }
    else { const a = new Int16Array(b, off, cnt); for (let i = 0; i < cnt; i++) vals[i] = a[i] * t.s[i % 3]; off += cnt * 2; }
    off += (4 - (off % 4)) % 4;
    tracks.push(t.p === 'q' ? new THREE.QuaternionKeyframeTrack(t.b + '.quaternion', times, vals) : new THREE.VectorKeyframeTrack(t.b + '.position', times, vals)); }
  return new THREE.AnimationClip(head.name, head.dur, tracks); }
cfg.mark && cfg.mark('경기장 끝');
const BASE = await BASE_P;   /* 받기는 맨 앞(렌더러 위)에서 시작함 — 12-09 첫 열기 빠르게 */
const REST = MX.captureRest(BASE), MU = 0.01;
/* VRoid 선수 8명(얼굴 · 머리 · 피부 · 체형이 다름) — 선수마다 vv 로 고름 · s = 키 맞추기(v5 212 → 188cm · v6 193 → 190 · v7 194 → 184) */
const VRS = await VRS_P, VRR = VRS ? VRS[0].R : null;   // Y Bot 은 cm → m
cfg.mark && cfg.mark('뼈대 · 몸'); ABORT(); const CLIP = await CLIP_P;
cfg.mark && cfg.mark('동작'); ABORT(); const RUN = MX.rootMotion(CLIP['Sprint'], BASE); CLIP.run = RUN.clip; const RUN_V = RUN.speed * MU;
const JOG = CLIP['Jogging'] ? MX.rootMotion(CLIP['Jogging'], BASE) : null; if (JOG) CLIP.jog = JOG.clip; const JOG_V = JOG ? JOG.speed * MU : 0;   /* 조깅(장면이 CLIPS 에 'Jogging' 을 넣으면) — 발 위상 = 간 거리 / JOG_V */   // 질주 1주기 앞으로 간 만큼(m/s) — 길 따라 옮기고 발 위상을 거리로 맞춤
class Man {
  constructor(kit, o = {}) {
    this.root = SkeletonUtils.clone(BASE); this.root.scale.setScalar(MU); this.wrap = new THREE.Group(); this.wrap.add(this.root); scene.add(this.wrap);
    let surf = null; this.root.traverse((m) => { if (m.isSkinnedMesh) { MX.paintUniform(m, kit, { skin: o.skin || 0xc98e6c, handColor: o.hand }); m.frustumCulled = false; if (!surf || m.geometry.attributes.position.count > surf.geometry.attributes.position.count) surf = m; } });
    if (surf) MX.dress(surf, kit, { helmet: !!o.helmet, flapSide: o.flapSide || 1, number: o.number ?? null, glove: o.glove || null, catcher: !!o.catcher, mask: !!o.mask, unit: 100, hi: !!AL, lift: AL ? 1.6 : 0 });
    this.bm = MX.boneMap(this.root); this.S = {}; this.opt = o; this.surf = surf;
    if (VB) { this.root.traverse((x) => { if (x.isMesh) x.visible = false; }); const vs = VRS[(o.vv || 0) % VRS.length], b = VB.makeBody(vs.vrm, kit, Object.assign({}, o, { lift: 0, shareSkel: FASTM, hqGlove: !!HQ })); b.root.scale.setScalar(vs.s || 1); this.wrap.add(b.root); this.vroot = b.root; this.vb = b.bones; this.vparts = b.parts; this.sync = VB.makeSync(vs.R, this.bm, b.bones, b.root, MU);
      if (FASTM) { const s0 = this.sync; this.sync = () => { s0(); this.fresh = true; }; this.wrap.matrixWorldAutoUpdate = false;
        this.root.visible = false;   /* 보이지 않는 Y Bot 뼈대는 그리기 목록을 만들 때 훑지도 않음 */
        const noop = () => {}; for (const r of [this.root, b.root]) r.traverse((x) => { if (x.isBone) x.quaternion._onChange(noop); }); } }   /* 뼈는 회전을 사원수로만 씀 → 바꿀 때마다 오일러 각을 다시 세던 것 끔 */
  }
  pose(n, t, loop = false) { if (this.idleK && n === 'Goalkeeper Idle') t *= this.idleK; return (this.S[n] ||= new MX.Sampler(CLIP[n], this.root, REST)).sample(t, loop); }   /* 12-12: 대기 동작 빠르기 사람마다(idleK) */
  apply(p) { if (FASTM) { for (const [b, v] of p) { b.quaternion.copy(v.q); b.position.copy(v.p); } } else MX.applyPose(this.root, p);   /* 고화질 판: 보이지 않는 Y Bot 뼈대의 행렬은 필요할 때만(getWorldPosition 이 그때 셈) */
    if (this.sync && !(FX.skip && this.culled)) { this.sync(); this.synced = true; } else if (this.sync) this.synced = false; }   /* 화면 밖(지난 장면에서 숨김)이면 VRM 옮기기를 건너뜀 */
  place(x, y, z, yaw) { this.wrap.position.set(x, y, z); this.wrap.rotation.set(0, yaw, 0); if (FASTM) { this.wrap.updateMatrix(); this.wrap.matrixWorld.copy(this.wrap.matrix); this.wrap.matrixWorldNeedsUpdate = false; this.fresh = false; } else this.wrap.updateMatrixWorld(true); }
  at(k) { const h = this.vb && this.synced !== false && VB.MIX2VRM[k], b = h && this.vb[h]; if (b && this.fresh) return V().setFromMatrixPosition(b.matrixWorld); return (b || this.bm.get(k)).getWorldPosition(V()); }   /* 막 옮긴 VRM 뼈는 행렬을 그대로 읽음(다시 셈 없음) */
}
/* 엉덩이 수평 자리(cm, 몸 공간) — 동작을 바꿀 때 몸이 미끄러지지 않게 맞춤 */
const HIPS = (p) => { for (const [b, v] of p) if (MX.key(b.name) === 'Hips') return v; };
const hipsXZ = (p) => { const h = HIPS(p).p; return [h.x, h.z]; };
function shiftHips(p, dx, dz) { const h = HIPS(p); h.p.x += dx; h.p.z += dz; return p; }
/* 엉덩이(hx, hz · m)를 축으로 yaw0 → yaw 돌려 세움 */
function placeAround(m, base, yaw0, yaw, hx, hz) { const c0 = Math.cos(yaw0), s0 = Math.sin(yaw0), c = Math.cos(yaw), s = Math.sin(yaw);
  m.place(base.x + (c0 * hx + s0 * hz) - (c * hx + s * hz), base.y, base.z + (-s0 * hx + c0 * hz) - (-s * hx + c * hz), yaw); }
const SK = AL ? AL.ANIME_SKIN : [0xc98e6c, 0xb98060, 0xd39b75, 0xc28a68, 0xc58b68, 0xbf8562, 0xd09a74];
/* 배트 쥔 자리 = 두 손 주먹 마디(검지 − 새끼) 방향 · 손바닥 가운데. 오른손을 놓은 뒤엔 왼손만(one) */
const GRIP = ['Hand', 'HandMiddle1', 'HandIndex1', 'HandPinky1'];
function handBat(m) { const L = (k) => m.at('Left' + k), R = (k) => m.at('Right' + k);
  const kl = L('HandIndex1').sub(L('HandPinky1')).normalize(), kr = R('HandIndex1').sub(R('HandPinky1')).normalize();
  const cl = GRIP.reduce((a, k) => a.add(L(k)), V()).multiplyScalar(0.25), cr = GRIP.reduce((a, k) => a.add(R(k)), V()).multiplyScalar(0.25);
  return { two: { G: cl.clone().add(cr).multiplyScalar(0.5), D: kl.clone().add(kr).normalize() }, one: { G: cl.clone().addScaledVector(kl, 0.045), D: kl } }; }

cfg.mark && cfg.mark('몸 맞춤');
/* ───────── 화면 글자 도구(2D) — 장면 대본이 쓴다 ───────── */
const IMG = {}; const loadImg = (k, src) => new Promise((res) => { const im = new Image(); if (cfg.cors) im.crossOrigin = 'anonymous'; im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => res(); im.src = src; });
/* 폰 글자 배율(12-08 사이트 판) — ?uik=1.6 이면 점수판 · 선수 카드 · 스킬 칸 · 큰 글자 · 알약을 제 자리(모서리 · 가운데)를 축으로 키움. 1 = 지금 그대로 */
let UIK = Math.max(1, +(Q.get('uik') || 1));
function U(ax, ay, cap = 9) { const k = Math.min(UIK, cap); if (k <= 1.001) return false; o2.save(); o2.translate(ax, ay); o2.scale(k, k); o2.translate(-ax, -ay); return true; }
function UE(u) { if (u) o2.restore(); }
function rr(x, y, w, h, r) { o2.beginPath(); o2.moveTo(x + r, y); o2.arcTo(x + w, y, x + w, y + h, r); o2.arcTo(x + w, y + h, x, y + h, r); o2.arcTo(x, y + h, x, y, r); o2.arcTo(x, y, x + w, y, r); o2.closePath(); }
function txt(s, x, y, size, col, wt, al, font) { o2.font = `${wt || 700} ${size}px ${font ? font + ',"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif' : '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'}`; o2.fillStyle = col; o2.textAlign = al || 'left'; o2.textBaseline = 'middle'; o2.fillText(s, x, y); }
function pill(s, x, y, al, fg, bg, size = 15) { const u = U(x, y); o2.font = `800 ${size}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; const w = o2.measureText(s).width + 26, h = size + 14, x0 = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x; rr(x0, y - h / 2, w, h, h / 2); o2.fillStyle = bg; o2.fill(); txt(s, x0 + w / 2, y + 0.5, size, fg, 800, 'center'); UE(u); }
function scoreBug(sc, outs, bases, pulse, al, o = {}) { const teams = o.teams || [['기아', '#EA0029'], ['한화', '#FF6600']], pi = o.pulseIdx ?? 0; o2.save(); o2.globalAlpha = al; if (UIK > 1.001) { o2.translate(24, 22); o2.scale(UIK, UIK); o2.translate(-24, -22); } rr(24, 22, 336, 76, 12); o2.fillStyle = 'rgba(8,12,20,.86)'; o2.fill();   /* o = { teams: [[이름, 색] × 2], inn: '7회초', pulseIdx: 점수가 튀는 팀 } */
  teams.forEach(([n, c], i) => { const y = i ? 77 : 45; o2.fillStyle = c; o2.fillRect(36, y - 11, 6, 22); txt(n, 52, y, 18, '#fff', 900); const z = i === pi ? 1 + 0.6 * Math.max(0, 1 - pulse / 0.45) : 1; o2.save(); o2.translate(150, y); o2.scale(z, z); txt(String(sc[i]), 0, 1, 25, GOLD, 700, 'center', 'Oswald'); o2.restore(); });
  txt(o.inn || '7회초', 196, 45, 16, '#fff', 900); for (let i = 0; i < 3; i++) { o2.fillStyle = i < outs ? '#FF5A5A' : 'rgba(255,255,255,.2)'; o2.beginPath(); o2.arc(201 + i * 16, 77, 5.5, 0, 7); o2.fill(); }
  [[326, 61], [308, 43], [290, 61]].forEach(([x, y], i) => { o2.save(); o2.translate(x, y); o2.rotate(Math.PI / 4); o2.fillStyle = bases[i] ? GOLD : 'rgba(255,255,255,.12)'; o2.fillRect(-7, -7, 14, 14); o2.restore(); }); o2.restore(); }
function wpChip(v0, v1, k, label = '기아 승리 확률') { const v = lerp(v0, v1, out3(k)), up = v1 >= v0, col = k > 0 ? (up ? '#7ED67E' : '#FF6B6B') : '#4FC3F7';   /* 떨어지면 빨강 · ▼ */ const u = U(1256, 22); rr(1024, 22, 232, 76, 12); o2.fillStyle = 'rgba(8,12,20,.86)'; o2.fill(); txt(label, 1040, 42, 13, '#aab4c3', 700); txt(Math.round(v * 100) + '%', 1040, 73, 30, col, 800, 'left', '"JetBrains Mono"');
  rr(1140, 66, 100, 10, 5); o2.fillStyle = 'rgba(255,255,255,.12)'; o2.fill(); rr(1140, 66, Math.max(10, 100 * v), 10, 5); o2.fillStyle = col; o2.fill(); if (k > 0.05) txt((up ? '▲ ' : '▼ ') + Math.abs(Math.round((v1 - v0) * 100)) + '%p', 1140, 44, 14, col, 800, 'left', '"JetBrains Mono"'); UE(u); }
function card(name, photo, sub, role, col, side, k) { if (k <= 0) return; const w = 300, h = 96, x = side === 'L' ? lerp(-w - 30, 24, out3(k)) : lerp(1310, 1280 - w - 24, out3(k)), y = 720 - h - 24, u = U(side === 'L' ? 24 : 1256, 696);
  rr(x, y, w, h, 14); o2.fillStyle = 'rgba(10,14,22,.9)'; o2.fill(); o2.strokeStyle = col; o2.lineWidth = 2; o2.stroke(); const im = IMG[photo]; if (im) { o2.save(); rr(x + 8, y + 8, 80, 80, 10); o2.clip(); o2.fillStyle = col + '55'; o2.fillRect(x + 8, y + 8, 80, 80); o2.drawImage(im, x + 8, y + 6, 80, 120); o2.restore(); }
  txt(role, x + 102, y + 24, 13, '#aab4c3', 700); txt(name, x + 102, y + 52, 25, '#fff', 900); txt(sub, x + 102, y + 78, 13, '#cfd6e0', 600); UE(u); }
/* 스킬 발동 칸(가운데 위) — 아이콘 · 제목 · 켜진 까닭 한 줄 */
function skillCut(icon, title, why, k) { if (k <= 0) return; o2.save(); o2.globalAlpha = k; if (UIK > 1.001) { o2.translate(640, 112 + (UIK - 1) * 56); o2.scale(UIK, UIK); o2.translate(-640, -112); } o2.font = '700 13px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; const w = Math.max(420, o2.measureText(why).width + 94), x = 640 - w / 2;
  rr(x, 112, w, 60, 14); o2.fillStyle = 'rgba(10,14,22,.9)'; o2.fill(); o2.strokeStyle = GOLD; o2.lineWidth = 2; o2.stroke(); if (IMG[icon]) o2.drawImage(IMG[icon], x + 8, 115, 54, 54); txt(title, x + 72, 132, 20, GOLD, 900); txt(why, x + 72, 156, 13, '#fff', 700); o2.restore(); }
/* 큰 결과 글자(튀어나옴) + 아래 한 줄 — k = 나온 뒤 초 */
function bigText(s, sub, k, y = 250, al = 1) { if (k <= 0 || al <= 0.002) return; if (UIK > 1.001) y = Math.max(y, 22 + 76 * UIK + 12 + 38 * Math.min(UIK, 1.4));   /* 12-09 폰 배율: 큰 글자를 커진 점수판 아래로 · al = 끝 어두워질 때 같이 사라짐 */
  const u = U(640, y, 1.4), sc = back(clamp(k * 1.7)); o2.save(); o2.globalAlpha = al; o2.translate(640, y); o2.scale(sc, sc); o2.font = '900 76px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; o2.textAlign = 'center'; o2.textBaseline = 'middle'; o2.lineWidth = 11; o2.strokeStyle = 'rgba(0,0,0,.62)'; o2.strokeText(s, 0, 0);
  const gd = o2.createLinearGradient(0, -40, 0, 40); gd.addColorStop(0, '#FFF3B0'); gd.addColorStop(1, '#FFB300'); o2.fillStyle = gd; o2.fillText(s, 0, 0); o2.restore();
  if (sub) { o2.save(); o2.globalAlpha = al * clamp(k * 2 - 0.4); o2.font = '700 17px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; const w = o2.measureText(sub).width + 48; rr(640 - w / 2, y + 48, w, 40, 20); o2.fillStyle = 'rgba(8,12,20,.85)'; o2.fill(); txt(sub, 640, y + 68, 17, '#fff', 700, 'center'); o2.restore(); } UE(u); }
/* 손을 떠난 배트(던짐 · 떨어뜨림) — F = { G 손잡이 끝, D 방향, vel 속도 }, t = 놓은 뒤 초, spin = 돌기(라디안/초) → { G, D }. 땅에 닿으면 눕는다 */
function batFly(F, t, spin = 13) { const { G, D, vel } = F, c0 = G.clone().addScaledVector(D, 0.3), ax = V().crossVectors(D, vel), axis = ax.lengthSq() > 1e-8 ? ax.normalize() : V(1, 0, 0), tl = (vel.y + Math.sqrt(vel.y * vel.y + 2 * 9.8 * Math.max(0.01, c0.y - 0.05))) / 9.8;
  const tc = Math.min(t, tl), c = c0.clone().addScaledVector(vel, tc).add(V(0, -4.9 * tc * tc, 0)); let Dt = D.clone().applyAxisAngle(axis, spin * tc);
  if (t > tl) { const f0 = V(Dt.x, 0, Dt.z), flat = f0.lengthSq() > 1e-6 ? f0.normalize() : V(1, 0, 0), u = smooth((t - tl) / 0.15); Dt = Dt.lerp(flat, u).normalize(); c.y = 0.035 + 0.1 * Math.max(0, Math.sin(Math.PI * (t - tl) / 0.25)) * (t - tl < 0.25 ? 1 : 0); }
  return { G: c.clone().addScaledVector(Dt, -0.3), D: Dt }; }
/* 뛰다 서기 — vmax 까지 붙었다가 sStop 에서 dec 로 줄어 섬 → { s 간 거리, w 선 정도(0 ~ 1), tt 서기 시작 뒤 초 } */
function runStop(t, vmax, sStop, dec = 6.5, k = 0.55) { if (t <= 0) return { s: 0, w: 0, tt: 0 }; const t1 = runTime(sStop, vmax, k); if (t <= t1) return { s: distRun(t, vmax, k), w: 0, tt: 0 };
  const v1 = vmax * (1 - Math.exp(-t1 / k)), tS = v1 / dec, u = Math.min(t - t1, tS); return { s: sStop + v1 * u - 0.5 * dec * u * u, w: smooth((t - t1) / (tS + 0.25)), tt: t - t1 }; }
const pLen = (pts, n = pts.length) => { let L = 0; for (let i = 1; i < n; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
/* 몇 걸음 뛰어 서기 — 출발 전엔 대기(홈을 봄) → 질주(발 위상 = 간 거리) → 다 와서 look() 쪽을 보며 endClip */
function runTo(p, a, b, t0, vmax, look, endClip, tau, ph) { const d = V(b[0] - a[0], 0, b[1] - a[1]), L = d.length(), dir = d.normalize(), yaw0 = Math.atan2(-a[0], -a[1]), yawR = Math.atan2(dir.x, dir.z), idle = p.pose('Goalkeeper Idle', tau + ph * 3 + 10, true);
  if (tau < t0) { p.place(a[0], 0, a[1], yaw0 + angTo(yaw0, yawR) * smooth((tau - t0 + 0.15) / 0.15)); p.apply(idle); return; }
  const r = runStop(tau - t0, vmax, Math.max(0, L * 0.72), 6.5), pos = V(a[0], 0, a[1]).addScaledVector(dir, Math.min(L, r.s)), lk = look(), yawL = Math.atan2(lk.x - pos.x, lk.z - pos.z);
  p.place(pos.x, 0, pos.z, yawR + angTo(yawR, yawL) * r.w); let q = MX.blend(idle, p.pose('run', r.s / RUN_V, true), smooth((tau - t0) / 0.2)); if (r.w > 0) q = MX.blend(q, p.pose(endClip, r.tt * 0.9 + ph * 0.2, endClip !== 'Disappointed'), r.w); p.apply(q); }
/* 손 IK — VRoid 팔 길이가 Y Bot 과 달라 손이 어긋난 만큼 목표를 옮겨 3번(k = 목표 쪽으로 가는 정도) */
function ikHand(m, side, target, k = 1) { if (k <= 0) return; const b = m.bm, want = m.at(side + 'Hand').lerp(target, k), tgt = want.clone();
  for (let it = 0; it < 3; it++) { MX.twoBoneIK(b.get(side + 'Arm'), b.get(side + 'ForeArm'), b.get(side + 'Hand'), tgt); if (!m.sync) break; m.sync(); const e = want.clone().sub(m.at(side + 'Hand')); if (e.lengthSq() < 1e-6) break; tgt.add(e); } }
const pocketOf = (m, side = 'Left') => m.at(side + 'Hand').lerp(m.at(side + 'HandMiddle1'), 0.55);   /* 글러브 · 손 안 공 자리 */
/* 타구 미리 셈(240번/초) — 공기 저항 · 튐(e = 위아래 되튐, f = 앞으로 남는 몫) · 굴러 느려짐(roll + k v²) · o.wall 이면 펜스에서 되튐 → { pts, at(t), bounces } */
function batted(p0, ev, la, spray, o = {}) { const { secs = 12, e = 0.42, f = 0.78, roll = 5.5 } = o, pts = [], dt = 1 / 240, k = 0.0047, rB = 0.037, p = p0.clone(), v = V(Math.sin(spray) * Math.cos(la), Math.sin(la), Math.cos(spray) * Math.cos(la)).multiplyScalar(ev); let t = 0, rl = false;
  for (let i = 0; i < 240 * secs; i++) { pts.push([t, p.x, p.y, p.z]); const sp = v.length();
    if (!rl) { v.x -= k * sp * v.x * dt; v.z -= k * sp * v.z * dt; v.y -= (9.8 + k * sp * v.y) * dt; p.addScaledVector(v, dt); if (p.y <= rB && v.y < 0) { p.y = rB; v.y = -v.y * e; v.x *= f; v.z *= f; if (v.y < 1.0) { rl = true; v.y = 0; } } }
    else { const h = Math.hypot(v.x, v.z); if (h > 0.05) { const q = Math.max(0, h - (roll + 0.0047 * h * h) * dt) / h; v.x *= q; v.z *= q; } else v.set(0, 0, 0); p.addScaledVector(v, dt); p.y = rB; }
    if (o.wall) { const d = Math.hypot(p.x, p.z), fr = R(Math.atan2(p.x, p.z) / RAD) - 0.12; if (d >= fr && p.y < 3.4) { const nx = p.x / d, nz = p.z / d, vr = v.x * nx + v.z * nz; if (vr > 0) { v.x -= (1 + o.wall) * vr * nx; v.z -= (1 + o.wall) * vr * nz; v.x *= 0.8; v.z *= 0.8; } p.x = nx * fr; p.z = nz * fr; } }   /* wall = 펜스에서 되튀는 몫(0 ~ 1) — 펜스 높이 3.5m 아래만 */
    t += dt; }
  const at = (t) => { if (t <= 0) return p0.clone(); const i = Math.min(pts.length - 2, Math.floor(t * 240)), a = pts[i], b = pts[i + 1], u = clamp((t - a[0]) / (b[0] - a[0])); return V(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)); };
  const bounces = []; for (let i = 1; i < pts.length - 1 && bounces.length < 3; i++) if (pts[i][2] <= 0.0371 && pts[i - 1][2] > pts[i][2] && pts[i + 1][2] >= pts[i][2]) bounces.push(pts[i][0]);
  return { pts, at, bounces }; }
/* 송구 포물선 — p0 → p1 을 tf 초에(공기 저항 없음) → { p0, v, at(t) } */
const arc = (p0, p1, tf) => { const v = p1.clone().sub(p0).add(V(0, 4.9 * tf * tf, 0)).multiplyScalar(1 / tf); return { p0, v, at: (t) => p0.clone().addScaledVector(v, t).add(V(0, -4.9 * t * t, 0)) }; };

cfg.mark && cfg.mark('화면 글자 도구');
/* ───────── 장면 만들기 — 선수 · 대본 · 카메라 · 글자는 장면 파일(scene_*.mjs)이 ───────── */
const ctx = { U, UE, uik: () => UIK, BASE, REST, THREE, V, RAD, GOLD, clamp, lerp, smooth, ease, out3, back, hash, rng, pol, R, RF, rowY, RD, NR, hM, track, pathAt, pathDir, pathLen, distRun, runTime, angTo, MX, CLIP, RUN_V, JOG_V, MU, KIT, AL, VB, VRS, SK, Man, HIPS, hipsXZ, shiftHips, placeAround, handBat, o2, W, H, S, Q, IMG, rr, txt, pill, scoreBug, wpChip, card, skillCut, bigText, batFly, runStop, pLen, runTo, ikHand, pocketOf, batted, arc, camera, scene };
const SC = await SCN.setup(ctx); cfg.mark && cfg.mark('선수 · 대본'); ABORT(); DBG.MEN = SC.men;
/* 점검용: 그 선수 얼굴 앞(dist m, side 도 돌려서)에서 보는 카메라 */
DBG.faceView = (name, dist = 0.9, side = 0, dy = 0) => { const m = DBG.MEN[name], sk = m.surf.skeleton, i = sk.bones.findIndex((b) => MX.key(b.name) === 'Head'), hb = m.hb || (m.hb = MX.partBox(m.surf, ['Head', 'HeadTop_End']));
  sk.bones[i].updateWorldMatrix(true, false); const M = new THREE.Matrix4().multiplyMatrices(sk.bones[i].matrixWorld, sk.boneInverses[i]), c0 = hb.getCenter(V()), c = c0.clone().applyMatrix4(M), f = c0.clone().add(V(0, 0, 10)).applyMatrix4(M).sub(c).setY(0).normalize().applyAxisAngle(V(0, 1, 0), side * RAD);
  return { p: c.clone().addScaledVector(f, dist).add(V(0, 0.03 - dy, 0)), l: c.clone().add(V(0, -0.02 - dy, 0)), fov: 26 }; };

/* 배트 */
const batObj = new THREE.Group(); { const prof = [[0.0, -0.125], [0.031, -0.123], [0.033, -0.113], [0.017, -0.101], [0.0128, -0.085], [0.0128, 0.2], [0.016, 0.33], [0.026, 0.46], [0.032, 0.56], [0.0335, 0.70], [0.0322, 0.735], [0.0, 0.742]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(prof, 22), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i), u = smooth((y - 0.28) / 0.1); col[i * 3] = lerp(0.85, 0.13, u); col[i * 3 + 1] = lerp(0.66, 0.08, u); col[i * 3 + 2] = lerp(0.42, 0.06, u); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.8 })); m.castShadow = true; batObj.add(m); scene.add(batObj); }
/* 공 · 꼬리 · 맞는 순간 빛 */
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.037, 18, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x2a2a2a, roughness: 0.45 })); ball.castShadow = true; scene.add(ball);
const TRN = 40, trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRN * 2 * 3), 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRN * 2 * 3), 3));
{ const idx = []; for (let i = 0; i < TRN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(idx); }
const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); trail.frustumCulled = false; scene.add(trail);
const swGeo = trailGeo.clone(); swGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRN * 2 * 3), 3)); swGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRN * 2 * 3), 3));
const swing = new THREE.Mesh(swGeo, trail.material); swing.frustumCulled = false; scene.add(swing);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(3.0, 2.8, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(glow);
const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: new THREE.Color(6, 5.4, 4.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scene.add(flash);
function ribbon(geo, pts, width, col, camPos) { const P = geo.attributes.position.array, C = geo.attributes.color.array, n = pts.length;
  for (let i = 0; i < TRN; i++) { const j = Math.min(n - 1, Math.max(0, Math.round((i / (TRN - 1)) * (n - 1)))), p = pts[j], pa = pts[Math.max(0, j - 1)], pb = pts[Math.min(n - 1, j + 1)];
    const tg = V().subVectors(pb, pa); if (tg.lengthSq() < 1e-10) tg.set(0, 1, 0); const side = V().crossVectors(tg, V().subVectors(camPos, p)).normalize().multiplyScalar(width * (0.25 + 0.75 * i / (TRN - 1)) * 0.5);
    const a = Math.pow(i / (TRN - 1), 1.6); P[i * 6] = p.x + side.x; P[i * 6 + 1] = p.y + side.y; P[i * 6 + 2] = p.z + side.z; P[i * 6 + 3] = p.x - side.x; P[i * 6 + 4] = p.y - side.y; P[i * 6 + 5] = p.z - side.z;
    for (let k = 0; k < 2; k++) { C[i * 6 + k * 3] = col[0] * a; C[i * 6 + k * 3 + 1] = col[1] * a; C[i * 6 + k * 3 + 2] = col[2] * a; } }
  geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
Object.assign(ctx, { batObj, ball });   /* 장면이 그리는 때(update 등)에 쓸 수 있게 */

/* 관중 — 일어섬 · 응원석 뜀 · 사진 불빛(값은 장면이: stand 0 ~ 1 · jump 0 ~ 1 · jt = 뛰기 시작 뒤 초 · side = 'away'(왼쪽 외야 기아 응원석) | 'home' · thr = 불빛 문턱)
   불빛은 12-09 부터 밝기 2.4(전 4 — 빛 번짐이 공만 하게 커져 공과 헷갈림) · 살짝 푸른 흰빛 */
function updateCrowd(tau, cw = {}) { const arr = CROWD.instanceMatrix.array, stand = cw.stand || 0, jump = cw.jump || 0, jt = cw.jt || 0, away = (cw.side || 'away') === 'away';
  if (HQC) { HQC.update(tau, cw); const C = flashGeo.attributes.color.array, thr = cw.thr ?? 0.985, fr = Math.floor(tau * 14); for (let i = 0; i < FLASH_N; i++) { const on = hash(i * 7.31 + fr * 1.17) > thr ? 2.4 : 0; C[i * 3] = on * 0.9; C[i * 3 + 1] = on * 0.95; C[i * 3 + 2] = on; } flashGeo.attributes.color.needsUpdate = true; return; }
  for (let i = 0; i < crowd.length; i++) { const c = crowd[i]; let dy = 0.012 * Math.sin(tau * (1.3 + c.ph * 1.7) + c.ph * 40) + (c.ph > 0.22 ? stand * 0.3 : 0);
    if (c.away === away && jump > 0) dy += jump * (0.2 + 0.25 * c.ph) * Math.max(0, Math.sin(jt * (10 + c.ph * 5) + c.ph * 30)); arr[i * 16 + 13] = c.y + dy; }
  CROWD.instanceMatrix.needsUpdate = true; if (CROWDQ && CROWDQ.visible) { const a2 = CROWDQ.instanceMatrix.array; for (let i = 0; i < crowd.length; i++) a2[i * 16 + 13] = arr[i * 16 + 13]; CROWDQ.instanceMatrix.needsUpdate = true; }
  const C = flashGeo.attributes.color.array, thr = cw.thr ?? 0.985, fr = Math.floor(tau * 14); for (let i = 0; i < FLASH_N; i++) { const on = hash(i * 7.31 + fr * 1.17) > thr ? 2.4 : 0; C[i * 3] = on * 0.9; C[i * 3 + 1] = on * 0.95; C[i * 3 + 2] = on; }
  flashGeo.attributes.color.needsUpdate = true; }
/* 화면 글자 — 가장자리 어둡게 + 장면 글자 */
function hud(t, tau, s) { o2.setTransform(S, 0, 0, S, 0, 0);
  const vg = o2.createRadialGradient(640, 360, 300, 640, 360, 780); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); o2.fillStyle = vg; o2.fillRect(0, 0, 1280, 720);
  SC.hud(t, tau, s); }

/* ───────── 한 프레임 — 장면(SC)이 선수 · 배트 · 공 · 카메라 · 효과 값을 준다 ───────── */
function renderFrame(t) { renderer.info.reset(); const _t0 = performance.now(); t = clamp(t, 0, SC.TOTAL - 1e-4); const s = SC.SHOTS.find((x) => t < x.t1) || SC.SHOTS[SC.SHOTS.length - 1], u = clamp((t - s.t0) / (s.t1 - s.t0)), tau = s.tau(t);
  SC.update(tau); const bt = SC.bat(tau); batObj.visible = !!bt; if (bt) { batObj.position.copy(bt.G); batObj.quaternion.setFromUnitVectors(V(0, 1, 0), bt.D.clone().normalize()); }
  updateCrowd(tau, SC.crowd(tau)); updateFireworks(SC.fw ? SC.fw(tau) : -99); drawBoard(tau);
  const c = SC.cam(s, u, tau); camera.position.copy(c.p); camera.lookAt(c.l); camera.fov = c.fov; camera.near = c.near || 0.2; camera.far = 2600; camera.updateProjectionMatrix();
  const co = DBG.CAM_OVERRIDE && DBG.CAM_OVERRIDE(t, tau); if (co) { camera.position.copy(co.p); camera.lookAt(co.l); camera.fov = co.fov || 26; camera.near = 0.03; camera.updateProjectionMatrix(); }
  setShadow(s.sh[0], s.sh[1], (HQ && s._kd) || KEYDIR);   /* 고화질 판: 카메라 기준 조명(장면마다 미리 정함) */
  const bl = SC.ball(tau, s), dCam = camera.position.distanceTo(bl.p), fh = 2 * dCam * Math.tan(camera.fov * RAD / 2), bs = Math.max(1, (s.dof ? 0 : 0.008 * fh) / 0.074); ball.position.copy(bl.p); ball.scale.setScalar(bs); ball.visible = !!bl.vis;
  glow.visible = ball.visible && !s.dof && !!bl.glow; if (glow.visible) { glow.position.copy(bl.p); const gs = 0.03 * fh; glow.scale.set(gs, gs, 1); }
  const tr = s.trail > 0 ? SC.trail(tau, s) : null; if (tr) { const pts = []; for (let i = 0; i <= 30; i++) pts.push(SC.ballAt(lerp(tr.t0, tr.t1, i / 30))); ribbon(trailGeo, pts, s.ts || Math.max(0.03, 0.007 * fh), [1.6, 1.4, 0.9], camera.position); trail.visible = !!tr.vis; } else trail.visible = false;
  const sw = s.swing ? SC.swing(tau, s) : null; if (sw) { ribbon(swGeo, sw, 0.09, [0.9, 0.85, 0.7], camera.position); swing.visible = true; } else swing.visible = false;
  const fl = SC.flash(tau, s); flash.visible = !!fl; if (fl) { flash.position.copy(fl.p); flash.scale.set(fl.size, fl.size, 1); flash.material.opacity = fl.op; }
  if (FX.cull) cullMen(); if (FX.olod) lodMen(); if (FX.blob) blobMen();
  if (FASTM) for (const m of SC.all) if (m.wrap.visible && m.sync && !m.fresh) { m.sync(); m.synced = true; }   /* 동작을 옮긴 뒤 자리를 또 옮긴 선수만 다시 */
  if (SC.life && !NOLIFE && VB) { SC.life(tau, camera.position, !!TIER && TIER.key === 'low');   /* 12-12 생기: 시선 · 숨쉬기 · 머리카락(VRoid 몸일 때만 · ?life=0 이면 끔) */
    /* 12-12 2단계: 생기가 손(팔 · 엉덩이)을 옮긴 뒤 방망이 · 손에 든 공을 손에 다시 맞춤(위에서 먼저 놓은 자리는 생기 전 손) */
    const bt2 = SC.bat(tau); if (bt2) { batObj.position.copy(bt2.G); batObj.quaternion.setFromUnitVectors(V(0, 1, 0), bt2.D.clone().normalize()); }
    if (ball.visible) { const p2 = SC.ball(tau, s).p; ball.position.copy(p2); if (glow.visible) glow.position.copy(p2); } }
  if (HQ) { HQ.updateMen(SC.all, camera, TIER, renderer.shadowMap.enabled ? (s._sb ||= HQ.shadowBox(s.sh[0], s.sh[1], s._kd || KEYDIR)) : null); if (FLARES) FLARES.update(camera, TIER.flare);
    DOF.enabled = !!s.dof && !co && TIER.dof > 0; if (DOF.enabled) DOF.focus = camera.position.distanceTo(SC.focus(s, tau)); }
  else { bokeh.enabled = !!s.dof && !co && !OFF.has('bokeh'); if (s.dof) bokeh.uniforms.focus.value = camera.position.distanceTo(SC.focus(s, tau)); }
  const _t1 = performance.now(); composer.render(); const _t2 = performance.now(); if (PERF_SYNC) renderer.getContext().finish(); const _t3 = performance.now(); o2.setTransform(1, 0, 0, 1, 0, 0); o2.drawImage(renderer.domElement, 0, 0, W, H); const _t4 = performance.now();
  if (AL) { const ln = SC.lines(tau, s); if (ln) { const sp = ln.p.clone().project(camera); AL.speedLines(o2, W, H, ((sp.x + 1) / 2) * W, ((1 - sp.y) / 2) * H, ln.k, Math.floor(t * 15)); } }   /* 애니 판: 맞는 순간 집중선 */
  if (!DBG.NO_HUD && !OFF.has('hud')) hud(t, tau, s); PERF_T = { up: _t1 - _t0, cmd: _t2 - _t1, gpu: _t3 - _t2, copy: _t4 - _t3, hud: performance.now() - _t4 }; }
/* 화면 밖 선수 안 그리기 — 엉덩이 중심 반지름 2.2m 공(그림자 몫 포함)이 카메라 시야 밖이면 숨김 */
const FRU = new THREE.Frustum(), PV = new THREE.Matrix4(), SPH = new THREE.Sphere();
let PERF_CULLED = 0, PERF_SYNC = false, PERF_T = {};
function cullMen() { camera.updateMatrixWorld(); PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FRU.setFromProjectionMatrix(PV); let n = 0;
  for (const m of SC.all) { SPH.set(m.at('Hips'), 2.2); const vis = FRU.intersectsSphere(SPH); m.wrap.visible = vis; m.culled = !vis; if (vis && m.synced === false && m.sync) { m.sync(); m.synced = true; } if (!vis) n++; } PERF_CULLED = n; }
/* 먼 선수(16m 넘게) — MToon 외곽선 · 장비 외곽선 · 얼굴 작은 조각(눈 · 눈썹 · 속눈썹 · 입)을 뺌 */
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
function prepLod(m) { m.lodMeshes = []; m.lodHide = []; const faces = []; m.vroot.traverse((o) => { if (!o.isMesh) return; if (Array.isArray(o.material) && o.material.some((x) => x.isOutline)) m.lodMeshes.push([o, o.material, o.material.map((x) => (x.isOutline ? HIDDEN : x))]); if (/^Face/.test(o.name)) faces.push(o); });
  faces.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count); m.lodHide.push(...faces.slice(1)); for (const p of m.vparts || []) p.traverse((o) => { if (o.isMesh && o.userData.outline) m.lodHide.push(o); }); }
function setLod(m, far) { if (!m.lodMeshes) prepLod(m); m.lodFar = far; for (const [o, full, lite] of m.lodMeshes) o.material = far ? lite : full; for (const o of m.lodHide) o.visible = !far; }
function lodMen() { for (const m of SC.all) { if (!m.vroot || !m.wrap.visible) continue; const far = camera.position.distanceTo(m.at('Hips')) > 16; if (far !== !!m.lodFar) setLod(m, far); } }
/* 발밑 둥근 그림자(그림자 지도 대신) — 한 번에 그리는 판 무리 */
let BLOB = null; const BLOB_O = new THREE.Object3D();
function blobMen() { if (!BLOB) { const tex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    BLOB = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }), SC.all.length); BLOB.frustumCulled = false; BLOB.renderOrder = 1; scene.add(BLOB); if (HQ) BLOB.material.opacity = renderer.shadowMap.enabled ? 0.5 : 1; }
  BLOB.visible = true; SC.all.forEach((m, i) => { const h = m.at('Hips'), s = m.wrap.visible ? 1.1 : 0.0001; BLOB_O.position.set(h.x, hM(h.x, h.z) + 0.05, h.z); BLOB_O.rotation.set(0, m.wrap.rotation.y, 0); BLOB_O.scale.set(s * 0.8, 1, s); BLOB_O.updateMatrix(); BLOB.setMatrixAt(i, BLOB_O.matrix); }); BLOB.instanceMatrix.needsUpdate = true; }
/* 판 관중 — 사람마다 삼각형 2개(몸 + 머리 그림), 원래 관중과 같은 자리 · 색 */
let CROWDQ = null;
function makeCrowdQ() { const tex = canvasTex(32, 64, (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(2, 64); g.lineTo(2, 36); g.quadraticCurveTo(2, 24, 16, 24); g.quadraticCurveTo(30, 24, 30, 36); g.lineTo(30, 64); g.fill(); g.fillStyle = '#b39684'; g.beginPath(); g.arc(16, 14, 8.5, 0, 7); g.fill(); });
  const geo = new THREE.PlaneGeometry(0.52, 0.9); geo.translate(0, 0.45, 0); const k = AL ? 0.74 : 0.92, im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(k, k, k) }), crowd.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
  crowd.forEach((p, i) => { m4.makeRotationY((p.a + 180) * RAD); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); im.setColorAt(i, c.setHex(p.col)); }); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; scene.add(im); return im; }
/* 설정 바꾸기 — SETQ('off=bokeh,shadow&cull=1&olod=1') · 빈 글이면 모두 켬(지금 그림) */
function SETQ(spec) { const P = new URLSearchParams(spec); OFF.clear(); (P.get('off') || '').split(',').filter(Boolean).forEach((x) => OFF.add(x));
  bloom.enabled = !OFF.has('bloom'); const sh = !OFF.has('shadow'); if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((x) => (x.needsUpdate = true)); }); }
  const ns = OFF.has('msaa') ? 0 : 4; for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== ns) { rt.samples = ns; rt.dispose(); }
  FX.cull = P.get('cull') === '1'; FX.skip = P.get('skip') === '1'; FX.olod = P.get('olod') === '1'; FX.blob = P.get('blob') === '1'; FX.crowdq = P.get('crowdq') === '1';
  if (!FX.cull) for (const m of SC.all) { m.wrap.visible = true; m.culled = false; if (m.synced === false && m.sync) { m.sync(); m.synced = true; } }
  if (!FX.olod) for (const m of SC.all) if (m.lodFar) setLod(m, false); if (BLOB) BLOB.visible = FX.blob;
  if (FX.crowdq && !CROWDQ) CROWDQ = makeCrowdQ(); CROWD.visible = !OFF.has('crowd') && !FX.crowdq; if (CROWDQ) CROWDQ.visible = !OFF.has('crowd') && FX.crowdq; flashes.visible = !OFF.has('crowd');
  scene.traverse((o) => { if (o.userData && o.userData.outline && !FX.olod) o.visible = !OFF.has('outline'); if (o.isMesh && Array.isArray(o.material)) o.material.forEach((x) => { if (x.isOutline) x.visible = !OFF.has('outline'); }); });
  return { off: [...OFF], fx: { ...FX } }; }
DBG.SETQ = SETQ;
/* ───────── 고화질 판 — 단계 바꾸기 · 3D 해상도 몫(자동) ───────── */
let FLARES = null, RS = 1, HQSTAT = null;
function setScale(k) { RS = k; const rw = Math.max(320, Math.round(W * k)), rh = Math.max(180, Math.round(H * k)); renderer.setSize(rw, rh, false); composer.setSize(rw, rh); if (FXAA) FXAA.setRes(rw, rh); if (AL && AL.setRes) AL.setRes(rw, rh); }
function setOut(w, h) { if (W === w && H === h) return; W = w; H = h; S = W / 1280; out.width = W; out.height = H; camera.aspect = W / H; camera.updateProjectionMatrix(); }
function applyTier(T) { TIER = T; const mats = (o) => (o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []);
  const sh = T.shadow > 0; if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; scene.traverse((o) => mats(o).forEach((x) => (x.needsUpdate = true))); }
  if (sh && key.shadow.mapSize.x !== T.shadow) { key.shadow.mapSize.set(T.shadow, T.shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== T.msaa) { rt.samples = T.msaa; rt.dispose(); }
  if (T.dof) DOF.setTaps(T.dof); bloom.enabled = T.bloom; FXAA.enabled = T.fxaa; if (BLOB) BLOB.material.opacity = sh ? 0.5 : 1;
  for (const m of SC.all) if (m.hq) m.hq.force = true;   /* 간소화 기준(lodPx)이 바뀌었을 수 있으니 다음 장면에서 다시 정함 */
  if (!Q.has('w')) setOut(T.w, T.h); setScale(1); }
DBG.GFX = { applyTier: (k) => applyTier(HQ.TIERS[k]), setScale, info: () => ({ tier: TIER && TIER.key, scale: RS, W, H, rw: renderer.domElement.width, rh: renderer.domElement.height, stat: HQSTAT }) };
/* 성능 재기 — 한 장면을 n 번 그려 가운데 값(ms = gl.finish 까지 CPU + GPU · cpu = 명령 보내기까지) · 그리기 수 · 삼각형 · 메모리 */
function texBytes() { const seen = new Set(); let b = 0; scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k in m) { const t = m[k]; if (t && t.isTexture && !seen.has(t)) { seen.add(t); const im = t.image; const w = (im && (im.width || im.videoWidth)) || 0, h = (im && (im.height || im.videoHeight)) || 0; b += w * h * 4 * (t.generateMipmaps === false ? 1 : 1.33); } } }); return { n: seen.size, mb: +(b / 1048576).toFixed(1) }; }
DBG.PERF = { frame(t, n = 7) { const gl = renderer.getContext(), ms = [], parts = []; let info = null; PERF_SYNC = true; for (let i = 0; i < n; i++) { const a = performance.now(); renderFrame(t); gl.finish(); const c = performance.now(); ms.push(c - a); parts.push(PERF_T); if (!info) info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; } PERF_SYNC = false;
    const med = (k) => { const v = parts.map((p) => p[k]).sort((x, y) => x - y); return +v[n >> 1].toFixed(2); }; ms.sort((x, y) => x - y); return Object.assign({ t, ms: +ms[n >> 1].toFixed(2), up: med('up'), cmd: med('cmd'), gpu: med('gpu'), copy: med('copy'), hud: med('hud'), culled: PERF_CULLED }, info); },
  mem() { const tx = texBytes(); const gl = renderer.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info'); return { gpuName: di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '?', geos: renderer.info.memory.geometries, texs: renderer.info.memory.textures, texMB: tx.mb, programs: renderer.info.programs.length, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(0) : null, men: SC.all.length, shots: SC.SHOTS.map((x) => [x.t0, x.t1]) }; } };
/* 이어 재생(폰 시험) — ?play=1 : 끝없이 돌리며 왼쪽 위에 fps · 한 장면 ms · 그리기 수, 단추로 폰 설정 ↔ 지금 그대로 */
DBG.PLAYSTATS = [];
/* 미리 그리기 — 장면(SHOTS)마다 처음 · 가운데 · 끝을 한 번씩 그려 셰이더 · 텍스처를 다 만들어 둠(재생 중 멈칫 막기) */
function warmShots() { for (const s of SC.SHOTS) for (const k of [0.05, 0.5, 0.95]) renderFrame(s.t0 + (s.t1 - s.t0) * k); renderer.compile(scene, camera); }
function startPlay() { const box = document.createElement('div'), btn = document.createElement('button'); let phone = Q.get('q') === 'phone';
  box.style.cssText = 'position:fixed;left:6px;top:calc(min(8vw, 102px) + 6px);padding:6px 9px;background:rgba(0,0,0,.66);color:#fff;font:600 13px/1.4 system-ui,sans-serif;border-radius:8px;z-index:9;white-space:pre;pointer-events:none';
  btn.style.cssText = 'position:fixed;right:6px;top:6px;padding:8px 12px;font:700 14px system-ui,sans-serif;border-radius:8px;border:0;background:#FFB74D;color:#1a1300;z-index:9';
  if (HQ) return startPlayHQ(box, btn);
  const label = () => (btn.textContent = phone ? '폰 설정 → 지금 그대로' : '지금 그대로 → 폰 설정'); label(); btn.onclick = () => { phone = !phone; SETQ(phone ? PHONE : ''); label(); };
  document.body.append(box, btn); warmShots(); const t0 = performance.now(); let last = t0, n = 0, acc = 0, worst = 0, msSum = 0;
  const loop = () => { const now = performance.now(), dt = now - last; last = now; const a = performance.now(); renderFrame(((now - t0) / 1000) % SC.TOTAL); const ms = performance.now() - a; n++; acc += dt; msSum += ms; worst = Math.max(worst, dt);
    if (acc >= 1000) { const fps = (n * 1000) / acc, rec = { fps: +fps.toFixed(1), ms: +(msSum / n).toFixed(1), worst: Math.round(worst), calls: renderer.info.render.calls, phone }; DBG.PLAYSTATS.push(rec);
      box.textContent = `${SCENE} · ${phone ? '폰 설정' : '지금 그대로'} · ${W}×${H}
${rec.fps} fps · 한 장면 ${rec.ms}ms · 가장 느린 간격 ${rec.worst}ms
그리기 ${rec.calls} · 삼각형 ${Math.round(renderer.info.render.triangles / 1000)}k`; n = 0; acc = 0; worst = 0; msSum = 0; }
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop); }
/* 고화질 판 재생 — 자동이면 높음 → 보통 → 낮음 차례로 재 보고(그래픽 칩까지 기다린 한 장면 시간) 고름: 13ms 안 = 초당 60 · 24ms 안 = 초당 30.
   재생 중엔 1초마다 늦은 장면을 세어 3D 해상도 몫만 맞춤(단계는 안 바꿈 — 셰이더를 다시 만들면 멈칫하므로). 단추: 자동 → 최고 → 높음 → 보통 → 낮음 */
function startPlayHQ(box, btn) {
  document.body.append(box, btn); const order = ['auto', 'ultra', 'high', 'mid', 'low'], gl = renderer.getContext(); let mode = order.includes(GFXQ) ? GFXQ : 'high', cap = 30, gov = null, bench = 0, pick = [];
  const measure = () => { const ms = []; for (let r = 0; r < 2; r++) for (const s of SC.SHOTS) { const a = performance.now(); renderFrame(s.t0 + (s.t1 - s.t0) * (0.3 + 0.4 * r)); gl.finish(); ms.push(performance.now() - a); } ms.sort((a, b) => a - b); return ms[Math.floor(ms.length * 0.6)]; };
  const tryTier = (k) => { applyTier(HQ.TIERS[k]); warmShots(); gl.finish(); return measure(); };
  const setMode = (md) => { mode = md; pick = [];
    if (md === 'auto') { for (const k of ['high', 'mid', 'low']) { bench = tryTier(k); pick.push(k + ' ' + bench.toFixed(1)); if (bench <= 24 || k === 'low') break; } }
    else { bench = tryTier(md); pick.push(md + ' ' + bench.toFixed(1)); }
    cap = TIER.key === 'ultra' || bench <= 13 ? 60 : 30; gov = new HQ.Governor({ fps: cap, minScale: TIER.minScale, scale: 1, onScale: setScale }); setScale(1);
    DBG.PLAYINFO = { mode, tier: TIER.key, cap, bench: +bench.toFixed(1), pick }; btn.textContent = `화질: ${md === 'auto' ? '자동(' + TIER.name + ')' : TIER.name} ▸`; };
  btn.onclick = () => setMode(order[(order.indexOf(mode) + 1) % order.length]); setMode(mode);
  const t0 = performance.now(); let lastR = 0, n = 0, acc = 0, worst = 0, msSum = 0, lastStat = performance.now(), parts = {};
  const loop = (now) => { requestAnimationFrame(loop); const iv = 1000 / cap; if (lastR && now - lastR < iv - 4) return; const dt = lastR ? now - lastR : iv; lastR = now;
    const a = performance.now(); renderFrame(((now - t0) / 1000) % SC.TOTAL); const ms = performance.now() - a; n++; acc += dt; msSum += ms; worst = Math.max(worst, dt); if (gov) gov.frame(now, dt); for (const k in PERF_T) parts[k] = (parts[k] || 0) + PERF_T[k];
    if (now - lastStat >= 1000) { lastStat = now; const fps = (n * 1000) / acc, rec = { fps: +fps.toFixed(1), ms: +(msSum / n).toFixed(1), worst: Math.round(worst), calls: renderer.info.render.calls, tier: TIER.key, scale: +RS.toFixed(2), cap, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, +(v / n).toFixed(1)])) }; DBG.PLAYSTATS.push(rec); parts = {};
      box.textContent = `${SCENE} · ${TIER.name}${mode === 'auto' ? '(자동)' : ''} · 목표 ${cap}fps · 해상도 ${renderer.domElement.width}×${renderer.domElement.height}(${Math.round(RS * 100)}%)
${rec.fps} fps · 한 장면 ${rec.ms}ms · 가장 느린 간격 ${rec.worst}ms
그리기 ${rec.calls} · 삼각형 ${Math.round(renderer.info.render.triangles / 1000)}k · 처음 잰 값 ${bench.toFixed(1)}ms`; n = 0; acc = 0; worst = 0; msSum = 0; } };
  requestAnimationFrame(loop); }
DBG.TOTAL = SC.TOTAL; DBG.renderFrame = renderFrame;
DBG.ready = (async () => {
  const src = (cfg.glyphs || ''), hangul = [...new Set((src + (SC.GLYPHS || '')).match(/[가-힣]/g) || [])].join('');
  await Promise.all(['900 76px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '800 18px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '700 20px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '600 13px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '700 30px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '800 20px "JetBrains Mono","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'].map((f) => document.fonts.load(f, '가나다 0123 HOME RUN ' + hangul)));
  await Promise.all((SC.IMGS || []).map(([k, p]) => loadImg(k, p)));
  buildWallAndBoard(); const LOOKSTAT = AL ? AL.apply({ scene, renderer, bloom, bokeh, key, fill, rim, men: SC.all, bat: batObj, ball, H }) : null; SC.init();
  if (HQ) { DOF.apUv = 0.00016 * (AL ? 1.8 : 1); DOF.maxUv = AL ? 0.01 : 0.0065;   /* 옛 판 배경 흐림과 같은 세기 */
    HQ.prepMen(SC.all); HQSTAT = { rim: HQ.animeRim(SC.all), gloss: HQ.helmetGloss(scene), field: HQ.fieldLight(scene), crowd: HQC.n, lamps: LAMPS.length };
    FLARES = HQ.makeFlares(scene, LAMPS); HQ.light && HQ.light({ scene, key, fill, rim, renderer, bloom, GRADE });
    ball.material.map = HQ.ballTexture(); ball.material.needsUpdate = true;   /* 야구공 실밥(느린 화면 가까운 장면) */
    for (const s of SC.SHOTS) { const tm = (s.t0 + s.t1) / 2, tau = s.tau(tm); SC.update(tau); const c = SC.cam(s, 0.5, tau); s._kd = HQ.keyDirFor(c.p, c.l); }   /* 장면마다 카메라 기준 조명(가운데 시각의 카메라로 — 같은 t 면 같은 그림) */
    applyTier(TIER); }
  else SETQ(Q.get('q') === 'phone' ? PHONE : String(Q));   /* ?q=phone = 폰 설정 묶음 · 아니면 주소의 off · cull … 그대로 */
  renderFrame(Q.has('t') ? +Q.get('t') : 0);
  
  return Object.assign({ scene: SCENE, crowd: crowd.length, runV: +RUN_V.toFixed(2), look: LOOKSTAT, gfx: HQ ? { tier: TIER.key, ...HQSTAT } : null, vrm: VRR ? { rootIdentity: VRR.rootIdentity, root: VRR.rootName, ybHipsY: +VRR.ybHipsY.toFixed(2), vHipsY: +VRR.vHipsY.toFixed(3), eyes: VRS.map((v) => v.vrm.__scan && { e: v.vrm.__scan.eyes, fz: +v.vrm.__scan.faceFrontZ.toFixed(3) }) } : null }, SC.info ? SC.info() : {});
})();

const INFO = await DBG.ready;
/* 정리 — 그래픽 칩 자원(형상 · 재질 · 그림 · 그리기 대상)을 놓고 WebGL 컨텍스트를 돌려줌 */
/* 12-09: 재질의 uniforms · userData 안 그림도 놓음 — VRoid(MToon) 그림은 uniforms 안에만 있어 전엔 안 놓였고,
   몸을 쥐고 있는 동안(KEEP) 그 그림에 남은 렌더러 'dispose' 듣는이가 닫은 창의 렌더러를 붙잡았음(열 때마다 하나씩 3분) */
function texIn(v, out, d = 0) { if (!v || d > 2) return; if (v.isTexture) { out.add(v); return; } if (Array.isArray(v)) { for (const x of v) texIn(x, out, d + 1); return; } if (typeof v === 'object' && !v.isObject3D && !v.isMaterial) { if ('value' in v) texIn(v.value, out, d + 1); else if (d < 2) for (const k in v) texIn(v[k], out, d + 1); } }
function disposeScene(sc) { const tex = new Set(); sc.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { for (const k in m) { const v = m[k]; if (v && v.isTexture) tex.add(v); } if (m.uniforms) for (const k in m.uniforms) texIn(m.uniforms[k], tex); if (m.userData) for (const k in m.userData) texIn(m.userData[k], tex); m.dispose(); } });
  if (sc.background && sc.background.isTexture) tex.add(sc.background); for (const t of tex) t.dispose(); }
function dispose() {
  try { disposeScene(scene); } catch (e) { /* 무시 */ }
  try { if (scene.environment) scene.environment.dispose(); for (const p of composer.passes) if (p.dispose) p.dispose(); composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); } catch (e) { /* 무시 */ }
  try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* 무시 */ }
  for (const k in DBG) delete DBG[k]; keepLater(cfg); }
function resize(w, h) { setOut(w, h); setScale(RS); }
return { renderFrame, TOTAL: SC.TOTAL, SC, HQ, renderer, warmShots, applyTier: (k) => applyTier(HQ.TIERS[k]), setScale, resize, setUik: (k) => { UIK = Math.max(1, +k || 1); }, imgs: () => ({ want: (SC.IMGS || []).map((x) => x[0]), got: Object.keys(IMG) }), tier: () => TIER, scale: () => RS, dispose, info: INFO, keep: () => ({ on: KEEP_ON, vrm: KEEP.vrm.size, hit: KEEP.hit, miss: KEEP.miss }) };
}
