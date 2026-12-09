/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 hq.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D — 고화질 판(12-07 그래픽 방) · index.html?gfx=ultra|high|mid|low|auto 일 때만 쓴다(기본 주소는 지금 그림 그대로)
   ① 그리기 단계(TIERS): 해상도 · 계단 현상 막기 · 그림자 · 배경 흐림 · 빛 번짐을 기기에 맞게
   ② 낭비 없이 더 좋게: 깊이를 장면 한 번에서 얻는 배경 흐림(옛 판은 장면을 두 번 그림) · 그림자에 안 걸리는 선수는 그림자를 안 그림 · 선수 테두리 선은 그림자 지도에서 뺌 · 화면에서 작은 선수만 간소화
   ③ 애니 느낌(사이트 선수 사진 화풍): 선수 테두리 선을 화면 기준 굵기로 · 테두리 빛(림) · 헬멧 광택 · 카메라 기준 조명 · 색 보정
   ④ 관중: 그림으로 그린 사람(앉음 · 일어섬 · 만세 · 수건 · 박수) 판 — 움직임은 그래픽 칩이 계산(매 장면 큰 자료를 안 올림)
   ⑤ 조명탑 빛무리 · 경기장 빛 웅덩이(내야가 밝고 외야 끝이 조금 어두움)
   ⑥ 자동 화질(Governor): 처음에 몇 장면을 재서 단계 · 초당 장면 수(60 / 30)를 고르고, 재생 중엔 해상도만 조금씩 맞춤 */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

/* ───────── 단계 ───────── w × h = 화면 글자까지 그리는 바깥 캔버스 · scale = 3D 를 그리는 해상도 몫(자동이면 minScale ~ 1 사이에서 움직임)
   msaa = 계단 막기 표본 수(0 이면 FXAA) · shadow = 그림자 지도 크기(0 = 발밑 둥근 그림자만) · dof = 가까운 장면 배경 흐림 탭 수(0 = 끔) · lodPx = 선수 키가 화면에서 이만큼(px, 1080 기준)보다 작으면 테두리 · 얼굴 작은 조각을 뺌 */
export const TIERS = {
  ultra: { key: 'ultra', name: '최고', w: 1920, h: 1080, msaa: 4, shadow: 4096, dof: 40, bloom: true, fxaa: false, lodPx: 60, crowdK: 1, flare: true, minScale: 1 },
  high: { key: 'high', name: '높음', w: 1920, h: 1080, msaa: 4, shadow: 2048, dof: 24, bloom: true, fxaa: false, lodPx: 90, crowdK: 1, flare: true, minScale: 0.72 },
  mid: { key: 'mid', name: '보통', w: 1600, h: 900, msaa: 0, shadow: 0, dof: 0, bloom: true, fxaa: true, lodPx: 120, crowdK: 1, flare: true, minScale: 0.7 },
  low: { key: 'low', name: '낮음', w: 1280, h: 720, msaa: 0, shadow: 0, dof: 0, bloom: false, fxaa: true, lodPx: 170, crowdK: 0.6, flare: true, minScale: 0.62 } };
export const ORDER = ['low', 'mid', 'high', 'ultra'];

/* ───────── 배경 흐림 — 장면을 그릴 때 함께 생긴 깊이로(옛 BokehPass 는 깊이를 얻으려 장면을 한 번 더 그림)
   흐림 크기(px) = |깊이 − 초점| × apPx (옛 판과 같은 값) · 앞에 있는 또렷한 선수 색이 뒤 배경으로 번지지 않게(뒤 표본만 섞거나, 앞 표본은 자기 흐림이 닿을 때만) */
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export class DepthDofPass extends Pass {
  constructor(camera, taps = 24) { super(); this.camera = camera; this.needsSwap = true; this.focus = 4; this.apUv = 0.000288; this.maxUv = 0.01; this.half = null;
    this.copy = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }' }));
    this.mat = new THREE.ShaderMaterial({ defines: { NT: taps }, uniforms: { tColor: { value: null }, tHalf: { value: null }, tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uFocus: { value: 4 }, uApPx: { value: 0.5 }, uMaxPx: { value: 18 } }, vertexShader: VS,
      fragmentShader: `#include <packing>
uniform sampler2D tColor; uniform sampler2D tHalf; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear, uFar, uFocus, uApPx, uMaxPx; varying vec2 vUv;
float zAt(vec2 uv){ return -perspectiveDepthToViewZ(textureLod(tDepth, uv, 0.0).x, uNear, uFar); }
float cocAt(float z){ return min(abs(z - uFocus) * uApPx, uMaxPx); }
void main(){
  vec4 base = textureLod(tColor, vUv, 0.0); float z0 = zAt(vUv), c0 = cocAt(z0);
  if (c0 < 0.6) { gl_FragColor = base; return; }
  /* 흐린 표본은 반 크기 · 밉맵 그림에서(표본 사이 간격만큼 미리 뭉갠 그림) → 자글거림 없이 부드럽게 */
  float lod = clamp(log2(c0 * 1.8 / sqrt(float(NT))) - 1.0, 0.0, 4.0);
  vec3 acc = mix(base.rgb, textureLod(tHalf, vUv, lod).rgb, smoothstep(0.8, 2.5, c0)); float ws = 1.0;
  for (int i = 0; i < NT; i++) { float fi = float(i) + 0.5, r = sqrt(fi / float(NT)) * c0, a = fi * 2.39996323; vec2 uv = vUv + vec2(cos(a), sin(a)) * r / uRes;
    float zi = zAt(uv), w = zi >= z0 - 0.35 ? 1.0 : smoothstep(r - 1.0, r + 1.0, cocAt(zi)); acc += textureLod(tHalf, uv, lod).rgb * w; ws += w; }
  gl_FragColor = vec4(acc / ws, base.a); }` });
    this.fsq = new FullScreenQuad(this.mat); }
  setTaps(n) { if (this.mat.defines.NT !== n) { this.mat.defines.NT = n; this.mat.needsUpdate = true; } }
  render(renderer, writeBuffer, readBuffer) { const u = this.mat.uniforms, w = readBuffer.width, h = readBuffer.height, hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
    if (!this.half || this.half.width !== hw || this.half.height !== hh) { if (this.half) this.half.dispose(); this.half = new THREE.WebGLRenderTarget(hw, hh, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); }
    this.copy.material.uniforms.t.value = readBuffer.texture; renderer.setRenderTarget(this.half); this.copy.render(renderer);   /* 그린 뒤 밉맵은 three 가 만듦 */
    u.tColor.value = readBuffer.texture; u.tHalf.value = this.half.texture; u.tDepth.value = readBuffer.depthTexture; u.uRes.value.set(w, h); u.uNear.value = this.camera.near; u.uFar.value = this.camera.far; u.uFocus.value = this.focus; u.uApPx.value = this.apUv * w; u.uMaxPx.value = this.maxUv * w;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.fsq.render(renderer); }
  dispose() { this.mat.dispose(); this.fsq.dispose(); this.copy.dispose(); if (this.half) this.half.dispose(); } }

/* ───────── 색 보정(마지막) — 선형 → sRGB · 채도 · 대비 · 밝은 곳 따뜻하게 / 그늘 살짝 차게(애니 중계 화면 느낌) */
export function gradePass() { return new ShaderPass({ uniforms: { tDiffuse: { value: null }, uSat: { value: 1.1 }, uCon: { value: 1.06 }, uWarm: { value: 0.025 }, uExpo: { value: 1.0 } }, vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat, uCon, uWarm, uExpo; varying vec2 vUv;
vec3 toS(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
void main(){ vec3 s = toS(texture2D(tDiffuse, vUv).rgb * uExpo); float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
  s = mix(vec3(l), s, uSat); s = (s - 0.5) * uCon + 0.5; s += uWarm * vec3(1.0, 0.25, -0.9) * (l - 0.45);
  gl_FragColor = vec4(clamp(s, 0.0, 1.0), 1.0); }` }); }
export function fxaaPass() { const p = new ShaderPass(FXAAShader); p.setRes = (w, h) => p.material.uniforms.resolution.value.set(1 / w, 1 / h); return p; }

/* ───────── 선수 준비 — VRoid 테두리 선(재질 배열의 두 번째 조각)을 따로 된 메시로 떼어 그림자 지도에서 빼고, 굵기를 선수마다 정할 수 있게 */
const splitCache = new WeakMap();
function shallowGeo(geo, groups) { const g = new THREE.BufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.morphAttributes = geo.morphAttributes; g.morphTargetsRelative = geo.morphTargetsRelative; g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere;
  if (groups.length > 1) groups.forEach((x, i) => g.addGroup(x.start, x.count, i)); else if (groups.length === 1 && !(groups[0].start === 0 && groups[0].count >= (geo.index ? geo.index.count : geo.attributes.position.count))) g.setDrawRange(groups[0].start, groups[0].count); return g; }
function splitOutline(o) {
  const mats = o.material, geo = o.geometry, main = [], ol = []; for (const gr of geo.groups) (mats[gr.materialIndex] && mats[gr.materialIndex].isOutline ? ol : main).push(gr);
  if (!ol.length) return null; let c = splitCache.get(geo); if (!c) { c = { g1: shallowGeo(geo, main), g2: shallowGeo(geo, ol) }; splitCache.set(geo, c); }
  const m1 = main.map((g) => mats[g.materialIndex]), m2 = ol.map((g) => mats[g.materialIndex]);
  o.geometry = c.g1; o.material = m1.length === 1 ? m1[0] : m1;
  const om = new THREE.SkinnedMesh(c.g2, m2.length === 1 ? m2[0] : m2); om.name = o.name + '_ol'; om.bindMode = o.bindMode; om.bind(o.skeleton, o.bindMatrix);
  om.position.copy(o.position); om.quaternion.copy(o.quaternion); om.scale.copy(o.scale); om.morphTargetInfluences = o.morphTargetInfluences; om.morphTargetDictionary = o.morphTargetDictionary;
  om.castShadow = false; om.receiveShadow = false; om.frustumCulled = false; om.renderOrder = o.renderOrder; om.userData.vrmOutline = true; o.parent.add(om); return om; }
/* men 마다 m.hq = { ol(VRoid 선), gol(장비 선), face(얼굴 작은 조각), cast(그림자 그리는 메시) } */
export function prepMen(men) {
  for (const m of men) { if (!m.vroot || m.hq) continue; const hq = { ol: [], gol: [], face: [], cast: [], far: false, inSh: true, olw: 0.002 };
    const list = []; m.vroot.traverse((o) => { if (o.isMesh) list.push(o); });
    const faces = [];
    for (const o of list) {
      if (o.userData.outline) { hq.gol.push(o); continue; }
      if (Array.isArray(o.material) && o.material.some((x) => x.isOutline)) { const om = splitOutline(o); if (om) { hq.ol.push(om); om.onBeforeRender = (r, s, cam, g, mat) => { if (mat.isOutline) { mat.outlineWidthFactor = hq.olw; mat.uniformsNeedUpdate = true; } }; } }
      if (/^Face/.test(o.name) && !o.userData.vrmOutline) faces.push(o);
      if (o.castShadow) hq.cast.push(o); }
    faces.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count); hq.face = faces.slice(1);
    m.hq = hq; }
}
/* 매 장면 — 화면에서 선수 키(px)로 간소화 · 테두리 굵기(1080 기준 1.9px, 8m 넘으면 조금씩 가늘게 · 최소 45%) · 그림자 상자 밖 선수는 그림자를 안 그림 */
const _v = new THREE.Vector3();
export function updateMen(men, camera, tier, shadow) {
  const th = 2 * Math.tan((camera.fov * Math.PI) / 360), k = (1.9 / 1080) * th;
  for (const m of men) { const hq = m.hq; if (!hq) continue; const vis = m.wrap.visible; const h = m.at('Hips'), d = Math.max(0.3, camera.position.distanceTo(h)), bodyPx = (1.8 / (d * th)) * 1080;
    const far = hq.far ? bodyPx < tier.lodPx * 1.06 : bodyPx < tier.lodPx * 0.94;
    if (far !== hq.far || hq.force) { hq.far = far; hq.force = false; for (const o of hq.ol) o.visible = !far; for (const o of hq.gol) o.visible = !far; for (const o of hq.face) o.visible = !far; }
    hq.olw = k * Math.min(Math.max(8, 0.45 * d), d);
    let inSh = false; if (shadow && vis !== undefined) { _v.copy(h).sub(shadow.c); const x = _v.dot(shadow.ax), y = _v.dot(shadow.ay), r = shadow.half + 1.8; inSh = Math.abs(x) < r && Math.abs(y) < r; }
    if (inSh !== hq.inSh) { hq.inSh = inSh; for (const o of hq.cast) o.castShadow = inSh; } }
}
/* 그림자 상자 축(빛 방향 kd 에 수직인 두 축) */
export function shadowBox(c, half, kd) { const z = kd.clone().normalize(), up = Math.abs(z.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3().crossVectors(up, z).normalize(), ay = new THREE.Vector3().crossVectors(z, ax);
  return { c: new THREE.Vector3(c[0], c[1], c[2]), half, ax, ay }; }

/* ───────── 애니 빛 — VRoid 재질(MToon)에 테두리 빛 · 선 색, 헬멧 광택, 경기장 빛 웅덩이 ───────── */
export function animeRim(men, o = {}) { const seen = new Set(), rc = new THREE.Color(o.rim ?? 0x3a332c), lc = new THREE.Color(o.line ?? 0x2a1a20);
  for (const m of men) if (m.vroot) m.vroot.traverse((x) => { if (!x.isMesh) return; for (const mt of Array.isArray(x.material) ? x.material : [x.material]) { if (!mt || seen.has(mt) || !mt.isMToonMaterial) continue; seen.add(mt);
    if (mt.isOutline) { mt.outlineColorFactor.copy(lc); continue; }
    const face = /FACE|EYE/.test(mt.name) && !/SKIN/.test(mt.name); if (face) continue;   // 눈 · 눈썹 · 입은 그대로
    mt.parametricRimColorFactor.copy(rc); mt.parametricRimFresnelPowerFactor = o.pow ?? 3.2; mt.parametricRimLiftFactor = o.lift ?? 0.02; mt.rimLightingMixFactor = o.mix ?? 0.85; } });
  return seen.size; }
/* 헬멧 · 모자: 툰 재질에 또렷한 반짝임 한 줄(사진의 헬멧 광택) — name 이 helmet 인 재질 */
export function helmetGloss(scene) { let n = 0; scene.traverse((o) => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !m.isMeshToonMaterial || !/helmet/.test(m.name) || m.userData.gloss) return; m.userData.gloss = true; n++;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
  { vec3 Vv = normalize(vViewPosition), Hh = normalize(directionalLights[0].direction + Vv), N2 = normalize(vec3(normal.x * 0.3, normal.y, normal.z)); float nh = max(dot(normal, Hh), 0.0), sp = pow(nh, 22.0), sp2 = pow(max(dot(N2, Hh), 0.0), 160.0), fr = pow(1.0 - max(dot(normal, Vv), 0.0), 3.0);   /* N2 = 가로로 눌린 면 방향 → 반짝임이 가로 줄로 늘어남 */
    outgoingLight = mix(outgoingLight, outgoingLight * 1.35 + 0.05, smoothstep(0.32, 0.5, sp) * 0.7);   /* 넓은 윤기(밝은 면) */
    outgoingLight += vec3(1.0) * (smoothstep(0.45, 0.6, sp2) * 0.85 + smoothstep(0.6, 0.95, fr) * 0.12); }   /* 또렷한 흰 반짝임 + 가장자리 윤기 */
#endif
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'rc-helmet-gloss-1'; m.needsUpdate = true; }); return n; }
/* 경기장 빛 웅덩이 — name 이 field 로 시작하는 재질(잔디 · 흙 · 경고 트랙): 내야 쪽 밝게 · 외야 끝 조금 어둡게 */
export function fieldLight(scene) { let n = 0; scene.traverse((o) => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !/^field/.test(m.name) || m.userData.pool) return; m.userData.pool = true; n++;
  m.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vPW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vPW;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.8, 1.07, smoothstep(150.0, 22.0, length(vPW.xz - vec2(0.0, 30.0))));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'rc-field-pool-1'; m.needsUpdate = true; }); return n; }

/* 야구공 실밥 — 구 UV(경도 · 위도) 위에 테니스공 곡선(x = a cos t + b cos 3t, y = a sin t − b sin 3t, z = c sin 2t)을 따라 빨간 V 땀 */
export function ballTexture() { const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, W, H);
  const b = 0.27, a = 1 - b, cc = 2 * Math.sqrt(a * b), uvAt = (t) => { let x = a * Math.cos(t) + b * Math.cos(3 * t), y = a * Math.sin(t) - b * Math.sin(3 * t), z = cc * Math.sin(2 * t); const L = Math.hypot(x, y, z); x /= L; y /= L; z /= L;
    const u = ((Math.atan2(z, -x) / (2 * Math.PI)) % 1 + 1) % 1, v = Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI; return [u * W, v * H]; };
  g.strokeStyle = '#c8202a'; g.lineCap = 'round';
  for (let i = 0; i < 216; i++) { const t = (i / 216) * Math.PI * 2, [x0, y0] = uvAt(t), [x1, y1] = uvAt(t + 0.004); let dx = x1 - x0, dy = y1 - y0; if (Math.abs(dx) > W / 2) continue; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; const w = 8;
    for (const off of [-W, 0, W]) { g.lineWidth = 3.4; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x0 + off - dx * 5 - s * dy * w, y0 - dy * 5 + s * dx * w); g.lineTo(x0 + off + dx * 4, y0 + dy * 4); } g.stroke(); } }   /* V 땀: 실밥 양옆에서 앞쪽 한 점으로 */
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

/* 카메라 기준 조명 —카메라에서 본 대상 쪽 방향을 기준으로 옆 az° · 높이 el° 에서 오는 빛(얼굴 · 몸이 늘 3/4 빛을 받게). 장면(shot)마다 한 번 정함 */
export function keyDirFor(camPos, look, az = 48, el = 52) { const a = Math.atan2(camPos.x - look.x, camPos.z - look.z) + (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }

/* ───────── 그림 관중 — 칸 하나 128 × 256(0.95m × 1.9m) · 8 동작 × 2 줄(맨머리 / 구단 모자)
   그림의 R = 옷(사람마다 응원 색) · G = 피부 · B = 머리카락 · 바지 · A − (R + G + B) = 선. 판은 늘 카메라 쪽으로 돌아섬(옆에서도 줄무늬가 안 생김) */
const CW = 128, CH = 256, PXM = CH / 1.9, SEAT = CH - 0.12 * PXM;
function drawCrowdAtlas() {
  const S = 4, cw = CW * S, ch = CH * S, cols = 8, rows = 2, L = ['shirt', 'skin', 'hair', 'line'], cv = {}, g = {};
  for (const k of L) { cv[k] = document.createElement('canvas'); cv[k].width = cw * cols; cv[k].height = ch * rows; g[k] = cv[k].getContext('2d'); g[k].fillStyle = '#fff'; g[k].strokeStyle = '#fff'; g[k].lineCap = g[k].lineJoin = 'round'; }
  const LW = 2.6 * S;
  /* path 를 그 칸(ox, oy)에 label 로 — 먼저 선(굵게), 그다음 채움. 다른 층은 지움 */
  const put = (label, path, ox, oy, o = {}) => {
    const stroke = (k, mode, w) => { const c = g[k]; c.save(); c.translate(ox, oy); c.scale(S, S); c.globalCompositeOperation = mode; c.lineWidth = w / S; c.stroke(path); c.restore(); };
    const fill = (k, mode) => { const c = g[k]; c.save(); c.translate(ox, oy); c.scale(S, S); c.globalCompositeOperation = mode; if (o.line) { c.lineWidth = o.line; c.stroke(path); } else c.fill(path); c.restore(); };
    if (!o.noOutline) for (const k of L) stroke(k, k === 'line' ? 'source-over' : 'destination-out', (o.line ? o.line * S : 0) + LW * 2);
    for (const k of L) fill(k, k === label ? 'source-over' : 'destination-out'); };
  const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; };
  const seg = (pts) => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); return p; };
  const torso = (cx, top, bot, hw, hb) => { const p = new Path2D(); p.moveTo(cx - hw, top + 6); p.quadraticCurveTo(cx - hw, top, cx - hw + 8, top); p.lineTo(cx + hw - 8, top); p.quadraticCurveTo(cx + hw, top, cx + hw, top + 6); p.lineTo(cx + hb, bot); p.lineTo(cx - hb, bot); p.closePath(); return p; };
  /* 동작: arms = [[어깨 → 팔꿈치 → 손] 왼 · 오른] (칸 좌표, 앉은 기준 · 일어서면 위로 dy) */
  const cx = 64, sh = SEAT - 0.52 * PXM, hc = SEAT - 0.71 * PXM, hr = 0.104 * PXM, hw = 0.205 * PXM, hb = 0.18 * PXM, up = 0.42 * PXM;
  const A = { down: (s) => [[cx + s * hw * 0.9, sh + 4], [cx + s * hw * 1.05, sh + 34], [cx + s * hw * 0.55, sh + 58]], clap: (s) => [[cx + s * hw * 0.9, sh + 4], [cx + s * hw * 1.1, sh + 30], [cx + s * 3, sh + 16]],
    up: (s) => [[cx + s * hw * 0.85, sh + 2], [cx + s * hw * 1.25, sh - 30], [cx + s * hw * 1.05, sh - 66]], fist: (s) => [[cx + s * hw * 0.85, sh + 2], [cx + s * hw * 1.15, sh - 32], [cx + s * hw * 0.8, sh - 70]],
    towel: (s) => [[cx + s * hw * 0.85, sh + 2], [cx + s * hw * 1.2, sh - 28], [cx + s * hw * 1.45, sh - 62]] };
  const POSES = [['sit', 'down', 'down'], ['sit', 'clap', 'clap'], ['sit', 'down', 'up'], ['stand', 'down', 'down'], ['stand', 'up', 'up'], ['stand', 'down', 'fist'], ['stand', 'towel', 'towel'], ['stand', 'clap', 'clap']];
  for (let row = 0; row < rows; row++) for (let f = 0; f < cols; f++) {
    const [st, la, ra] = POSES[f], dy = st === 'stand' ? -up : 0, ox = f * cw, oy = row * ch, T = (pts) => pts.map(([x, y]) => [x, y + dy]);
    if (st === 'stand') put('hair', torso(cx, SEAT - 0.1 * PXM + dy, CH + 4, hb * 0.95, hb * 0.9), ox, oy);   // 바지(서면 보임)
    put('shirt', torso(cx, sh + dy, st === 'stand' ? SEAT - 0.02 * PXM + dy : CH + 4, hw, hb), ox, oy);
    for (const [side, a] of [[-1, la], [1, ra]]) { const p = T(A[a](side)); put('shirt', seg(p.slice(0, 2)), ox, oy, { line: 0.075 * PXM }); put('skin', seg(p.slice(1)), ox, oy, { line: 0.06 * PXM }); put('skin', circ(p[2][0], p[2][1], 0.042 * PXM), ox, oy); }
    if (POSES[f][1] === 'towel') { const y = sh - 66 + dy; const p = new Path2D(); p.rect(cx - hw * 1.75, y - 0.07 * PXM, hw * 3.5, 0.11 * PXM); put('shirt', p, ox, oy); }
    put('skin', circ(cx, hc + dy, hr), ox, oy);
    if (row === 0) { const p = new Path2D(); p.arc(cx, hc + dy, hr * 1.06, Math.PI * 1.02, Math.PI * 1.98); p.lineTo(cx + hr * 1.06, hc + dy + hr * 0.1); p.quadraticCurveTo(cx + hr * 0.3, hc + dy - hr * 0.45, cx - hr * 1.06, hc + dy + hr * 0.15); p.closePath(); put('hair', p, ox, oy); }
    else { const p = new Path2D(); p.arc(cx, hc + dy - hr * 0.08, hr * 1.1, Math.PI, Math.PI * 2); p.lineTo(cx + hr * 1.1, hc + dy); p.lineTo(cx - hr * 1.1, hc + dy); p.closePath(); put('shirt', p, ox, oy); const b = new Path2D(); b.ellipse(cx, hc + dy - hr * 0.04, hr * 1.25, hr * 0.27, 0, 0, Math.PI * 2); put('shirt', b, ox, oy); }
  }
  /* 줄이기(4 × 4 평균) → RGBA */
  const out = document.createElement('canvas'); out.width = CW * cols; out.height = CH * rows; const og = out.getContext('2d'), im = og.createImageData(out.width, out.height), D = {};
  for (const k of L) D[k] = g[k].getImageData(0, 0, cw * cols, ch * rows).data;
  const W2 = cw * cols;
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) { const s = [0, 0, 0, 0];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (((y * S + j) * W2) + x * S + i) * 4 + 3; s[0] += D.shirt[o]; s[1] += D.skin[o]; s[2] += D.hair[o]; s[3] += D.line[o]; }
    const n = S * S, r = s[0] / n, gg = s[1] / n, b = s[2] / n, a = Math.min(255, r + gg + b + s[3] / n), o = (y * out.width + x) * 4; im.data[o] = r; im.data[o + 1] = gg; im.data[o + 2] = b; im.data[o + 3] = a; }
  og.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(out); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.flipY = true; return { tex: t, canvas: out }; }

/* 관중 대비 줄이기(12-09) — 사람마다 흰 옷 · 검은 옷 · 구단 색 · 진한 선이 번갈아 선수 · 공 뒤가 촘촘한 점무늬로 보이던 것.
   flat = 밝기 대비(눈 기준 밝기를 응원석 평균 쪽으로 당김 · 1 = 그대로 — 흰 옷은 내려가고 검은 옷 · 선은 올라옴) · 색(색상 · 채도)은 그대로 둠
   sat = 채도(1 = 그대로) · haze = 밤 공기 색(hazeCol) 섞기 · dim = 밝기에 더 곱함 */
export const CROWD_LOOK = { flat: 0.55, sat: 0.85, haze: 0.05, hazeCol: 0x1a2a4b, dim: 0.92 };
/* 관중 그림판은 한 번만 그림(다시 열 때 빠르게 — 12-09, 4배 크기로 그렸다 줄이는 데 시간이 듦) — 창마다 새 텍스처로 감싸 쓰고 닫을 때 텍스처만 놓음 */
let ATLAS = null;
function crowdAtlas() { if (!ATLAS) ATLAS = drawCrowdAtlas().canvas;
  const t = new THREE.CanvasTexture(ATLAS); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.flipY = true; return { tex: t, canvas: ATLAS }; }
/* crowd = [{ x, z, y, a, away, ph, col }] (index.html 의 관중 자리 그대로) · k = 몫(낮음 단계는 0.6) · o.look = CROWD_LOOK 일부 바꾸기 */
export function makeCrowd(scene, crowd, o = {}) {
  const { tex } = crowdAtlas(), k = o.k ?? 1, list = k < 1 ? crowd.filter((c, i) => ((i * 0.618034) % 1) < k) : crowd, n = list.length, LK = Object.assign({}, CROWD_LOOK, o.look);
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(0.95, 1.9); base.translate(0, 0.95 - 0.12, 0);
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const lin = (a) => { const c = new THREE.Color().setRGB(a[0], a[1], a[2], THREE.SRGBColorSpace); return [c.r, c.g, c.b]; };   /* 색은 모두 선형으로(마지막에 sRGB) */
  const P = new Float32Array(n * 4), C = new Float32Array(n * 3), I = new Float32Array(n * 4), skins = [[0.96, 0.8, 0.68], [0.93, 0.76, 0.62], [0.98, 0.85, 0.74], [0.88, 0.7, 0.56]].map(lin), hairs = [[0.1, 0.08, 0.08], [0.16, 0.11, 0.08], [0.06, 0.06, 0.07], [0.24, 0.17, 0.12]].map(lin), col = new THREE.Color();
  const S2 = new Float32Array(n * 3), H2 = new Float32Array(n * 3);
  list.forEach((c, i) => { const h1 = (Math.sin(i * 12.9898 + c.ph * 78.233) * 43758.5453) % 1, h = Math.abs(h1); P.set([c.x, c.y, c.z, 0.9 + 0.2 * h], i * 4); col.setHex(c.col); C.set([col.r, col.g, col.b], i * 3);
    I.set([c.ph, c.away ? 1 : 0, h < 0.3 ? 1 : 0, h], i * 4); S2.set(skins[Math.floor(h * 97) % 4], i * 3); H2.set(hairs[Math.floor(h * 131) % 4], i * 3); });
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(P, 4)); geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(C, 3)); geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(I, 4));
  geo.setAttribute('aSkin', new THREE.InstancedBufferAttribute(S2, 3)); geo.setAttribute('aHair', new THREE.InstancedBufferAttribute(H2, 3)); geo.instanceCount = n;
  const MP = [0, 0], NM = [0, 0];   /* [홈, 원정] 응원석 옷의 눈 기준 밝기 평균 — 대비를 줄일 때 당기는 쪽 */
  for (let i = 0; i < n; i++) { const s = I[i * 4 + 1] > 0.5 ? 1 : 0; MP[s] += Math.pow(Math.max(1e-4, 0.2126 * C[i * 3] + 0.7152 * C[i * 3 + 1] + 0.0722 * C[i * 3 + 2]), 1 / 2.2); NM[s]++; }
  for (const s of [0, 1]) MP[s] = NM[s] ? MP[s] / NM[s] : 0.6;
  const U = { map: { value: tex }, uT: { value: 0 }, uStand: { value: 0 }, uJump: { value: 0 }, uJt: { value: 0 }, uAway: { value: 1 }, uK: { value: (o.dim ?? 0.8) * LK.dim }, uLine: { value: new THREE.Color(0x4a3c44) },
    uFlat: { value: LK.flat }, uSat: { value: LK.sat }, uHaze: { value: LK.haze }, uHazeC: { value: new THREE.Color(LK.hazeCol) }, uMpH: { value: MP[0] }, uMpA: { value: MP[1] } };
  const mat = new THREE.ShaderMaterial({ uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), U), fog: true, transparent: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aPos; attribute vec3 aCol; attribute vec4 aInfo; attribute vec3 aSkin; attribute vec3 aHair; uniform float uT, uStand, uJump, uJt, uAway;
varying vec2 vUv; varying vec3 vCol; varying vec3 vSkin; varying vec3 vHair; varying float vAway;
#include <fog_pars_vertex>
void main(){ float ph = aInfo.x, away = aInfo.y, cap = aInfo.z, h = aInfo.w;
  float dy = 0.012 * sin(uT * (1.3 + ph * 1.7) + ph * 40.0); float fr = 0.0;
  bool stand = ph > 0.22 && uStand > 0.12 + 0.55 * fract(ph * 13.7);
  bool jump = abs(away - uAway) < 0.5 && uJump > 0.04;
  if (jump) { float s = sin(uJt * (10.0 + ph * 5.0) + ph * 30.0); dy += uJump * (0.2 + 0.25 * ph) * max(0.0, s); float pick = fract(ph * 7.31); float f2 = pick < 0.38 ? 4.0 : pick < 0.62 ? 6.0 : pick < 0.86 ? 5.0 : 7.0; fr = s > -0.2 ? f2 : 3.0; }
  else if (stand) { fr = (fract(ph * 5.3) < 0.45 && sin(uT * 7.0 + ph * 20.0) > 0.0) ? 7.0 : 3.0; if (uStand > 0.7 && fract(ph * 3.1) < 0.25) fr = 5.0; }
  else { fr = (uStand > 0.08 && fract(ph * 9.1) < 0.3) ? (sin(uT * 6.5 + ph * 17.0) > 0.0 ? 1.0 : 0.0) : (fract(ph * 4.7) < 0.06 ? 2.0 : 0.0); }
  vUv = vec2((uv.x + fr) / 8.0, (uv.y + (1.0 - cap)) / 2.0);
  vec3 c = aPos.xyz + vec3(0.0, dy, 0.0); vec3 tc = cameraPosition - c; tc.y = 0.0; vec3 fw = normalize(tc + vec3(1e-4, 0.0, 0.0)); vec3 rt = vec3(fw.z, 0.0, -fw.x);
  vec3 wp = c + rt * position.x * aPos.w + vec3(0.0, position.y * aPos.w, 0.0);
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition; vCol = aCol; vSkin = aSkin; vHair = aHair; vAway = away;
  #include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map; uniform float uK, uFlat, uSat, uHaze, uMpA, uMpH; uniform vec3 uLine, uHazeC; varying vec2 vUv; varying vec3 vCol; varying vec3 vSkin; varying vec3 vHair; varying float vAway;
#include <fog_pars_fragment>
void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.5) discard; float ln = max(0.0, t.a - t.r - t.g - t.b);
  vec3 c = (t.r * vCol + t.g * vSkin + t.b * vHair + ln * uLine) / max(t.a, 1e-3);
  float L = dot(c, vec3(0.2126, 0.7152, 0.0722)), L2 = pow(mix(vAway > 0.5 ? uMpA : uMpH, pow(max(L, 1e-4), 0.4545), uFlat), 2.2);
  c = L > 1e-3 ? min(c * (L2 / L), vec3(1.0)) : vec3(L2); c = mix(vec3(L2), c, uSat); c = mix(c, uHazeC, uHaze);
  gl_FragColor = vec4(c * uK, 1.0);
  #include <fog_fragment>
}` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, n, update(tau, cw = {}) { U.uT.value = tau; U.uStand.value = cw.stand || 0; U.uJump.value = cw.jump || 0; U.uJt.value = cw.jt || 0; U.uAway.value = (cw.side || 'away') === 'away' ? 1 : 0; } }; }

/* ───────── 조명탑 빛무리 — 빛판마다 큰 흐린 빛 + 작은 별빛(더하기) · 화면에서 너무 작아지지 않게 거리 비례 ───────── */
export function makeFlares(scene, lamps) {
  const mk = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const haze = mk((g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,244,220,0.9)'); gr.addColorStop(0.18, 'rgba(255,236,200,0.35)'); gr.addColorStop(0.5, 'rgba(255,226,180,0.08)'); gr.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const star = mk((g) => { g.translate(128, 128); for (const [a, L, w] of [[0, 126, 2.4], [Math.PI / 2, 92, 2.0], [Math.PI / 4, 54, 1.3], [-Math.PI / 4, 54, 1.3]]) { g.save(); g.rotate(a); const gr = g.createLinearGradient(-L, 0, L, 0); gr.addColorStop(0, 'rgba(255,240,215,0)'); gr.addColorStop(0.5, 'rgba(255,250,235,0.95)'); gr.addColorStop(1, 'rgba(255,240,215,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore(); } });
  const sp = [], mat = (t, op) => new THREE.SpriteMaterial({ map: t, color: 0xffffff, opacity: op, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false, fog: false });
  const mh = mat(haze, 0.55), ms = mat(star, 0.6);
  for (const p of lamps) { const a = new THREE.Sprite(mh), b = new THREE.Sprite(ms); a.position.copy(p); b.position.copy(p); a.renderOrder = b.renderOrder = 5; scene.add(a, b); sp.push([a, b, p]); }
  return { list: sp, update(camera, on = true) { for (const [a, b, p] of sp) { a.visible = b.visible = on; if (!on) continue; const d = camera.position.distanceTo(p), s = Math.max(1, d * Math.tan((camera.fov * Math.PI) / 360) * 0.1); a.scale.setScalar(Math.max(34, s * 1.4)); b.scale.setScalar(Math.max(26, s * 1.1)); } } }; }

/* ───────── 자동 화질 — 재생 중 1초마다: 늦은 장면이 많으면 해상도 몫을 줄이고, 3초 넘게 여유면 조금 올림 ───────── */
export class Governor {
  constructor({ fps = 30, minScale = 0.7, scale = 1, onScale }) { this.fps = fps; this.minScale = minScale; this.scale = scale; this.onScale = onScale; this.win = []; this.calm = 0; this.lastT = 0; this.hist = []; }
  frame(now, dt) { const tgt = 1000 / this.fps; this.win.push(dt); if (now - this.lastT < 1000) return null; this.lastT = now; const w = this.win; this.win = [];
    if (w.length < 3) return null; const miss = w.filter((x) => x > tgt * 1.45).length, avg = w.reduce((a, b) => a + b, 0) / w.length; let act = null;
    if (miss >= Math.max(2, w.length * 0.12) || avg > tgt * 1.18) { this.calm = 0; if (this.scale > this.minScale + 1e-3) { this.scale = Math.max(this.minScale, this.scale * 0.88); act = 'down'; } else act = 'floor'; }
    else if (miss === 0 && ++this.calm >= 3 && this.scale < 1) { this.calm = 0; this.scale = Math.min(1, this.scale * 1.06); act = 'up'; }
    if (act === 'down' || act === 'up') this.onScale && this.onScale(this.scale); this.hist.push([Math.round(now), act, +this.scale.toFixed(2), +avg.toFixed(1), miss]); if (this.hist.length > 60) this.hist.shift(); return act; } }
