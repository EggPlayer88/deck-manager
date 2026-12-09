#!/usr/bin/env node
/* 랭커 도장깨기 3D 하이라이트 자산 받기 — 사이트 빌드 끝에 dist/rc3d/<버전>/ 을 채운다 (2026-12-09 그래픽 방)

   왜: 3D 자산(VRoid 몸 · Mixamo 에서 만든 동작 · 글꼴)은 원본 재배포 조건 때문에 공개 저장소에 넣지 않는다.
       원본은 Supabase 저장소(공개 버킷 rc3d, 경로 <버전>/…)에 두고, Vercel 빌드 때 여기서 받아 사이트 주소 /rc3d/<버전>/ 으로 내보낸다.
       브라우저는 Vercel 에서 받는다(vercel.json — /rc3d/ 1년 보관) → Supabase 전송은 배포 때 한 번(약 14MB)뿐.

   사용법:
     node scripts/rc3d-fetch.mjs                빌드 뒤(package.json build) — dist/rc3d/<버전>/
     node scripts/rc3d-fetch.mjs --to public    로컬 개발(npm run dev)용 — public/rc3d/<버전>/ (git 에서 뺌 · .gitignore)
   목록 = src/rc-graphics/rc3d.json(그래픽 방 생성기가 만듦: 버전 · 파일마다 크기 · sha256). 없으면 그냥 넘어감(그래픽 없음).
   받을 곳 = RC3D_SRC(시험용) 또는 VITE_SUPABASE_URL/storage/v1/object/public/rc3d
   하나라도 못 받거나 지문이 다르면 실패로 끝냄 → Vercel 은 새 배포를 올리지 않고 지금 운영 판을 그대로 둔다(그래픽 깨진 판이 나가지 않게).
   보관본: node_modules/.cache/rc3d/<버전>/ — 지문이 맞으면 다시 받지 않음(빌드마다 14MB 를 Supabase 에서 받지 않게 · Supabase 가 막혀도 보관본으로 빌드).
   빌드가 '[rc3d] … 못 받음'으로 실패하면: Supabase rc3d 버킷(올렸는지 · 막혔는지)을 먼저 볼 것. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIST = path.join(ROOT, 'src', 'rc-graphics', 'rc3d.json');
const TO = process.argv.includes('--to') ? process.argv[process.argv.indexOf('--to') + 1] : 'dist';
if (!fs.existsSync(LIST)) { console.log('[rc3d] 그래픽 자산 목록 없음 — 건너뜀'); process.exit(0); }
const { ver, files } = JSON.parse(fs.readFileSync(LIST, 'utf8'));
if (!/^[0-9a-f]{8}$/.test(ver) || !Array.isArray(files) || !files.length) { console.error('[rc3d] 목록이 이상함: ' + LIST); process.exit(1); }
const SRC0 = (process.env.RC3D_SRC || ((process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '') + '/storage/v1/object/public/rc3d')).replace(/\/+$/, '');
const SRC = /^https?:\/\//.test(SRC0) ? SRC0 : null;   /* 없어도 보관본이 다 맞으면 빌드는 됨 — 받아야 할 때만 필요 */
const OUT = path.join(ROOT, TO, 'rc3d', ver);
/* 보관본(12-09 콘텐츠 방 권함) — vite build 가 dist 를 비우므로 받은 파일을 node_modules/.cache/rc3d/<버전>/ 에 남겨 두고,
   지문이 같으면 Supabase 에서 다시 받지 않고 여기서 복사한다(Vercel 도 빌드 사이에 node_modules 를 보통 남겨 둠).
   보관본이 맞으면 Supabase 가 막혀도 빌드는 된다. 보관본이 없거나 다를 때만 받는다 */
const CACHE_ROOT = path.join(ROOT, 'node_modules', '.cache', 'rc3d'), CACHE = path.join(CACHE_ROOT, ver);
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const fits = (p, f) => { if (!fs.existsSync(p)) return false; const b = fs.readFileSync(p); return b.length === f.size && sha(b) === f.sha256; };
const put = (p, b) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); };

async function one(f) {
  const dst = path.join(OUT, f.p), kept = path.join(CACHE, f.p);
  if (!dst.startsWith(OUT + path.sep) || !kept.startsWith(CACHE + path.sep)) throw new Error('경로가 이상함: ' + f.p);
  if (fits(dst, f)) { if (!fits(kept, f)) put(kept, fs.readFileSync(dst)); return 'same'; }
  if (fits(kept, f)) { put(dst, fs.readFileSync(kept)); return 'kept'; }
  if (!SRC) throw new Error(`${f.p} — 받을 곳을 모름(VITE_SUPABASE_URL 또는 RC3D_SRC 가 필요)`);
  let last = null;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(`${SRC}/${ver}/${enc(f.p)}`, { signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error('응답 ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length !== f.size || sha(b) !== f.sha256) throw new Error(`내용이 다름(크기 ${b.length} / ${f.size})`);
      put(kept, b); put(dst, b); return 'got';
    } catch (e) { last = e; await new Promise((res) => setTimeout(res, 800 * (k + 1))); }
  }
  throw new Error(`${f.p} — ${last && last.message}`);
}

const t0 = Date.now(), q = [...files], st = { got: 0, kept: 0, same: 0 }, bad = [];
await Promise.all(Array.from({ length: 8 }, async () => { while (q.length) { const f = q.shift(); try { st[await one(f)]++; } catch (e) { bad.push(e.message); } } }));
const mb = (files.reduce((a, f) => a + f.size, 0) / 1048576).toFixed(1);
if (bad.length) { console.error(`[rc3d] ${ver} 못 받음 ${bad.length}개(받을 곳 ${SRC} — Supabase rc3d 버킷을 확인):\n  ` + bad.slice(0, 10).join('\n  ')); process.exit(1); }
for (const d of fs.existsSync(CACHE_ROOT) ? fs.readdirSync(CACHE_ROOT) : []) if (d !== ver) fs.rmSync(path.join(CACHE_ROOT, d), { recursive: true, force: true });   /* 지난 버전 보관본은 지움 */
console.log(`[rc3d] ${ver} → ${path.relative(ROOT, OUT)} · 파일 ${files.length}개(${mb}MB) · 받음 ${st.got} · 보관본 ${st.kept} · 그대로 ${st.same} · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
