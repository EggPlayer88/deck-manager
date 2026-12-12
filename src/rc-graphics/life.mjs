/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-12 09:59 · site/make_site.mjs 가 무대 life.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 선수 생기(12-12 사용자 '응, 만들어줘') — 매 화면 동작을 VRM 몸에 옮긴 뒤(sync) 덧붙임. 3D 파일은 그대로 · 코드만.
   ① 숨쉬기: 가슴 앞뒤 · 어깨 위아래를 아주 조금(선수마다 빠르기 · 위상이 다름)
   ② 시선: 고개(목 40% · 머리 나머지)와 눈이 목표(대개 공)를 따라감 — 가슴 기준 좌우 ±75° · 위 50° · 아래 40° 안, 무게 w
   ③ 머리카락: 남아 있는 J_Sec_Hair 뼈(용량을 줄일 때 흔들림 설정만 뺐음)에 가벼운 스프링 + 머리 공 충돌
   경기 시각(tau)이 뒤로 가거나 0.25초 넘게 뛰면(장면 바뀜 · 다시 보기 · 시험용 seek) 시선 · 머리카락 상태를 새로 잡음(그 순간은 컷이라 안 보임).
   뼈 축: VRoid 몸은 쉬는 자세에서 뼈 회전이 없음 → 뼈 지역 축 = 몸 축(+Y 위 · +Z 앞). 눈 위치로 앞쪽 부호를 한 번 확인함 */
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), sc = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), qI = Q(), m1 = new THREE.Matrix4(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
const FWD = V(0, 0, 1), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
/* 머리카락 스프링: 가속 = K(쉬는 끝 − 끝) − C·속도 · 감쇠비 ≈ 0.5(한두 번 흔들리고 0.6초쯤에 멈춤) · 중력 0(다듬은 머리 모양 그대로) */
const HAIR = { K: 95, C: 9.5, STEP: 1 / 45 };
const LOOK = { yaw: 75 * RAD, up: 50 * RAD, down: 40 * RAD, neck: 0.4, tau: 0.07, eyeYaw: 14 * RAD, eyePitch: 10 * RAD };

function hashF(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }
const posOf = (o, out) => out.setFromMatrixPosition(o.matrixWorld);
const quatOf = (o, out) => { o.matrixWorld.decompose(a5, out, sc); return out; };
/* 뼈를 세상 회전 d 만큼 더 돌림: 세상' = d · 세상 → 지역' = 부모⁻¹ · d · 부모 · 지역 (부모 행렬은 최신이어야 함) */
function rotWorld(b, d) { quatOf(b.parent, q3); q4.copy(q3).invert().multiply(d).multiply(q3); b.quaternion.premultiply(q4); }
const refresh = (b) => b.updateMatrixWorld(true);   /* 그 뼈 아래 모두(팔 · 목 · 머리 · 머리카락) 행렬 다시 */

function build(m, name) {
  const vb = m.vb || {}, root = m.vroot; if (!root || !vb.head || !vb.neck) return null;
  const chest = vb.upperChest || vb.chest || vb.spine, head = vb.head, by = (n) => root.getObjectByName(n);
  const L = { k: 0.9 + 0.2 * hashF(name + 'k'), ph: 6.283 * hashF(name + 'p'), tau: null, ys: 0, ps: 0, chest, head, neck: vb.neck, ls: vb.leftShoulder, rs: vb.rightShoulder, eyes: [], joints: [], leaves: [], fwd: 1, cen: V(), R: 0, rest: true };
  for (const n of ['J_Adj_L_FaceEye', 'J_Adj_R_FaceEye']) { const b = by(n); if (b) L.eyes.push({ b, q0: b.quaternion.clone() }); }
  /* 앞쪽 부호: 눈은 머리 뼈보다 앞 — 머리 지역 좌표의 z 가 + 면 +Z 가 앞 */
  if (L.eyes.length) { m1.copy(head.matrixWorld).invert(); const e = V(); for (const x of L.eyes) e.add(posOf(x.b, a1).applyMatrix4(m1)); if (e.z < 0) L.fwd = -1; }
  /* 머리카락 마디: 이름이 J_Sec_Hair · 자식 뼈가 있는 것만 흔듦(끝 뼈는 부모를 따라감) */
  const isHair = (x) => /^J_Sec_Hair/.test(x.name || '');
  root.traverse((x) => { if (!isHair(x)) return; const kid = x.children.find(isHair);
    if (kid) L.joints.push({ b: x, kid, q0: x.quaternion.clone(), len: 0, tail: V(), vel: V(), on: false }); else L.leaves.push({ b: x, q0: x.quaternion.clone() }); });
  /* 머리 공(충돌): 머리카락 뿌리(부모가 머리카락이 아닌 마디)들의 가운데 · 평균 거리의 0.92배 — 머리 지역 좌표 */
  m1.copy(head.matrixWorld).invert(); const roots = L.joints.filter((j) => !isHair(j.b.parent)).map((j) => posOf(j.b, V()).applyMatrix4(m1));
  if (roots.length >= 3) { for (const r of roots) L.cen.add(r); L.cen.multiplyScalar(1 / roots.length); let s = 0; for (const r of roots) s += r.distanceTo(L.cen); L.R = 0.92 * s / roots.length; }
  return L;
}

/* 한 사람 덧붙이기 — o = { tau, look(Vector3|null), w(0 ~ 1), breath(0 ~ 1), hair(bool), name } */
export function post(m, o) {
  let L = m._life; if (L === undefined) L = m._life = build(m, o.name || '') || null; if (!L) return;
  const tau = o.tau, dt0 = L.tau == null ? null : tau - L.tau, jump = dt0 == null || dt0 < -1e-4 || dt0 > 0.25, dt = jump ? 0 : Math.max(0, dt0); L.tau = tau;
  /* ① 숨쉬기 — 몸 축(감싸개)의 오른쪽 · 앞 축으로 가슴 · 어깨를 조금 */
  const br = o.breath ?? 1; if (br > 0.01 && L.chest) {
    q1.copy(m.wrap.quaternion); const s = Math.sin(6.283 * 0.27 * L.k * tau + L.ph), ins = 0.5 + 0.5 * s;
    a1.copy(RIGHT).applyQuaternion(q1); q2.setFromAxisAngle(a1, -1.3 * RAD * s * br); rotWorld(L.chest, q2);
    a2.copy(FWD).applyQuaternion(q1); if (L.ls) { q2.setFromAxisAngle(a2, -0.9 * RAD * ins * br); rotWorld(L.ls, q2); } if (L.rs) { q2.setFromAxisAngle(a2, 0.9 * RAD * ins * br); rotWorld(L.rs, q2); }
    refresh(L.chest); }
  /* ② 시선 */
  const w0 = o.look ? clamp(o.w ?? 1, 0, 1) : 0;
  if (w0 > 0.01) {
    const eyeP = L.eyes.length ? posOf(L.eyes[0].b, a1).add(posOf(L.eyes[L.eyes.length - 1].b, a2)).multiplyScalar(0.5) : posOf(L.head, a1);
    const d = a3.copy(o.look).sub(eyeP); if (d.lengthSq() > 1e-6) { d.normalize();
      quatOf(L.chest, q1); const dl = a4.copy(d).applyQuaternion(q2.copy(q1).invert()); if (L.fwd < 0) { dl.x = -dl.x; dl.z = -dl.z; }
      let yaw = Math.atan2(dl.x, dl.z), pitch = Math.asin(clamp(dl.y, -1, 1));
      const behind = 1 - smooth((Math.abs(yaw) - 100 * RAD) / (40 * RAD)); yaw = clamp(yaw, -LOOK.yaw, LOOK.yaw); pitch = clamp(pitch, -LOOK.down, LOOK.up);
      if (jump) { L.ys = yaw; L.ps = pitch; } else { const k = 1 - Math.exp(-dt / LOOK.tau); L.ys += (yaw - L.ys) * k; L.ps += (pitch - L.ps) * k; }
      const w = w0 * behind;
      if (w > 0.01) {
        const cy = Math.cos(L.ps); a4.set(Math.sin(L.ys) * cy * L.fwd, Math.sin(L.ps), Math.cos(L.ys) * cy * L.fwd).applyQuaternion(q1);   /* 가슴 기준 고개 방향(세상) */
        quatOf(L.head, q2); a2.copy(FWD).multiplyScalar(L.fwd).applyQuaternion(q2); q3.setFromUnitVectors(a2, a4); q4.copy(qI).slerp(q3, LOOK.neck * w);
        const dN = q4.clone(); rotWorld(L.neck, dN); refresh(L.neck);
        quatOf(L.head, q2); a2.copy(FWD).multiplyScalar(L.fwd).applyQuaternion(q2); q3.setFromUnitVectors(a2, a4); const fh = (w - LOOK.neck * w) / Math.max(1e-3, 1 - LOOK.neck * w);
        q4.copy(qI).slerp(q3, clamp(fh, 0, 1)); const dH = q4.clone(); rotWorld(L.head, dH); refresh(L.head);
        /* 눈: 고개로 못 다 간 나머지(머리 기준) */
        if (L.eyes.length) { quatOf(L.head, q2); const dh = a2.copy(d).applyQuaternion(q2.invert()); if (L.fwd < 0) { dh.x = -dh.x; dh.z = -dh.z; }
          const ey = clamp(Math.atan2(dh.x, dh.z), -LOOK.eyeYaw, LOOK.eyeYaw) * w, ep = clamp(Math.asin(clamp(dh.y, -1, 1)), -LOOK.eyePitch, LOOK.eyePitch) * w;
          eu.set(-ep * L.fwd, ey, 0, 'YXZ'); q2.setFromEuler(eu); for (const x of L.eyes) { x.b.quaternion.copy(x.q0).multiply(q2); refresh(x.b); } } } } }
  else if (L.eyes.length) for (const x of L.eyes) { x.b.quaternion.copy(x.q0); refresh(x.b); }
  /* ③ 머리카락 */
  if (!o.hair || !L.joints.length) { if (!L.rest) { for (const j of L.joints) { j.b.quaternion.copy(j.q0); j.on = false; } refresh(L.head); L.rest = true; } return; }
  L.rest = false;
  const n = dt > 0 ? Math.min(4, Math.ceil(dt / HAIR.STEP)) : 0, h = n ? dt / n : 0;
  const cen = L.R > 0 ? a6.copy(L.cen).applyMatrix4(L.head.matrixWorld) : null; L.head.matrixWorld.decompose(a5, q1, sc); const R = L.R * sc.x;
  for (const j of L.joints) {
    const b = j.b; b.quaternion.copy(j.q0); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
    const hp = posOf(b, a1), rt = a2.copy(j.kid.position).applyMatrix4(b.matrixWorld);   /* 쉬는 자세의 끝 */
    if (!j.len) j.len = rt.distanceTo(hp) || 0.01;
    if (jump || !j.on) { j.tail.copy(rt); j.vel.set(0, 0, 0); j.on = true; }
    else for (let i = 0; i < n; i++) {
      a3.copy(rt).sub(j.tail).multiplyScalar(HAIR.K).addScaledVector(j.vel, -HAIR.C); j.vel.addScaledVector(a3, h); j.tail.addScaledVector(j.vel, h);
      a4.copy(j.tail).sub(hp).normalize(); j.tail.copy(hp).addScaledVector(a4, j.len); j.vel.addScaledVector(a4, -j.vel.dot(a4));   /* 길이 그대로 · 길이 방향 속도 뺌 */
      if (cen) { a3.copy(j.tail).sub(cen); const dd = a3.length(); if (dd < R && dd > 1e-5) { a3.multiplyScalar(1 / dd); j.tail.copy(cen).addScaledVector(a3, R); const vin = j.vel.dot(a3); if (vin < 0) j.vel.addScaledVector(a3, -vin); } } }
    a3.copy(rt).sub(hp).normalize(); a4.copy(j.tail).sub(hp).normalize(); q2.setFromUnitVectors(a3, a4);
    quatOf(b.parent, q3); q4.copy(q3).invert().multiply(q2).multiply(q3); b.quaternion.copy(q4).multiply(j.q0); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
  }
  for (const x of L.leaves) { const b = x.b; b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); }
}
