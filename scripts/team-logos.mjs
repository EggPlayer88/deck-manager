#!/usr/bin/env node
/* 팀 로고 — 카드용 작은 로고를 사이트 코드(src/team-logos.js)에 넣는다.

   사용법:  node scripts/team-logos.mjs          (.env 의 VITE_SUPABASE_URL 을 읽는다 — 키는 필요 없다)

   왜: team-logos 버킷의 원본은 1024 ~ 1536px PNG 라 한 장에 280KB ~ 2.3MB(키움)다.
   카드 왼쪽 위에는 18 ~ 28px 로만 보이는데, 라인업 한 화면이 로고를 평균 4.5개 받아
   사진(약 1.6MB)보다 로고(약 3.0MB)가 더 무거웠다 (2026-12-07, 저장 덱 백업으로 셈).
   128px WebP(알파 유지)는 열 장을 다 합쳐 약 40KB 라 data: 주소로 코드에 넣는다 —
   Supabase 에 요청이 아예 가지 않으니 캐시 전송량과 로그가 둘 다 준다.

   원본은 버킷에 그대로 둔다. 로고를 바꾸면 버킷에 올린 뒤 이 도구를 다시 돌리고 배포한다. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src', 'team-logos.js');
const BOX = 128;            /* 카드의 가장 큰 로고 28px × 화면 배율 3 = 84px 보다 넉넉하게 */
const QUALITY = 90;

/* src/supabase.js 의 encodeTeamName · getLogoForCard 와 같은 팀 · 같은 이름 규칙 */
export const TEAMS = ['키움', '삼성', 'LG', '두산', 'KT', 'SSG', '롯데', '한화', 'NC', '기아'];
export function encodeTeamName(name) {
  let out = '';
  for (let i = 0; i < name.length; i++) {
    const code = name.charCodeAt(i);
    out += code < 128 ? name[i].toUpperCase() : code.toString(16).toUpperCase().padStart(4, '0');
  }
  return out;
}

async function main() {
  const base = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '');
  if (!base) { console.error('\n✖ .env 에 VITE_SUPABASE_URL 이 없습니다.\n'); process.exit(1); }
  const lines = [];
  let before = 0, after = 0;
  for (const team of TEAMS) {
    const key = encodeTeamName(team) + '_1';
    const res = await fetch(base + '/storage/v1/object/public/team-logos/' + key + '.png');
    if (!res.ok) { console.error(`✖ ${team} 로고를 못 받았습니다 (${res.status})`); process.exit(1); }
    const src = Buffer.from(await res.arrayBuffer());
    const out = await sharp(src).resize(BOX, BOX, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY, alphaQuality: 100, effort: 6 }).toBuffer();
    const meta = await sharp(out).metadata();
    if (!meta.hasAlpha) { console.error(`✖ ${team} 로고의 투명도가 사라졌습니다`); process.exit(1); }
    before += src.length; after += out.length;
    lines.push(`  "${key}": "data:image/webp;base64,${out.toString('base64')}", /* ${team} ${meta.width}x${meta.height} ${(out.length / 1024).toFixed(1)}KB */`);
    console.log(`  ${team.padEnd(3)} ${(src.length / 1024).toFixed(0).padStart(5)}KB → ${(out.length / 1024).toFixed(1)}KB (${meta.width}x${meta.height})`);
  }
  const body = [
    '/* 자동 생성 — scripts/team-logos.mjs 가 만든다. 손으로 고치지 말 것.',
    `   카드용 팀 로고(${BOX}px WebP, 알파 유지). 원본(team-logos 버킷의 1024px PNG)은 그대로 둔다.`,
    '   키 = src/supabase.js 의 encodeTeamName(팀) + "_" + 번호 */',
    'export var TEAM_LOGO_SMALL = {',
    ...lines,
    '};',
    '',
  ].join('\n');
  fs.writeFileSync(OUT, body);
  console.log(`\n${path.relative(ROOT, OUT)} — ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(1)}KB (${(after / before * 100).toFixed(1)}%)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
