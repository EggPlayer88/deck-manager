/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 anime_look.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D — '애니 느낌'(사이트 선수 사진 화풍) 입히기 · index.html?look=anime 일 때만 쓴다 (12-06 그래픽 방)
   ① 단계 채색: 표준 재질을 모두 MeshToonMaterial(그림자 2단)로 · 빛은 위쪽 하나 + 고른 바탕빛 · 톤 매핑 끔(색이 덜 죽게)
   ② 선 그림: 선수 몸 · 장비 · 배트의 뒤쪽 면을 화면 기준 굵기로 밀어낸 검은 테두리(가까우면 굵게, 멀면 가늘게)
   ③ 얼굴: 모든 선수에게 같은 '일반 애니 얼굴'(눈 · 눈썹 · 입 · 머리카락 · 아이블랙)을 셰이더로 그린다 — 실제 선수 얼굴을 본뜨지 않음(초상권)
   유니폼 색은 사이트 선수 사진(김도영_기아1 · 장유호_한화1)에 맞춤. 구단 로고는 넣지 않음 */
import * as THREE from 'three';
import * as MX from './mx_rig.mjs';

/* 사진 화풍에 맞춘 밝은 피부 · 유니폼(사진: 기아 = 검은 상의 · 반소매 · 흰 바지 · 빨간 헬멧 · 벨트 · 다리 보호대 · 신발 / 한화 = 밝은 회색 상하의 · 검은 속소매 · 검은 모자 · 흰 신발) */
export const ANIME_SKIN = [0xf2c8a5, 0xedc09b, 0xf5cfb0, 0xe8b996, 0xf0c4a0, 0xebbd98, 0xf3ccab];
export const ANIME_KITS = {
  KIA: { jersey: 0x1d1d22, sleeve: 'skin', pants: 0xf3f3f0, socks: 0xcc1530, shoe: 0xcc1530, belt: 0xcc1530, cap: 0xd8182f, brim: 0xd8182f, hand: 0xf6f6f6, num: '#ffffff', numLine: '#cc1530' },
  HH: { jersey: 0xe2e2e5, sleeve: 0x1d1d22, pants: 0xe2e2e5, socks: 0xe2e2e5, shoe: 0xf4f4f4, belt: 0x1d1d22, cap: 0x1d1d22, brim: 0x1d1d22, glove: 0x202024, num: '#ff6a13', numLine: '#1d1d22' } };

/* 그림자 단계 — 빛과 면이 이루는 각(dotNL)으로 0(그늘) / 0.5(좁은 경계) / 1(밝은 면) */
/* 2단 툰 명암 램프 — 12-08 내보냄(유니폼 저지 · 자수 글자가 다른 몸과 같은 명암을 쓰게) */
export function makeRamp() { const N = 64, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = (i + 0.5) / N, v = x < 0.515 ? 0 : x < 0.555 ? 0.5 : 1, b = Math.round(v * 255); d.set([b, b, b, 255], i * 4); }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }

const toonCache = new WeakMap();   /* 12-08 사이트 판: 창을 닫으면 재질과 함께 풀리게(Map 이면 지난 창 재질 · 그림이 남음) */
function toToon(m, ramp) {
  if (m?.userData.keepFabric) return m;
  if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m;
  if (toonCache.has(m)) return toonCache.get(m);
  const t = new THREE.MeshToonMaterial({ color: m.color, map: m.map || null, gradientMap: ramp, emissive: m.emissive || 0x000000, emissiveMap: m.emissiveMap || null, emissiveIntensity: m.emissiveIntensity ?? 1 });
  for (const k of ['vertexColors', 'transparent', 'opacity', 'alphaTest', 'side', 'depthWrite', 'depthTest', 'fog', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'name']) t[k] = m[k];
  toonCache.set(m, t); return t;
}

/* 테두리 — 뒤쪽 면을 화면에서 olPx 만큼 바깥으로(가까이 olK m 안이면 전부, 멀면 olMin 배까지 가늘게) */
const OL_GLSL = `#include <project_vertex>
#ifdef USE_SKINNING
  vec3 olN = objectNormal;
#else
  vec3 olN = vec3(normal);
#endif
  vec2 olD = (projectionMatrix * vec4(normalize(normalMatrix * olN), 0.0)).xy * olRes;
  float olL = length(olD);
  if (olL > 1e-6) { float olk = clamp(olK / max(gl_Position.w, 0.05), olMin, 1.0); gl_Position.xy += (olD / olL) * (olPx * olk) * 2.0 / olRes * gl_Position.w; }`;
function outlineMaterial(U, color = 0x1d1722) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false, fog: false });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform float olPx;\nuniform vec2 olRes;\nuniform float olK;\nuniform float olMin;\n' + sh.vertexShader.replace('#include <project_vertex>', OL_GLSL); };
  m.customProgramCacheKey = () => 'rc-anime-outline-1'; m.userData.outline = true; return m;
}
function addOutline(mesh, mat) {
  let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, mat); o.bindMode = mesh.bindMode; o.bind(mesh.skeleton, mesh.bindMatrix); o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale); mesh.parent.add(o); }
  else { o = new THREE.Mesh(mesh.geometry, mat); mesh.add(o); }
  o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.userData.outline = true; o.renderOrder = mesh.renderOrder; return o;
}

/* 얼굴 — 바인드 공간(쉬는 자세, cm) 머리 상자 기준 비율로 그린다. qy = 눈 줄에서 머리 높이 단위 · hx = 머리 가운데에서 머리 폭 단위 */
export const FACE = { eyeY: 0.45 };
const FACE_GLSL = `#include <color_fragment>
{
  vec3 fP = vFP; vec3 fN = normalize(vFN);
  float hx = (fP.x - fcA.x) / fcB.x;
  if (fP.y > fcA.y && abs(hx) < 0.8) {
    float dyc = fP.y - fcB.y, xc = fP.x - fcA.x, axc = abs(xc);
    float fr = smoothstep(0.10, 0.35, fN.z);
    vec3 col = diffuseColor.rgb;
    float side = 1.0 - smoothstep(-0.05, 0.30, fN.z);
    float hair = max(side * smoothstep(-2.6, -1.8, dyc), smoothstep(3.4, 3.8, dyc));
    col = mix(col, vec3(0.11, 0.085, 0.075), hair);
    float dx = axc - fcB.x * 0.175, tilt = dyc - 0.05 * dx;
    float de = length(vec2(dx / 1.45, tilt / 0.72)), aw = max(fwidth(de), 1e-3);
    float eyeIn = fr * (1.0 - hair) * (1.0 - smoothstep(1.0 - aw, 1.0 + aw, de));
    col = mix(col, vec3(0.97, 0.95, 0.93), eyeIn);
    float ir = length(vec2(dx + 0.12, dyc + 0.05)) / 0.66;
    float iris = eyeIn * (1.0 - smoothstep(1.0 - 2.0 * aw, 1.0, ir));
    col = mix(col, vec3(0.22, 0.13, 0.09), iris);
    col = mix(col, vec3(0.06, 0.04, 0.04), iris * (1.0 - smoothstep(0.42, 0.52, ir)));
    col = mix(col, vec3(1.0), iris * (1.0 - smoothstep(0.7, 1.0, length(vec2(dx + 0.32, dyc - 0.22)) / 0.2)));
    float lr = length(vec2(dx / 1.62, (tilt - 0.06) / 0.86));
    float lash = fr * (1.0 - hair) * smoothstep(0.84, 0.9, lr) * (1.0 - smoothstep(1.0, 1.07, lr)) * smoothstep(-0.2, 0.2, tilt);
    col = mix(col, vec3(0.07, 0.05, 0.045), lash);
    float brow = fr * (1.0 - smoothstep(0.9, 1.05, abs(dx / 1.75))) * (1.0 - smoothstep(0.75, 1.15, abs((dyc - 1.85 - 0.16 * dx) / 0.19)));
    col = mix(col, vec3(0.10, 0.075, 0.065), brow);
    float eb = fcB.w * fr * (1.0 - smoothstep(1.45, 1.6, abs(dx - 0.1))) * smoothstep(-2.25, -2.1, dyc) * (1.0 - smoothstep(-1.45, -1.3, dyc));
    col = mix(col, vec3(0.05, 0.05, 0.06), eb);
    float nose = fr * (1.0 - smoothstep(0.6, 1.0, length(vec2((xc - 0.25) / 0.35, (dyc + 2.9) / 0.2))));
    col = mix(col, col * 0.8, nose);
    float mouth = fr * (1.0 - smoothstep(0.85, 1.1, axc / 1.05)) * (1.0 - smoothstep(0.6, 1.3, abs(dyc + 5.0 + 0.06 * axc) / 0.17));
    col = mix(col, vec3(0.55, 0.28, 0.24), mouth);
    diffuseColor.rgb = col;
  }
}`;
/* 얼굴 · 머리는 빛 쪽으로 면 방향을 당겨 단계 그림자가 각지게 끊기지 않게(헬멧 챙 그림자는 남음) */
const FACE_NORMAL = `#include <normal_fragment_maps>
#if NUM_DIR_LIGHTS > 0
  if (vFP.y > fcA.y && abs((vFP.x - fcA.x) / fcB.x) < 0.8) normal = normalize(mix(normal, directionalLights[0].direction, 0.8));
#endif`;
function faceify(mat, surf, eyeBlack) {
  const hb = MX.partBox(surf, ['Head', 'HeadTop_End']), c = hb.getCenter(new THREE.Vector3()), s = hb.getSize(new THREE.Vector3());
  const U = { fcA: { value: new THREE.Vector4(c.x, hb.min.y, hb.max.y, 0) }, fcB: { value: new THREE.Vector4(s.x, hb.min.y + s.y * FACE.eyeY, s.y, eyeBlack ? 1 : 0) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vFP;\nvarying vec3 vFN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\n  vFP = (bindMatrix * vec4(position, 1.0)).xyz; vFN = normalize(mat3(bindMatrix) * normal);\n#else\n  vFP = position; vFN = normal;\n#endif');
    sh.fragmentShader = 'uniform vec4 fcA;\nuniform vec4 fcB;\nvarying vec3 vFP;\nvarying vec3 vFN;\n' + sh.fragmentShader.replace('#include <color_fragment>', FACE_GLSL).replace('#include <normal_fragment_maps>', FACE_NORMAL);
  };
  mat.customProgramCacheKey = () => 'rc-anime-face-2'; mat.userData.face = U; return { box: hb };
}

/* 3D 를 그리는 해상도가 바뀌면(고화질 판의 자동 해상도) 테두리 굵기 기준도 같이 */
let U0 = null;
export function setRes(w, h) { if (!U0) return; U0.olRes.value.set(w, h); U0.olPx.value = 2.2 * (h / 1080); }
/* 장면 전체에 입히기 */
export function apply({ scene, renderer, bloom, bokeh, key, fill, rim, men, bat, ball, H }) {
  const ramp = makeRamp(), U = { olPx: { value: 2.2 * (H / 1080) }, olRes: { value: new THREE.Vector2(renderer.domElement.width, renderer.domElement.height) }, olK: { value: 8.0 }, olMin: { value: 0.42 } }; U0 = U;
  const OL = outlineMaterial(U), stat = { men: 0, outlines: 0, toon: 0 };
  for (const man of men) {
    if (man.vroot) {   // VRoid 몸: 몸 · 얼굴은 VRM 자체 애니 재질(MToon) 그대로, 코드로 붙인 장비만 단계 채색 + 선
      for (const part of man.vparts || []) part.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.material = toToon(o.material, ramp); const plane = o.geometry && o.geometry.type === 'PlaneGeometry', open = o.material.side === THREE.DoubleSide; if (!plane && !open) { addOutline(o, OL); stat.outlines++; } } });
      stat.men++; continue; }
    const meshes = []; man.root.traverse((o) => { if (o.isMesh && !o.userData.outline) meshes.push(o); });
    for (const m of meshes) {
      m.material = toToon(m.material, ramp);
      if (m === man.surf) faceify(m.material, m, !!(man.opt && man.opt.eyeBlack));
      const plane = m.geometry && m.geometry.type === 'PlaneGeometry', open = m.material.side === THREE.DoubleSide;
      if (!plane && !open && (!m.isSkinnedMesh || m === man.surf)) { addOutline(m, OL); stat.outlines++; }   // Y Bot 관절 조각(따로 된 몸)에는 선을 안 넣음 — 마네킹 마디가 덜 보이게
    }
    const head = man.bm && man.bm.get('Head'); if (head) head.scale.setScalar(1.08);   // 사진처럼 머리를 조금 크게
    stat.men++;
  }
  bat.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.material = toToon(o.material, ramp); addOutline(o, OL); stat.outlines++; } });
  ball.material = toToon(ball.material, ramp);
  scene.traverse((o) => { if (o.isMesh && !o.userData.outline && o.material && !Array.isArray(o.material)) { const t = toToon(o.material, ramp); if (t !== o.material) { o.material = t; stat.toon++; } } });
  /* 빛 · 색: 위에서 오는 빛 하나(단계 그림자) + 고른 바탕빛 · 채움빛 끔 · 톤 매핑 끔 · 하늘은 조금 밝은 남색 */
  renderer.toneMapping = THREE.NoToneMapping;
  scene.traverse((o) => { if (o.isHemisphereLight) { o.intensity = 1.95; o.color.set(0xeef2ff); o.groundColor.set(0xbab5ad); } });
  key.intensity = 1.5; fill.intensity = 0.0; rim.intensity = 0.3;
  if (bloom) { bloom.threshold = 1.05; bloom.strength = 0.42; }
  if (bokeh) { bokeh.uniforms.aperture.value *= 1.8; bokeh.uniforms.maxblur.value = 0.01; }   // 가까운 장면 배경을 더 흐리게(애니 화면처럼)
  if (scene.fog) scene.fog.color.set(0x1a2a4b);
  scene.traverse((o) => { if (o.isInstancedMesh && o.count > 5000) o.material.color.setScalar(0.74); });   // 관중은 조금 어둡게(선수가 먼저 보이게)
  scene.traverse((o) => { const u = o.material && o.material.uniforms; if (u && u.top && u.mid && u.low) { u.top.value.set(0x061230); u.mid.value.set(0x133061); u.low.value.set(0x33568c); } });
  return stat;
}

/* 집중선 — 맞는 순간 화면 바깥에서 맞는 점으로 모이는 흰 선(애니식 충격 연출). k = 세기 0 ~ 1, seed = 몇 장면마다 바뀌는 선 배치 */
export function speedLines(g, W, H, cx, cy, k, seed) {
  if (!(k > 0)) return; let s = (seed * 9301 + 49297) % 233280 || 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const D = Math.hypot(W, H), N = 64; g.save();
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + (r() - 0.5) * 0.1, r0 = D * (0.15 + r() * 0.16), r1 = D * 0.8, w = (3 + r() * 10) * (W / 1920), ca = Math.cos(a), sa = Math.sin(a);
    g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * r1 - sa * w, cy + sa * r1 + ca * w); g.lineTo(cx + ca * r1 + sa * w, cy + sa * r1 - ca * w); g.closePath();
    g.fillStyle = `rgba(255,255,255,${((0.45 + r() * 0.4) * k).toFixed(3)})`; g.fill(); }
  g.restore();
}
