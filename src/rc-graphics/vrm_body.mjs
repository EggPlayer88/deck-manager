/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 vrm_body.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D — VRoid(VRM) 몸 붙이기 (12-06 그래픽 방) · index.html?body=vroid 일 때만 쓴다
   동작 · 타이밍 · IK 는 지금처럼 보이지 않는 Y Bot 뼈대에서 계산하고, 매 장면 그 자세를 VRM 몸으로 옮긴다.
   옮기는 식은 three-vrm 공식 예제(loadMixamoAnimation.js, MIT)와 같은 원리:
     정규화 회전  qn  = (Mixamo 부모 쉬는 세계 회전) × (Mixamo 지역 회전) × (Mixamo 쉬는 세계 회전)⁻¹
     VRM 지역 회전     = (VRM 부모 쉬는 세계 회전)⁻¹ × qn × (VRM 부모 쉬는 세계 회전) × (VRM 쉬는 지역 회전)
   모델 파일은 저장소 밖 ../assets_vroid/player_base.vrm (VRoid Studio 로 만든 일반 선수 — 실제 선수 얼굴 아님) */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import * as MX from './mx_rig.mjs';
import { makeKitTextMask } from './kit_lettering.mjs';
import { prepareJersey, jerseyMaterial, jerseyOutlineMaterial, addJerseyButtons, embroideryMaterial, preparePants, pantsMaterial } from './kit_fabric.mjs';
import {makeKitGlove,makeKitChest,fitGlovedHand,makeKitMask} from './kit_equipment.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();

/* Mixamo 뼈(접두어 뺀 이름) → VRM 휴머노이드 뼈 (three-vrm 예제 mixamoVRMRigMap 과 같은 짝) */
export const MIX2VRM = (() => {
  const L = { Hips: 'hips', Spine: 'spine', Spine1: 'chest', Spine2: 'upperChest', Neck: 'neck', Head: 'head',
    LeftShoulder: 'leftShoulder', LeftArm: 'leftUpperArm', LeftForeArm: 'leftLowerArm', LeftHand: 'leftHand',
    LeftHandThumb1: 'leftThumbMetacarpal', LeftHandThumb2: 'leftThumbProximal', LeftHandThumb3: 'leftThumbDistal',
    LeftHandIndex1: 'leftIndexProximal', LeftHandIndex2: 'leftIndexIntermediate', LeftHandIndex3: 'leftIndexDistal',
    LeftHandMiddle1: 'leftMiddleProximal', LeftHandMiddle2: 'leftMiddleIntermediate', LeftHandMiddle3: 'leftMiddleDistal',
    LeftHandRing1: 'leftRingProximal', LeftHandRing2: 'leftRingIntermediate', LeftHandRing3: 'leftRingDistal',
    LeftHandPinky1: 'leftLittleProximal', LeftHandPinky2: 'leftLittleIntermediate', LeftHandPinky3: 'leftLittleDistal',
    LeftUpLeg: 'leftUpperLeg', LeftLeg: 'leftLowerLeg', LeftFoot: 'leftFoot', LeftToeBase: 'leftToes' };
  const out = {}; for (const [k, v] of Object.entries(L)) { out[k] = v; if (k.startsWith('Left')) out['Right' + k.slice(4)] = 'right' + v.slice(4); } return out; })();

/* 가벼운 판(vrm_slim2.py)의 Int16 정점 위치 → Float32(primitive extras.dq = [sx, sy, sz, ox, oy, oz] · v = (q + 32768) × s + o). 여러 조각이 한 위치 칸을 같이 쓰면 한 번만 */
function dequantize(root) { const done = new Map(); root.traverse((o) => { const g = o.geometry, dq = g && g.userData && g.userData.dq; if (!dq) return; const a = g.attributes.position; let f = done.get(a);
    if (!f) { const n = a.count, v = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v[i * 3] = (a.getX(i) + 32768) * dq[0] + dq[3]; v[i * 3 + 1] = (a.getY(i) + 32768) * dq[1] + dq[4]; v[i * 3 + 2] = (a.getZ(i) + 32768) * dq[2] + dq[5]; } f = new THREE.BufferAttribute(v, 3); done.set(a, f); }
    g.setAttribute('position', f); g.computeBoundingBox(); g.computeBoundingSphere(); }); }
export async function loadVrm(url) {
  const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p)); let gltf;
  if (/\.gz$/.test(url) && typeof DecompressionStream !== 'undefined') { const buf = await gzBytes(url); gltf = await loader.parseAsync(buf, url.slice(0, url.lastIndexOf('/') + 1)); }   /* 압축본(.gz) — 정적 호스팅이 압축해 주지 않아도 작게 받음 */
  else gltf = await loader.loadAsync(url.replace(/\.gz$/, ''));
  dequantize(gltf.scene); const vrm = gltf.userData.vrm;
  VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons(gltf.scene);
  if (vrm.meta && vrm.meta.metaVersion === '0') VRMUtils.rotateVRM0(vrm);
  vrm.scene.updateMatrixWorld(true); return vrm;
}

/* 두 몸의 쉬는 자세 자료 — Y Bot 은 BASE(쉬는 자세 그대로인 원본), VRM 은 불러온 원본 */
export function prepRetarget(BASE, vrm) {
  BASE.updateMatrixWorld(true); vrm.scene.updateMatrixWorld(true);
  const bm = MX.boneMap(BASE), yInv = BASE.getWorldQuaternion(Q()).invert(), vInv = vrm.scene.getWorldQuaternion(Q()).invert(), yb = {}, vb = {};
  for (const [k, h] of Object.entries(MIX2VRM)) {
    const b = bm.get(k), n = vrm.humanoid.getRawBoneNode(h); if (!b || !n) continue;
    const restW = yInv.clone().multiply(b.getWorldQuaternion(Q())), parW = yInv.clone().multiply(b.parent.getWorldQuaternion(Q()));
    yb[k] = { parW, restWInv: restW.invert() };
    const vparW = vInv.clone().multiply(n.parent.getWorldQuaternion(Q()));
    vb[h] = { name: n.name, restLocal: n.quaternion.clone(), parW: vparW, parWInv: vparW.clone().invert() };
  }
  const yHips = bm.get('Hips'), vHips = vrm.humanoid.getRawBoneNode('hips');
  const root = vHips.parent, rootIdentity = root.matrixWorld.equals(new THREE.Matrix4());
  return { yb, vb, ybHipsY: yHips.position.y, vHipsY: vHips.getWorldPosition(V()).y, vHipsRest: vHips.position.clone(), rootIdentity, rootName: root.name };
}

/* 매 장면: Y Bot 지역 회전 → VRM 지역 회전 · 엉덩이 자리는 키 비율로 */
export function makeSync(R, ybBones, vBones, vroot, cmToM) {
  const pairs = []; for (const [k, h] of Object.entries(MIX2VRM)) { const a = ybBones.get(k), b = vBones[h]; if (a && b && R.yb[k] && R.vb[h]) pairs.push([a, b, R.yb[k], R.vb[h]]); }
  const yh = ybBones.get('Hips'), vh = vBones.hips, s = cmToM * (R.vHipsY / (R.ybHipsY * cmToM)), q = Q();
  return () => {
    for (const [a, b, ry, rv] of pairs) { q.copy(ry.parW).multiply(a.quaternion).multiply(ry.restWInv); b.quaternion.copy(rv.parWInv).multiply(q).multiply(rv.parW).multiply(rv.restLocal); }
    if (yh && vh) vh.position.copy(yh.position).multiplyScalar(s);
    vroot.updateMatrixWorld(true);
  };
}

/* 원본(쉬는 자세)에서 잰 치수 — 머리카락 상자 · 얼굴 앞 · 등 · 가슴 · 손 · 정강이 */
function scanVrm(vrm) {
  const vs = vrm.scene, raw = (h) => vrm.humanoid.getRawBoneNode(h), P = (h) => raw(h).getWorldPosition(V());
  const meshBox = (test) => { const box = new THREE.Box3(); vs.traverse((o) => { if (o.isMesh && test(o)) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return box; };
  const matName = (o) => (Array.isArray(o.material) ? o.material : [o.material]).map((m) => m.name).join(' ');
  const hair = meshBox((o) => /HAIR/i.test(matName(o))), face = meshBox((o) => /Face_00_SKIN/.test(matName(o)));
  const vScan = (test, pick) => { let best = null; vs.traverse((o) => { if (!o.isMesh || !test(o)) return; const pos = o.geometry.attributes.position, v = V();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); best = pick(best, v); } }); return best; };
  const chestY = P('upperChest').y - 0.035, tops = (o) => /Tops/.test(matName(o));
  const backZ = vScan(tops, (b, v) => (Math.abs(v.x) < 0.07 && Math.abs(v.y - chestY) < 0.05 ? Math.min(b ?? 9, v.z) : b));
  const frontZ = vScan(tops, (b, v) => (Math.abs(v.x) < 0.07 && Math.abs(v.y - (chestY - 0.08)) < 0.06 ? Math.max(b ?? -9, v.z) : b));
  const shoulderW = Math.abs(P('leftUpperArm').x - P('rightUpperArm').x);
  const eyes = {}; vs.traverse((o) => { if (!o.isMesh || !/EyeWhite/.test(matName(o))) return; const pos = o.geometry.attributes.position, v = V();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const k = v.x >= 0 ? 'L' : 'R', e = eyes[k] || (eyes[k] = { ixmin: 9, ixmax: 0, ymin: 9, ymax: -9 }), ax = Math.abs(v.x);
      e.ixmin = Math.min(e.ixmin, ax); e.ixmax = Math.max(e.ixmax, ax); e.ymin = Math.min(e.ymin, v.y); e.ymax = Math.max(e.ymax, v.y); e.zmin = Math.min(e.zmin ?? 9, v.z); } });
  /* 얼굴 앞은 정점으로 잰다(상자는 표정 변형까지 넣어 6cm 쯤 앞으로 나옴) */
  const faceFrontZ = vScan((o) => /Face_00_SKIN/.test(matName(o)), (b, v) => Math.max(b ?? -9, v.z));
  /* 유니폼 칠하기(12-08)용 — 소매 끝(팔 높이 상의 정점의 가장 바깥 x) · 목둘레(목 둘레 36칸 각도마다 상의 정점의 가장 높은 y) · 바지 허리(가운데 바지 정점의 가장 높은 y) */
  const aY = P('leftUpperArm').y, nk = P('neck'), bottoms = (o) => /Bottoms/.test(matName(o));
  const sleeveX = vScan(tops, (b, v) => (Math.abs(v.y - aY) < 0.09 ? Math.max(b ?? 0, Math.abs(v.x)) : b));
  const neckTop = new Array(36).fill(-9); vs.traverse((o) => { if (!o.isMesh || !tops(o)) return; const pos = o.geometry.attributes.position, v = V();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const dx = v.x - nk.x, dz = v.z - nk.z; if (Math.hypot(dx, dz) > 0.13 || v.y < nk.y - 0.2) continue; const k = Math.floor(((Math.atan2(dx, dz) / Math.PI + 1) / 2) * 36) % 36; neckTop[k] = Math.max(neckTop[k], v.y); } });
  const pantsTopY = vScan(bottoms, (b, v) => (Math.abs(v.x) < 0.1 ? Math.max(b ?? -9, v.y) : b));
  /* 목둘레 = 상의에서 한 삼각형에만 붙은 변(옷 가장자리) 중 목 가까운 것의 정점 */
  const neckRing = [], sleeveRing = []; vs.traverse((o) => { if (!o.isMesh || !tops(o) || !o.geometry.index) return; const pos = o.geometry.attributes.position, ix = o.geometry.index, cnt = new Map(), key = (a, b) => (a < b ? a + ',' + b : b + ',' + a), v = V();
    const grp = o.geometry.groups && o.geometry.groups.length ? o.geometry.groups[0] : { start: 0, count: ix.count };
    for (let t = grp.start; t < grp.start + grp.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); for (const [x, y] of [[a, b], [b, c], [c, a]]) { const k = key(x, y); cnt.set(k, (cnt.get(k) || 0) + 1); } }
    for (const [k, n] of cnt) { if (n !== 1) continue; for (const i of k.split(',').map(Number)) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); if (v.distanceTo(nk) < 0.16 && v.y > nk.y - 0.13) neckRing.push(v.clone()); else if (Math.abs(v.x) > Math.abs(P('leftUpperArm').x) + 0.05) sleeveRing.push(v.clone()); } } });
  const sleeveMinX = sleeveRing.reduce((a, q) => Math.min(a, Math.abs(q.x)), 9);
  return { hair, face, chestY, backZ, frontZ, shoulderW, P, eyes, faceFrontZ, sleeveX, neckTop, neckC: [nk.x, nk.z], pantsTopY, neckRing, neckP: nk.clone(), sleeveRing, sleeveMinX };
}

/* 텍스처 칠하기 — 원본 메시의 삼각형을 UV 공간에서 칠하면서 각 픽셀의 쉬는 자세 위치(m)로 색을 정한다. UV 배치를 몰라도 몸 위치로 칠할 수 있다.
   fn(p, r, g, b) → [r, g, b] 또는 null(그대로) · fn.tri(삼각형 세 점) → false 면 건너뜀 */
function paintMap(mesh0, map, fn) {
  const img = map.image, W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, W, H), d = im.data, d0 = d.slice();   /* d0 = 원래 값(삼각형 경계는 두 번 칠해지므로 늘 원래 값을 읽음) */
  const geo = mesh0.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index, mw = mesh0.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(mw);
  const grp = geo.groups && geo.groups.length ? geo.groups[0] : { start: 0, count: idx ? idx.count : pos.count };
  const P = [V(), V(), V()], N = [V(), V(), V()], U = [[0, 0], [0, 0], [0, 0]], p = V(), n = V();
  for (let t = grp.start; t < grp.start + grp.count; t += 3) {
    for (let k = 0; k < 3; k++) { const i = idx ? idx.getX(t + k) : t + k; P[k].fromBufferAttribute(pos, i).applyMatrix4(mw); if (nor) N[k].fromBufferAttribute(nor, i).applyMatrix3(nm); U[k][0] = uv.getX(i) * W; U[k][1] = uv.getY(i) * H; }
    if (fn.tri && !fn.tri(P)) continue;
    const [x0, y0] = U[0], [x1, y1] = U[1], [x2, y2] = U[2], den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(den) < 1e-9) continue;
    const mx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 1)), mx1 = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2) + 1)), my0 = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 1)), my1 = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2) + 1));
    for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) {
      const px = x + 0.5, py = y + 0.5, w0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / den, w1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / den, w2 = 1 - w0 - w1;
      if (w0 < -0.03 || w1 < -0.03 || w2 < -0.03) continue;   // 이음매가 벌어지지 않게 조금 넓게
      p.set(0, 0, 0).addScaledVector(P[0], w0).addScaledVector(P[1], w1).addScaledVector(P[2], w2); n.set(0, 0, 0).addScaledVector(N[0], w0).addScaledVector(N[1], w1).addScaledVector(N[2], w2).normalize();
      const o = (y * W + x) * 4, c = fn(p, d0[o], d0[o + 1], d0[o + 2], n); if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
    }
  }
  g.putImageData(im, 0, 0); const tex = new THREE.CanvasTexture(cv);
  for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT', 'magFilter', 'minFilter', 'anisotropy', 'generateMipmaps']) tex[k] = map[k];
  tex.needsUpdate = true; return tex;
}
const frac = (x) => x - Math.floor(x);
/* 한화 줄무늬 — 몸통은 몸 축, 소매는 팔 축, 바지는 다리 축을 도는 둘레 길이로 가는 세로줄(텍스처 × 0.66) */
function stripeFn(S, part) {
  const sp = 0.021, lw = 0.13, k = 0.66, sx = Math.abs(S.P('leftUpperArm').x), aY = S.P('leftUpperArm').y, aZ = S.P('leftUpperArm').z, lx = Math.abs(S.P('leftUpperLeg').x), lz = S.P('leftUpperLeg').z, hipY = S.P('hips').y, cz = S.P('upperChest').z;
  return (p, r, g, b, n) => { let s;
    if (part === 'jersey' && Math.abs(p.x) > sx + 0.02) s = Math.atan2(p.y - aY, p.z - aZ) * 0.05;   // 소매: 팔 둘레
    else s = Math.abs(n.x) > 0.72 ? p.z + 0.37 : p.x;   // 몸통 · 바지: 앞뒤 면은 가로 위치, 옆면은 앞뒤 위치(옆 솔기에서 줄이 끊김 — 실제 옷처럼)
    return frac(s / sp) < lw ? [r * k, g * k, b * k] : null; };
}
/* 속소매(한화 검정 · 주심 남색) — 팔 피부를 반팔 끝 안쪽부터 손목까지 칠함(피부 명암은 조금 남김) */
function sleeveFn(S, hex) {
  const sx = Math.abs(S.P('leftUpperArm').x), ex = Math.abs(S.P('leftLowerArm').x), wx = Math.abs(S.P('leftHand').x), x0 = sx + 0.25 * (ex - sx), x1 = wx - 0.012, aY = S.P('leftUpperArm').y;
  const tr = (hex >> 16) & 255, tg = (hex >> 8) & 255, tb = hex & 255;
  const f = (p, r, g, b) => { const ax = Math.abs(p.x); if (ax < x0 || ax > x1 || p.y < aY - 0.15) return null; const l = Math.min(1.05, Math.max(0.8, (0.3 * r + 0.59 * g + 0.11 * b) / 215)); return [tr * l, tg * l, tb * l]; };
  f.tri = (P) => P.some((q) => Math.abs(q.x) > x0 - 0.03 && Math.abs(q.x) < x1 + 0.03); return f;
}
/* 아이블랙 — 눈 흰자 아래 6 ~ 17mm 띠(눈 폭 안쪽 10% ~ 바깥 8% 넘게) */
function eyeBlackFn(S) {
  const E = S.eyes; if (!E || !E.L || !E.R) return null; const zf = Math.min(E.L.zmin, E.R.zmin) - 0.02;   // 볼 = 눈 흰자 앞면보다 2cm 뒤까지
  const f = (p) => { const e = p.x >= 0 ? E.L : E.R, w = e.ixmax - e.ixmin, ax = Math.abs(p.x);
    if (ax < e.ixmin + 0.1 * w || ax > e.ixmax + 0.08 * w || p.y > e.ymin - 0.006 || p.y < e.ymin - 0.017 || p.z < zf) return null; return [22, 22, 26]; };
  f.tri = (P) => P.some((q) => q.z > zf && q.y < E.L.ymin && q.y > E.L.ymin - 0.03); return f;
}

/* 구단 유니폼(12-08 · kit.v2) — 흰 옷의 명암(주름)은 남기고 몸 위치로 색을 정함: 몸판 · 소매 · 목둘레 띠 · 앞섶 선 · 소매 끝 띠 · 세로 줄무늬 · 가슴 글자(구단 이름 — 로고 아님) / 바지: 바탕 · 옆줄 · 벨트.
   kit = { jersey, sleeve, trim, pin, text, textColor, textLine, pants, pantStripe, belt } (색은 0xRRGGBB) */
const rgb3 = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
function textMask(text, font) { if (/Oswald/.test(font) && document.fonts && !document.fonts.check('700 100px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', text)) font = font.replace(/Oswald,\s*/, '');   /* 글꼴이 아직 없으면 기본 굵은 글꼴로(글자가 빠지지 않게) */
  const W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  const wt = /Oswald/.test(font) ? 700 : 900; let size = 200; g.font = `${wt} ${size}px ${font}`; const w0 = g.measureText(text).width; if (w0 > W * 0.9) size = Math.floor(size * (W * 0.9) / w0); g.font = `${wt} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const sxs = text.length <= 3 ? 1.3 : 1, mw = g.measureText(text).width * sxs; if (mw > W * 0.9) { size = Math.floor(size * (W * 0.9) / mw); g.font = `${wt} ${size}px ${font}`; }   /* 세 글자 이하 이름은 가로로 30% 넓게(폭 좁은 글꼴이 너무 홀쭉해 보여서) */
  g.save(); g.translate(W / 2, H / 2 + size * 0.04); g.scale(sxs, 1); g.lineJoin = 'round'; g.lineWidth = Math.max(14, size * 0.16); g.strokeStyle = '#0000ff'; g.strokeText(text, 0, 0); g.fillStyle = '#ff0000'; g.fillText(text, 0, 0); g.restore();
  const d = g.getImageData(0, 0, W, H).data, wTxt = Math.min(W * 0.92, g.measureText(text).width * sxs + Math.max(14, size * 0.16)); return { W, H, d, aspect: wTxt / (size * 1.25), wFrac: wTxt / W }; }
function kitFn(S, part, kit) {
  const sx = Math.abs(S.P('leftUpperArm').x), aY = S.P('leftUpperArm').y, aZ = S.P('leftUpperArm').z, cy = S.chestY, hipY = S.P('hips').y, sp = 0.021, lw = 0.11;
  const base = rgb3(part === 'jersey' ? kit.jersey : kit.pants), sleeve = rgb3(kit.sleeve ?? kit.jersey), trim = rgb3(kit.trim ?? kit.jersey), pin = kit.pin != null ? rgb3(kit.pin) : null;
  const tc = rgb3(kit.textColor ?? kit.trim ?? 0), tl = rgb3(kit.textLine ?? kit.textColor ?? 0), ps = kit.pantStripe != null ? rgb3(kit.pantStripe) : null, belt = kit.belt != null ? rgb3(kit.belt) : null;
  /* 가슴 글자 — 앞면 가슴(어깨 아래 · 몸 폭 안)에 앞에서 비춘 판처럼. 너비는 글자 길이에 맞춰 0.20 ~ 0.31m */
  /* 글자 높이 6 ~ 8.8cm(짧은 이름은 크게) · 너비 34cm 넘지 않게 */
  const tm = part === 'jersey' && kit.text ? (kit.lettering ? makeKitTextMask(kit) : textMask(kit.text, kit.font || "'Arial Black', Impact, 'Oswald', sans-serif")) : null;
  const h0 = tm ? (kit.lettering?.height ?? Math.min(0.088, Math.max(0.06, 0.34 / tm.aspect))) : 0;
  const tw = tm ? Math.min(kit.lettering?.maxWidth ?? .34, h0 * tm.aspect) : 0, th = tm?.colored ? tw / tm.aspect : h0, tyC = cy + (kit.lettering?.yOffset ?? -.055);
  const textAt = (p, under) => { let n0 = 0, r = 0, gg = 0, bb = 0; for (const [ox, oy] of [[-0.0011, -0.0011], [0.0011, -0.0011], [-0.0011, 0.0011], [0.0011, 0.0011]]) { const u = 0.5 + ((p.x + ox) / tw) * tm.wFrac, v = 0.5 - (p.y + oy - tyC) / th * (tm.vFrac ?? .62);
      let c = under; if (u >= 0 && u < 1 && v >= 0 && v < 1) { const o = (Math.floor(v * tm.H) * tm.W + Math.floor(u * tm.W)) * 4;
        if (tm.colored) { const a = tm.d[o + 3] / 255; if (a > 0) c = [0, 1, 2].map(i => tm.d[o + i] * a + under[i] * (1 - a)); }
        else c = tm.d[o] > 128 ? tc : tm.d[o + 2] > 128 ? tl : under; } if (c !== under) n0++; r += c[0]; gg += c[1]; bb += c[2]; }
    return n0 ? [r / 4, gg / 4, bb / 4] : null; };
  const ring = S.neckRing || [], neckAt = (p) => { if (!ring.length || p.distanceTo(S.neckP) > 0.2) return false; for (const q of ring) if (p.distanceToSquared(q) < 0.017 * 0.017) return true; return false; };   /* 옷 목 가장자리에서 1.7cm 안 */
  const sring = S.sleeveRing || [], cuffAt = (p) => { if (!sring.length || Math.abs(p.x) < S.sleeveMinX - 0.03) return false; for (const q of sring) if (q.x * p.x > 0 && p.distanceToSquared(q) < 0.022 * 0.022) return true; return false; };
  return (p, r, g, b, n) => { const L = Math.min(1.08, Math.max(0.5, (0.3 * r + 0.59 * g + 0.11 * b) / 226)); let c = base;
    if (part === 'jersey') { const arm = Math.abs(p.x) > sx + 0.02;
      if (arm) { c = sleeve; if (cuffAt(p)) c = trim; }   // 소매 끝 띠(소매 가장자리에서 2.2cm 안)
      else { if (pin) { const s = Math.abs(n.x) > 0.72 ? p.z + 0.37 : p.x; if (frac(s / sp) < lw) c = pin; }   // 세로 줄무늬(몸판)
        const letteringBand = kit.lettering && tm && Math.abs(p.y - tyC) < th * .62;
        if (n.z > 0.35 && Math.abs(p.x) < (kit.lettering ? .003 : .0055) && p.y < cy + 0.06 && !letteringBand) c = trim;   // 가슴 표기 뒤의 굵은 앞섶 선을 정리
        if (tm && !kit.lettering && n.z > 0.25) { const t = textAt(p, c); if (t) c = t; }
        if (neckAt(p)) c = trim; }
      if (arm && pin) { const s = Math.atan2(p.y - aY, p.z - aZ) * 0.05; if (frac(s / sp) < lw && Math.abs(p.x) < S.sleeveX - 0.024) c = pin; } }
    else { if (pin) { const s = Math.abs(n.x) > 0.72 ? p.z + 0.37 : p.x; if (frac(s / sp) < lw) c = pin; }
      if (ps && Math.abs(n.x) > 0.9 && Math.sign(n.x) === Math.sign(p.x) && p.y < hipY) c = ps;   // 바지 옆줄
      if (belt && S.pantsTopY > -8 && p.y > S.pantsTopY - 0.034) c = belt; }   // 벨트
    return [c[0] * L, c[1] * L, c[2] * L]; };
}

/* 가슴 글자는 옷의 작은 UV 텍스처에 굽지 않고, 같은 스킨/뼈를 쓰는 앞면에 투영한다.
   일반 글꼴 마스크만 사용. 원본 VRM/FBX/UV는 바꾸지 않고 동작/주름을 그대로 따라간다. */
function kitTextLayout(S, kit) {
  const tm = makeKitTextMask(kit), tw = Math.min(kit.lettering.maxWidth ?? .34, (kit.lettering.height ?? .09) * tm.aspect);
  return { tm, tw, th: tw / tm.aspect, cy: S.chestY + (kit.lettering.yOffset ?? -.035) };
}
function addKitLettering(root, orig, S, kit, cache) {
  if (!kit.v2 || !kit.lettering || !kit.text) return;
  const { tm, tw, th, cy } = kitTextLayout(S, kit), items = [];
  root.traverse(x => { if (x.isSkinnedMesh && !x.userData.outline) items.push(x); });
  for (const x of items) {
    const m0 = orig.get(x.name); if (!m0) continue;
    const mats = Array.isArray(m0.material) ? m0.material : [m0.material];
    const top = mats.findIndex(m => m && !m.isOutline && /Tops/.test(m.name)); if (top < 0) continue;
    const key = 'lettering:' + m0.uuid;
    let entry = cache.get(key);
    if (!entry) {
      const src = m0.geometry, pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
      const uv = new Float32Array(pos.count * 2), points = [], nz = [];
      const nm = new THREE.Matrix3().getNormalMatrix(m0.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        const p = V().fromBufferAttribute(pos, i).applyMatrix4(m0.matrixWorld);
        points.push(p); nz.push(V().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize().z);
        uv[i * 2] = .5 + p.x / tw; uv[i * 2 + 1] = .5 + (p.y - cy) / th;
      }
      const groups = src.groups.length ? src.groups.filter(g => g.materialIndex === top) : [{ start: 0, count: idx ? idx.count : pos.count }];
      const kept = [];
      for (const group of groups) for (let t = group.start; t < group.start + group.count; t += 3) {
        const ids = [0, 1, 2].map(k => idx ? idx.getX(t + k) : t + k), ps = ids.map(i => points[i]);
        if (ids.reduce((a, i) => a + nz[i], 0) / 3 <= .25) continue;
        if (Math.max(...ps.map(p => p.x)) < -tw / 2 || Math.min(...ps.map(p => p.x)) > tw / 2 ||
            Math.max(...ps.map(p => p.y)) < cy - th / 2 || Math.min(...ps.map(p => p.y)) > cy + th / 2) continue;
        kept.push(...ids);
      }
      if (!kept.length) continue;
      const geometry = src.clone(); geometry.clearGroups(); geometry.setIndex(kept); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const map = new THREE.CanvasTexture(tm.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      const material = kit.tailored ? embroideryMaterial(map) : mats[top].clone(); material.name = 'kit_lettering';
      if (!kit.tailored) { material.map = map; material.color.set(0xffffff); material.shadeMultiplyTexture = map; }
      if (material.shadeColorFactor) material.shadeColorFactor.setRGB(.7, .7, .7);
      material.transparent = true; material.opacity = 1; material.alphaTest = .04; material.depthWrite = false;
      material.side = THREE.FrontSide; material.polygonOffset = true; material.polygonOffsetFactor = -2; material.polygonOffsetUnits = -2;
      material.outlineWidthFactor = 0; material.needsUpdate = true;
      entry = { geometry, material }; cache.set(key, entry);
    }
    const layer = new THREE.SkinnedMesh(entry.geometry, entry.material);
    layer.name = x.name + '_kit_lettering'; layer.bindMode = x.bindMode; layer.bind(x.skeleton, x.bindMatrix);
    layer.position.copy(x.position); layer.quaternion.copy(x.quaternion); layer.scale.copy(x.scale);
    if (x.morphTargetInfluences) layer.morphTargetInfluences = x.morphTargetInfluences.slice();
    if (x.morphTargetDictionary) layer.morphTargetDictionary = { ...x.morphTargetDictionary };
    layer.frustumCulled = false; layer.castShadow = false; layer.receiveShadow = x.receiveShadow;
    layer.renderOrder = x.renderOrder + 1; layer.userData.kitLettering = true; x.parent.add(layer);
  }
}

function numTex(s, fg, line) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.font = '700 200px Oswald, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 18; g.strokeStyle = line; g.strokeText(s, 128, 140); g.fillStyle = fg; g.fillText(s, 128, 140); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* 원본 쉬는 자세 기준으로 만든 물건을 복제본의 같은 뼈 자식으로(지역 = 뼈 쉬는 세계⁻¹ × 물건 쉬는 세계) */
function attachRest(vrm0, cloneBones, h, obj, worldM) {
  const n0 = vrm0.humanoid.getRawBoneNode(h), b = cloneBones[h]; if (!n0 || !b) return null;
  const local = n0.matrixWorld.clone().invert().multiply(worldM); local.decompose(obj.position, obj.quaternion, obj.scale); b.add(obj); obj.userData.attach = true; return obj;
}

/* 복제본 하나 — 구단 색 칠하기 · 장비 붙이기 */
// Lifetime: loaded VRM -> kit -> entries. Stable kitOf objects cannot retain closed scene resources.
const recolorCache = new WeakMap();
export function makeBody(vrm0, kit, o = {}) {
  const root = SkeletonUtils.clone(vrm0.scene), bones = {};
  /* o.shareSkel(고화질 판): SkeletonUtils.clone 은 메시마다 뼈대(Skeleton)를 따로 만들어 같은 뼈 행렬을 메시 수(약 12)만큼 다시 셈 → 원본에서 같은 뼈대였던 메시끼리 하나를 같이 씀(그림 같음) */
  if (o.shareSkel) { const src = [], cl = []; vrm0.scene.traverse((x) => { if (x.isSkinnedMesh) src.push(x); }); root.traverse((x) => { if (x.isSkinnedMesh) cl.push(x); }); const first = new Map();
    src.forEach((s, i) => { const c = cl[i]; if (!c) return; const k = s.skeleton; if (!first.has(k)) first.set(k, c.skeleton); else c.bind(first.get(k), c.bindMatrix); }); }
  for (const h of new Set(Object.values(MIX2VRM))) { const n0 = vrm0.humanoid.getRawBoneNode(h); if (n0) bones[h] = root.getObjectByName(n0.name); }
  bones.head = bones.head || root.getObjectByName(vrm0.humanoid.getRawBoneNode('head').name);
  /* 유니폼 · 피부: VRoid 흰 옷 재질(Tops · Bottoms · Shoes)에 구단 색을 곱하고, 필요하면 몸 위치로 텍스처를 칠함
     (kit.stripes → 줄무늬 · kit.under → 속소매 · o.eyeBlack → 아이블랙). 구단 · 모델마다 재질 사본 */
  let kits = recolorCache.get(vrm0); if (!kits) { kits = new Map(); recolorCache.set(vrm0, kits); }
  let cache = kits.get(kit); if (!cache) { cache = new Map(); kits.set(kit, cache); }
  const S = vrm0.__scan || (vrm0.__scan = scanVrm(vrm0)), orig = new Map(); vrm0.scene.traverse((y) => { if (y.isMesh) orig.set(y.name, y); });
  if (kit.tailored) { prepareJersey(root, orig, S); preparePants(root, orig); }
  const dressMat = (x, m) => {
    if (m?.isOutline && kit.tailored && /Tops/.test(m.name)) {
      const key=m.uuid+':jersey-outline';
      if(!cache.has(key))cache.set(key,jerseyOutlineMaterial(m,orig.get(x.name)));
      return cache.get(key);
    }
    if (!m || m.isOutline) return m;
    const part = /Tops/.test(m.name) ? 'jersey' : /Bottoms/.test(m.name) ? 'pants' : /Shoes/.test(m.name) ? 'shoe' : /Body_00_SKIN/.test(m.name) ? 'body' : /Face_00_SKIN/.test(m.name) ? 'face' : null;
    if (!part) return m;
    const cloth = part === 'jersey' || part === 'pants' || part === 'shoe', v2 = !!kit.v2 && (part === 'jersey' || part === 'pants'), stripes = !v2 && !!kit.stripes && (part === 'jersey' || part === 'pants'), under = part === 'body' && kit.under != null, eb = part === 'face' && !!o.eyeBlack;
    if ((cloth && kit[part] == null) || (part === 'body' && !under) || (part === 'face' && !eb)) return m;
    const key = m.uuid + (v2 ? ':v2' : '') + (stripes ? ':st' : '') + (eb ? ':eb' : ''); if (cache.has(key)) return cache.get(key);
    if (part === 'jersey' && kit.tailored) {
      const c=jerseyMaterial(m.map,kit,S,x.userData.jerseyShape);cache.set(key,c);return c;
    }
    if (part === 'pants' && kit.tailored) {
      const c=pantsMaterial(m.map,kit,S);cache.set(key,c);return c;
    }
    let c = m.clone(); if (cloth) { const col = new THREE.Color(v2 ? 0xffffff : kit[part]); c.color.copy(col); if (c.shadeColorFactor) c.shadeColorFactor.copy(col).multiplyScalar(0.7); }   /* v2 = 색은 텍스처에 칠함 */
    const fn = v2 ? kitFn(S, part, kit) : stripes ? stripeFn(S, part) : under ? sleeveFn(S, kit.under) : eb ? eyeBlackFn(S) : null, m0 = orig.get(x.name);
    if (fn && m.map && m0) { const tex = paintMap(m0, m.map, fn), same = m.shadeMultiplyTexture && m.shadeMultiplyTexture.image === m.map.image; c.map = tex; if (same) c.shadeMultiplyTexture = tex; }
    cache.set(key, c); return c; };
  root.traverse((x) => { if (!x.isMesh) return; x.frustumCulled = false; x.castShadow = true; x.receiveShadow = true; x.material = Array.isArray(x.material) ? x.material.map((m) => dressMat(x, m)) : dressMat(x, x.material); });
  addKitLettering(root, orig, S, kit, cache);
  if (kit.tailored) addJerseyButtons(root, orig, S, kit, cache);
  /* 장비 — 원본 치수로 만들어 복제본 뼈에 붙임 */
  const parts = [], M = new THREE.Matrix4(), seg = 48;
  const std = (hex, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.6, metalness: 0 }, extra));
  const hc = S.hair.getCenter(V()), hs = S.hair.getSize(V()), r0 = 0.5 * Math.max(hs.x, hs.z) * 1.04, r = r0, top = S.hair.max.y, lift = o.lift ?? 0;
  if (o.mask) {
    const g = new THREE.Group(), dark = std(0x16181d, { roughness: 0.42, metalness: 0.25 }), dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 44, 28, 0, Math.PI * 2, 0, Math.PI * 0.62), dark); g.add(dome);
    g.add(makeKitMask(vrm0,S,r,V(hc.x,top-r*.78,hc.z),cache,o.catcher?'catcher':'umpire'));
    M.makeTranslation(hc.x, top - r * 0.78 + lift, hc.z); parts.push(attachRest(vrm0, bones, 'head', g, M));
  } else if (kit.cap != null) {
    const r = r0 * 1.09;   // 머리카락이 뚫고 나오지 않게 조금 크게(앞머리 · 정수리)
    const hm = o.helmet ? new THREE.MeshPhysicalMaterial({ color: kit.cap, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, name: 'helmet' }) : std(kit.cap, { roughness: 0.7 }), hat = new THREE.Group();   /* name 'helmet' = 고화질 판 광택(hq.helmetGloss) */
    const crown = new THREE.Mesh(new THREE.SphereGeometry(r, seg, 28, 0, Math.PI * 2, 0, Math.PI * (o.helmet ? 0.56 : 0.5)), hm); if (!o.helmet) crown.scale.y = 0.84; hat.add(crown);   // 모자는 정수리를 조금 낮게(중절모처럼 안 보이게)
    if (o.helmet) { const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.32, r * 1.32, r * 0.07, seg, 1, false, -0.62, 1.24), std(kit.brim ?? kit.cap)); brim.position.y = 0.02 * r; hat.add(brim); }
    else {   // 모자 챙: 모자 앞 가장자리에 붙은 얇은 판(앞쪽 ±29°) · 끝으로 갈수록 살짝 아래로
      const span = 0.5, bg = new THREE.RingGeometry(r * 0.9, r * 1.75, 32, 3, -Math.PI / 2 - span, span * 2); bg.rotateX(-Math.PI / 2);
      const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const z = bp.getZ(i); if (z > r * 0.92) bp.setY(i, -(z - r * 0.92) * 0.2); } bg.computeVertexNormals();
      const brim = new THREE.Mesh(bg, std(kit.brim ?? kit.cap, { side: THREE.DoubleSide })); brim.position.y = 0.01 * r; hat.add(brim); }
    if (o.helmet) { const flap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 28, 20), hm); flap.scale.set(0.55, 1.15, 1.05); flap.position.set((o.flapSide || 1) * r * 0.82, -r * 0.32, -r * 0.08); hat.add(flap); }
    M.makeTranslation(hc.x, top - r * (o.helmet ? 0.8 : 0.74) + lift + 0.004, hc.z + 0.004); parts.push(attachRest(vrm0, bones, 'head', hat, M));
  }
  if (o.number != null && S.backZ != null) { const w = S.shoulderW * 0.42, pl = new THREE.Mesh(new THREE.PlaneGeometry(w, w), std(0xffffff, { map: numTex(String(o.number), kit.num || '#fff', kit.numLine || '#111'), transparent: true, alphaTest: 0.4, roughness: 0.8 }));
    M.makeRotationY(Math.PI).setPosition(0, S.chestY - 0.03, S.backZ - 0.006); parts.push(attachRest(vrm0, bones, 'upperChest', pl, M)); }
  if (o.glove && o.hqGlove) {   /* 같은 손 위치·회전, 한 메시 안의 오목한 포구부·손가락 홈·테두리 끈 */
    const side=o.glove==='Left'?'left':'right',sg=side==='left'?1:-1,hp=S.P(side+'Hand'),mp=S.P(side+'MiddleProximal'),d=mp.clone().sub(hp).normalize();
    const gl=makeKitGlove(!!o.catcher,sg,kit,cache),q=new THREE.Quaternion().setFromUnitVectors(V(sg,0,0),V(d.x,0,d.z).normalize());
    fitGlovedHand(bones,side);
    M.compose(hp.clone().add(V(0, -0.016, 0)), q, V(1, 1, 1)); parts.push(attachRest(vrm0, bones, side + 'Hand', gl, M)); }
  else if (o.glove) { const side = o.glove === 'Left' ? 'left' : 'right', hp = S.P(side + 'Hand'), mp = S.P(side + 'MiddleProximal'), len = hp.distanceTo(mp), c = hp.clone().lerp(mp, 0.75).add(V(0, -0.012, 0.004));
    const gl = new THREE.Mesh(new THREE.SphereGeometry(len * (o.catcher ? 1.25 : 1.1), 32, 24), std(o.catcher ? 0x3a2618 : kit.glove || 0x6b3a1e)); gl.scale.set(1.15, 0.45, 1.0);
    M.makeTranslation(c.x, c.y, c.z); parts.push(attachRest(vrm0, bones, side + 'Hand', gl, M)); }
  if (o.catcher) { const gear = std(0x232c3d, { roughness: 0.55, side: THREE.DoubleSide });
    const plate=makeKitChest(S,cache);
    M.makeTranslation(0,S.chestY-.13,(S.frontZ??.1)+.012);parts.push(attachRest(vrm0,bones,'chest',plate,M));
    for (const side of ['left', 'right']) { const k = S.P(side + 'LowerLeg'), a = S.P(side + 'Foot'), L = k.distanceTo(a), c = k.clone().lerp(a, 0.5), sr = 0.068;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * 0.85, L * 0.82, 18, 1, true, -1.25, 2.5), gear); M.makeTranslation(c.x, c.y, c.z); parts.push(attachRest(vrm0, bones, side + 'LowerLeg', shin, M));
      const knee = new THREE.Mesh(new THREE.SphereGeometry(sr * 1.05, 16, 10, -1.25 + Math.PI / 2, 2.5, 0, Math.PI * 0.6), gear); M.makeTranslation(k.x, k.y + 0.01, k.z); parts.push(attachRest(vrm0, bones, side + 'LowerLeg', knee, M)); } }
  for (const p of parts) if (p) p.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.userData.attach = true; } });
  return { root, bones, parts: parts.filter(Boolean) };
}

/* 사이트 판: 받은 바이트가 gzip(1f 8b)일 때만 풂 — 호스팅이 Content-Encoding 으로 이미 풀어 준 경우에도 맞게 */
async function gzBytes(url) { const r = await fetch(url); if (!r.ok) throw new Error('받기 실패 ' + r.status + ' — ' + decodeURIComponent(url.split('/').pop()));
  const b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return b.buffer; }
