/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 mx_rig.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D — Mixamo 사람 모델 · 동작 도구 (2026-12-05, 그래픽 방)
   · 뼈 이름 맞추기: mixamorig:Hips · mixamorigHips · mixamorig1Hips → Hips
   · 동작 뽑기(시계 없이 t 로 직접 — 같은 t = 같은 자세) · 두 동작 섞기
   · 좌우 뒤집기(좌타 · 좌투): 쉬는 자세(T-pose) 기준 변화량을 거울에 비춰 짝 뼈에 옮김 → 뼈 축이 어떻게 생겼든 맞음
   · 앞으로 가는 동작(달리기 · 조깅): 속도 읽기 · 빼기 → 코드가 길 따라 옮김(발 미끄럼 막기)
   · 유니폼 칠하기: 정점마다 가장 큰 뼈 → 부위 → 구단 색 · 헬멧 · 모자 · 글러브 · 등번호(쉬는 자세 기준으로 붙여 뼈 축과 상관없음)
   · 다리 두 마디 IK(발 붙이기) · 두 손으로 배트 잡기 */
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const key = (name) => String(name || '').replace(/^mixamorig\d*:?/i, '');
export const mirrorKey = (k) => (k.startsWith('Left') ? 'Right' + k.slice(4) : k.startsWith('Right') ? 'Left' + k.slice(5) : k);
/* 겹친 뼈 — 몸이 여러 덩어리(Y Bot = 겉 + 관절)면 FBXLoader 가 같은 이름의 뼈를 하나 더 만들어 원래 뼈의 자식으로 붙인다(로컬 변환 없음 → 원래 뼈를 그대로 따라감).
   이 '따라가는 뼈'는 움직이지 않고(동작 · 쉬는 자세 · 거울에서 뺌) 원래 뼈만 움직인다 */
export const isSub = (b) => !!(b && b.parent && b.parent.isBone && b.parent.name === b.name);
export function boneMap(root) { const m = new Map(); root.traverse((o) => { if (o.isBone && !isSub(o) && !m.has(key(o.name))) m.set(key(o.name), o); }); return m; }
/* 뼈 차례(부모 먼저 · 따라가는 뼈 뺌) */
export function boneOrder(root) { const out = []; root.traverse((o) => { if (o.isBone && !isSub(o)) out.push(o); }); return out; }
const rootBoneOf = (bones) => bones.find((b) => !b.parent || !b.parent.isBone);

/* 쉬는 자세 기록 — 불러온 직후(T-pose)에 한 번 */
export function captureRest(root) { const rest = new Map(); for (const b of boneOrder(root)) rest.set(key(b.name), { q: b.quaternion.clone(), p: b.position.clone(), s: b.scale.clone() }); return rest; }
export function applyRest(root, rest) { for (const b of boneOrder(root)) { const r = rest.get(key(b.name)); if (r) { b.quaternion.copy(r.q); b.position.copy(r.p); } } }

/* 동작의 트랙 이름을 대상 뼈 이름으로(없는 뼈는 버림) · 크기 트랙은 버림 */
export function retarget(clip, target, { keepPos = 'Hips' } = {}) {
  const bm = boneMap(target), tracks = [];
  for (const t of clip.tracks) {
    const dot = t.name.lastIndexOf('.'), nm = t.name.slice(0, dot), prop = t.name.slice(dot + 1), k = key(nm), b = bm.get(k);
    if (!b || prop === 'scale') continue;
    if (prop === 'position' && keepPos && k !== keepPos) continue;   // 뼈 길이는 대상 것 그대로(다른 캐릭터에 씌울 때)
    const c = t.clone(); c.name = b.name + '.' + prop; tracks.push(c);
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

/* 동작 뽑기 — sample(t) → Map(뼈 → {q, p}) · 섞기 · 적용 */
export class Sampler {
  constructor(clip, target, rest) {
    this.clip = clip; this.duration = clip.duration; this.rest = rest; const bm = new Map(); target.traverse((o) => { if (o.isBone && !isSub(o) && !bm.has(o.name)) bm.set(o.name, o); });
    this.tr = clip.tracks.map((t) => { const dot = t.name.lastIndexOf('.'); return { bone: bm.get(t.name.slice(0, dot)), prop: t.name.slice(dot + 1), it: t.createInterpolant() }; }).filter((x) => x.bone);
    this.bones = boneOrder(target);
  }
  sample(t, loop = false) {
    const d = this.duration; t = loop ? ((t % d) + d) % d : Math.max(0, Math.min(d, t));
    const out = new Map();
    for (const b of this.bones) { const r = this.rest && this.rest.get(key(b.name)); out.set(b, { q: (r ? r.q : b.quaternion).clone(), p: (r ? r.p : b.position).clone() }); }
    for (const x of this.tr) { const v = x.it.evaluate(t), o = out.get(x.bone); if (x.prop === 'quaternion') o.q.set(v[0], v[1], v[2], v[3]); else if (x.prop === 'position') o.p.set(v[0], v[1], v[2]); }
    return out;
  }
}
export function blend(a, b, w) { if (w <= 0) return a; if (w >= 1) return b; const out = new Map(); for (const [bone, A] of a) { const B = b.get(bone) || A; out.set(bone, { q: A.q.clone().slerp(B.q, w), p: A.p.clone().lerp(B.p, w) }); } return out; }
export function applyPose(root, pose) { for (const [bone, v] of pose) { bone.quaternion.copy(v.q); bone.position.copy(v.p); } root.updateMatrixWorld(true); }

/* ── 좌우 뒤집기 ── 쉬는 자세의 몸 공간(엉덩이 부모 공간)에서 뼈마다 '쉬는 자세 대비 회전 변화' D 를 구해
   거울 M(옆 축 a 에 수직인 면)에 비춘 D' 를 짝 뼈의 쉬는 자세에 얹는다. 회전 거울: v' = 2(v·a)a − v (w 그대로) · 위치 거울: p' = p − 2(p·a)a */
function mq(q, a) { const v = V(q.x, q.y, q.z), d = v.dot(a), r = a.clone().multiplyScalar(2 * d).sub(v); return new THREE.Quaternion(r.x, r.y, r.z, q.w); }
function mp(p, a) { return p.clone().addScaledVector(a, -2 * p.dot(a)); }
function worldInRig(bones, local) {   // local: Map(bone → {q, p}) → Map(bone → {Q, P}) 엉덩이 부모 공간
  const W = new Map();
  for (const b of bones) { const l = local.get(b), par = b.parent && b.parent.isBone ? W.get(b.parent) : null;
    if (!par) W.set(b, { Q: l.q.clone(), P: l.p.clone() }); else W.set(b, { Q: par.Q.clone().multiply(l.q), P: par.P.clone().add(l.p.clone().applyQuaternion(par.Q)) }); }
  return W;
}
export function lateralAxis(target, rest) {
  const bones = boneOrder(target), bm = boneMap(target), loc = new Map(bones.map((b) => { const r = rest.get(key(b.name)); return [b, { q: r.q, p: r.p }]; }));
  const W = worldInRig(bones, loc), L = bm.get('LeftArm') || bm.get('LeftShoulder'), R = bm.get('RightArm') || bm.get('RightShoulder');
  return W.get(L).P.clone().sub(W.get(R).P).normalize();
}
export function mirrorClip(clip, target, rest, fps = 60) {
  const bones = boneOrder(target), bm = boneMap(target), a = lateralAxis(target, rest), S = new Sampler(clip, target, rest);
  const restLoc = new Map(bones.map((b) => { const r = rest.get(key(b.name)); return [b, { q: r.q, p: r.p }]; })), W0 = worldInRig(bones, restLoc);
  const n = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(n), Qv = new Map(bones.map((b) => [b, new Float32Array(n * 4)])), root = rootBoneOf(bones), Pv = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (clip.duration * i) / (n - 1); times[i] = t;
    const W = worldInRig(bones, S.sample(t)), Wn = new Map();
    for (const b of bones) { const m = bm.get(mirrorKey(key(b.name))) || b, src = W.get(m), s0 = W0.get(m);
      const D = src.Q.clone().multiply(s0.Q.clone().invert()), Dm = mq(D, a); Wn.set(b, Dm.multiply(W0.get(b).Q.clone())); }
    for (const b of bones) { const par = b.parent && b.parent.isBone ? Wn.get(b.parent) : null, L = par ? par.clone().invert().multiply(Wn.get(b)) : Wn.get(b).clone(); L.normalize(); Qv.get(b).set([L.x, L.y, L.z, L.w], i * 4); }
    const rp = mp(W.get(root).P, a); Pv.set([rp.x, rp.y, rp.z], i * 3);
  }
  const tracks = bones.map((b) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Qv.get(b)));
  tracks.push(new THREE.VectorKeyframeTrack(root.name + '.position', times, Pv));
  return new THREE.AnimationClip(clip.name + '_거울', clip.duration, tracks);
}

/* ── 앞으로 가는 동작 ── 엉덩이 위치 트랙에서 처음 → 끝 수평 이동을 읽고(속도 · 방향) 그 곧은 몫만 뺀다(좌우 · 위아래 흔들림은 남김) */
export function rootMotion(clip, target) {
  const bones = boneOrder(target), root = rootBoneOf(bones), tr = clip.tracks.find((t) => t.name === root.name + '.position');
  if (!tr) return { speed: 0, dir: V(0, 0, 1), clip };
  const v = tr.values, n = v.length / 3, T = tr.times[n - 1] - tr.times[0] || clip.duration, d = V(v[(n - 1) * 3] - v[0], 0, v[(n - 1) * 3 + 2] - v[2]), dist = d.length(), dir = dist > 1e-6 ? d.clone().normalize() : V(0, 0, 1);
  const nv = new Float32Array(v.length);
  for (let i = 0; i < n; i++) { const u = (tr.times[i] - tr.times[0]) / T; nv[i * 3] = v[i * 3] - d.x * u; nv[i * 3 + 1] = v[i * 3 + 1]; nv[i * 3 + 2] = v[i * 3 + 2] - d.z * u; }
  const tracks = clip.tracks.map((t) => (t === tr ? new THREE.VectorKeyframeTrack(t.name, t.times, nv) : t));
  return { speed: dist / T, dir, dist, clip: new THREE.AnimationClip(clip.name + '_제자리', clip.duration, tracks) };
}

/* ── 유니폼 ── 정점마다 가장 큰 뼈 → 부위. 같은 뼈 안에서는 뼈 머리 → 꼬리 쪽 위치 u(0 ~ 1)로 나눔(소매 · 양말) */
export const KITS = {
  KIA: { jersey: 0xc8102e, sleeve: 0x151515, pants: 0x8e939b, socks: 0x151515, shoe: 0x141414, belt: 0x111111, cap: 0xb20d24, brim: 0xb20d24, hand: 0xf2f2f2, num: '#ffffff', numLine: '#111111' },
  HH: { jersey: 0xf2f2ef, sleeve: 0xff6a13, pants: 0xeeeeea, socks: 0xff6a13, shoe: 0x141414, belt: 0x1c1c1c, cap: 0x1c1c1c, brim: 0xff6a13, glove: 0x2b2b2b, num: '#ff6a13', numLine: '#1c1c1c' },
  UMP: { jersey: 0x1f2735, sleeve: 0x1f2735, pants: 0x6d727a, socks: 0x111111, shoe: 0x111111, belt: 0x111111, cap: 0x111111, brim: 0x111111 } };
const PART = { Hips: 'pants', Spine: 'jersey', Spine1: 'jersey', Spine2: 'jersey', Neck: 'skin', Head: 'skin', HeadTop_End: 'skin', LeftShoulder: 'jersey', RightShoulder: 'jersey',
  LeftArm: 'arm', RightArm: 'arm', LeftForeArm: 'sleeve', RightForeArm: 'sleeve', LeftUpLeg: 'pants', RightUpLeg: 'pants', LeftLeg: 'shin', RightLeg: 'shin',
  LeftFoot: 'shoe', RightFoot: 'shoe', LeftToeBase: 'shoe', RightToeBase: 'shoe', LeftToe_End: 'shoe', RightToe_End: 'shoe' };
const partOf = (k) => PART[k] || (/Hand/.test(k) ? 'hand' : /Eye|Head/.test(k) ? 'skin' : 'jersey');
/* 쉬는 자세에서 뼈 머리 위치(바인드 공간) */
function bindHeads(sk) { return sk.bones.map((b, i) => V().setFromMatrixPosition(sk.boneInverses[i].clone().invert())); }
function childOf(b) { const base = isSub(b) ? b.parent : b; return base.children.find((c) => c.isBone && !isSub(c)); }
export function paintUniform(mesh, kit, { skin = 0xc98e6c, sleeveCut = 0.5, sockCut = 0.55, handColor } = {}) {
  const g = mesh.geometry.clone(), sk = mesh.skeleton, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = pos.count;
  const heads = bindHeads(sk), byName = new Map(sk.bones.map((b, i) => [b.name, i])), idx = { has: (b) => byName.has(b.name), get: (b) => byName.get(b.name) }, bm = mesh.bindMatrix, col = new Float32Array(n * 3), c = new THREE.Color(), tally = {};
  const spineI = sk.bones.findIndex((b) => key(b.name) === 'Spine'), waistY = spineI >= 0 ? heads[spineI].y : null, hipsI = sk.bones.findIndex((b) => key(b.name) === 'Hips');
  const beltH = waistY != null && hipsI >= 0 ? Math.abs(waistY - heads[hipsI].y) * 0.45 : 0;
  const v = V();
  for (let i = 0; i < n; i++) {
    let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    const bone = sk.bones[bi], k = key(bone.name); v.fromBufferAttribute(pos, i).applyMatrix4(bm);
    let part = partOf(k);
    if (part === 'arm' || part === 'shin') { const ch = childOf(bone), h0 = heads[bi], h1 = ch && idx.has(ch) ? heads[idx.get(ch)] : null; let u = 0.5;
      if (h1) { const ax = h1.clone().sub(h0), L2 = ax.lengthSq(); u = L2 > 0 ? v.clone().sub(h0).dot(ax) / L2 : 0.5; }
      part = part === 'arm' ? (u < sleeveCut ? 'jersey' : 'sleeve') : (u < sockCut ? 'pants' : 'socks'); }
    if (waistY != null && (k === 'Hips' || k === 'Spine') && Math.abs(v.y - waistY) < beltH * 0.5) part = 'belt';
    else if (waistY != null && k === 'Spine' && v.y < waistY - beltH * 0.5) part = 'pants';
    tally[part] = (tally[part] || 0) + 1;
    const kv = part === 'skin' ? skin : part === 'hand' ? (handColor ?? kit.hand ?? skin) : kit[part] ?? kit.jersey; c.set(kv === 'skin' ? skin : kv); col.set([c.r, c.g, c.b], i * 3);   // 유니폼 칸에 'skin' = 맨살(반소매)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh.geometry = g; mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.5 });
  mesh.castShadow = true; mesh.receiveShadow = true; return tally;
}

/* 붙이는 것 — 쉬는 자세 바인드 공간에서 만든 물건을 뼈 자식으로(로컬 = 뼈 역바인드 × 바인드 행렬) */
export function attachBind(mesh, boneKey, obj, bindMatrixOfObj) {
  const sk = mesh.skeleton, i = sk.bones.findIndex((b) => key(b.name) === boneKey); if (i < 0) return null;
  const local = sk.boneInverses[i].clone().multiply(bindMatrixOfObj);   // bindMatrixOfObj 는 이미 바인드 공간(partBox 와 같은 공간)
  obj.matrixAutoUpdate = true; local.decompose(obj.position, obj.quaternion, obj.scale); sk.bones[i].add(obj); return obj;
}
/* 부위 상자(바인드 공간) — 헬멧 · 등번호 크기 맞추기 */
export function partBox(mesh, keys) {
  const g = mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sk = mesh.skeleton, want = new Set(keys), box = new THREE.Box3(), v = V();
  for (let i = 0; i < pos.count; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    if (want.has(key(sk.bones[bi].name))) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix)); }
  return box;
}
function numTex(s, fg, line) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.font = '700 200px Oswald, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 18; g.strokeStyle = line; g.strokeText(s, 128, 140); g.fillStyle = fg; g.fillText(s, 128, 140); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/* 헬멧(타자 · 주자) 또는 모자(수비) · 등번호 · 글러브 — 캐릭터는 +z 를 보고 선 T-pose 라고 본다(Mixamo 기본) */
export function dress(mesh, kit, { helmet = false, flapSide = 1, number = null, glove = null, catcher = false, mask = false, unit = 1, hi = false, lift = 0 } = {}) {   // hi = 둥근 장비를 더 매끈하게(애니 판 · 단계 그림자에 각이 덜 보이게) · lift = 모자 · 헬멧 · 마스크를 위로(cm)
  const hb = partBox(mesh, ['Head', 'HeadTop_End']), hc = hb.getCenter(V()), hs = hb.getSize(V()), r = Math.max(hs.x, hs.z) * 0.56, M = new THREE.Matrix4(), out = [];
  const dark = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.42, metalness: 0.25 });
  if (mask) {   // 포수 · 주심 — 어두운 머리 덮개 + 얼굴 앞 철망(가로 3 · 세로 2)
    const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, hi ? 44 : 22, hi ? 28 : 14, 0, Math.PI * 2, 0, Math.PI * 0.62), dark); dome.castShadow = true; g.add(dome);
    for (let i = 0; i < 3; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(r * 1.25, r * 0.07, r * 0.07), dark); bar.position.set(0, -r * (0.18 + i * 0.3), r * 1.0); g.add(bar); }
    for (const s of [1, -1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(r * 0.07, r * 0.95, r * 0.07), dark); v.position.set(s * r * 0.3, -r * 0.45, r * 1.0); g.add(v); }
    M.makeTranslation(hc.x, hb.max.y - r * 0.8 + lift, hc.z); attachBind(mesh, 'Head', g, M); out.push(g);
  } else {
    const capMat = helmet ? new THREE.MeshPhysicalMaterial({ color: kit.cap, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }) : new THREE.MeshStandardMaterial({ color: kit.cap, roughness: 0.7 });
    const hat = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(r, hi ? 48 : 24, hi ? 28 : 14, 0, Math.PI * 2, 0, Math.PI * (helmet ? 0.56 : 0.5)), capMat); dome.castShadow = true; hat.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * (helmet ? 1.35 : 1.75), r * (helmet ? 1.35 : 1.75), r * 0.07, hi ? 48 : 24, 1, false, -0.62, 1.24), new THREE.MeshStandardMaterial({ color: kit.brim, roughness: 0.6 })); brim.position.y = 0.02 * r; hat.add(brim);
    if (helmet) { const flap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, hi ? 28 : 14, hi ? 20 : 10), capMat); flap.scale.set(0.55, 1.15, 1.05); flap.position.set(flapSide * r * 0.8, -r * 0.3, -r * 0.08); hat.add(flap); }
    M.makeTranslation(hc.x, hb.max.y - r * 0.78 + lift, hc.z - hs.z * 0.04); attachBind(mesh, 'Head', hat, M); out.push(hat);
  }
  if (catcher) {   // 포수 가슴 보호대(위 · 아래 두 장, 몸을 감싸는 굽은 판) · 정강이 보호대(반원통 + 무릎 덮개) — 짙은 남색, 뼈에 붙음
    const gear = new THREE.MeshStandardMaterial({ color: 0x232c3d, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
    for (const [bone, keys, top] of [['Spine2', ['Spine2'], 1], ['Spine1', ['Spine1', 'Spine'], 0]]) {
      const cb = partBox(mesh, keys), cs = cb.getSize(V()), cc = cb.getCenter(V()), rr = cs.z * 0.62, h = cs.y * (top ? 0.95 : 0.8);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, h, 18, 1, true, -1.05, 2.1), gear); plate.scale.set(cs.x * 0.36 / rr, 1, 1); plate.castShadow = true;
      M.makeTranslation(cc.x, cc.y + (top ? 0 : cs.y * 0.05), cc.z - rr * 0.35); attachBind(mesh, bone, plate, M); out.push(plate); }
    for (const s of ['Left', 'Right']) { const lb = partBox(mesh, [s + 'Leg']), ls = lb.getSize(V()), lc = lb.getCenter(V()), rr = Math.max(ls.x, ls.z) * 0.62;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 0.85, ls.y * 0.78, 14, 1, true, -1.2, 2.4), gear); shin.castShadow = true;
      M.makeTranslation(lc.x, lc.y + ls.y * 0.04, lc.z); attachBind(mesh, s + 'Leg', shin, M); out.push(shin);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(rr * 1.02, 12, 8, -1.2 + Math.PI / 2, 2.4, 0, Math.PI * 0.6), gear);
      M.makeTranslation(lc.x, lb.max.y - rr * 0.2, lc.z); attachBind(mesh, s + 'Leg', knee, M); out.push(knee); } }
  if (number != null) { const bb = partBox(mesh, ['Spine1', 'Spine2']), bs = bb.getSize(V()), w = bs.x * 0.42;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ map: numTex(String(number), kit.num || '#fff', kit.numLine || '#111'), transparent: true, alphaTest: 0.4, roughness: 0.8 }));
    M.makeRotationY(Math.PI).setPosition(bb.getCenter(V()).x, bb.min.y + bs.y * 0.62, bb.min.z - 0.004 * unit); attachBind(mesh, 'Spine2', pl, M); out.push(pl); }
  if (glove) { const gb = partBox(mesh, [glove + 'Hand']), gc = gb.getCenter(V()), gs = gb.getSize(V()), s = Math.max(gs.x, gs.y, gs.z);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(s * (catcher ? 0.62 : 0.55), hi ? 32 : 16, hi ? 24 : 12), new THREE.MeshStandardMaterial({ color: catcher ? 0x3a2618 : kit.glove || 0x6b3a1e, roughness: 0.6 })); gl.scale.set(1.15, 0.45, 1.0); gl.castShadow = true;
    M.makeTranslation(gc.x + Math.sign(gc.x || 1) * s * 0.35, gc.y - s * 0.1, gc.z); attachBind(mesh, glove + 'Hand', gl, M); out.push(gl); }
  return out;
}

/* ── 두 마디 IK ── 엉덩이 → 무릎 → 발목. 무릎이 원래 굽은 쪽(pole)을 지키며 발목을 target 으로. 세계 공간에서 돌린 뒤 로컬로 */
function aimChild(bone, childW, targetW) {
  const bp = bone.getWorldPosition(V()), a = childW.clone().sub(bp).normalize(), b = targetW.clone().sub(bp).normalize(); if (a.lengthSq() < 1e-12 || b.lengthSq() < 1e-12) return;
  const dq = new THREE.Quaternion().setFromUnitVectors(a, b), wq = bone.getWorldQuaternion(new THREE.Quaternion()), nq = dq.multiply(wq), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(nq)); bone.updateMatrixWorld(true);
}
export function twoBoneIK(upper, mid, end, target) {
  const A = upper.getWorldPosition(V()), B = mid.getWorldPosition(V()), C = end.getWorldPosition(V()), l1 = A.distanceTo(B), l2 = B.distanceTo(C);
  const to = target.clone().sub(A), d = Math.min(Math.max(to.length(), Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-4), dir = to.normalize();
  const pole = B.clone().sub(A); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-10) pole.set(0, 0, 1); pole.normalize();
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA)), Bn = A.clone().addScaledVector(dir, l1 * cosA).addScaledVector(pole, l1 * sinA);
  aimChild(upper, B, Bn); aimChild(mid, end.getWorldPosition(V()), A.clone().addScaledVector(dir, d));
}
/* 두 손 배트 — 아래 손(손잡이) → 위 손 방향으로, 두 손이 너무 붙으면 fallback 방향 */
export function batFrom(bottomW, topW, fallbackDir, gripGap = 0.09) { const d = topW.clone().sub(bottomW); const dir = d.length() > gripGap * 0.4 ? d.normalize() : fallbackDir.clone().normalize(); return { knob: bottomW.clone().addScaledVector(dir, -0.04), dir }; }
