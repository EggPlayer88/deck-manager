/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-13 02:10 · site/make_site.mjs 가 무대 life.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 선수 생기(12-12 사용자 '응, 만들어줘') — 매 화면 동작을 VRM 몸에 옮긴 뒤(sync) 덧붙임. 3D 파일은 그대로 · 코드만.
   ① 숨쉬기: 가슴 앞뒤 · 어깨 위아래를 아주 조금(선수마다 빠르기 · 위상이 다름)
   ② 시선: 고개(목 40% · 머리 나머지)와 눈이 목표(대개 공)를 따라감 — 가슴 기준 좌우 ±75° · 위 50° · 아래 40° 안, 무게 w
   ③ 머리카락: 남아 있는 J_Sec_Hair 뼈(용량을 줄일 때 흔들림 설정만 뺐음)에 가벼운 스프링 + 머리 공 충돌
   ④ 튐 잇기(12-12 2단계): 한 칸 사이에 엉덩이 자리 6cm · 회전 12° · 팔 마디 25° 넘게 '예상(앞 두 칸 속도로 이은 자리)'과 어긋나면
      그 차이를 덧대고 약 0.25초에 걸쳐 없앰(관성 잇기 · 임계 감쇠 (1 + t/τ)·e^(−t/τ) — 줄기 시작할 때 속도가 끊기지 않음) — 자세를 갑자기 바꾸는 곳이 부드러워짐.
      엉덩이 회전은 빠르게 달리는 동안(초속 2.5m 넘게) 걸지 않음(베이스를 도는 회전을 늦추면 몸이 발과 엇갈림).
      새로 잡은 뒤 두 칸이 쌓이기 전에는 걸지 않음(속도를 모르는 첫 칸에 달리던 사람을 붙잡던 것). 휘두르기 · 던지기 · 공 받기처럼 공과 맞물린 순간은 장면이 끔(inert:false)
   ⑤ 발 고정(12-12 2단계): 발목이 땅 높이(쉬는 자세 발목 + 3.5cm 안)이고 옆으로 0.8m/s 보다 느리면 그 자리에 붙잡고, 다리 두 마디 IK 로 닿게 함
      (무릎은 원래 굽는 쪽 · 발 회전은 원래 그대로) · 15cm 넘게 끌리면 그만큼만 따라감 · 떼면 0.12초에 풀림 · 몸이 초속 1.6m 넘게 달리면 새로 붙잡지 않음 · 장면이 끔(feet:false)
   경기 시각(tau)이 뒤로 가거나 0.25초 넘게 뛰면(장면 바뀜 · 다시 보기 · 시험용 seek) 시선 · 머리카락 · 잇기 · 발 상태를 새로 잡음(그 순간은 컷이라 안 보임).
   뼈 축: VRoid 몸은 쉬는 자세에서 뼈 회전이 없음 → 뼈 지역 축 = 몸 축(+Y 위 · +Z 앞). 눈 위치로 앞쪽 부호를 한 번 확인함 */
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), sc = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), qI = Q(), m1 = new THREE.Matrix4(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
const FWD = V(0, 0, 1), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
/* 머리카락 스프링: 가속 = K(쉬는 끝 − 끝) − C·속도 · 감쇠비 ≈ 0.5(한두 번 흔들리고 0.6초쯤에 멈춤) · 중력 0(다듬은 머리 모양 그대로) */
const HAIR = { K: 95, C: 9.5, STEP: 1 / 45 };
const LOOK = { yaw: 75 * RAD, up: 50 * RAD, down: 40 * RAD, neck: 0.4, tau: 0.07, eyeYaw: 14 * RAD, eyePitch: 10 * RAD };
const IN = { pos: 0.06, rot: 12 * RAD, limb: 25 * RAD, tau: 0.065, runV: 2.5 }, FOOT = { up: 0.035, speed: 0.8, body: 1.6, drag: 0.15, catchT: 0.06, inT: 0.06, outT: 0.12 };   /* body: 몸(엉덩이)이 이보다 빠르면(달리는 중) 붙잡지 않음 */
const INB = ['spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'rightShoulder', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand'];   /* 다리는 빼고(달리는 다리가 잇기에 걸려 발이 늦게 따라오던 것) — 다리는 발 고정이 맡음 */
const b1 = V(), b2 = V(), b3 = V(), b4 = V(), b5 = V(), b6 = V(), b7 = V(), b8 = V(), r1 = Q(), r2 = Q(), r3 = Q(), r4 = Q(), r5 = Q(), r6 = Q();
/* 단위 사원수 q 의 r 제곱(같은 축 · 각도 r 배) */
function qPow(q, r, out) { const w = clamp(q.w, -1, 1), sg = w < 0 ? -1 : 1, s = Math.sqrt(Math.max(0, 1 - w * w)), ang = 2 * Math.acos(Math.abs(w));
  if (s < 1e-6 || ang < 1e-7) return out.identity(); const h = ang * r / 2, sh = Math.sin(h); return out.set(q.x * sg / s * sh, q.y * sg / s * sh, q.z * sg / s * sh, Math.cos(h)); }
const qAng = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b))));
/* 덧댄 차이가 남는 몫(덧댄 뒤 t초) — 임계 감쇠: 처음 기울기 0 이라 덧대는 순간의 속도가 그대로 이어짐 · 0.1초 50% · 0.2초 16% · 0.3초 4% */
const fall = (t) => { const x = t / IN.tau; return x > 14 ? 0 : (1 + x) * Math.exp(-x); };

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
  /* ④ 잇기 뼈 · ⑤ 다리 */
  L.hips = vb.hips || null; L.in = { ok: false, n: 0, p0: V(), p1: V(), q0: Q(), q1: Q(), op: V(), oq: Q(), age: 9, qage: 9, dt1: 1 / 30, bones: INB.map((h) => vb[h]).filter(Boolean).map((b) => ({ b, q0: Q(), q1: Q(), o: Q(), age: 9 })) };
  L.legs = []; for (const sd of ['left', 'right']) { const up = vb[sd + 'UpperLeg'], low = vb[sd + 'LowerLeg'], foot = vb[sd + 'Foot']; if (up && low && foot) L.legs.push({ up, low, foot, a: V(), pa: V(), lock: V(), fq: Q(), has: false, on: false, w: 0 }); }
  /* 쉬는 자세 발목 높이(묶음 자세 행렬의 역 · 몸 크기) */
  L.ankle = 0.08; const f0 = vb.leftFoot; if (f0) { let sk = null; root.traverse((x) => { if (!sk && x.isSkinnedMesh && x.skeleton && x.skeleton.bones.includes(f0)) sk = x.skeleton; });
    if (sk) { const i = sk.bones.indexOf(f0), mw = sk.boneInverses[i].clone().invert(); L.ankle = Math.max(0.03, mw.elements[13] * (root.scale.y || 1)); } }
  return L;
}

/* ④ 관성 잇기 — 동작을 옮긴 바로 뒤(다른 덧붙이기 전)에. 덧댄 차이(op · oq · o)는 덧댄 순간 값이고, 보이는 몫은 fall(지난 시간) */
function inertial(L, dt, jump, on) {
  const S = L.in, hips = L.hips; if (!hips) return;
  const hp = posOf(hips, b1), hq = quatOf(hips, r1);
  if (jump || !S.ok) { S.p0.copy(hp); S.p1.copy(hp); S.q0.copy(hq); S.q1.copy(hq); S.op.set(0, 0, 0); S.oq.identity(); S.age = S.qage = 9; S.n = 0;
    for (const x of S.bones) { x.q0.copy(x.b.quaternion); x.q1.copy(x.b.quaternion); x.o.identity(); x.age = 9; } S.dt1 = 1 / 30; S.ok = true; return; }
  const r = dt > 0 ? dt / Math.max(1e-4, S.dt1) : 0, use = on !== false && S.n >= 1;   /* 새로 잡은 뒤 첫 칸은 앞 속도를 몰라 걸지 않음 */
  if (dt > 0) {
    S.age += dt; S.qage += dt;
    b2.copy(S.p1).sub(S.p0).multiplyScalar(r).add(S.p1); b3.copy(hp).addScaledVector(S.op, fall(S.age));   /* 예상 · 그냥 두면 보일 자리 */
    /* 문턱 = max(고정값, 지난 한 칸 움직임 × 2.2) — 달리기처럼 원래 크게 오가는 것(방향이 바뀌면 예상과 많이 어긋남)은 튐으로 안 봄 */
    if (use && b3.distanceTo(b2) > Math.max(IN.pos, 2.2 * S.p1.distanceTo(S.p0) * r)) { S.op.copy(b2).sub(hp); S.age = 0; }
    r2.copy(S.q0).invert().multiply(S.q1); qPow(r2, r, r3); r4.copy(S.q1).multiply(r3); r5.copy(qI).slerp(S.oq, fall(S.qage)).multiply(hq);
    /* 엉덩이 회전은 빠르게 달릴 때(초속 2.5m 넘게) 걸지 않음 — 베이스를 돌며 꺾는 것처럼 원래 빠른 회전을 늦추면 몸이 발과 엇갈림 */
    const run = Math.hypot(S.p1.x - S.p0.x, S.p1.z - S.p0.z) / Math.max(1e-4, S.dt1) > IN.runV;
    if (use && !run && qAng(r5, r4) > Math.max(IN.rot, 2.2 * qAng(S.q0, S.q1) * r)) { S.oq.copy(r4).multiply(r6.copy(hq).invert()); S.qage = 0; }
    for (const x of S.bones) { const q = x.b.quaternion; x.age += dt; r2.copy(x.q0).invert().multiply(x.q1); qPow(r2, r, r3); r4.copy(x.q1).multiply(r3); r5.copy(qI).slerp(x.o, fall(x.age)).multiply(q);
      if (use && qAng(r5, r4) > Math.max(IN.limb, 2.2 * qAng(x.q0, x.q1) * r)) { x.o.copy(r4).multiply(r6.copy(q).invert()); x.age = 0; } } }
  let moved = false; const fp = fall(S.age), fq = fall(S.qage);
  if (fp > 1e-4 && S.op.lengthSq() > 1e-8) { hips.parent.matrixWorld.decompose(b4, r2, sc); b5.copy(S.op).multiplyScalar(fp).applyQuaternion(r2.invert()).divideScalar(sc.x || 1); hips.position.add(b5); moved = true; }
  if (fq > 1e-4 && Math.abs(S.oq.w) < 0.9999999) { hips.updateMatrixWorld(false); rotWorld(hips, r5.copy(qI).slerp(S.oq, fq)); moved = true; }
  for (const x of S.bones) { const f = fall(x.age); if (f > 1e-4 && Math.abs(x.o.w) < 0.9999999) { x.b.quaternion.premultiply(r5.copy(qI).slerp(x.o, f)); moved = true; } }
  if (moved) refresh(hips);
  if (dt > 0) { S.p0.copy(S.p1); posOf(hips, S.p1); S.q0.copy(S.q1); quatOf(hips, S.q1); for (const x of S.bones) { x.q0.copy(x.q1); x.q1.copy(x.b.quaternion); } S.dt1 = dt; S.n++; }
}

/* ⑤ 발 고정 — 다리 두 마디 IK(무릎은 원래 굽는 쪽 · 발 세상 회전은 원래대로) */
function ikLeg(g, T) {
  const H = posOf(g.up, b1), K = posOf(g.low, b2), A = posOf(g.foot, b3), a = H.distanceTo(K), b = K.distanceTo(A);
  const d = clamp(H.distanceTo(T), Math.abs(a - b) + 1e-3, a + b - 1e-3), u = b4.copy(T).sub(H).normalize(), Tt = b5.copy(H).addScaledVector(u, d);
  const pole = b6.copy(K).sub(H); pole.addScaledVector(u, -pole.dot(u)); if (pole.lengthSq() < 1e-10) return; pole.normalize();
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), K2 = b7.copy(H).addScaledVector(u, a * ca).addScaledVector(pole, a * sa);
  quatOf(g.foot, g.fq);
  r1.setFromUnitVectors(b8.copy(K).sub(H).normalize(), b6.copy(K2).sub(H).normalize()); rotWorld(g.up, r1); refresh(g.up);
  const K3 = posOf(g.low, b2), A3 = posOf(g.foot, b3); r1.setFromUnitVectors(b8.copy(A3).sub(K3).normalize(), b6.copy(Tt).sub(K3).normalize()); rotWorld(g.low, r1); refresh(g.low);
  quatOf(g.foot.parent, r2); g.foot.quaternion.copy(r2.invert().multiply(g.fq)); refresh(g.foot);
}
function feet(m, L, dt, jump, on) {
  const gy = m.wrap.position.y, S = L.in, hv = S && S.ok ? Math.hypot(S.p1.x - S.p0.x, S.p1.z - S.p0.z) / Math.max(1e-4, S.dt1) : 0, slow = hv < FOOT.body;
  for (const g of L.legs) {
    posOf(g.foot, g.a); const sp = !jump && g.has && dt > 0 ? Math.hypot(g.a.x - g.pa.x, g.a.z - g.pa.z) / dt : (g.on ? 0 : 9); g.pa.copy(g.a); g.has = true;
    const contact = on !== false && !jump && slow && g.a.y < gy + L.ankle + FOOT.up && sp < FOOT.speed;
    if (jump) { g.on = false; g.w = 0; continue; }
    if (contact) { if (!g.on) { g.on = true; g.lock.copy(g.a); }
      const dx = g.a.x - g.lock.x, dz = g.a.z - g.lock.z; if (Math.hypot(dx, dz) > FOOT.drag && dt > 0) { const kk = 1 - Math.exp(-dt / FOOT.catchT); g.lock.x += dx * kk; g.lock.z += dz * kk; }
      if (dt > 0) g.w = Math.min(1, g.w + dt / FOOT.inT); }
    else { g.on = false; if (dt > 0) g.w = Math.max(0, g.w - dt / FOOT.outT); }
    if (g.w <= 0.001) continue;
    const T = b8.set(g.lock.x, g.a.y, g.lock.z).lerp(g.a, 1 - smooth(g.w)); if (T.distanceToSquared(g.a) < 1e-7) continue;
    const Tc = T.clone(); ikLeg(g, Tc);
  }
}

/* 한 사람 덧붙이기 — o = { tau, look(Vector3|null), w(0 ~ 1), breath(0 ~ 1), hair(bool), inert(bool — 튐 잇기), feet(bool — 발 고정), name } */
export function post(m, o) {
  let L = m._life; if (L === undefined) L = m._life = build(m, o.name || '') || null; if (!L) return;
  const tau = o.tau, dt0 = L.tau == null ? null : tau - L.tau, jump = dt0 == null || dt0 < -1e-4 || dt0 > 0.25, dt = jump ? 0 : Math.max(0, dt0); L.tau = tau;
  inertial(L, dt, jump, o.inert);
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
  feet(m, L, dt, jump, o.feet);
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
