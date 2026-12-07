/* 선수 사진 동기화 로직 테스트
   실행:  node test/photo.test.mjs

   파일명 인코딩 규칙은 src/supabase.js 와 scripts/photo-lib.mjs 두 곳에 같은 내용으로 있다.
   한쪽만 고치면 이미 올라간 사진을 못 찾게 되므로, 여기서 규칙 자체를 못 박아 둔다. */
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  encodeName, decodeName, playerNameFromStorageName, buildManifest, walkImages, parsePhotoName,
  findShadowed, newestFirst, photoIndex, alivePhoto,
  SMALL_DIR, SMALL_W, SMALL_H, SMALL_QUALITY, smallUrlOf, smallPhoto,
} from '../scripts/photo-lib.mjs';
import { TEAM_LOGO_SMALL } from '../src/team-logos.js';
import { TEAMS as LOGO_TEAMS, encodeTeamName } from '../scripts/team-logos.mjs';

let pass = 0, fail = 0;
function eq(label, got, want) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}\n         got  ${g}\n         want ${w}`); }
}

console.log('\n[파일명 인코딩] src/supabase.js 의 encodeName 과 같아야 한다');
eq('한글 → 4자리 16진수', encodeName('김도영'), 'AE40B3C4C601');
eq('끝 숫자는 그대로', encodeName('이승엽2'), 'C774C2B9C5FD2');
eq('영문은 그대로', encodeName('LG'), 'LG');
eq('왕복', decodeName(encodeName('강백호')), '강백호');
eq('파일명 → 선수 이름', playerNameFromStorageName(encodeName('이승엽2') + '.jpg'), '이승엽');
eq('숫자 없는 파일명', playerNameFromStorageName(encodeName('김도영') + '.jpg'), '김도영');
eq('영문 혼용 이름', playerNameFromStorageName(encodeName('로하스') + '.jpg'), '로하스');

console.log('\n[파일명 → 이름·팀·번호] 팀을 붙이면 그 팀 카드에만 붙는다');
const pp = (n) => parsePhotoName(encodeName(n) + '.webp');
eq('팀 없음', pp('이승엽2'), { name: '이승엽', team: '', idx: 2 });
eq('팀 있음', pp('최형우_삼성'), { name: '최형우', team: '삼성', idx: 0 });
eq('팀 + 번호', pp('최형우_기아1'), { name: '최형우', team: '기아', idx: 1 });
eq('영문 팀', pp('김현수B_LG2'), { name: '김현수B', team: 'LG', idx: 2 });
eq('동명이인 접미사는 이름의 일부', pp('로하스B'), { name: '로하스B', team: '', idx: 0 });
/* 도감에 없는 팀명은 팀으로 보지 않는다 — 그래야 sync 가 경고를 띄울 수 있다 */
eq('팀명 오타는 이름에 붙는다', pp('최형우_KIA'), { name: '최형우_KIA', team: '', idx: 0 });

console.log('\n[매니페스트] 이름 → 팀 → 사진들');
const f = (n) => ({ name: encodeName(n) + '.webp' });
const files = [f('이승엽2'), f('이승엽1'), f('김도영'), f('최형우_기아'), f('최형우_삼성2'), f('최형우_삼성1'), f('최형우')];
const m1 = buildManifest(files);
eq('버전은 2', m1.v, 2);
eq('선수별로 묶인다', Object.keys(m1.photos).sort(), ['김도영', '이승엽', '최형우']);
eq('팀 없는 사진은 빈 키에', Object.keys(m1.photos['이승엽']), ['']);
eq('한 선수의 여러 장은 번호 큰 것(새 사진)이 먼저',
  m1.photos['이승엽'][''].map((e) => e.f),
  [encodeName('이승엽2') + '.webp', encodeName('이승엽1') + '.webp']);
eq('팀별로 나뉜다', Object.keys(m1.photos['최형우']).sort(), ['', '기아', '삼성']);
eq('팀 안에서도 번호 큰 것이 먼저',
  m1.photos['최형우']['삼성'].map((e) => e.f),
  [encodeName('최형우_삼성2') + '.webp', encodeName('최형우_삼성1') + '.webp']);
eq('번호는 숫자로 견준다 — 10 이 2 보다 새것, 번호 없는 파일이 맨 뒤',
  buildManifest([f('이승엽_삼성2'), f('이승엽_삼성'), f('이승엽_삼성10'), f('이승엽_삼성1')])
    .photos['이승엽']['삼성'].map((e) => decodeName(e.f.replace('.webp', ''))),
  ['이승엽_삼성10', '이승엽_삼성2', '이승엽_삼성1', '이승엽_삼성']);
eq('번호가 같으면(확장자만 다른 중복) 예전처럼 파일명 순',
  ['AC15C815D6381.webp', 'AC15C815D6381.png'].sort(newestFirst),
  ['AC15C815D6381.png', 'AC15C815D6381.webp']);
eq('항목은 파일명만 갖는다', Object.keys(m1.photos['김도영']['']?.[0] || {}), ['f']);
eq('위치값 필드가 없다', m1.posByName, undefined);

console.log('\n[고르기] 팀이 맞는 것 먼저, 없으면 팀 무관');
/* deck-manager.jsx 의 getPhotoList 와 같은 규칙 */
function pick(byTeam, team) {
  if (!byTeam) return null;
  if (team && byTeam[team] && byTeam[team].length) return byTeam[team];
  if (byTeam[''] && byTeam[''].length) return byTeam[''];
  return null;
}
const 최 = m1.photos['최형우'];
eq('삼성 카드 → 삼성 사진 중 번호 큰 것', pick(최, '삼성')[0].f, encodeName('최형우_삼성2') + '.webp');
eq('기아 카드 → 기아 사진', pick(최, '기아')[0].f, encodeName('최형우_기아') + '.webp');
eq('그 외 팀 → 팀 무관 사진', pick(최, 'LG')[0].f, encodeName('최형우') + '.webp');
eq('팀 정보가 없어도 팀 무관 사진', pick(최, '')[0].f, encodeName('최형우') + '.webp');
eq('팀 사진만 있고 무관 사진이 없으면 그 팀만',
  pick(buildManifest([f('나성범_기아')]).photos['나성범'], 'LG'), null);

console.log('\n[고른 사진] 지워졌으면 비워서 기본 사진으로 — 나머지는 그대로');
{
  const B = 'https://abc.supabase.co/storage/v1/object/public/player-photos/';
  const u = (n, ext = '.webp') => B + encodeName(n) + ext;
  const ix = photoIndex({ '이승엽': { '삼성': [u('이승엽_삼성2'), u('이승엽_삼성1')] }, '김도영': { '': [u('김도영1')] } });
  eq('사진함 주소와 사진 3장을 모은다', [ix.base, ix.urls.size], [B, 3]);
  eq('있는 사진은 그대로 — 기본이 아닌 1번을 골랐어도', alivePhoto(u('이승엽_삼성1'), ix), u('이승엽_삼성1'));
  eq('주소 뒤에 ?가 붙어 있어도 그대로', alivePhoto(u('김도영1') + '?v=3', ix), u('김도영1') + '?v=3');
  eq('지워진 옛 사진은 빈 값', alivePhoto(u('김도영1', '.png'), ix), '');
  eq('지워진 다른 선수 사진도 빈 값', alivePhoto(u('폰세1', '.png'), ix), '');
  eq('다른 곳의 주소는 그대로', alivePhoto('https://example.com/a.png', ix), 'https://example.com/a.png');
  eq('다른 사진함(팀 로고)은 그대로',
    alivePhoto('https://abc.supabase.co/storage/v1/object/public/team-logos/LG_1.png', ix),
    'https://abc.supabase.co/storage/v1/object/public/team-logos/LG_1.png');
  eq('직접 넣은 그림은 그대로', alivePhoto('data:image/png;base64,AAAA', ix), 'data:image/png;base64,AAAA');
  eq('목록을 못 받았으면 그대로', alivePhoto(u('폰세1', '.png'), null), u('폰세1', '.png'));
  eq('목록이 비어 있으면 그대로', alivePhoto(u('폰세1', '.png'), photoIndex({})), u('폰세1', '.png'));
  eq('고른 사진이 없으면 빈 값', [alivePhoto('', ix), alivePhoto(undefined, ix), alivePhoto(null, ix), alivePhoto(3, ix)], ['', '', '', '']);
}

console.log('\n[작은 사진] s/ 폴더에 같은 이름 — 매니페스트에 s:1 이 붙은 것만 작은 주소로');
{
  const B = 'https://abc.supabase.co/storage/v1/object/public/player-photos/';
  eq('폴더 이름은 s/', SMALL_DIR, 's/');
  eq('원본 주소 → 작은 주소', smallUrlOf(B + 'AC15C815D6381.webp'), B + 's/AC15C815D6381.webp');
  eq('옛 .png 도 이름 그대로 (내용은 WebP)', smallUrlOf(B + 'C774C2B9C5FD1.png'), B + 's/C774C2B9C5FD1.png');
  eq('쿼리는 떼어 낸다', smallUrlOf(B + 'AC15C815D6381.webp?v=3'), B + 's/AC15C815D6381.webp');
  const m = buildManifest([{ name: 'A1.webp' }, { name: 'B1.webp' }, { name: 'C1.png' }], new Set(['A1.webp', 'C1.png']));
  eq('작은 사진이 있는 항목에만 s:1', [m.photos['A'][''][0], m.photos['B'][''][0], m.photos['C'][''][0]],
    [{ f: 'A1.webp', s: 1 }, { f: 'B1.webp' }, { f: 'C1.png', s: 1 }]);
  eq('배열로 줘도 된다', buildManifest([{ name: 'A1.webp' }], ['A1.webp']).photos['A'][''][0], { f: 'A1.webp', s: 1 });
  eq('안 주면 예전과 똑같다', buildManifest([{ name: 'A1.webp' }]).photos['A'][''][0], { f: 'A1.webp' });
  const small = new Set([B + 'A1.webp', B + 'C1.png']);
  eq('있으면 작은 주소', smallPhoto(B + 'A1.webp', small), B + 's/A1.webp');
  eq('고른 사진(쿼리 붙음)도 작은 주소', smallPhoto(B + 'A1.webp?v=2', small), B + 's/A1.webp');
  eq('없으면 원본 그대로', smallPhoto(B + 'B1.webp', small), B + 'B1.webp');
  eq('목록을 못 받았으면 원본 그대로', smallPhoto(B + 'A1.webp', null), B + 'A1.webp');
  eq('다른 주소 · 직접 넣은 그림은 그대로', [smallPhoto('https://example.com/a.png', small), smallPhoto('data:image/png;base64,AAAA', small)],
    ['https://example.com/a.png', 'data:image/png;base64,AAAA']);
  eq('빈 값은 빈 문자열', [smallPhoto('', small), smallPhoto(undefined, small), smallPhoto(null, small)], ['', '', '']);
  eq('크기는 240×360 (카드 최대 80×120 × 화면 배율 3)', [SMALL_W, SMALL_H], [240, 360]);

  /* sync-photos.mjs 의 processSmall 과 같은 설정 — 투명 배경 · 비율 · 자르지 않음 */
  const tall = await sharp({ create: { width: 1024, height: 1536, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await sharp({ create: { width: 300, height: 300, channels: 4, background: { r: 250, g: 240, b: 220, alpha: 1 } } }).png().toBuffer(), top: 100, left: 362 }])
    .png().toBuffer();
  const s = await sharp(tall).rotate().resize(SMALL_W, SMALL_H, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: SMALL_QUALITY, alphaQuality: 100, effort: 6 }).toBuffer({ resolveWithObject: true });
  eq('작은 사진도 WebP · 알파 유지', [s.info.format, s.info.channels], ['webp', 4]);
  eq('작은 사진도 2:3 그대로', [s.info.width, s.info.height], [240, 360]);
}

console.log('\n[팀 로고] 카드용 작은 로고가 사이트 코드에 열 팀 모두');
{
  const keys = LOGO_TEAMS.map((t) => encodeTeamName(t) + '_1');
  eq('열 팀 다 있다', keys.filter((k) => TEAM_LOGO_SMALL[k]).length, 10);
  eq('키는 supabase.js 와 같은 이름 규칙(영문은 대문자)', [encodeTeamName('Lg'), encodeTeamName('기아')], ['LG', 'AE30C544']);
  const sizes = keys.map((k) => Buffer.from(TEAM_LOGO_SMALL[k].split(',')[1], 'base64'));
  eq('모두 WebP data 주소', keys.every((k) => /^data:image\/webp;base64,/.test(TEAM_LOGO_SMALL[k])), true);
  eq('한 장에 8KB 아래 (원본은 280KB ~ 2.3MB)', sizes.every((b) => b.length < 8 * 1024), true);
  const metas = await Promise.all(sizes.map((b) => sharp(b).metadata()));
  eq('투명도가 살아 있다 (카드에서 screen 섞기)', metas.every((x) => x.hasAlpha), true);
  eq('긴 변 128px', metas.every((x) => Math.max(x.width, x.height) === 128), true);
}

console.log('\n[사진 변환] 투명 배경을 지키고, 자르지 않는다');
/* 위쪽에만 불투명한 사각형을 둔 2:3 이미지 — 배경을 딴 누끼 사진을 흉내낸다 */
const src = await sharp({
  create: { width: 1024, height: 1536, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
}).composite([{
  input: await sharp({ create: { width: 400, height: 400, channels: 4, background: { r: 250, g: 240, b: 220, alpha: 1 } } })
    .png().toBuffer(),
  top: 120, left: 312,
}]).png().toBuffer();

const { data, info } = await sharp(src)
  .rotate()
  .resize(600, 900, { fit: 'inside', withoutEnlargement: true })
  .webp({ quality: 85, alphaQuality: 100 })
  .toBuffer({ resolveWithObject: true });

eq('WebP 로 나온다', info.format, 'webp');
eq('알파 채널이 살아 있다 — JPEG 면 투명 배경이 검게 칠해진다', info.hasAlpha, true);
eq('2:3 비율이 그대로다 (자르지 않음)', [info.width, info.height], [600, 900]);

/* 정사각형을 넣어도 비율을 바꾸지 않는다 — 구도는 작업자 몫이다 */
const sq = await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .png().toBuffer();
const sqOut = await sharp(sq).resize(600, 900, { fit: 'inside', withoutEnlargement: true })
  .webp({ quality: 85, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
eq('정사각형은 정사각형 그대로', [sqOut.info.width, sqOut.info.height], [600, 600]);
console.log(`  ·    2:3 결과 ${(data.length / 1024).toFixed(0)}KB`);
console.log('\n[폴더 훑기] 선수사진/ 아래에 폴더째로 넣어도 찾아내야 한다');
{
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-skip-'));
  fs.mkdirSync(path.join(t, '_현재 웹앱 적용중'), { recursive: true });
  fs.mkdirSync(path.join(t, '올릴것'), { recursive: true });
  fs.writeFileSync(path.join(t, '_현재 웹앱 적용중', '이승엽1.png'), 'x');
  fs.writeFileSync(path.join(t, '올릴것', '김도영.png'), 'x');
  const got = walkImages(fs, path, t).map((p) => p.split(path.sep).join('/'));
  eq('_ 로 시작하는 참고 폴더는 건너뛴다', got, ['올릴것/김도영.png']);
  fs.rmSync(t, { recursive: true, force: true });
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-walk-'));
fs.mkdirSync(path.join(tmp, '20260914 작업분'), { recursive: true });
fs.mkdirSync(path.join(tmp, '기아 추가분', '더 깊은 폴더'), { recursive: true });
fs.writeFileSync(path.join(tmp, '루트선수.jpg'), 'x');
fs.writeFileSync(path.join(tmp, '20260914 작업분', '이승엽1.JPG'), 'x');
fs.writeFileSync(path.join(tmp, '20260914 작업분', '메모.txt'), 'x');
fs.writeFileSync(path.join(tmp, '기아 추가분', '나성범.png'), 'x');
fs.writeFileSync(path.join(tmp, '기아 추가분', '더 깊은 폴더', '김도영.webp'), 'x');
fs.writeFileSync(path.join(tmp, '.sync-cache.json'), '{}');

const found = walkImages(fs, path, tmp).map((p) => p.split(path.sep).join('/')).sort();
eq('하위 폴더까지 찾는다', found, [
  '20260914 작업분/이승엽1.JPG',
  '기아 추가분/더 깊은 폴더/김도영.webp',
  '기아 추가분/나성범.png',
  '루트선수.jpg',
].sort());
eq('사진이 아닌 파일은 거른다', found.some((p) => p.endsWith('.txt')), false);
eq('숨김 파일은 거른다', found.some((p) => p.includes('.sync-cache')), false);
eq('폴더 이름은 매칭에 안 쓴다',
  playerNameFromStorageName(encodeName(path.basename('20260914 작업분/이승엽1.JPG', '.JPG')) + '.jpg'),
  '이승엽');
fs.rmSync(tmp, { recursive: true, force: true });

console.log('\n[확장자만 다른 중복] 옛 .png 가 새 .webp 를 묻어 버리는 것을 잡아야 한다');
{
  const files = [
    { name: 'AC15C815D6381.png' },   /* 강정호 — 옛것 */
    { name: 'AC15C815D6381.webp' },  /* 강정호 — 새것 */
    { name: 'AE40B3C4C6011.webp' },  /* 김도영 — 하나뿐 */
    { name: 'C774C2B9C5FD1.webp' },  /* 이승엽1 */
    { name: 'C774C2B9C5FD2.webp' },  /* 이승엽2 — base 가 달라 중복 아님 */
  ];
  const dup = findShadowed(files);
  eq('중복 1건만 잡는다', dup.length, 1);
  eq('묻히는 쪽은 옛 .png', dup[0].drop, ['AC15C815D6381.png']);
  eq('남기는 쪽은 .webp', dup[0].keep, 'AC15C815D6381.webp');
  eq('같은 선수의 여러 장은 안 걸린다',
    findShadowed([{ name: 'a1.webp' }, { name: 'a2.webp' }]).length, 0);
  eq('문자열 배열도 받는다', findShadowed(['x.png', 'x.webp'])[0].keep, 'x.webp');
  /* 경고가 왜 필요한지 — 매니페스트는 실제로 옛 .png 를 먼저 고른다 */
  const m = buildManifest([{ name: 'AC15C815D6381.png' }, { name: 'AC15C815D6381.webp' }]);
  eq('매니페스트는 .png 를 앞에 둔다', m.photos['강정호'][''][0].f, 'AC15C815D6381.png');
}

console.log(`\n결과: ${pass} 통과 / ${fail} 실패\n`);
process.exit(fail ? 1 : 0);
