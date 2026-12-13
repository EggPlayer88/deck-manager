/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-13 02:10 · site/make_site.mjs 가 무대 scene_auto.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D — 자동 장면: 엔진 경기(api.public_view) 한 판 + 타석 번호 → play_plan.mjs 대본대로 선수 · 공 · 카메라 · 화면 글자.
   ?scene=auto&g=<경기 json(game · me · opp)>&n=<plays 순번>. 같은 (씨앗, n) = 같은 그림. 손 대본 장면(scene_hr · k · 1b · 2b · go · dp · fo · bb)의 동작 · 카메라 틀을 일반화.
   τ(tau) = 경기 시간(초) · 투구 놓는 때 1.2초. 결과(점수 · 주자 · 아웃)는 엔진 그대로, 공 길 · 몸 움직임은 대본(물리로 셈). */
import { planPlay, RIG, TEAM_COL, POS_KO, atPts, short, BASE_XZ, BAG1, basesText, DIVE } from './play_plan.mjs';
import { hash32 } from './field_geom.mjs';
import { kitOf } from './club_kits.mjs';
import * as LIFE from './life.mjs';

/* 사이트 모듈(12-08): prepare(경기, n, 사진 · 아이콘) → { PLAN, CLIPS, STAGE, setup, glyphs } — 창을 열 때마다 새로 만든다(한 페이지에서 여러 번).
   무대 index.html(?scene=auto&g=…&n=…)은 맨 아래 '무대 페이지' 부분이 주소로 경기를 읽어 같은 prepare 를 부른다(사이트 판은 그 부분을 뺌 — site/make_site.mjs).
   X = { photoMap: { 카드: 주소 } (무대) | photo(사진 이름, 카드 구단) → 주소 (사이트), icons: { '타|스킬': [번호, 등급] }, iconDir: 아이콘 폴더 } */
export function prepare(J, nIn, X = {}) {
const GAME = J.game || J, ME = J.me || { team: '기아' }, OPP = J.opp || { team: '한화' };
const N0 = nIn ?? GAME.plays.findIndex((p) => p.ev === 'HR');
const PLAN = planPlay(GAME, N0, { me: ME, opp: OPP });
if (!PLAN.ok) throw new Error('자동 장면 대본 실패 — ' + PLAN.why);
const PHOTO = X.photoMap || photoMapOf(GAME, PLAN, X.photo);
const ICONS = X.icons || {}, ICON_DIR = X.iconDir || 'a/l/';
const NEED_TH = ['go', 'dp', '1b', '2b', '3b', 'e', 'sb'].includes(PLAN.kind) || PLAN.throws.length > 0, PO0 = ['k', 'bb', 'hbp', 'sb'].includes(PLAN.kind);
const SLIDE_CLIPS = [...PLAN.runners, PLAN.batter].filter((r) => r && r.slide).map((r) => r.slide.clip);   /* 슬라이딩(Running Slide · Soccer Tackle) */
const DIVES = Object.values(PLAN.fielders).flatMap((q) => q.acts).map((a) => a.dive || (a.type === 'dive' ? a : null)).filter(Boolean);   /* 다이빙(Goalkeeper Diving Save) */
if (DIVES.length) SLIDE_CLIPS.push(DIVE.clip);
const CLIPS = [...new Set([PLAN.swing && PLAN.swing.clip, PO0 ? 'Baseball Strike' : null, PLAN.kind === 'k' ? 'Baseball Walk Out' : null, NEED_TH ? 'Throw Object' : null, PLAN.kind === 'bb' || PLAN.kind === 'hbp' ? 'Jogging' : null, ...SLIDE_CLIPS].filter(Boolean))];   /* 삼진 · 볼넷 · 몸에 맞는 공 · 도루는 헛스윙 동작으로 타석 자리를 맞추므로 늘 받음 */
/* 응원석 · 관중 색 — 원정(내 덱) = 왼쪽 외야 응원석, 홈 = 나머지(무대 index.html 이 관중석을 만들기 전에 읽음) */
const hx = (s) => parseInt(String(s).slice(1), 16), rgb = (s) => { const h = hx(s); return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }, dark = (s, k) => { const [r, g, b] = rgb(s); return (Math.round(r * k * 255) << 16) | (Math.round(g * k * 255) << 8) | Math.round(b * k * 255); };
const COL = [TEAM_COL[PLAN.clubs[0]] || '#2f6fb5', TEAM_COL[PLAN.clubs[1]] || '#c0392b'];
const STAGE = { standAway: rgb(COL[0]).map((v) => v * 0.48 + 0.02), standHome: rgb(COL[1]).map((v) => v * 0.5 + 0.02),
  awayCols: [hx(COL[0]), hx(COL[0]), hx(COL[0]), 0x1a1a1a, 0xf0f0f0, dark(COL[0], 0.75), 0xffffff], homeCols: [hx(COL[1]), hx(COL[1]), 0xf0f0f0, 0x222222, 0xffffff, 0xd9d9d9, dark(COL[1], 0.75), 0x111111, 0x9aa3ad] };

async function setup(C) {
  const { V, GOLD, clamp, lerp, smooth, ease, out3, back, hM, pathAt, pathDir, pLen, distRun, angTo, MX, CLIP, RUN_V, JOG_V, MU, KIT, VB, SK, Man, hipsXZ, shiftHips, placeAround, handBat, o2, IMG, rr, txt, pill, scoreBug, wpChip, card, skillCut, bigText, batFly, ikHand, pocketOf, arc } = C;
  const U = C.U || (() => false), UE = C.UE || (() => {}), uik = C.uik || (() => 1);   /* 폰 글자 배율(무대 index.html) */
  const P = PLAN, T = P.T, K = P.kind, inField = (v, m = 0.9) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.x, v.z), lim = 98 + 24 * Math.cos(2 * a) - m; if (r > lim && Math.abs(a) < Math.PI / 4 + 0.05) v.multiplyScalar(lim / r); return v; }, xz = (a) => V(a[0], 0, a[1]), yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), hs = (s) => hash32(P.seed + '|' + P.n + '|' + s);
  /* ───────── 유니폼 — 10개 구단(club_kits.mjs · 12-08 시안): 홈 = 흰 바탕 + 구단 색, 원정 = 구단 색 바탕, 가슴 글자는 구단 이름. 모르는 구단만 예전처럼 색으로 ───────── */
  const kitFor = (club, isHome) => { const k = kitOf(club, isHome); if (k) return k;
    const c = hx(TEAM_COL[club] || (isHome ? '#c0392b' : '#2f6fb5'));
    return isHome ? { jersey: 0xf2f2ef, sleeve: c, pants: 0xeeeeea, socks: c, shoe: 0x141414, belt: c, cap: c, brim: c, glove: 0x2b2b2b, num: TEAM_COL[club] || '#333333', numLine: '#1c1c1c' }
      : { jersey: c, sleeve: c, pants: 0xa3a8b0, socks: c, shoe: 0x141414, belt: 0x111111, cap: c, brim: c, hand: 0xf6f6f6, num: '#ffffff', numLine: '#111111' }; };
  const KO = kitFor(P.clubs[P.off], P.off === 1), KD = kitFor(P.clubs[P.def], P.def === 1);
  /* 좌타 · 좌투 — 동작을 좌우로 뒤집은 사본(mx_rig.mirrorClip) · 타자 쪽 카메라도 x 를 뒤집음 */
  const MIR = P.bat.side === 'L', PMIR = P.pit.side === 'L', PITCH0 = 'Baseball Pitching (Pitching A Baseball)', mN = (n) => n + '_L', mx = MIR ? -1 : 1;
  if (MIR) for (const n of ['Baseball Idle', 'Baseball Strike', 'Baseball Walk Out', 'Baseball Hit (Single)', 'Baseball Hit (Homerun)']) if (CLIP[n] && !CLIP[mN(n)]) CLIP[mN(n)] = MX.mirrorClip(CLIP[n], C.BASE, C.REST);
  if (PMIR && !CLIP[mN(PITCH0)]) CLIP[mN(PITCH0)] = MX.mirrorClip(CLIP[PITCH0], C.BASE, C.REST);
  if (DIVES.some((D) => D.mir) && CLIP[DIVE.clip] && !CLIP[DIVE.clip + '_L']) CLIP[DIVE.clip + '_L'] = MX.mirrorClip(CLIP[DIVE.clip], C.BASE, C.REST);   /* 왼쪽(포핸드) 다이빙 */
  const bN = (n) => (MIR && n && CLIP[mN(n)] ? mN(n) : n), XV = (x, y, z) => V(x * mx, y, z), RELH = PMIR ? 'LeftHandMiddle1' : 'RightHandMiddle1';
  const handBatX = (m) => { const h = handBat(m); if (!MIR) return h; const Rr = (k) => m.at('Right' + k), kr = Rr('HandIndex1').sub(Rr('HandPinky1')).normalize(), cr = ['Hand', 'HandMiddle1', 'HandIndex1', 'HandPinky1'].reduce((a, k) => a.add(Rr(k)), V()).multiplyScalar(0.25); return { two: h.two, one: { G: cr.clone().addScaledVector(kr, 0.045), D: kr } }; };
  /* 몸(VRoid 8명) — 화면에 함께 나오는 주인공들은 서로 다른 몸 */
  const used = new Set(), vvOf = (card, key) => { let v = hash32(card || 'x') % 8; if (key) { for (let i = 0; i < 8 && used.has(v); i++) v = (v + 1) % 8; used.add(v); } return v; }, skOf = (card) => SK[hash32((card || 'x') + 's') % SK.length];
  const mk = (kit, card, o, key) => new Man(kit, Object.assign({ skin: skOf(card), hand: skOf(card), vv: vvOf(card, key) }, o));
  const P_BAT = mk(KO, P.bat.card, { helmet: true, flapSide: MIR ? -1 : 1, number: 1 + (hash32(P.bat.card) % 59), eyeBlack: true }, true);
  const P_PIT = mk(KD, P.pit.card, { glove: PMIR ? 'Right' : 'Left' }, true);
  const hero = P.heroCard && P.heroCard !== P.bat.card && P.heroCard !== P.pit.card ? P.heroCard : null;
  const FPOS = ['C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF'], F = {};
  F.P = { p: P_PIT, d: P.fielders.P, pos: 'P', ph: 0.3 };
  for (const q of FPOS) { const d = P.fielders[q]; F[q] = { pos: q, d, ph: (hash32(q) % 97) / 30, p: mk(KD, d.card || q, q === 'C' ? { glove: 'Left', catcher: true, mask: true } : { glove: 'Left' }, d.card === hero || q === 'C') }; }
  const RUN = P.runners.map((r, i) => ({ r, ph: 0.4 + i * 0.9, p: mk(KO, r.card, { helmet: true, flapSide: r.from === 2 ? -1 : 1 }, true) }));
  const UM = P.umps.map((u, i) => ({ u, p: mk(KIT.UMP, 'ump' + i, i === 0 ? { mask: true } : {}, false) }));
  const MEN_ALL = [P_BAT, ...FPOS.map((q) => F[q].p), P_PIT, ...RUN.map((x) => x.p), ...UM.map((x) => x.p)];
  MEN_ALL.forEach((m, i) => { m.idleK = 0.88 + 0.24 * ((i * 0.618034 + 0.31) % 1); });   /* 12-12 생기: 대기 동작 빠르기를 사람마다 조금씩(무대 Man.pose 가 'Goalkeeper Idle' 시각에 곱함) */
  const MEN = { P_BAT, P_PIT, P_CAT: F.C.p, P_UMP: UM[0] && UM[0].p }; for (const q of FPOS) MEN['F_' + q] = F[q].p; RUN.forEach((x, i) => (MEN['R' + (i + 1)] = x.p));
  const heroMan = () => (P.heroCard === P.bat.card ? P_BAT : P.heroCard === P.pit.card ? P_PIT : (Object.values(F).find((f) => f.d.card === P.heroCard) || F.P).p);

  /* ───────── 공통 움직임 — 뛰다 서기(멈출 거리 sStop 또는 멈출 때 stopAt) ───────── */
  /* 12-12 생기 2: 길 끝에서 달리던 속도 그대로 한 칸 만에 서던 것(멈추며 넘칠 거리를 잘라냄) → 끝에서 D m 앞부터 지수로 느려져 원래 자리(끝)에 정확히 섬
     (12-13: 처음 판은 끝을 지나 0.25 ~ 0.35m 밀려 서서 베이스 · 맡은 자리에서 벗어났음 → 고침) */
  const softEnd = (L, s, D) => { D = Math.min(D, Math.max(L, 1e-3)); return s <= L - D ? s : L - D * Math.exp(-(s - L + D) / D); };
  function runM(u, v, k, sStop, dec = 6, tStop = null) { if (u <= 0) return { s: 0, w: 0, tt: 0 };
    let t1 = C.runTime ? C.runTime(sStop, v, k) : 0; if (tStop != null && tStop < t1) t1 = Math.max(0, tStop);
    if (u <= t1) return { s: distRun(u, v, k), w: 0, tt: 0 };
    const s1 = distRun(t1, v, k), v1 = v * (1 - Math.exp(-t1 / k)), tS = v1 / dec, q = Math.min(u - t1, tS); return { s: s1 + v1 * q - 0.5 * dec * q * q, w: smooth((u - t1) / (tS + 0.25)), tt: u - t1 }; }
  const endPose = (m, e, tt, ph = 0) => (e === 'cheer' ? m.pose('Cheering', tt + ph * 0.3, true) : e === 'disappointed' ? m.pose('Disappointed', Math.max(0, tt * 0.85 + ph * 0.1)) : m.pose('Goalkeeper Idle', tt + ph * 3 + 10, true));
  /* a → b 로 뛰어 서기(손 대본 runTo 와 같은 꼴, 끝 자세 고름) */
  function runTo(m, a, b, t0, v, lookP, endE, tau, ph = 0, endT0 = null) { const d = V(b[0] - a[0], 0, b[1] - a[1]), L = d.length(), dir = L > 1e-6 ? d.normalize() : V(0, 0, -1), yaw0 = Math.atan2(-a[0], -a[1]), yawR = Math.atan2(dir.x, dir.z), idle = m.pose('Goalkeeper Idle', tau + ph * 3 + 10, true);
    if (tau < t0 || L < 0.05) { const lk = lookP ? lookP() : null, y = lk && tau > t0 ? yawTo(xz(a), lk) : yaw0; m.place(a[0], 0, a[1], yaw0 + angTo(yaw0, y) * smooth((tau - t0) / 0.5)); m.apply(endT0 != null && tau > endT0 ? MX.blend(idle, endPose(m, endE, tau - endT0, ph), smooth((tau - endT0) / 0.4)) : idle); return; }
    const r = runM(tau - t0, v, 0.55, Math.max(0, L), 6.5), s = softEnd(L, r.s, 0.8), pos = inField(V(a[0], 0, a[1]).addScaledVector(dir, s)), lk = lookP ? lookP() : V(0, 0, 0), yawL = yawTo(pos, lk);
    const yS = yaw0 + angTo(yaw0, yawR) * smooth((tau - t0) / 0.25);   /* 12-12 생기 2: 출발 때 몸이 한 칸 만에 달릴 쪽으로 홱 돌던 것 → 0.25초에 돌기 */
    m.place(pos.x, 0, pos.z, yS + angTo(yS, yawL) * r.w); let q = MX.blend(idle, m.pose('run', s / RUN_V, true), smooth((tau - t0) / 0.2));
    if (r.w > 0) { const et = endT0 != null ? Math.max(0, tau - endT0) : r.tt * 0.9 + ph * 0.2; q = MX.blend(q, endE === 'idle' || (endT0 != null && tau < endT0) ? m.pose('Goalkeeper Idle', tau + ph * 3, true) : endPose(m, endE, et, ph), r.w); } m.apply(q); }

  /* ───────── 슬라이딩 — 대본 slide = { clip, cA, cT, cE, sEnd, r, tA, tT } ─────────
     길 끝(앞발 자리)에서 sEnd 앞(s0)부터 동작을 r 배 빠르기로. 앞으로 간 거리 = 동작 속 엉덩이가 cA 뒤로 간 만큼(발이 땅에서 안 미끄러짐 · 앞발이 베이스를 딛고 일어날 때도),
     자세는 엉덩이 수평을 0 에 둠. 들어가기 전엔 달리기 자세와 섞고(0.2초), cE 뒤엔 끝 자세(기쁨 · 아쉬움 · 대기)로 */
  const SLZ = new Map(), slideHipZ = (m, clip, c) => hipsXZ(m.pose(clip, c))[1] * MU;
  function slideMan(m, path, R, tau, runS, gait, ph = 0) { const sl = R.slide, n = path.length, L = pLen(path), s0 = Math.max(0, L - sl.sEnd), A = path[n - 2], B = path[n - 1], dir = V(B[0] - A[0], 0, B[1] - A[1]).normalize(), P0 = pathAt(path, s0), yaw = Math.atan2(dir.x, dir.z);
    const kz = sl.clip + '|' + sl.cA; if (!SLZ.has(kz)) SLZ.set(kz, slideHipZ(m, sl.clip, sl.cA)); const z0 = SLZ.get(kz);
    /* 동작 시각 — 닿기 전 r 배 · 닿은 뒤 hold 동안은 아주 천천히(엎드려 미끄러지다 멈춤) · 그 뒤 0.9 배로 일어남 */
    const uT = tau - sl.tT, hd = sl.hold ?? 0.2, c = uT <= 0 ? sl.cA + (tau - sl.tA) * sl.r : uT <= hd ? sl.cT + uT * 0.22 : sl.cT + hd * 0.22 + (uT - hd) * 0.9, cc = clamp(c, 0, sl.cE), sp = m.pose(sl.clip, cc), [hx, hz] = hipsXZ(sp); shiftHips(sp, -hx, -hz);
    const sR = runS(tau), posR = pathAt(path, Math.min(sR, L)), posS = P0.clone().addScaledVector(dir, Math.max(0, hz * MU - z0)), wp = smooth((tau - sl.tA) / 0.1), pos = tau < sl.tA ? posR : posR.clone().lerp(posS, wp);
    let q = MX.blend(gait(Math.min(sR, s0 + 1.5)), sp, smooth((tau - sl.tA + 0.12) / 0.2));
    let yw = yaw; if (c > sl.cE) { const tt = (c - sl.cE) / 0.9, ep = endPose(m, R.end || 'idle', tt, ph), [ex, ez] = hipsXZ(ep); shiftHips(ep, -ex, -ez); q = MX.blend(q, ep, smooth(tt / 0.45));
      if (pos.length() > 4) { const yH = Math.atan2(-pos.x, -pos.z); yw = yaw + angTo(yaw, yH) * smooth(tt / 0.7); } }   /* 일어난 뒤엔 홈(더그아웃) 쪽을 봄 — 베이스 뒤 수비수에게 안 가리고 주인공 카메라가 앞에서 비춤 */
    m.place(pos.x, 0, pos.z, yw); m.apply(q); }

  /* ───────── 타자 ───────── */
  const SWC = P.swing && P.swing.clip, isK = K === 'k', isHBP = K === 'hbp', isBB = K === 'bb' || isHBP, isSB = K === 'sb', PO = isK || isBB || isSB, posClip = PO ? RIG.SWK.clip : SWC, posTc = PO ? RIG.SWK.tcMiss : P.swing.tc;   /* PO = 친 공 없는 장면(삼진 · 볼넷 · 몸에 맞는 공 · 도루) */
  const BX0 = (() => { P_BAT.place(0, 0, 0, 0); P_BAT.apply(P_BAT.pose(bN(CLIP[posClip] ? posClip : 'Baseball Idle'), posTc)); const b = handBatX(P_BAT).two, S = b.G.clone().addScaledVector(b.D, 0.62); return { x: 0.2 * mx - S.x, z: 0.45 - S.z, sy: S.y }; })();
  const C0 = V(0.2 * mx, PO ? 0.9 : BX0.sy, 0.45), DY0 = PO ? 0 : BX0.sy - (P.C0 ? P.C0[1] : BX0.sy);
  const SWI = SWC === RIG.SWH.clip ? RIG.SWH : RIG.SW1, ONE = SWC === RIG.SWH.clip ? [1.425, 1.465] : [1.22, 1.3];
  let RUNP = null, RUN_SHIFT = null, DROP = null, WO_SHIFT = null, BTOSS = null;
  const swingPose = (tau) => { const ts = tau - T.SW0; if (ts < 0 || !SWC) return P_BAT.pose(bN('Baseball Idle'), ts, true); return P_BAT.pose(bN(SWC), Math.min(ts, CLIP[SWC].duration)); };
  /* 몸에 맞는 공 — 맞는 순간 몸을 돌리고(등을 투수 쪽으로) 고개를 숙임 */
  const hbpYaw = (tau) => -0.9 * mx * smooth((tau - T.PLATE + 0.06) / 0.2) * (1 - 0.5 * smooth((tau - T.PLATE - 0.9) / 0.6));
  const hbpPose = (tau) => { const idle = P_BAT.pose(bN('Baseball Idle'), tau, true); if (tau < T.PLATE - 0.06) return idle; const u = tau - (T.PLATE - 0.06), d = P_BAT.pose('Disappointed', Math.min(0.3 + u * 0.9, CLIP.Disappointed.duration)), [ax, az] = hipsXZ(idle), [bx, bz] = hipsXZ(d); shiftHips(d, ax - bx, az - bz); return MX.blend(idle, d, smooth(u / 0.25)); };
  const chkPose = (tau) => { const tS = T.PLATE - 0.28, c = 0.85 + clamp((tau - tS) * 1.05, 0, 0.15), w = smooth((tau - tS) / 0.12) * (1 - smooth((tau - T.CATCH - 0.25) / 0.6)), idle = P_BAT.pose(bN('Baseball Idle'), tau, true); return w > 0 && SWC ? MX.blend(idle, P_BAT.pose(bN(SWC), c), w) : idle; };
  function poseBatter(tau) { const B = P.batter, ts = tau - T.SW0;
    if (isSB) { P_BAT.place(BX0.x, 0, BX0.z, 0); P_BAT.apply(P_BAT.pose(bN('Baseball Idle'), tau, true)); return; }
    if (isK && P.kLooking) { const tw = T.CALL + 0.35, idle = (t) => P_BAT.pose(bN('Baseball Idle'), t, true); let p;
      if (tau < tw) p = idle(tau); else { if (!WO_SHIFT) { const [ax, az] = hipsXZ(idle(tw)), [bx, bz] = hipsXZ(P_BAT.pose(bN('Baseball Walk Out'), 0.5)); WO_SHIFT = [ax - bx, az - bz]; } const u = tau - tw; p = MX.blend(idle(tw), shiftHips(P_BAT.pose(bN('Baseball Walk Out'), Math.min(0.5 + u * 0.95, CLIP['Baseball Walk Out'].duration)), WO_SHIFT[0], WO_SHIFT[1]), smooth(u / 0.6)); }
      P_BAT.place(BX0.x, 0, BX0.z, 0); P_BAT.apply(p); return; }
    if (isK) { let p; if (ts < 0) p = P_BAT.pose(bN('Baseball Idle'), ts, true); else if (ts <= 2.55) p = P_BAT.pose(bN(SWC), ts); else { if (!WO_SHIFT) { const [ax, az] = hipsXZ(P_BAT.pose(bN(SWC), 2.55)), [bx, bz] = hipsXZ(P_BAT.pose(bN('Baseball Walk Out'), 0.5)); WO_SHIFT = [ax - bx, az - bz]; } const u = ts - 2.55; p = MX.blend(P_BAT.pose(bN(SWC), Math.min(ts, 2.75)), shiftHips(P_BAT.pose(bN('Baseball Walk Out'), Math.min(0.5 + u * 0.95, CLIP['Baseball Walk Out'].duration)), WO_SHIFT[0], WO_SHIFT[1]), smooth(u / 0.6)); }
      P_BAT.place(BX0.x, 0, BX0.z, 0); P_BAT.apply(p); return; }
    if (isBB) { if (tau < B.t0 || !RUNP) { P_BAT.place(BX0.x, 0, BX0.z, isHBP ? hbpYaw(tau) : 0); P_BAT.apply(isHBP ? hbpPose(tau) : chkPose(tau)); return; }
      const u = tau - B.t0, L = pLen(RUNP), r = C.runStop(u, B.v, L - 1.2, 2.5, 0.5), s = Math.min(r.s, L - 0.05), pos = pathAt(RUNP, s), dir = pathDir(RUNP, Math.min(s, L - 1.7)), w = smooth(u / 0.4);
      P_BAT.place(pos.x, 0, pos.z, (isHBP ? hbpYaw(B.t0) : 0) * (1 - w) + Math.atan2(dir.x, dir.z) * w); let p = MX.blend(isHBP ? hbpPose(B.t0) : chkPose(B.t0), P_BAT.pose('jog', s / JOG_V, true), w); if (r.w > 0) p = MX.blend(p, P_BAT.pose('Goalkeeper Idle', r.tt, true), r.w); P_BAT.apply(p); return; }
    if (B.mode === 'trot') { const end = CLIP[SWC].duration; if (ts <= end || !RUNP) { P_BAT.place(BX0.x, 0, BX0.z, 0); P_BAT.apply(swingPose(tau)); return; }
      const L = pLen(RUNP), s = Math.min(L, distRun(ts - end, B.v, B.k)), pos = pathAt(RUNP, s), dir = pathDir(RUNP, Math.min(s, L - 1.7)); P_BAT.place(pos.x, 0, pos.z, Math.atan2(dir.x, dir.z));
      let p = P_BAT.pose('run', s / RUN_V, true); if (s >= L - 0.01) { const u = ts - end - C.runTime(L, B.v, B.k); p = MX.blend(p, P_BAT.pose('Cheering', u, true), smooth(u / 0.4)); } P_BAT.apply(p); return; }
    /* 뛰기 — 한 번 치기 동작은 끝나면(1.95초) · 큰 스윙은 1.75초부터 섞어서 */
    const fromRun = SWC === RIG.SWH.clip, tStart = fromRun ? T.SW0 + RIG.SWH.run : T.SW0 + CLIP[SWC].duration;
    if (tau <= tStart || !RUNP) { P_BAT.place(BX0.x, 0, BX0.z, 0); P_BAT.apply(swingPose(tau)); return; }
    if (B.slide && tau >= B.slide.tA - 0.12) return slideMan(P_BAT, RUNP, B, tau, (t) => distRun(t - tStart, B.v, B.k || 0.45), (s) => P_BAT.pose('run', s / RUN_V, true));
    const u = tau - tStart, L = pLen(RUNP), r = runM(u, B.v, B.k || 0.45, Math.min(B.sStop || 99, L - 0.05), B.dec || 6, B.stopAt != null ? B.stopAt - tStart : null), s = softEnd(L - 0.05, r.s, 0.5), pos = pathAt(RUNP, s), dir = pathDir(RUNP, Math.min(s, L - 1.7)), yawR = Math.atan2(dir.x, dir.z);
    const yawH = Math.atan2(-pos.x, -pos.z), w0 = fromRun ? smooth(u / 0.3) : 1; P_BAT.place(pos.x, 0, pos.z, (yawR + angTo(yawR, yawH) * smooth((r.tt - 0.5) / 0.9) * (B.end === 'cheer' ? 1 : 0.6)) * w0);
    let p = fromRun ? MX.blend(shiftHips(P_BAT.pose(bN(SWC), RIG.SWH.run), RUN_SHIFT[0], RUN_SHIFT[1]), P_BAT.pose('run', s / RUN_V, true), w0) : P_BAT.pose('run', s / RUN_V, true);
    if (r.w > 0) p = MX.blend(p, endPose(P_BAT, B.end, r.tt, 0), r.w); P_BAT.apply(p); }
  function batInHands(tau) { const ts = tau - T.SW0, b = handBatX(P_BAT); if (PO || !SWC) return { G: b.two.G, D: b.two.D }; const w = smooth((ts - ONE[0]) / (ONE[1] - ONE[0])); return { G: b.two.G.clone().lerp(b.one.G, w), D: b.two.D.clone().lerp(b.one.D, w).normalize() }; }
  function batAt(tau, keepPose) { const ts = tau - T.SW0;
    if (isBB) { if (tau >= T.TOSS && BTOSS) return batFly(BTOSS, tau - T.TOSS, 3); }
    else if (isK) { if (ts >= RIG.SWK.drop && DROP) return batFly(DROP, ts - RIG.SWK.drop, 4); }
    else { const td = K === 'hr' ? RIG.SWH.flip : SWI.drop; if (ts >= td && DROP) return batFly(DROP, ts - td, K === 'hr' ? 13 : 9); }
    if (!keepPose) poseBatter(tau); return batInHands(tau); }

  /* ───────── 투수 ───────── */
  const PIT_BASE = V(0, hM(0, 18.3), 18.09), PIT_YAW = Math.PI, PITCH = 'Baseball Pitching (Pitching A Baseball)', TC_REL = 1.5667, PIT_FT = 2.3, T_PIT0 = RIG.T_REL - TC_REL, R0 = P.react || {}, LOOK = R0.look ? xz(R0.look) : null;
  const pitAct = F.P.d.acts[0], PN = PMIR ? mN(PITCH) : PITCH;
  function posePitcher(tau) { const tp = tau - T_PIT0;
    if (pitAct && pitAct.type !== 'run' && tau > Math.max(pitAct.t0, T_PIT0 + PIT_FT - 0.3)) { if (pitAct.type === 'pick') return posePick(F.P, pitAct, tau); if (pitAct.type === 'catch') return poseCatch(F.P, pitAct, tau); return poseRecv(F.P, pitAct, tau, null); }
    if (pitAct && pitAct.type === 'run' && tau > pitAct.t0 && tp > PIT_FT) { const a = P_PIT.pose(PN, PIT_FT), [ax, az] = hipsXZ(a), c0 = [PIT_BASE.x - ax * MU, PIT_BASE.z - az * MU]; runTo(P_PIT, c0, pitAct.to, pitAct.t0, pitAct.v, () => xz(pitAct.look || [0, 0]), pitAct.end || 'idle', tau, 0.3); return; }
    let p, yaw = PIT_YAW;
    if (tp <= PIT_FT) p = P_PIT.pose(PN, Math.max(0, tp));
    else { const a = P_PIT.pose(PN, PIT_FT), u = tp - PIT_FT, [ax, az] = hipsXZ(a), idle = P_PIT.pose('Goalkeeper Idle', u, true), [bx, bz] = hipsXZ(idle); shiftHips(idle, ax - bx, az - bz); p = MX.blend(a, idle, smooth(u / 0.35));
      const e = R0.pit, t0 = (R0.T0 || T.HIT || 2) + (e === 'defeated' ? -0.6 : 0.2);
      if (e && e !== 'idle') { const w = smooth((tau - t0) / 0.45); if (w > 0) { const ep = e === 'cheer' ? P_PIT.pose('Cheering', tau - t0, true) : e === 'defeated' ? P_PIT.pose('Defeated', Math.min((tau - t0) * 0.9, CLIP.Defeated.duration)) : P_PIT.pose('Disappointed', Math.min((tau - t0) * 0.9, CLIP.Disappointed.duration)), [cx, cz] = hipsXZ(ep); shiftHips(ep, ax - cx, az - cz); p = MX.blend(p, ep, w); } }
      if (LOOK && (!PO || isSB)) { const yL = Math.atan2(LOOK.x - PIT_BASE.x, LOOK.z - PIT_BASE.z); yaw = PIT_YAW + angTo(PIT_YAW, yL) * smooth((tau - (T.HIT || 1.6) - 0.3) / 0.7) * (e === 'cheer' ? 1 - smooth((tau - t0 - 0.3) / 0.8) : 1); }
      else if (isK && e === 'cheer') yaw = PIT_YAW - 0.3 * smooth((tau - 2.3) / 0.8); }
    const [hx2, hz2] = hipsXZ(p); placeAround(P_PIT, PIT_BASE, PIT_YAW, yaw, hx2 * MU, hz2 * MU); P_PIT.apply(p); }

  /* ───────── 포수 · 심판 ───────── */
  const CAT_BASE = V(RIG.CAT[0], 0, RIG.CAT[1]), PC = P.pitch || {}, catAct = F.C.d.acts[0];
  const mittT = (tau) => V(...(PC.mittSet || [0.26, 0.62, -0.7])).lerp(V(...(PC.mitt || RIG.MITT)), smooth((tau - ((T.PLATE || T.HIT) - 0.3)) / 0.3));
  function poseCatcher(tau) { const m = F.C.p;
    if (catAct && (catAct.type === 'pick' || catAct.type === 'catch') && tau > catAct.t0) return catAct.type === 'pick' ? posePick(F.C, catAct, tau) : poseCatch(F.C, catAct, tau);
    if (isSB && catAct && catAct.type === 'cthrow') { const th = throwsFrom('C')[0], ths = catAct.ths, tS = th.t0 - (RIG.TH.tcT - RIG.TH.tcW) / ths, sq = m.pose('Air Squat Bent Arms', 0.8), yT = Math.atan2(th.tgt[0] - CAT_BASE.x, th.tgt[1] - CAT_BASE.z);
      let p = sq; if (tau > T.CATCH + 0.04) { const c = tau < tS ? RIG.TH.tcW : Math.min(RIG.TH.tcW + (tau - tS) * ths, CLIP['Throw Object'].duration), b = m.pose('Throw Object', c), [ax, az] = hipsXZ(sq), [bx, bz] = hipsXZ(b); shiftHips(b, ax - bx, az - bz); p = MX.blend(sq, b, smooth((tau - T.CATCH - 0.04) / Math.max(0.15, tS - T.CATCH - 0.04))); }
      if (tau > th.t0 + 0.9) p = MX.blend(p, R0.def === 'cheer' ? m.pose('Cheering', tau - th.t0 - 0.9, true) : m.pose('Goalkeeper Idle', tau, true), smooth((tau - th.t0 - 0.9) / 0.5));
      m.place(CAT_BASE.x, 0, CAT_BASE.z, yT * smooth((tau - T.CATCH) / 0.3)); m.apply(p); ikHand(m, 'Left', mittT(tau), 1 - smooth((tau - (T.CATCH + 0.06)) / 0.25)); return; }
    if (isK || isBB) { const tUp = isK ? T.CALL + 0.55 : T.CATCH + 0.7, u = tau - tUp; let p = m.pose('Air Squat Bent Arms', u <= 0 ? 0.8 : Math.min(1.75, 0.8 + u * 1.1));
      if (isK && R0.def === 'cheer') { const tc = T.CALL + 1.0, w = smooth((tau - tc) / 0.5); if (w > 0) { const b = m.pose('Cheering', 0.3 + Math.max(0, tau - tc), true), [ax, az] = hipsXZ(p), [bx, bz] = hipsXZ(b); shiftHips(b, ax - bx, az - bz); p = MX.blend(p, b, w); } }
      m.place(CAT_BASE.x, 0, CAT_BASE.z, 0); m.apply(p); ikHand(m, 'Left', mittT(tau), 1 - smooth((tau - ((isK ? T.CALL : T.CATCH) + 0.05)) / 0.4)); return; }
    if (catAct && catAct.type === 'receive') { const t0 = Math.max(T.HIT + 0.95, catAct.T - 2.2), a0 = [CAT_BASE.x, CAT_BASE.z];
      if (tau < t0) { const u = tau - (T.HIT + 0.25); m.place(CAT_BASE.x, 0, CAT_BASE.z, yawTo(CAT_BASE, xz(catAct.to)) * smooth(u / 0.6)); m.apply(m.pose('Air Squat Bent Arms', u <= 0 ? 0.8 : Math.min(1.75, 0.8 + u * 1.3))); return; }
      runTo(m, a0, catAct.to, t0, catAct.v || 3.6, () => xz(catAct.from), 'idle', tau, 0.3); const k = smooth((tau - (catAct.T - 0.45)) / 0.3) * (1 - smooth((tau - (catAct.T + 0.6)) / 0.4)); if (RECV.C) ikHand(m, 'Left', RECV.C, k); return; }
    const u = tau - ((T.HIT || 1.6) + 0.3), lk = LOOK || V(0, 0, 40); let p = m.pose('Air Squat Bent Arms', u <= 0 ? 0.8 : Math.min(1.75, 0.8 + u * 1.2));
    const w = R0.def === 'cheer' ? smooth((tau - (R0.T0 || 9) - 0.4) / 0.45) : 0; if (w > 0) { const ch = m.pose('Cheering', tau - R0.T0 - 0.4, true), [ax, az] = hipsXZ(p), [cx, cz] = hipsXZ(ch); shiftHips(ch, ax - cx, az - cz); p = MX.blend(p, ch, w); }
    m.place(CAT_BASE.x, 0, CAT_BASE.z, Math.atan2(lk.x, lk.z) * 0.8 * smooth(u / 0.8)); m.apply(p);
    if (K === 'hr' && u < 0.3) ikHand(m, 'Left', V(0.3, 0.74, -0.62), 1 - smooth(u / 0.3)); }
  const callClip = (tau, tc) => (tc == null || tau < tc - 0.74 ? 0.2 : Math.min(2.6, 0.35 + (tau - (tc - 0.74)) * 1.15));
  /* 세이프 신호(Mixamo 에 없어 코드로) — 준비 자세에서 두 손을 가슴 앞에 모았다가(0.16초) 옆으로 쫙 펼침(0.22초) · 1초쯤 들고 내림. 손 자리는 두 팔 IK */
  function safeArms(p, tau, tc) { const u = tau - (tc - 0.16); if (u <= 0) return; const on = smooth(u / 0.16) * (1 - smooth((u - 1.2) / 0.35)); if (on <= 0) return;
    const out = smooth((u - 0.14) / 0.22), La = p.at('LeftArm'), Ra = p.at('RightArm'), sd = La.clone().sub(Ra).setY(0).normalize(), fw = V(-sd.z, 0, sd.x), mid = La.clone().add(Ra).multiplyScalar(0.5);
    const arm = p.at('LeftArm').distanceTo(p.at('LeftForeArm')) + p.at('LeftForeArm').distanceTo(p.at('LeftHand'));
    for (const [s, A, k] of [['Left', La, 1], ['Right', Ra, -1]]) { const cross = mid.clone().addScaledVector(fw, 0.3).addScaledVector(sd, -0.07 * k).add(V(0, -0.06, 0)), wide = A.clone().addScaledVector(sd, k * arm * 0.96).addScaledVector(fw, 0.06).add(V(0, -0.03, 0));
      ikHand(p, s, cross.lerp(wide, out), on); } }
  function poseUmps(tau) { UM.forEach(({ u, p }, i) => { const at = xz(u.at);
    if (i === 0 && u.to && tau > u.t0) { runTo(p, u.at, u.to, u.t0, 4.2, () => V(0.5, 0, 0.5), 'idle', tau, 0); if (u.kind === 'safe' && u.call != null) safeArms(p, tau, u.call); return; }   /* 홈 승부 — 주심이 1루 쪽으로 옮겨 홈을 보고 신호 */
    if (i === 0) { p.place(at.x, 0, at.z, 0); if (isK) p.apply(p.pose('Baseball Umpire', tau < T.CATCH + 0.1 ? 0.2 : Math.min(2.6, 0.35 + (tau - T.CATCH - 0.1) * 1.15)));
      else { const t0 = (isBB || isSB ? T.CATCH + 0.6 : (T.HIT || 1.6) + 0.35), safeH = u.kind === 'safe' && u.call != null; p.apply(MX.blend(p.pose('Baseball Umpire', 0.2), p.pose('Goalkeeper Idle', tau, true), smooth((tau - t0) / 0.5) * (safeH ? 1 - smooth((tau - u.call + 0.7) / 0.4) : 1))); if (safeH) safeArms(p, tau, u.call); } return; }
    p.place(at.x, 0, at.z, yawTo(at, xz(u.look))); if (u.kind === 'safe') { p.apply(p.pose('Baseball Umpire', 0.2)); if (u.call != null) safeArms(p, tau, u.call); return; } p.apply(p.pose('Baseball Umpire', callClip(tau, u.call != null ? u.call + 0.2 : null))); }); }

  /* ───────── 주자 ───────── */
  function poseRunner(x, tau) { const { r, p, ph } = x, L = pLen(r.path), st = r.wait ? r.wait : r.path[0], yaw0 = Math.atan2(0 - st[0], 18.44 - st[1]), lead = p.pose('Goalkeeper Idle', tau + ph, true);
    if (tau < r.t0) { p.place(st[0], 0, st[1], yaw0); p.apply(lead); return; }
    if (r.slide && tau >= r.slide.tA - 0.12) return slideMan(p, r.path, r, tau, (t) => distRun(t - r.t0, r.v, r.k || 0.55), (s) => (r.jog ? p.pose('jog', s / JOG_V, true) : p.pose('run', s / RUN_V, true)), ph);
    const u = tau - r.t0; let rm = runM(u, r.v, r.k || 0.55, Math.min(r.sStop ?? L, L - 0.05), r.dec || 6, r.stopAt != null ? r.stopAt - r.t0 : null), s = softEnd(L - 0.05, rm.s, 0.5);
    if (r.back != null && tau > r.back) { const ub = tau - r.back; s = Math.max(0, s - Math.min(s, distRun(ub, 4.2))); }
    const pos = pathAt(r.path, s), dir = pathDir(r.path, Math.min(s, L - 1.7)), w = smooth(u / 0.2), back2 = r.back != null && tau > r.back && s > 0.05;
    const yaw = back2 ? Math.atan2(-dir.x, -dir.z) : yaw0 + angTo(yaw0, Math.atan2(dir.x, dir.z)) * w; p.place(pos.x, 0, pos.z, yaw);
    const gait = r.jog ? p.pose('jog', s / JOG_V, true) : p.pose('run', s / RUN_V, true); let q = MX.blend(lead, gait, w * (back2 ? 1 : 1));
    if (back2 && s <= 0.06) q = lead; else if (rm.w > 0 && !back2) q = MX.blend(q, endPose(p, r.end, rm.tt, ph), rm.w); p.apply(q); }

  /* ───────── 수비 — 대본의 할 일(acts) 하나씩: 뛰기 · 땅볼 줍고 던지기 · 뜬공 잡기 · 받기 · 베이스 커버 · 피벗 ───────── */
  const TH = RIG.TH, RECV = {}, QRT = {};
  const throwsFrom = (q) => P.throws.filter((t) => t.from === q), throwTo = (q) => P.throws.find((t) => t.to === q);
  const thrPos = (q) => { const d = P.fielders[q], a = d && d.acts[0]; return QRT[q] || (a && a.to) || (d ? d.start : RIG.PIT); };   /* 던지는 사람이 공을 놓는 자리 */
  function idleWatch(f, tau) { const m = f.p, s = xz(f.d.start), y0 = Math.atan2(-s.x, -s.z), lk = LOOK || V(0, 0, 30), yL = yawTo(s, lk), w = smooth((tau - (T.HIT || T.CATCH || 1.7) - 0.3) / 0.6), idle = m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true);
    const e = R0.def, t0 = (R0.T0 || 99) + 0.3 + f.ph * 0.05, wc = e && e !== 'idle' && e !== 'relax' ? smooth((tau - t0) / 0.45) : 0, yM = Math.atan2(0 - s.x, 18.3 - s.z);
    m.place(s.x, 0, s.z, isK && e === 'cheer' ? y0 + angTo(y0, yM) * smooth((tau - t0 - 0.2) / 0.8) : y0 + angTo(y0, yL) * w * (isK || isBB ? 0 : 1)); m.apply(wc > 0 ? MX.blend(idle, endPose(m, e, tau - t0, f.ph), wc) : idle); }
  function poseFielder(f, tau) { const a = f.d.acts[0], m = f.p, st = f.d.start;
    if (!a) return idleWatch(f, tau);
    const cheerT = R0.def === 'cheer' ? (R0.T0 || 99) + 0.4 + f.ph * 0.05 : null;
    if (a.type === 'run') return runTo(m, st, a.to, a.t0, a.v, () => xz(a.look || [0, 0]), a.end === 'wall' ? 'disappointed' : cheerT ? 'cheer' : a.end || 'idle', tau, f.ph, a.end === 'wall' ? (T.LAND || 0) - 0.42 : cheerT);
    if (a.type === 'pick') return posePick(f, a, tau);
    if (a.type === 'catch') return poseCatch(f, a, tau);
    if (a.type === 'bobble') return poseBobble(f, a, tau);
    if (a.type === 'dive') return poseDive(f, a, tau, a);
    if (a.type === 'receive' || a.type === 'cover1' || a.type === 'cover2' || a.type === 'cover3') return poseRecv(f, a, tau, cheerT);
    idleWatch(f, tau); }
  /* 땅볼 · 안타 공 줍기 → 던지기(Throw Object: 0.55 숙임 → 1.0 주움 → 2.42 놓음) */
  function posePick(f, a, tau) { const m = f.p, ths = a.ths || 1.8, st = f.d.start, Qp = QRT[f.pos] || a.to, tA = a.T - (TH.tcP - TH.tcB) / ths, thr = throwsFrom(f.pos)[0];
    const d = V(Qp[0] - st[0], 0, Qp[1] - st[1]), L = d.length(), dir = L > 1e-6 ? d.normalize() : V(0, 0, -1), yawR = Math.atan2(dir.x, dir.z), yaw0 = Math.atan2(-st[0], -st[1]), idle = m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true);
    if (tau < a.t0) { m.place(st[0], 0, st[1], yaw0); m.apply(idle); return; }
    if (tau < tA) { const vv = Math.max(a.v, L / Math.max(0.3, tA - a.t0) * 1.05), s = Math.min(L, distRun(tau - a.t0, vv)), pos = V(st[0], 0, st[1]).addScaledVector(dir, s); m.place(pos.x, 0, pos.z, yaw0 + angTo(yaw0, yawR) * smooth((tau - a.t0) / 0.2)); m.apply(MX.blend(idle, m.pose('run', s / RUN_V, true), smooth((tau - a.t0) / 0.15))); return; }
    const c = Math.min(TH.tcB + (tau - tA) * ths, CLIP['Throw Object'].duration), b = shiftHips(m.pose('Throw Object', c), f.shift[0], f.shift[1]), w = smooth((tau - tA) / 0.15), yawP = a.yaw, yawT = thr ? Math.atan2(thr.tgt[0] - Qp[0], thr.tgt[1] - Qp[1]) : yawP;
    if (a.tag1 && tau > a.tag1.t0) return runTo(m, Qp, a.tag1.to, a.tag1.t0, a.tag1.v, () => V(-19.4, 0, 30), 'cheer', tau, f.ph, a.tag1.T + 0.3);
    const yaw = w < 1 ? yawR + angTo(yawR, yawP) * w : yawP + angTo(yawP, yawT) * smooth((c - 1.05) / 0.7);
    const tEnd = thr ? thr.t0 + 0.9 : a.T + 1.5; let q = w < 1 ? MX.blend(m.pose('run', L / RUN_V, true), b, w) : b;
    if (tau > tEnd) { const wi = smooth((tau - tEnd) / 0.5), ip = cheerOr(m, f, tau), [ax, az] = hipsXZ(q), [bx, bz] = hipsXZ(ip); shiftHips(ip, ax - bx, az - bz); q = MX.blend(q, ip, wi); }
    m.place(Qp[0], 0, Qp[1], yaw); m.apply(q);
    if (P.kind === 'dp' && f.pos === P.pos) { const kg = smooth((tau - (a.T - 0.26)) / 0.18) * (1 - smooth((tau - (a.T + 0.08)) / 0.16)); if (kg > 0) ikHand(m, 'Left', V(a.M[0], a.M[1] + 0.07, a.M[2]), kg); } }
  /* 실책 — 공 쪽으로(땅볼은 숙여 잡으려다 · 뜬공은 글러브를 대다) 공이 튐 → 몇 걸음 따라가 다시 주움 → 서서 1루 쪽을 봄(송구 없음) */
  function poseBobble(f, a, tau) { const m = f.p, st = f.d.start, ths = 1.8, cr = (TH.tcP - TH.tcB) / ths, tA = a.T - (a.air ? 0.25 : cr), tA2 = a.T2 - cr, idle = m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true), yH = a.yaw, Q = a.to;
    if (tau < a.t0) { m.place(st[0], 0, st[1], Math.atan2(-st[0], -st[1])); m.apply(idle); return; }
    if (tau < tA) { const d = V(Q[0] - st[0], 0, Q[1] - st[1]), L = d.length(), dir = L > 1e-6 ? d.normalize() : V(0, 0, -1), vv = Math.max(a.v, L / Math.max(0.3, tA - a.t0) * 1.05), s2 = Math.min(L, distRun(tau - a.t0, vv)), pos = V(st[0], 0, st[1]).addScaledVector(dir, s2); m.place(pos.x, 0, pos.z, Math.atan2(dir.x, dir.z)); m.apply(MX.blend(idle, m.pose('run', s2 / RUN_V, true), smooth((tau - a.t0) / 0.15))); return; }
    if (tau < a.T + 0.3) { const p = a.air ? idle : shiftHips(m.pose('Throw Object', Math.min(TH.tcP, TH.tcB + (tau - tA) * ths)), f.shift[0], f.shift[1]); m.place(Q[0], 0, Q[1], yH); m.apply(p); if (a.air) { const k = smooth((tau - (a.T - 0.4)) / 0.3) * (1 - smooth((tau - (a.T + 0.1)) / 0.2)); if (k > 0) ikHand(m, 'Left', V(...a.M), k); } return; }
    const Q2 = a.Q2; if (tau < tA2) { const d = V(Q2[0] - Q[0], 0, Q2[1] - Q[1]), L = d.length(), dir = L > 1e-6 ? d.normalize() : V(0, 0, -1), s2 = Math.min(L, distRun(tau - a.T - 0.3, 5.0)), pos = V(Q[0], 0, Q[1]).addScaledVector(dir, s2); m.place(pos.x, 0, pos.z, L > 0.3 ? Math.atan2(dir.x, dir.z) : yH); m.apply(MX.blend(idle, m.pose('run', s2 / RUN_V, true), smooth((tau - a.T - 0.3) / 0.15))); return; }
    const c = Math.min(TH.tcB + (tau - tA2) * ths, TH.tcP + 0.25), b = shiftHips(m.pose('Throw Object', c), f.shift[0], f.shift[1]), w2 = smooth((tau - a.T2 - 0.35) / 0.5), y1 = Math.atan2(BAG1[0] - Q2[0], BAG1[1] - Q2[1]);
    m.place(Q2[0], 0, Q2[1], yH + angTo(yH, y1) * w2); m.apply(w2 > 0 ? MX.blend(b, idle, w2) : b); }
  const cheerOr = (m, f, tau) => (R0.def === 'cheer' && tau > (R0.T0 || 99) + 0.4 ? m.pose('Cheering', tau - R0.T0 - 0.4 + f.ph * 0.3, true) : m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true));
  /* 뜬공 잡기 — 떨어질 곳으로 → 그 순간 글러브(왼손)를 공에(IK) → (진루 주자가 있으면) 던짐 */
  function poseCatch(f, a, tau) { if (a.dive) return poseDive(f, a, tau, a.dive); const m = f.p, st = f.d.start, BC = V(...a.BC), CP = a.to, d = V(CP[0] - st[0], 0, CP[1] - st[1]), L = d.length(), dir = L > 1e-6 ? d.normalize() : V(0, 0, -1), yaw0 = Math.atan2(-st[0], -st[1]), yawR = Math.atan2(dir.x, dir.z), idle = m.pose('Goalkeeper Idle', tau + f.ph * 3 + 6, true), thr = throwsFrom(f.pos)[0];
    if (tau < a.t0) { m.place(st[0], 0, st[1], yaw0); m.apply(idle); return; }
    const t = tau - a.t0, tc = a.T - a.t0, tArr = C.runTime(L, a.v); let s, w2 = 0, tt = 0;
    if (a.settle || t > tArr) { s = Math.min(L, distRun(t, a.v)); const tr = Math.min(t, tArr); w2 = smooth((t - tr) / 0.5); tt = Math.max(0, t - tArr); } else s = distRun(t, a.v);
    if (!a.settle && t > tc) { const v1 = a.v * (1 - Math.exp(-tc / 0.55)), dec = 6.8, tS = v1 / dec, q = Math.min(t - tc, tS); s = Math.min(L + 3, distRun(tc, a.v) + v1 * q - 0.5 * dec * q * q); w2 = smooth((t - tc - tS * 0.6) / 0.6); tt = t - tc; }
    const pos = inField(V(st[0], 0, st[1]).addScaledVector(dir, Math.min(s, L + 3))), yawH = Math.atan2(-pos.x, -pos.z), yawB = yawTo(pos, BC);
    let q = MX.blend(idle, m.pose('run', s / RUN_V, true), smooth(t / 0.2)); const settleW = a.settle ? smooth((t - tArr) / 0.4) : 0;
    if (settleW > 0) q = MX.blend(q, m.pose('Goalkeeper Idle', tau + f.ph, true), settleW);
    if (w2 > 0 && !a.settle) q = MX.blend(q, tau > a.T + 0.3 && R0.def === 'cheer' ? m.pose('Cheering', Math.max(0, tt - 0.5), true) : m.pose('Goalkeeper Idle', tau, true), w2);
    let yaw = yaw0 + angTo(yaw0, yawR) * smooth(t / 0.25); if (a.settle) yaw = yawR + angTo(yawR, yawB) * settleW; if (!a.settle && w2 > 0) yaw = yaw + angTo(yaw, yawH) * w2;
    if (thr && tau > thr.t0 - (TH.tcT - TH.tcW) / 1.45 - 0.1) { const tS = thr.t0 - (TH.tcT - TH.tcW) / 1.45, c = Math.min(TH.tcW + Math.max(0, tau - tS) * 1.45, CLIP['Throw Object'].duration), b = m.pose('Throw Object', c), [ax, az] = hipsXZ(q), [bx, bz] = hipsXZ(b); shiftHips(b, ax - bx, az - bz); q = MX.blend(q, b, smooth((tau - tS + 0.1) / 0.2)); yaw = Math.atan2(thr.tgt[0] - pos.x, thr.tgt[1] - pos.z); }
    m.place(pos.x, 0, pos.z, yaw); m.apply(q); if (tau > a.T + 1.2 && R0.def === 'cheer' && !thr) { /* 두 팔은 위 블렌드가 맡음 */ }
    const k = smooth((tau - (a.T - 0.42)) / 0.36) * (1 - smooth((tau - (a.T + 0.3)) / 0.35)); if (k > 0) ikHand(m, 'Left', BC, k); }
  /* 다이빙(Goalkeeper Diving Save — 몸 오른쪽으로 · L 은 좌우 뒤집은 판) — dive = { mode, mir, c0, cX, r, t0d, tX, yaw, P0 | vA, aD, d }
     자세는 엉덩이 수평을 0 에 둔 동작, 자리는 root = 출발 자리 + 동작 속 엉덩이 움직임(몸 방향 yaw 로 돌림) · mom = 달려온 자리 + 달려온 빠르기로 미끄러지다 멈춤.
     땅에 엎드린 뒤 hold 초 그대로(잡았으면 공을 품음) → 일어남(동작 그대로) → 대기 · 기쁨. 잡는 다이빙은 tX 무렵 글러브를 공에(IK) */
  function poseDive(f, a, tau, D) { const m = f.p, nm = D.mir ? DIVE.clip + '_L' : DIVE.clip, hold = a.type === 'dive' ? 0.3 : 0.6, tG = D.t0d + (DIVE.cG - D.c0) / D.r;
    const c = tau <= tG ? D.c0 + (tau - D.t0d) * D.r : tau - tG <= hold ? DIVE.cG + (tau - tG) * 0.25 : DIVE.cG + hold * 0.25 + (tau - tG - hold), cc = clamp(c, 0, DIVE.cE);
    const q0 = m.pose(nm, Math.max(cc, D.c0 - 0.2)), [hx, hz] = hipsXZ(q0); shiftHips(q0, -hx, -hz); const idle = m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true);
    let pos, yaw, q;
    if (D.mode === 'root') { const k0 = `${nm}|${D.c0}`; if (!SLZ.has(k0)) SLZ.set(k0, hipsXZ(m.pose(nm, D.c0))); const H0 = SLZ.get(k0), lx = (hx - H0[0]) * MU, lz = (hz - H0[1]) * MU, cy = Math.cos(D.yaw), sy = Math.sin(D.yaw);
      const y0 = Math.atan2(-D.P0[0], -D.P0[1]), k = smooth((tau - (D.t0d - 0.3)) / 0.3); pos = V(D.P0[0] + (tau > D.t0d ? lx * cy + lz * sy : 0), 0, D.P0[1] + (tau > D.t0d ? -lx * sy + lz * cy : 0)); yaw = y0 + angTo(y0, D.yaw) * k; q = MX.blend(idle, q0, k); }
    else { const st = f.d.start, to = a.to, dv = V(to[0] - st[0], 0, to[1] - st[1]), L = dv.length(), dir = L > 1e-6 ? dv.normalize() : V(D.d[0], 0, D.d[1]), yR = Math.atan2(dir.x, dir.z), y0 = Math.atan2(-st[0], -st[1]);
      const sRun = (t) => Math.min(L + 2, distRun(t - a.t0, a.v)), tau1 = Math.min(tau, D.t0d), u = Math.max(0, tau - D.t0d), sD = u < D.vA / D.aD ? D.vA * u - 0.5 * D.aD * u * u : (D.vA * D.vA) / (2 * D.aD);
      const pA = V(st[0], 0, st[1]).addScaledVector(dir, sRun(tau1)); pos = inField(pA.clone().add(V(D.d[0], 0, D.d[1]).multiplyScalar(sD)));
      const w = smooth((tau - (D.t0d - 0.12)) / 0.2), wr = smooth((tau - a.t0) / 0.2); yaw = tau < a.t0 ? y0 : yR + angTo(yR, D.yaw) * w; if (tau < a.t0) yaw = y0;
      q = MX.blend(MX.blend(idle, m.pose('run', sRun(tau1) / RUN_V, true), wr), q0, w); }
    if (c > DIVE.cE) { const tt = c - DIVE.cE, e = a.type !== 'dive' && R0.def === 'cheer' ? 'cheer' : 'idle', ep = endPose(m, e, tt, f.ph), [ex, ez] = hipsXZ(ep); shiftHips(ep, -ex, -ez); q = MX.blend(q, ep, smooth(tt / 0.45)); }
    m.place(pos.x, 0, pos.z, yaw); m.apply(q);
    if (a.BC) { const k = smooth((tau - (D.tX - 0.3)) / 0.25) * (1 - smooth((tau - (D.tX + 0.2)) / 0.3)); if (k > 0) ikHand(m, 'Left', V(...a.BC), k); } }

  /* 받기 · 베이스 커버(1루 · 2루) · 피벗 */
  function poseRecv(f, a, tau, cheerT) { const m = f.p, st = f.d.start, thIn = throwTo(f.pos), from = thIn ? xz(thrPos(thIn.from)) : xz(a.from || [0, 30]);
    const tRun0 = a.t0, arrive = a.to; const piv = a.pivot;
    if (piv && tau > a.T + 0.12) { const nx = throwsFrom(f.pos)[0], tg = nx ? nx.tgt : BAG1, tS2 = a.relay ? piv.tRel - (TH.tcT - TH.tcW) / piv.ths : a.T + 0.12; if (tau < tS2) { runTo(m, st, arrive, tRun0, a.v || 5.6, () => xz(tg), 'idle', tau, f.ph); return; } const ths2 = piv.ths, c = Math.min(TH.tcW + (tau - tS2) * ths2, CLIP['Throw Object'].duration), b = shiftHips(m.pose('Throw Object', c), f.shift[0], f.shift[1]), w = smooth((tau - tS2) / 0.12), y1 = Math.atan2(tg[0] - arrive[0], tg[1] - arrive[1]), ySS = yawTo(xz(arrive), from);
      let q = MX.blend(m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true), b, w); if (tau > piv.tRel + 0.9) { const ip = cheerOr(m, f, tau), [ax, az] = hipsXZ(q), [bx, bz] = hipsXZ(ip); shiftHips(ip, ax - bx, az - bz); q = MX.blend(q, ip, smooth((tau - piv.tRel - 0.9) / 0.5)); }
      m.place(arrive[0], 0, arrive[1], ySS + angTo(ySS, y1) * smooth((tau - tS2) / 0.2)); m.apply(q); return; }
    /* 도루 태그 — 공을 받자마자 몸을 숙여 미끄러져 들어오는 주자의 앞다리에 글러브(세이프면 늦은 태그) */
    const rrS = a.tag != null && isSB ? RUN.find((x) => x.r.steal) : null, kc = rrS ? smooth((tau - (a.T - 0.12)) / 0.2) * (1 - smooth((tau - (a.T + 0.75)) / 0.4)) : 0;
    if (kc > 0) { const ft = rrS.p.at('LeftFoot').lerp(rrS.p.at('Hips'), 0.35), y0 = yawTo(xz(arrive), from), yT = yawTo(xz(arrive), ft), idle = m.pose('Goalkeeper Idle', tau + f.ph * 3 + 10, true), cr = shiftHips(m.pose('Throw Object', TH.tcP - 0.1), f.shift[0], f.shift[1]);
      const dd = V(arrive[0] - st[0], 0, arrive[1] - st[1]), LL = dd.length(), rs = C.runStop(tau - tRun0, a.v || 5.6, Math.max(0, LL * 0.72), 6.5), pp = V(st[0], 0, st[1]).addScaledVector(dd.normalize(), Math.min(LL, rs.s));   /* runTo 와 같은 자리 */
      m.place(pp.x, 0, pp.z, y0 + angTo(y0, yT) * kc); m.apply(MX.blend(idle, cr, kc * 0.85));
      const kr = smooth((tau - (a.T - 0.45)) / 0.35) * (1 - smooth((tau - (a.T + 0.1)) / 0.15)), kt = smooth((tau - (a.T + 0.02)) / 0.14) * (1 - smooth((tau - (a.T + 0.6)) / 0.3));
      if (kr > 0 && RECV[f.pos]) ikHand(m, 'Left', RECV[f.pos], kr); if (kt > 0) ikHand(m, 'Left', ft, kt); return; }
    runTo(m, st, arrive, tRun0, a.v || 5.6, () => from, cheerT && tau > a.T + 0.4 ? 'cheer' : 'idle', tau, f.ph, cheerT && tau > a.T + 0.4 ? cheerT : null);
    const k = smooth((tau - (a.T - 0.45)) / 0.35) * (1 - smooth((tau - (a.T + (piv ? 0.1 : a.tag != null ? 0.12 : 0.35))) / 0.18)); if (k > 0 && RECV[f.pos]) ikHand(m, 'Left', RECV[f.pos], k); }

  /* ───────── 공 — 손 안 → 투구 → 타구 → 줍기/잡기 → 송구(들) → 받는 글러브 ───────── */
  const manOf = (q) => (q === 'P' ? P_PIT : F[q] ? F[q].p : P_PIT);
  let HBPD = V(), REL_P = null, PLATE = null, POCKET = null, THR = [], BPTS = P.ball && P.ball.pts, TEND = 0, PICKER = null;
  function ballPos(tau) {
    if (tau < RIG.T_REL || !REL_P) return P_PIT.at(RELH).add(V(0, -0.02, 0));
    if (isHBP && tau >= T.PLATE) { const u = tau - T.PLATE, b = atPts(P.ball.pts2, u), k = 1 - smooth(u / 0.45); return V(b[0] + HBPD.x, b[1] + HBPD.y * k, b[2] + HBPD.z); }
    if (PO) { if (tau < T.PLATE) { const s = (tau - RIG.T_REL) / (T.PLATE - RIG.T_REL); if (isK) { const qd = Math.pow(s, 3.2), aim = V(...PC.aim), pp = REL_P.clone().lerp(aim, s); pp.y += 0.1 * Math.sin(Math.PI * s) - (aim.y - PLATE.y) * qd; pp.x += (PLATE.x - aim.x) * qd; return pp; } return REL_P.clone().lerp(PLATE, s).add(V(0, 0.16 * Math.sin(Math.PI * s), 0)); }
      if (tau < T.CATCH) return PLATE.clone().lerp(POCKET, (tau - T.PLATE) / (T.CATCH - T.PLATE)); if (!isSB) return pocketOf(F.C.p); }
    if (tau < T.HIT) { const s = (tau - RIG.T_REL) / (T.HIT - RIG.T_REL); return REL_P.clone().lerp(C0, s).add(V(0, 0.1 * Math.sin(Math.PI * s), 0)); }
    const tf = tau - (T.HIT || 0);
    if (K === 'e' && tau >= T.BOBBLE && tau < T.PICK) { const b = atPts(P.ball.pts2, tau - T.BOBBLE); return V(b[0], b[1], b[2]); }
    if (!isSB && tau < TEND) { const b = atPts(BPTS, tf); return V(b[0], b[1] + DY0 * (1 - smooth(tf / 0.35)), b[2]); }
    if (K === 'hr') { const b = BPTS[BPTS.length - 1]; return V(b[1], b[2], b[3]); }
    /* 줍기 · 잡기 이후 */
    if (K === 'e') return F[P.errPos].p.at('RightHandMiddle1');
    if (THR.length === 0) return PICKER ? (K === 'fo' ? pocketOf(PICKER) : PICKER.at('RightHandMiddle1')) : V(...P.ball.pick || [0, 0, 0]);
    const t0 = THR[0];
    if (isSB && tau < t0.t0) return tau < t0.t0 - 0.28 ? pocketOf(F.C.p) : pocketOf(F.C.p).lerp(F.C.p.at('RightHandMiddle1'), smooth((tau - t0.t0 + 0.28) / 0.12));
    if (tau < t0.t0) { if (K === 'fo') return tau < t0.t0 - 0.3 ? pocketOf(PICKER) : pocketOf(PICKER).lerp(PICKER.at('RightHandMiddle1'), smooth((tau - t0.t0 + 0.3) / 0.15)); const M0 = V(...P.ball.pick); return M0.lerp(PICKER.at('RightHandMiddle1'), smooth((tau - TEND) / 0.06)); }
    for (let i = 0; i < THR.length; i++) { const th = THR[i], nx = THR[i + 1];
      if (tau < th.t1) return th.arc.at(tau - th.t0);
      const rm = manOf(th.to); if (!nx || tau < nx.t0) { if (nx && tau > th.t1 + 0.08) return pocketOf(rm).lerp(rm.at('RightHandMiddle1'), smooth((tau - th.t1 - 0.08) / 0.1)); return pocketOf(rm); } }
    return pocketOf(manOf(THR[THR.length - 1].to)); }

  /* ───────── 관중 · 불꽃 · 전광판 ───────── */
  const TDEC = K === 'hr' ? T.LAND : K === 'k' ? T.CALL : isBB ? T.BB : K === 'fo' ? T.CATCH : K === 'go' || K === 'dp' ? T.OUT : K === 'sb' ? (P.stealOk ? Math.max(T.ARR1, (RUN.find((x) => x.r.steal) || { r: { tArr: 0 } }).r.tArr) + 0.08 : T.ARR1 + 0.1) : K === 'e' ? T.BOBBLE + 0.1 : K === '3b' ? T.DEC3 : P.homePlay ? T.HOMEPLAY : (T.SCORE || T.PICK);   /* 결과가 정해지는 때 */
  const offSide = P.off === 0 ? 'away' : 'home', defSide = P.off === 0 ? 'home' : 'away', good = ['hr', '1b', '2b', '3b', 'bb', 'hbp', 'e'].includes(K) || (K === 'sb' && P.stealOk), joyT = K === 'hr' ? T.LAND : (T.SCORE || TDEC);
  const crowd = (tau) => ({ stand: smooth((tau - (T.HIT || T.CATCH) - 0.3) / 1.0) * (1 - 0.5 * smooth((tau - joyT - 1.5) / 1.5)) * (P.li >= 1.2 || good ? 1 : 0.6), jump: smooth((tau - joyT) / 0.25) * (good || P.li >= 1.2 ? 1 : 0.4), jt: tau - joyT, side: good ? offSide : defSide, thr: tau > joyT ? 0.87 : 0.985 });   /* 사진 불빛 — 공이 날아가는 동안은 늘리지 않음(12-09, 공과 헷갈림) · 결과가 난 뒤에만 많아짐 */
  const fw = K === 'hr' ? (tau) => tau - T.LAND : null;
  const SC0 = P.s0, SC1 = P.s1;
  const boardKey = (tau) => { const k = tau >= TDEC + 0.1, f = k && Math.floor((tau - TDEC) * 4) % 2 === 0; return k ? 'e' + (f ? 1 : 0) : 'pre'; };
  function drawBoard(g, w, h, tau, key) { g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (key !== 'pre') { const fl = key === 'e1', [t1, t2] = P.text.board; g.fillStyle = fl ? '#0f2a4f' : '#081426'; g.fillRect(0, 0, w, h); g.font = /[가-힣]/.test(t1) ? '900 150px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif' : '700 170px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.fillStyle = fl ? '#ffffff' : GOLD; g.fillText(t1, w / 2, 170, w - 80); g.font = '900 64px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.fillStyle = '#ffffff'; g.fillText(t2, w / 2, 340, w - 80); return; }
    const L = P.board.line, nI = Math.max(9, L[0].length, L[1].length); g.font = '700 46px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.fillStyle = '#8fa0b8'; const xs = (i) => 300 + i * (702 / (nI + 3)) * 1.0;
    for (let i = 0; i < nI; i++) g.fillText(String(i + 1), xs(i), 70); ['R', 'H', 'E'].forEach((s, k) => g.fillText(s, xs(nI + k), 70));
    [0, 1].forEach((r) => { const y = 160 + r * 100; g.textAlign = 'left'; g.font = '900 64px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.fillStyle = COL[r]; g.fillText(P.clubs[r], 60, y); g.textAlign = 'center'; g.font = '700 60px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      for (let i = 0; i < nI; i++) { const v = L[r][i]; g.fillStyle = '#ffffff'; g.fillText(v == null ? '' : String(v), xs(i), y); } g.fillStyle = GOLD; [SC0[r], P.board.hits[r], 0].forEach((v, k) => g.fillText(String(v), xs(nI + k), y)); });
    g.fillStyle = '#ffd54f'; g.font = '800 50px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'left'; g.fillText(`${P.text.sit}   타자 ${P.bat.name}`, 60, 380, w - 120); }

  /* ───────── 한 장면 ───────── */
  function update(tau) { posePitcher(tau); if (!REL_P) return; poseBatter(tau); poseCatcher(tau); poseUmps(tau); for (const x of RUN) poseRunner(x, tau); for (const q of FPOS) if (q !== 'C') poseFielder(F[q], tau); }
  const bat = (tau) => batAt(tau, true);

  /* ───────── 생기(12-12): 시선 · 숨쉬기 · 머리카락 — 그리기 바로 전에 무대(renderFrame)가 부름(init 의 update 들과 섞이지 않게 따로) ─────────
     목표: 공을 놓기 전엔 투수 → 포수 미트 · 타자 · 포수 · 심판 · 주자 → 투수 손 · 수비수 → 홈. 놓은 뒤엔 모두 공(0.05초 늦게 — 사람 눈이 따라가는 맛).
     타자는 휘두르는 동안 동작이 고개를 잡고(무게 작게), 친 뒤 달리면 앞을 봄 · 주자는 달리는 동안 앞 · 던지는 수비수는 받는 쪽.
     경기 끝(반응 시작 0.5초 뒤)부터는 환호 · 아쉬움 동작이 고개를 잡게 무게를 줄임 */
  const HOME_LK = V(0, 0.95, 0.3), MITT_LK = V(...RIG.MITT);
  function life(tau, camPos, low) {
    const rel = !!REL_P && tau >= RIG.T_REL, bl = rel ? ballPos(Math.max(RIG.T_REL, tau - 0.05)) : null;
    const tEnd = P.react && P.react.T0 != null ? P.react.T0 : 99, wEnd = 1 - 0.65 * smooth((tau - tEnd - 0.5) / 0.8), hairD = low ? 14 : 30;
    /* 12-12 2단계: 원래 빠른 순간(투구 · 휘두르기 · 던지기)은 튐 잇기 · 발 고정을 끔(fast) ·
       공을 받는 순간(포수 포구 · 뜬공 잡기 · 땅볼 줍기 · 송구 받기)은 잇기만 끔(hold — 공은 미리 셈한 글러브 자리로 오므로 글러브를 옮기면 안 됨) */
    const near = (t, a = 0.45, b = 0.2) => t != null && tau > t - a && tau < t + b;
    const go = (m, name, look, w, fast = false) => { if (!m || !m.wrap.visible || m.synced === false) return; let hold = false;
      for (const th of THR) { if (manOf(th.from) === m) { if (tau > th.t0 - 0.7 && tau < th.t0 + 0.25 && RECV[th.to]) { look = RECV[th.to]; w = Math.min(w, 0.6); } if (tau > th.t0 - 0.6 && tau < th.t0 + 0.3) fast = true; }
        if (manOf(th.to) === m && near(th.t1)) hold = true; }
      if ((m === PICKER && (near(T.CATCH) || near(T.PICK) || near(T.BOBBLE))) || (m === F.C.p && near(T.CATCH))) hold = true;
      LIFE.post(m, { tau, name, look, w: w * wEnd, hair: !!camPos && m.wrap.position.distanceTo(camPos) < hairD, inert: !fast && !hold, feet: !fast }); };
    const rp = REL_P || HOME_LK, tHit = T.HIT || T.CATCH || T.PLATE || 99, sw0 = T.SW0 != null ? T.SW0 : 99;
    /* 타자: 휘두르기(공 맞히기 = 시작 + 약 1.0 ~ 1.17초)부터 방망이를 놓을 때까지(단타 1.42 · 홈런 1.8 · 삼진 2.67 · 볼넷은 던지는 때) */
    const tDrop = sw0 < 99 ? sw0 + (isK ? RIG.SWK.drop : K === 'hr' ? RIG.SWH.flip : SWI.drop) : null, batFast = (sw0 < 99 && tau > sw0 + 0.7 && tau < tDrop + 0.12) || near(T.TOSS, 0.4, 0.12);
    const wBat = !rel ? 0.8 : tau < sw0 ? 0.9 : tau < tHit + 0.25 ? 0.35 : K === 'hr' ? 0.8 * (1 - smooth((tau - (T.LAND || tHit + 3) - 0.3) / 0.6)) : 0.45 * (1 - smooth((tau - tHit - 0.9) / 0.5));
    go(P_PIT, 'PIT', rel ? bl : POCKET || MITT_LK, 0.85, tau > RIG.T_REL - 1.0 && tau < RIG.T_REL + 0.35);
    go(P_BAT, 'BAT', rel ? bl : rp, wBat, batFast);
    go(F.C.p, 'C', rel ? bl : rp, 0.85);
    UM.forEach(({ p }, i) => go(p, 'U' + i, rel ? bl : rp, 0.8));
    RUN.forEach((x, i) => go(x.p, 'R' + i, rel ? bl : rp, tau < x.r.t0 ? 0.8 : 0.2));
    for (const q of FPOS) if (q !== 'C') go(F[q].p, 'F_' + q, rel ? bl : HOME_LK, 0.85);
  }

  /* ───────── 카메라 — 대본의 장면 목록(종류 · 시각) → 자리 ───────── */
  const BALL = () => ballPos(curTau);
  let curTau = 0;
  const DVH = Object.values(P.fielders).flatMap((q) => q.acts).find((a) => a.type === 'dive') || null;   /* 땅볼 안타에 몸을 날린 내야수 */
  const DFIELD = (() => { const a = (P.kind === 'go' || P.kind === 'dp') ? F[P.pos] : P.kind === 'e' ? F[P.errPos] : P.hitWho ? F[P.hitWho] : P.kind === 'fo' ? F[P.pos] : null; return a; })();
  const SH = P.shots.map((s) => Object.assign({}, s, { tau: s.rate === 0 ? () => s.tau0 : (t) => s.tau0 + (t - s.t0) * s.rate }));
  const shOf = { open: [[0, 0, 30], 70], pitch: [[0, 0, 9], 16], slow: [[0.5, 0, 0], 6], slowK: [[0.5, 0, 0], 6], slowBB: [[0.5, 0, 0], 6], call: [[0, 0, -1], 7], pitcher: [[0, 0, 17], 9], replayHigh: [[0, 0, 2], 8], batterFront: [[1, 0, 0], 7], highHome: [[-8, 0, 22], 30], replayBat: [[1, 0, 0], 7], first: [[-19, 0, 19], 12], firstSlow: [[-19, 0, 19], 7], firstBat: [[-20, 0, 21], 8], second: [[0, 0, 38], 10], secondSlow: [[0, 0, 38], 6], third: [[19, 0, 19], 10], slowHBP: [[0.5, 0, 0], 6], stealRun: [[-10, 0, 28], 22], stealSide: [[0, 0, 38], 9], stealSlow: [[0, 0, 38], 6], homeSlide: [[1, 0, 1], 10], diveHit: [[0, 0, 25], 14], ifnot: [[0, 0, 50], 75], home: [[3, 0, 3], 12], mound: [[0, 0, 17], 14] };
  for (const s of SH) { s.sh = shOf[s.type] || [[0, 0, 40], 60]; s.trail = { open: 0, pitch: 0.12, slow: 0.05, slowK: 0.05, slowBB: 0.05, track: 0.35, wall: 0.4, catch: 0.3, catchSlow: 0.12, fielder: 0.25, fielderHit: 0.3, first: 0.2, firstSlow: 0.06, second: 0.2, secondSlow: 0.06, third: 0.2, stealRun: 0.25, stealSide: 0.2, stealSlow: 0.06, homeSlide: 0.25, diveHit: 0.3, bobbleSlow: 0.1, home: 0.3, replayHigh: 0.06 }[s.type] ?? 0; s.ts = s.slow ? 0.03 : s.type === 'pitch' ? 0.05 : undefined; s.swing = s.type === 'slow' || s.type === 'slowK'; s.dof = ['slow', 'slowK', 'slowBB', 'slowHBP', 'call', 'pitcher', 'catch', 'catchSlow', 'bobbleSlow', 'first', 'firstSlow', 'firstBat', 'second', 'secondSlow', 'third', 'home', 'mound', 'hero', 'batterFront', 'replayBat', 'stealSide', 'stealSlow', 'homeSlide', 'diveHit'].includes(s.type); }
  const TOTAL = P.TOTAL;
  /* 높은 내야 · 포수 뜬공 카메라(12-08 점검) — 잡기 전까지 공이 가장 높이 간 높이 · 카메라 자리는 한 번만: 공 길 옆으로 꼭대기 높이의 0.62배 + 2m(8 ~ 17m) 물러나되 관중석 2.5m 안쪽, 양쪽 중 덜 줄어드는 쪽 */
  const POP_APEX = K === 'fo' ? Math.max(0, ...P.ball.pts.filter((q) => q[0] <= T.CATCH).map((q) => q[2])) : 0; let POPCAM = null;
  function popupCam(c, toH, side) { const RF = C.RF, D = clamp(0.62 * POP_APEX + 2, 8, 17);
    const tryAt = (sg) => { let d = D, p = null; for (let i = 0; i < 12; i++) { p = c.clone().addScaledVector(side, sg * d).addScaledVector(toH, 2).add(V(0, 1.6, 0)); const a = Math.atan2(p.x, p.z) * 180 / Math.PI; if (!RF || Math.hypot(p.x, p.z) < RF(a) - 2.5) break; d *= 0.85; } return { p, d }; };
    const A = tryAt(-1), B = tryAt(1); return (B.d > A.d + 1 ? B : A).p; }
  function cam(s, u, tau) { curTau = tau; const ty = s.type;
    /* 12-10: 시작점을 홈 뒤 가운데 쪽으로(-30, 44, -64 → -12, 44, -70) — 예전엔 첫 1초쯤 홈 뒤 왼쪽 조명탑(a = -150, 12m 앞) 기둥이 화면을 세로로 가림 */
    if (ty === 'open') return { p: V().lerpVectors(V(-12, 44, -70), V(-19, 30, -46), ease(u)), l: V().lerpVectors(V(0, 0, 42), V(0, 2, 30), ease(u)), fov: 50, near: 1 };
    if (ty === 'pitch') return { p: V(5.0 + 0.06 * Math.sin(u * 4), 13.5, 118), l: V(0.35, isK ? 1.0 : 1.15, 0.0), fov: 3.4, near: 40 };
    if (ty === 'slow') return { p: V().lerpVectors(XV(-3.4, 1.05, 2.9), XV(-3.0, 1.05, 2.55), u), l: XV(0.55, 1.0, 0.25), fov: 30, near: 0.1 };
    if (ty === 'slowK') return { p: V().lerpVectors(XV(-3.4, 0.95, 1.05), XV(-3.05, 0.92, 0.8), u), l: XV(0.45, 0.86, -0.05), fov: 37, near: 0.1 };
    if (ty === 'slowBB') return { p: V().lerpVectors(XV(-3.4, 1.05, 1.1), XV(-3.05, 1.0, 0.85), u), l: XV(0.4, 1.0, -0.1), fov: 38, near: 0.1 };
    if (ty === 'call') return { p: V().lerpVectors(XV(-1.75, 1.5, -0.45), XV(-1.55, 1.52, -0.7), ease(u)), l: XV(0.35, 1.28, -2.0), fov: 34, near: 0.1 };
    if (ty === 'pitcher') return { p: V().lerpVectors(V(0.9, 1.6, 13.4), V(0.7, 1.55, 14.0), ease(u)), l: V(0, 1.55, 18.1), fov: 24, near: 0.1 };
    if (ty === 'replayHigh') return { p: V(-0.9, 6.6, -9.6), l: V(0.25, 0.55, 1.3), fov: lerp(19, 17, u), near: 0.1 };
    if (ty === 'batterFront') return { p: V().lerpVectors(XV(-1.6, 1.55, 1.8), XV(-1.9, 1.6, 2.3), ease(u)), l: P_BAT.at('Spine2').add(V(0, 0.2, 0)), fov: 38, near: 0.1 };
    if (ty === 'highHome') return { p: V().lerpVectors(V(-1.5, 9.5, -9.5), V(-2.4, 8.6, -7.6), ease(u)), l: V(-7.0, 0.6, 24.0), fov: 40, near: 0.5 };
    if (ty === 'track') { const bp = ballPos(Math.max(T.HIT, tau - 0.1)), p = V().lerpVectors(V(-2.6, 6.0, -15.5), V(-3.6, 9.5, -19.5), ease(u)); return { p, l: bp.clone().lerp(V(bp.x * 0.85, Math.max(0.5, bp.y * 0.6), bp.z * 0.85), K === 'hr' ? 0 : 0.3), fov: lerp(42, 28, ease(u)), near: 0.5 }; }
    if (ty === 'wall') { const L2 = V(P.ball.land[0], 0, P.ball.land[2]), out = L2.clone().normalize(), side = V(out.z, 0, -out.x), wa = Math.atan2(L2.x, L2.z), fr = 98 + 24 * Math.cos(2 * wa), base = out.clone().multiplyScalar(fr + 3).add(V(0, 6, 0));
      const bp = ballPos(Math.min(tau, T.LAND)), k = smooth((tau - (T.LAND - 0.75)) / 0.6), l = tau < T.LAND ? base.clone().lerp(bp, 0.55 * k) : L2.clone().add(V(0, 8.5, 0)).lerp(out.clone().multiplyScalar(fr + 40).add(V(0, 26, 0)), smooth((tau - T.LAND - 0.1) / 1.0));
      return { p: out.clone().multiplyScalar(fr - lerp(27, 23, ease(u))).addScaledVector(side, -9).add(V(0, lerp(2.3, 2.7, u), 0)), l, fov: 50, near: 0.3 }; }
    if (ty === 'replayBat') return { p: V().lerpVectors(XV(3.0, 1.65, -3.9), XV(3.7, 1.72, -2.7), ease(u)), l: V().lerpVectors(XV(1.0, 1.4, 0.2), XV(0.95, 1.5, 0.35), ease(u)), fov: lerp(40, 36, u), near: 0.1 };
    if (ty === 'catch' || ty === 'catchSlow') { const BC = V(...P.ball.catchAt), c = V(BC.x, 0, BC.z), toH = c.lengthSq() > 4 ? V(-BC.x, 0, -BC.z).normalize() : V(0, 0, -1), side = V(toH.z, 0, -toH.x), mm = F[P.pos].p.at('Spine2'), near = c.length() < 30;
      const wa = Math.atan2(c.x, c.z), gap = Math.abs(wa) < Math.PI / 4 + 0.05 ? 98 + 24 * Math.cos(2 * wa) - c.length() : 99, wall = gap < 7;   /* 펜스 바로 앞 잡기 — 카메라를 멀리(펜스가 화면을 덮지 않게) */
      if (ty === 'catchSlow') return { p: c.clone().addScaledVector(toH, near ? 3.4 : wall ? 8.5 : 4.4).addScaledVector(side, -1.1).add(V(0, wall ? 1.4 : 1.2, 0)), l: BC.clone().add(V(0, -0.3, 0)).lerp(mm, 0.3), fov: wall ? 30 : 36, near: 0.1 };
      const bp = ballPos(Math.min(tau, T.CATCH));
      if (near && POP_APEX > 9) { const pc = POPCAM || (POPCAM = popupCam(c, toH, side)), wp = tau < T.CATCH ? smooth((bp.y - 2) / 6) * 0.9 : 0;   /* 높은 내야 · 포수 뜬공(12-08 점검): 공이 카메라 머리 위로 지나가 2초 넘게 하늘만 보이던 것 → 공 길 옆으로 물러난 카메라가 공을 따라 올려 봤다 잡는 수비로 내려옴 */
        return { p: pc, l: c.clone().add(V(0, 1.3, 0)).lerp(mm, 0.5).lerp(bp, wp), fov: lerp(30, 50, wp / 0.9), near: 0.2 }; }   /* 공이 내려올수록 잡는 수비 쪽으로 당김(50° → 30°) */
      const wb = tau < T.CATCH && near ? smooth((bp.y - 3) / 12) * 0.6 : 0,   /* 내야 뜬공만 공 쪽으로 고개를 듦(외야는 공이 위에서 화면에 들어옴) */ dd = near ? [6.0, 5.4] : wall ? [15.5, 14.0] : [7.6, 6.8];
      return { p: c.clone().addScaledVector(toH, lerp(dd[0], dd[1], ease(u))).addScaledVector(side, wall ? -3.2 : -1.8).add(V(0, near ? 1.9 : wall ? 1.6 : 1.45, 0)), l: c.clone().add(V(0, wall ? 1.2 : 1.45, 0)).lerp(mm, 0.55).lerp(bp, wb), fov: near ? 44 : wall ? 32 : 36, near: 0.2 }; }
    if (ty === 'fielder' || ty === 'fielderHit') { const f = DFIELD, Qp = QRT[f.pos] || f.d.acts[0].to, M = V(Qp[0], 0, Qp[1]), out = M.lengthSq() > 1 ? M.clone().normalize() : V(0, 0, 1), side = V(out.z, 0, -out.x);
      if (ty === 'fielder') return { p: M.clone().addScaledVector(out, lerp(7.0, 6.2, u)).addScaledVector(side, 2.6).add(V(0, 1.5, 0)), l: M.clone().addScaledVector(out, -9).addScaledVector(side, -6).add(V(0, 0.7, 0)), fov: 46, near: 0.2 };
      const wa = Math.atan2(M.x, M.z), gap = Math.abs(wa) < Math.PI / 4 + 0.05 ? 98 + 24 * Math.cos(2 * wa) - M.length() : 99;
      if (gap < 8) return { p: M.clone().addScaledVector(out, -lerp(9.4, 8.6, u)).addScaledVector(side, 4.2).add(V(0, 2.5, 0)), l: M.clone().addScaledVector(out, -0.6).add(V(0, 0.7, 0)), fov: 40, near: 0.2 };   /* 펜스 앞에서 줍기(12-08 점검) — 펜스 2 ~ 3m 앞 카메라에 거리 표지가 화면을 덮고 큰 글자와 겹치던 것 → 뒤 · 위로 빼고 넓게 */
      return { p: M.clone().addScaledVector(out, -lerp(6.2, 5.6, u)).addScaledVector(side, 3.4).add(V(0, 1.35, 0)), l: M.clone().addScaledVector(out, -1.0).add(V(0, 0.85, 0)), fov: 31, near: 0.2 }; }
    if (ty === 'slowHBP') return { p: V().lerpVectors(XV(-3.3, 1.15, 1.6), XV(-3.0, 1.1, 1.3), u), l: XV(0.9, 1.0, 0.0), fov: 36, near: 0.1 };
    if (ty === 'third' && K === '3b') { const b = P_BAT.at('Spine2'); return { p: V().lerpVectors(V(11.8, 1.35, 12.6), V(12.4, 1.3, 13.4), ease(u)), l: b.clone().lerp(V(19.2, 0.7, 19.6), 0.5), fov: 40, near: 0.2 }; }   /* 3루타 슬라이딩 — 내야 쪽에서(주자가 3루수보다 앞) */
    if (ty === 'third') { const b = s.who === 'bat' ? P_BAT.at('Spine2') : V(19.2, 1.0, 19.6); return { p: V().lerpVectors(V(27.2, 1.45, 13.4), V(26.6, 1.4, 14.2), ease(u)), l: b.clone().lerp(V(19.0, 1.0, 19.8), 0.4), fov: 38, near: 0.2 }; }
    /* 도루 — 홈 쪽 내야(주자 길에서 4 ~ 6m 옆)에서 미끄러져 들어오는 주자를 옆으로 · 받는 수비는 베이스 뒤 */
    if (ty === 'stealSide') return { p: V().lerpVectors(V(4.6, 1.45, 32.1), V(4.0, 1.4, 32.9), ease(u)), l: V(-0.7, 0.55, 37.9), fov: 40, near: 0.2 };
    if (ty === 'stealSlow') return { p: V().lerpVectors(V(2.7, 0.78, 35.2), V(2.35, 0.74, 35.65), u), l: V(-0.45, 0.35, 38.3), fov: 42, near: 0.1 };
    /* 홈 슬라이딩 — 3루 쪽 파울 지역 낮게(주자가 포수보다 앞에 보임 · 주심 세이프 신호도) */
    if (ty === 'homeSlide') return { p: V().lerpVectors(V(5.8, 1.3, -1.7), V(5.2, 1.22, -1.25), ease(u)), l: V().lerpVectors(V(1.7, 0.75, 1.9), V(0.6, 0.55, 0.9), ease(u)), fov: 46, near: 0.1 };
    if (ty === 'secondSlow') return { p: V().lerpVectors(V(-4.0, 0.95, 35.0), V(-3.7, 0.92, 35.4), u), l: V(-0.3, 0.6, 38.6), fov: 40, near: 0.1 };
    if (ty === 'stealRun') { const rr = RUN.find((x) => x.r.steal), rb = rr ? rr.p.at('Spine2') : V(-12, 1, 30); return { p: V().lerpVectors(V(-27.5, 2.3, 11.5), V(-24.0, 2.2, 14.5), ease(u)), l: rb.clone().lerp(V(0, 1, 38.6), 0.25), fov: 44, near: 0.3 }; }
    if (ty === 'bobbleSlow') { const f = DFIELD, a = f.d.acts[0], M = V(...a.M), Mz = V(M.x, 0, M.z), toH = Mz.lengthSq() > 1 ? Mz.clone().negate().normalize() : V(0, 0, -1), sd = V(toH.z, 0, -toH.x); return { p: Mz.clone().addScaledVector(toH, 4.2).addScaledVector(sd, 1.4).add(V(0, 1.0, 0)), l: Mz.clone().add(V(0, Math.max(0.5, M.y * 0.7), 0)), fov: 38, near: 0.1 }; }
    if (ty === 'diveHit') { const a = DVH, P0 = V(a.P0[0], 0, a.P0[1]), lk = V(a.look[0], 0, a.look[1]), mid = P0.clone().lerp(lk, 0.45), toH = mid.clone().negate().setY(0).normalize(), sd = V(toH.z, 0, -toH.x);   /* 몸을 날리는 내야수 — 홈 쪽 앞에서 */
      return { p: mid.clone().addScaledVector(toH, lerp(8.0, 7.2, ease(u))).addScaledVector(sd, 1.8).add(V(0, 1.5, 0)), l: mid.clone().add(V(0, 0.45, 0)), fov: 44, near: 0.2 }; }
    if (ty === 'ifnot') return { p: V().lerpVectors(V(-6, 30, -40), V(-4, 31, -37), u), l: V(0, 0, 52), fov: 48, near: 1 };
    if (ty === 'first') return { p: V().lerpVectors(V(-27.2, 1.45, 13.4), V(-26.6, 1.4, 14.2), ease(u)), l: V(-19.0, 1.0, 19.8), fov: 36, near: 0.2 };
    if (ty === 'firstSlow') return { p: V().lerpVectors(V(-21.9, 0.78, 16.4), V(-21.6, 0.76, 16.8), u), l: V(-19.2, 0.72, 19.7), fov: 42, near: 0.1 };
    if (ty === 'firstBat') { const b = P_BAT.at('Spine2'); return { p: V(-24.6, 1.65, 18.3).lerp(V(-24.9, 1.65, 18.9), u), l: b.clone().add(V(0, 0.3, 0)), fov: 42, near: 0.1 }; }
    if (ty === 'second' && s.who !== 'bat') return { p: V().lerpVectors(V(4.2, 1.6, 31.6), V(3.7, 1.55, 32.3), ease(u)), l: V(-0.4, 0.8, 38.6), fov: 40, near: 0.2 };   /* 병살 · 포스 — 홈 쪽 내야에서(주자 슬라이딩 길 밖) */
    if (ty === 'second') { const b = s.who === 'bat' ? P_BAT.at('Spine2') : V(0, 1.0, 38.6); return { p: V().lerpVectors(V(-7.5, 1.6, 32.5), V(-7.0, 1.55, 33.4), ease(u)), l: b.clone().add(V(0, s.who === 'bat' ? 0.2 : 0, 0)), fov: 40, near: 0.2 }; }
    if (ty === 'home') return { p: V().lerpVectors(V(-4.9, 1.35, 4.6), V(-4.3, 1.3, 3.9), ease(u)), l: V().lerpVectors(V(2.0, 1.0, 2.6), V(1.2, 0.95, 1.6), ease(u)), fov: 46, near: 0.1 };
    if (ty === 'mound') return { p: V().lerpVectors(V(-4.4, 2.0, 11.6), V(-3.8, 1.9, 12.5), ease(u)), l: V(0.3, 1.2, 17.6), fov: 44, near: 0.2 };
    /* hero — 주인공 가까이(홈 쪽에서) */
    if (s.who === 'catcher') { const cb = F.C.p.at('Spine2'); return { p: V().lerpVectors(V(-2.3 * mx, 1.45, 2.4), V(-2.0 * mx, 1.42, 2.1), ease(u)), l: cb.clone().add(V(0, 0.25, 0)), fov: 34, near: 0.1 }; }   /* 포수는 타자 반대쪽 앞에서(타자가 가리지 않게) */
    const hm = s.who === 'bat' ? P_BAT : s.who === 'runner' ? (RUN.find((x) => x.r.steal) || { p: P_BAT }).p : s.who === 'catcher' ? F.C.p : heroMan(), hp = hm.at('Hips'), hd = hm.at('Head'), yw = hm.wrap.rotation.y, fwd = V(Math.sin(yw), 0, Math.cos(yw)), sd = V(fwd.z, 0, -fwd.x), c = hp.clone().lerp(hd, 0.6);
    return { p: V(hp.x, 0, hp.z).addScaledVector(fwd, lerp(4.1, 3.7, ease(u))).addScaledVector(sd, 0.9).add(V(0, c.y + 0.12, 0)), l: c, fov: 30, near: 0.1 }; }

  /* 공 보임 · 꼬리 · 휘두름 자국 · 빛 · 초점 · 집중선 */
  const ball = (tau) => ({ p: ballPos(tau), vis: tau > 0.52 && (K !== 'hr' || tau < T.LAND + 0.03) && (!(isK || isBB) || tau < T.CATCH + 1.2), glow: tau > RIG.T_REL && (tau < TEND || THR.some((t) => tau > t.t0 && tau < t.t1)) });
  const trail = (tau, s) => { if (!s.trail) return null; if (tau > RIG.T_REL && tau < Math.max(T.HIT || 0, TEND, T.CATCH || 0) + 0.1) return { t0: Math.max(RIG.T_REL, tau - s.trail), t1: Math.min(tau, Math.max(TEND, T.CATCH || 0, T.HIT || 0) || tau), vis: true }; const th = THR.find((t) => tau > t.t0 && tau < t.t1 + 0.1); return th ? { t0: Math.max(th.t0, tau - s.trail), t1: Math.min(tau, th.t1), vis: true } : null; };
  function swing(tau, s) { if (!SWC || isBB) return null; const tc = isK ? RIG.SWK.tcMiss : P.swing.tc, a = T.SW0 + tc - 0.17, b = T.SW0 + tc + 0.22; if (!(tau > a && tau < b)) return null; const pts = []; for (let i = 0; i <= 24; i++) { const x = batAt(lerp(Math.max(a, tau - 0.045), tau, i / 24)); pts.push(x.G.clone().addScaledVector(x.D, 0.7)); } poseBatter(tau); return pts; }
  function flash(tau, s) { const tHit = PO ? T.CATCH : T.HIT, fk = (tau - tHit) / 0.06; if (fk > 0 && fk < 1 && (s.type === 'pitch' || s.type === 'slow' || s.type === 'slowK')) return { p: PO ? POCKET : C0, size: (s.type === 'pitch' ? 0.4 : 0.3) * (0.4 + fk), op: 1 - fk };
    for (const th of THR) { const fa = (tau - th.t1) / 0.07; if (fa > 0 && fa < 1 && ['first', 'firstSlow', 'second', 'home', 'homeSlide', 'stealSide', 'stealSlow', 'third'].includes(s.type)) return { p: th.p1, size: (s.slow ? 0.22 : 0.3) * (0.4 + fa), op: 1 - fa }; }
    if (K === 'fo') { const fc = (tau - T.CATCH) / 0.08; if (fc > 0 && fc < 1 && (s.type === 'catch' || s.type === 'catchSlow')) return { p: V(...P.ball.catchAt), size: (s.slow ? 0.22 : 0.32) * (0.4 + fc), op: 1 - fc }; } return null; }
  const focus = (s, tau) => { const ty = s.type; if (ty === 'call') return UM[0].p.at('Head'); if (ty === 'pitcher' || ty === 'mound') return P_PIT.at('Spine2'); if (ty === 'catch' || ty === 'catchSlow') return F[P.pos].p.at('Spine2');
    if (ty === 'first' || ty === 'firstSlow') return F['1B'].p.at('Spine2').lerp(P_BAT.at('Spine2'), 0.5); if (ty === 'second') return s.who === 'bat' ? P_BAT.at('Spine2') : V(0, 1, 38.6); if (ty === 'home') return V(0.5, 1, 0.8); if (ty === 'hero') return (s.who === 'bat' ? P_BAT : s.who === 'runner' ? (RUN.find((x) => x.r.steal) || { p: P_BAT }).p : s.who === 'catcher' ? F.C.p : heroMan()).at('Spine2'); if (ty === 'secondSlow' || ty === 'stealRun' || ty === 'stealSide' || ty === 'stealSlow') return V(-0.3, 0.6, 38.4); if (ty === 'homeSlide') return V(0.7, 0.6, 0.8); if (ty === 'diveHit' && DVH) return V(DVH.P0[0], 0.5, DVH.P0[1]).lerp(V(DVH.look[0], 0.4, DVH.look[1]), 0.45); if (ty === 'third') return V(19.2, 1, 19.6); if (ty === 'bobbleSlow') return V(...DFIELD.d.acts[0].M); return P_BAT.at('Spine2'); };
  const lines = (tau, s) => { if (s.type !== 'slow') return null; const k = tau < T.HIT - 0.004 ? 0 : 1 - smooth((tau - T.HIT) / 0.09); return k > 0 ? { p: C0, k } : null; };

  /* ───────── 화면 글자(2D · 1280 × 720 기준) ───────── */
  const TX = P.text, pk = (k) => k, phKey = (card) => (PHOTO[card] ? 'ph:' + card : null), cutK = P.cut ? 'ic:' + P.cut.icon : null;
  const STR = RUN.find((x) => x.r.steal), CATC = P.defense.C || '';
  const IMGS = []; for (const c of [P.bat.card, P.pit.card, P.heroCard, STR && STR.r.card, isSB ? CATC : null]) if (c && PHOTO[c] && !IMGS.some((x) => x[0] === 'ph:' + c)) IMGS.push(['ph:' + c, PHOTO[c]]);
  if (P.cut && ICONS[P.cut.icon]) IMGS.push([cutK, ICON_DIR + String(ICONS[P.cut.icon][0]).padStart(3, '0') + '.webp']);
  for (const ch of P.chips || []) if (ICONS[ch.icon]) IMGS.push(['ic:' + ch.icon, ICON_DIR + String(ICONS[ch.icon][0]).padStart(3, '0') + '.webp']);
  /* 사진 없는 선수 — 구단 색 바탕 + 이름 첫 글자 */
  function cardX(name, key, sub2, role, col, side, k) { if (k <= 0) return; if (key && IMG[key]) return card(name, key, sub2, role, col, side, k); card(name, '__none', sub2, role, col, side, k); const w = 300, h = 96, x = side === 'L' ? lerp(-w - 30, 24, out3(k)) : lerp(1310, 1280 - w - 24, out3(k)), y = 720 - h - 24; const u = U(side === 'L' ? 24 : 1256, 696); o2.save(); rr(x + 8, y + 8, 80, 80, 10); o2.fillStyle = col; o2.fill(); txt(name.slice(0, 1), x + 48, y + 49, 40, '#ffffff', 900, 'center'); o2.restore(); UE(u); }
  /* '없었다면' — 실제 공 길(금색)과 그 스킬이 없었을 때 같은 씨앗 결과의 공 길(흰 점선)을 그라운드 위에 겹쳐 그림(카메라로 비춘 2D 선) */
  const josa = (w) => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '이' : '가') : '이(가)'; };
  function pathPx(pts) { const out = []; for (const q of pts) { const v = V(q[1], q[2], q[3]).project(C.camera); if (v.z > 1 || v.z < -1) continue; out.push([(v.x + 1) * 640, (1 - v.y) * 360]); } return out; }
  function strokePath(px, col, w, dash, k) { if (px.length < 2) return; const n = Math.max(2, Math.floor(px.length * k)); o2.save(); o2.lineCap = 'round'; o2.lineJoin = 'round'; o2.setLineDash(dash); o2.strokeStyle = 'rgba(0,0,0,.45)'; o2.lineWidth = w + 4; o2.beginPath(); px.slice(0, n).forEach(([x, y], i) => (i ? o2.lineTo(x, y) : o2.moveTo(x, y))); o2.stroke(); o2.strokeStyle = col; o2.lineWidth = w; o2.stroke(); o2.restore(); return px[n - 1]; }
  function dot(p, col, r, label) { if (!p) return; o2.save(); o2.beginPath(); o2.arc(p[0], p[1], r, 0, 7); o2.fillStyle = col; o2.fill(); o2.lineWidth = 3; o2.strokeStyle = 'rgba(0,0,0,.55)'; o2.stroke(); if (label) { o2.font = '800 15px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; const w = o2.measureText(label).width + 18; rr(p[0] - w / 2, p[1] - r - 32, w, 24, 12); o2.fillStyle = 'rgba(8,12,20,.85)'; o2.fill(); txt(label, p[0], p[1] - r - 20, 15, col, 800, 'center'); } o2.restore(); }
  function drawIfNot(u) { const g = P.ifnot, k1 = clamp(u / 0.9), k2 = clamp((u - 0.7) / 0.9), al = clamp(u / 0.3);
    o2.save(); o2.globalAlpha = al; o2.fillStyle = 'rgba(0,0,0,.25)'; o2.fillRect(0, 0, 1280, 720); o2.restore();
    const real = P.ball && P.ball.pts ? pathPx(P.ball.pts.filter((_, i) => i % 6 === 0)) : [], ghost = g.pts ? pathPx(g.pts) : [];
    const e1 = strokePath(real, GOLD, 6, [], k1); if (k1 >= 1 && e1) dot(e1, GOLD, 9, '실제 · ' + TX.big.replace(/!$/, ''));
    const e2 = strokePath(ghost, '#e8eef8', 5, [12, 10], k2); if (k2 >= 1 && e2) dot(e2, '#aab4c3', 9, '없었다면 · ' + g.text);
    const uu = U(640, 92, 1.35); o2.save(); o2.globalAlpha = al; o2.font = '700 15px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; const l3 = `${TX.wpLabel} — 실제 ${Math.round(g.wp[0] * 100)}% · 없었다면 ${Math.round(g.wp[1] * 100)}%`, w = Math.max(560, o2.measureText(l3).width + 60);
    rr(640 - w / 2, 92, w, 108, 16); o2.fillStyle = 'rgba(10,14,22,.9)'; o2.fill(); o2.strokeStyle = GOLD; o2.lineWidth = 2; o2.stroke();
    txt(`만약 ${g.skill}${josa(g.skill)} 없었다면?`, 640, 122, 26, GOLD, 900, 'center'); txt(`${g.who}의 스킬 — 이 스킬만 빼고 다시 계산하면: ${g.text}`, 640, 154, 16, '#ffffff', 700, 'center'); txt(l3, 640, 180, 15, '#cfd6e0', 700, 'center'); o2.restore(); UE(uu); }
  function alwaysChip(icon, name, x, y) { o2.font = '800 13px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; const w = o2.measureText(name).width + 74; rr(x, y, w, 28, 14); o2.fillStyle = 'rgba(92,98,112,.92)'; o2.fill(); if (IMG['ic:' + icon]) o2.drawImage(IMG['ic:' + icon], x + 4, y + 2, 24, 24); txt('상시', x + 32, y + 14.5, 12, '#d7dce4', 800); txt(name, x + 62, y + 14.5, 13, '#ffffff', 800); return w; }
  const sIdx = (ty) => SH.findIndex((s) => s.type === ty), resShot = (() => { const order = { hr: ['wall'], k: ['call'], bb: ['batterFront'], hbp: ['batterFront'], fo: ['catch'], go: ['second', 'first'], dp: ['first'], e: ['fielder'], sb: ['stealSide'], '1b': ['homeSlide', 'home', 'fielderHit'], '2b': ['homeSlide', 'home', 'fielderHit'], '3b': ['third', 'homeSlide', 'home', 'fielderHit'] }[K] || []; for (const ty of order) { const i = sIdx(ty); if (i >= 0) return i; } return 2; })();
  const capShot = SH.length - 2, offCol = COL[P.off];
  function hud(t, tau, s) { const si = SH.indexOf(s), after = tau >= TDEC;
    if (t < 1.9) { const a = clamp((t - 0.15) / 0.4) * (1 - clamp((t - 1.3) / 0.35)); if (a > 0) { const u = U(640, 330, 1.25); o2.save(); o2.globalAlpha = a; txt('⚔️ 랭커 도장깨기 · 하이라이트', 640, 304, 26, GOLD, 900, 'center'); txt(TX.title, 640, 352, 34, '#fff', 900, 'center'); o2.restore(); UE(u); } }   /* 12-08 사이트 판: 시안용 '자동 장면(시험)' 알약 뺌 */
    const sbA = clamp((t - 1.3) / 0.4); if (sbA > 0) { const aft = after || (s.replay && si > resShot), sc = aft ? SC1 : SC0, outs = aft ? Math.min(3, P.o1) : P.o0, bases = aft ? P.b1 : tau > (T.HIT || 99) ? [0, 0, 0] : P.b0;
      scoreBug(sc, outs, bases.map(Boolean), after && !s.replay && SC1[P.off] > SC0[P.off] ? tau - TDEC : 99, sbA, { teams: [[P.clubs[0], COL[0]], [P.clubs[1], COL[1]]], inn: P.inn.label, pulseIdx: P.off }); }
    if (s.type === 'pitch') { const k = clamp((t - s.t0 - 0.05) / 0.4) * (1 - clamp((t - s.t1 + 0.3) / 0.2)); if (isSB && STR) { cardX(STR.r.name, phKey(STR.r.card), TX.runSub, '주자 · ' + P.clubs[P.off], COL[P.off], 'L', k); cardX(short(CATC), phKey(CATC), TX.catSub, '포수 · ' + P.clubs[P.def], COL[P.def], 'R', k); } else { cardX(P.bat.name, phKey(P.bat.card), TX.batSub, '타자 · ' + P.clubs[P.off], COL[P.off], 'L', k); cardX(P.pit.name, phKey(P.pit.card), TX.pitSub, '투수 · ' + P.clubs[P.def], COL[P.def], 'R', k); }
      if (P.cut) skillCut(cutK, `${P.cut.skill.replace(/\(.*?\)/g, '')} 발동!`, `${P.cut.name} · ${P.cut.why}${P.cut.eff ? ' → ' + P.cut.eff : ''}`, clamp((t - s.t0 - 0.2) / 0.3) * (1 - clamp((t - s.t1 + 0.3) / 0.2)));
      if (TX.li && uik() < 1.25) { const kl = clamp((t - s.t0 - 0.1) / 0.3); if (kl > 0) { o2.save(); o2.globalAlpha = kl; pill(TX.li, 640, 46, 'center', '#fff', '#E53935', 15); o2.restore(); } } }
    /* 12-09: 승리 확률 칸이 오른쪽 위에 있으면 알약(REPLAY · 느린 화면)은 그 왼쪽에 — 전엔 칸 뒤에 가려졌음 */
    const wpOn = si === resShot || (si > resShot && si < capShot && !s.replay) || si >= capShot, rx = wpOn ? 1256 - (232 + 14) * uik() : 1256;
    if (s.slow) pill('느린 화면 ×' + s.slow, rx, s.replay ? 46 + 38 * uik() : 46, 'right', '#fff', 'rgba(8,12,20,.8)', 14);
    if (s.replay) pill('REPLAY', rx, 46, 'right', '#fff', '#E53935', 16);
    if (si === resShot || (si > resShot && si < capShot && !s.replay)) { wpChip(P.wp[0], P.wp[1], si === resShot ? clamp((tau - TDEC) / 1.0) : 1, TX.wpLabel); if (si === resShot) bigText(TX.big, TX.sub, tau - TDEC, 150); }
    if (si >= capShot) { wpChip(P.wp[0], P.wp[1], 1, TX.wpLabel); const k = clamp((t - SH[capShot].t0 - 0.15) / 0.35); if (k > 0) { const u = U(24, 692, 1.45); o2.save(); o2.globalAlpha = k; const chips = P.chips || [], hh = chips.length ? 108 : 92; rr(24, 692 - hh, 560, hh, 14); o2.fillStyle = 'rgba(10,14,22,.88)'; o2.fill(); o2.fillStyle = offCol; o2.fillRect(24, 692 - hh, 8, hh);
      txt(TX.cap, 48, 692 - hh + 30, 24, '#fff', 900); txt([P.cut && P.cut.flip ? P.cut.skill.replace(/\(.*?\)/g, '') + ' 발동' : '', TX.sub, `승리 확률 ${Math.round(P.wp[0] * 100)}% → ${Math.round(P.wp[1] * 100)}%`].filter(Boolean).join(' · '), 48, 692 - hh + 62, 15, '#cfd6e0', 700);
      let cx = 48; for (const ch of chips) cx += alwaysChip(ch.icon, ch.skill.replace(/\(.*?\)/g, ''), cx, 692 - 36) + 8; o2.restore(); UE(u); }
      if (TX.gameEnd && P.gameEnd) bigText('경기 종료!', TX.gameEnd, t - SH[capShot].t0 - 0.05, 140, s.fade ? 1 - clamp((t - s.t0) / 0.5) : 1); }
    if (s.type === 'ifnot' && P.ifnot) drawIfNot(t - s.t0);
    if (s.fade) { const a = clamp((t - s.t0) / 0.5); o2.fillStyle = `rgba(0,0,0,${a * 0.92})`; o2.fillRect(0, 0, 1280, 720); const u = U(640, 340, 1.3); o2.save(); o2.globalAlpha = a; txt('⚔️ 랭커 도장깨기 · 하이라이트', 640, 296, 22, GOLD, 900, 'center'); txt(TX.cap, 640, 342, 30, '#fff', 900, 'center'); if (TX.sub) txt(TX.sub, 640, 382, 16, '#cfd6e0', 700, 'center'); o2.restore(); UE(u); } }   /* 끝 그림 = 이 타석 한 줄 요약(12-08 — 옛 시안 문구 · 엔진 씨앗 번호 뺌) · 사이트는 그 아래 '다시 보기' */

  /* ───────── 준비 — 투수 손 · 손 자리로 줍는 몸 자리 · 송구 궤적 · 타자 길 ───────── */
  function init() {
    posePitcher(RIG.T_REL); REL_P = P_PIT.at(RELH).add(V(0, -0.02, 0));
    if (PO) { PLATE = V(...PC.plate); POCKET = V(...(PC.mitt || RIG.MITT)); poseCatcher(T.CATCH); POCKET = pocketOf(F.C.p); if (isHBP) { poseBatter(T.PLATE); PLATE = P_BAT.at(P.ball.part === 'arm' ? (MIR ? 'RightArm' : 'LeftArm') : P.ball.part === 'hip' ? (MIR ? 'RightUpLeg' : 'LeftUpLeg') : 'Spine1'); HBPD = PLATE.clone().sub(V(...P.ball.hit)); } }
    TEND = PO ? 0 : T.HIT + (BPTS ? BPTS[BPTS.length - 1][0] : 0);
    /* 줍는 손 자리 → 몸 자리(던지기 동작 1.0초의 오른손이 공 위) */
    for (const q of [...FPOS, 'P']) { const f = F[q]; if (!f) continue; f.shift = [0, 0]; if (CLIP['Throw Object']) { const [ax, az] = hipsXZ(f.p.pose('run', 0)), [bx, bz] = hipsXZ(f.p.pose('Throw Object', TH.tcB)); f.shift = [ax - bx, az - bz]; }
      const a = f.d.acts[0]; if (a && a.type === 'pick' && CLIP['Throw Object']) { f.p.place(0, 0, 0, a.yaw); f.p.apply(shiftHips(f.p.pose('Throw Object', TH.tcP), f.shift[0], f.shift[1])); const h = f.p.at('RightHandMiddle1'); QRT[q] = [a.M[0] - h.x, a.M[2] - h.z]; PICKER = f.p; }
      if (a && a.type === 'catch') PICKER = f.p; }
    if (K === 'fo' && !PICKER) PICKER = F[P.pos].p;
    /* 받는 글러브 자리(던지는 쪽을 보고 가슴 높이) */
    for (const th of P.throws) { const rp = V(th.tgt[0], 0, th.tgt[1]), fz = xz(thrPos(th.from)), dir = fz.clone().sub(rp).setY(0).normalize(); RECV[th.to] = rp.clone().addScaledVector(dir, 0.5).add(V(0, 1.2, 0)); }
    /* 송구 궤적 — 던지는 손(놓는 순간) → 받는 글러브(닿는 순간) */
    THR = P.throws.map((th) => ({ ...th }));
    for (const th of THR) { update(th.t0); const thrower = manOf(th.from), p0 = thrower.at('RightHandMiddle1'); update(th.t1 - 1e-3); const p1 = pocketOf(manOf(th.to)); th.p1 = p1; th.arc = arc(p0, p1, th.t1 - th.t0); }
    /* 타자 길 · 배트 놓기 */
    if (P.batter && P.batter.path) { const B = P.batter, fromRun = SWC === RIG.SWH.clip && B.mode === 'run', tS = B.mode === 'trot' ? T.SW0 + CLIP[SWC].duration - 1e-3 : isBB ? B.t0 : fromRun ? T.SW0 + RIG.SWH.run : T.SW0 + (SWC ? CLIP[SWC].duration : 0) - 1e-3;
      if (fromRun) { const [hx2, hz2] = hipsXZ(P_BAT.pose(bN(SWC), RIG.SWH.run)); RUN_SHIFT = [-hx2, -hz2]; }
      RUNP = null; poseBatter(tS); const h = P_BAT.at('Hips'); RUNP = [[h.x, h.z], ...B.path.slice(1)]; }
    if (isK) { poseBatter(T.SW0 + RIG.SWK.drop - 1 / 30); const g0 = handBatX(P_BAT).two; poseBatter(T.SW0 + RIG.SWK.drop); const g1 = handBatX(P_BAT).two; DROP = { G: g1.G, D: g1.D, vel: g1.G.clone().sub(g0.G).multiplyScalar(30 * 0.8).add(V(0.2, 0.4, -0.3)) }; }
    else if (isBB) { poseBatter(T.TOSS); const g1 = handBatX(P_BAT).two; BTOSS = { G: g1.G, D: g1.D, vel: V(0.9, 1.6, -0.6) }; }
    else { const td = K === 'hr' ? RIG.SWH.flip : SWI.drop; poseBatter(T.SW0 + td - 1 / 30); const g0 = batInHands(T.SW0 + td - 1 / 30); poseBatter(T.SW0 + td); const g1 = batInHands(T.SW0 + td); DROP = K === 'hr' ? { G: g1.G, D: g1.D, vel: V(1.1 * mx, 4.2, 0.7) } : { G: g1.G, D: g1.D, vel: g1.G.clone().sub(g0.G).multiplyScalar(30 * 0.5).add(V(0, 0.7, 0)) }; }
  }
  const info = () => ({ auto: { n: P.n, kind: K, ev: P.ev, type: P.type, pos: P.pos, phi: P.phi, D: P.D, T: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +(+v).toFixed(3)])), TOTAL, margin: P.margin, catchInfo: P.catchInfo, throws: P.throws.map((t) => [t.from, t.to, t.t0, t.t1]), notes: P.notes, shots: P.shots.map((s) => s.type), dy0: +DY0.toFixed(3), text: P.text.big } });
  const GLYPHS = [P.ifnot ? P.ifnot.skill + P.ifnot.text + P.ifnot.who + '만약 없었다면 실제 이 스킬만 빼고 다시 계산하면 의 스킬 이가' : '', TX.runSub || '', TX.catSub || '', TX.title, TX.big, TX.sub, TX.cap, TX.batSub, TX.pitSub, TX.li, TX.wpLabel, TX.gameEnd, P.text.board.join(' '), P.text.sit, P.bat.name, P.pit.name, P.clubs.join(''), P.cut ? P.cut.skill + P.cut.why + P.cut.eff + P.cut.name : '', (P.chips || []).map((c) => c.skill).join(''), '자동 장면 시험 실제 엔진 경기 같은 씨앗 그림 타석 손으로 짠 대본 없이 결과로 생성 승리 확률 발동 상시 느린 화면 타자 투수 경기 종료'].join(' ');
  return { men: MEN, all: MEN_ALL, TOTAL, SHOTS: SH, IMGS, GLYPHS, init, update, life, bat, crowd, fw, boardKey, drawBoard, cam, ball, ballAt: ballPos, trail, swing, flash, focus, lines, hud, info };
}
return { PLAN, CLIPS, STAGE, setup };
}
/* 사진 — 사이트 규칙 photo(사진 이름, 카드 구단). 엔진 명단(teams[].bats · pitchers 의 pname · club)이 먼저, 없으면 앞 이름 + 그 팀 구단. 고른 카드는 auto_photos.mjs 와 같다 */
function photoMapOf(G, P, fn) { const M = {}; if (typeof fn !== 'function') return M;
  const ros = new Map(); for (const t of G.teams || []) for (const k of ['bats', 'pitchers']) for (const e of t[k] || []) if (e && e.name) ros.set(e.name, e);
  const want = new Map(); want.set(P.bat.card, P.bat.club); want.set(P.pit.card, P.pit.club); if (P.heroCard) want.set(P.heroCard, P.heroCard === P.bat.card ? P.bat.club : P.pit.club);
  if (P.kind === 'sb') { for (const r of P.runners) if (r.steal) want.set(r.card, P.bat.club); if (P.defense.C) want.set(P.defense.C, P.pit.club); }
  for (const [card, club] of want) { if (!card || card in M) continue; const e = ros.get(card); let u = '';
    try { u = fn((e && e.pname) || short(card), (e && e.club) || club) || ''; } catch (err) { u = ''; } M[card] = typeof u === 'string' ? u : ''; }
  return M; }


