#!/usr/bin/env node
/* 랭커 도장깨기 3D 하이라이트 자산 올리기 — Supabase 저장소(공개 버킷 rc3d)에 <버전>/… 으로 (2026-12-09 그래픽 방)

   사용법(npm run photos 와 같은 .env — SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY):
     node scripts/rc3d-upload.mjs --from <버전 폴더> --dry   무엇을 올릴지만
     node scripts/rc3d-upload.mjs --from <버전 폴더>         올림(이미 있는 파일은 건너뜀 — 버전 폴더는 내용이 바뀌지 않음)
   <버전 폴더> = 그래픽 방 생성기가 만든 site/out/rc3d/<버전>(또는 빌드 뒤 dist/rc3d/<버전>).
   올리기 전에 src/rc-graphics/rc3d.json 의 크기 · sha256 과 모두 맞는지 먼저 본다(하나라도 다르면 아무것도 안 올림).
   버킷이 없으면 공개 버킷으로 만든다. 파일마다 cacheControl 1년(버전 폴더라 내용이 바뀌면 새 폴더).
   사이트는 이 버킷을 빌드 때만 읽는다(scripts/rc3d-fetch.mjs) — 브라우저는 Vercel 의 /rc3d/ 에서 받는다. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = process.argv.slice(2), DRY = A.includes('--dry'), FROM = A.includes('--from') ? path.resolve(A[A.indexOf('--from') + 1]) : null;
const BUCKET = 'rc3d';
const { ver, files } = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'rc-graphics', 'rc3d.json'), 'utf8'));
if (!FROM || !fs.existsSync(FROM)) { console.error('--from <버전 폴더> 가 필요해요(예: …/site/out/rc3d/' + ver + ')'); process.exit(1); }
if (path.basename(FROM) !== ver) { console.error(`폴더 이름(${path.basename(FROM)})이 목록 버전(${ver})과 달라요`); process.exit(1); }
const MIME = { '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.gz': 'application/gzip', '.vrm': 'application/octet-stream', '.mot': 'application/octet-stream', '.webp': 'image/webp', '.png': 'image/png' };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

/* 1. 맞춰 보기 — 목록과 폴더가 정확히 같아야 함 */
const bad = [];
for (const f of files) { const p = path.join(FROM, f.p); if (!fs.existsSync(p)) { bad.push('없음 ' + f.p); continue; } const b = fs.readFileSync(p); if (b.length !== f.size || sha(b) !== f.sha256) bad.push('다름 ' + f.p); }
if (bad.length) { console.error(`목록과 폴더가 달라요(${bad.length}):\n  ` + bad.slice(0, 10).join('\n  ')); process.exit(1); }
const mb = (files.reduce((a, f) => a + f.size, 0) / 1048576).toFixed(1);
console.log(`버전 ${ver} · 파일 ${files.length}개 · ${mb}MB — 목록과 같음`);
if (DRY) { console.log(`(--dry) 올릴 곳: ${BUCKET}/${ver}/…`); process.exit(0); }

/* 2. 올리기 */
const URL_ = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) { console.error('.env 에 SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY 가 필요해요(npm run photos 와 같음)'); process.exit(1); }
const sb = createClient(URL_, KEY, { auth: { persistSession: false } });
{ const { data } = await sb.storage.getBucket(BUCKET); if (!data) { const { error } = await sb.storage.createBucket(BUCKET, { public: true }); if (error) { console.error('버킷 만들기 실패: ' + error.message); process.exit(1); } console.log('공개 버킷 ' + BUCKET + ' 만듦'); } }
const have = new Set(); { const walk = async (pre) => { const { data, error } = await sb.storage.from(BUCKET).list(pre, { limit: 1000 }); if (error) throw error; for (const x of data || []) { const p = pre ? pre + '/' + x.name : x.name; if (x.id) have.add(p); else await walk(p); } }; await walk(ver); }
let up = 0, skip = 0; const fail = [];
for (const f of files) {
  const key = ver + '/' + f.p; if (have.has(key)) { skip++; continue; }
  const { error } = await sb.storage.from(BUCKET).upload(key, fs.readFileSync(path.join(FROM, f.p)), { cacheControl: '31536000', contentType: MIME[path.extname(f.p).toLowerCase()] || 'application/octet-stream', upsert: false });
  if (error) fail.push(f.p + ' — ' + error.message); else up++;
}
console.log(`올림 ${up} · 이미 있음 ${skip} · 실패 ${fail.length}`); if (fail.length) { console.error('  ' + fail.slice(0, 10).join('\n  ')); process.exit(1); }
console.log(`확인: ${URL_.replace(/\/+$/, '')}/storage/v1/object/public/${BUCKET}/${ver}/fonts/LICENSE.txt`);
