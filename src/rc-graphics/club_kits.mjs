/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 club_kits.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 랭커전 3D — 10개 구단 유니폼(12-08 시안 · 사용자 "응, 시안 만들어").
   원칙(사용자 확정): 홈 = 흰 바탕 + 구단 색, 원정 = 구단 색 바탕, 글자는 구단 이름만(공식 로고 · 워드마크 · 마스코트 없음 — 보통 굵은 글꼴).
   구단 색은 사이트 club-lounge.jsx TEAM_COL 을 바탕으로 옷감에서 너무 밝거나 탁하지 않게 조금 다듬음. 보조색(선 · 글자 테두리)은 구단의 흔한 배색.
   칸: jersey · sleeve · trim(목둘레 · 앞섶 · 소매 끝) · pin(세로 줄무늬) · text · textColor · textLine · pants · pantStripe · belt · cap · brim · under(속소매) · glove · num · numLine(등번호) · shoe
   vrm_body.mjs 가 v2 칸을 보고 흰 옷의 명암(주름)은 남긴 채 몸 위치로 칠함. 같은 구단끼리 붙으면 원정 = 색, 홈 = 흰색이라 늘 구분됨. */
/* 일반 글꼴만 사용: 가슴 = Lobster 400 / Roboto Slab 900, 등번호 = Oswald 700.
   재질을 굽기 전에 정확한 굵기/이탤릭 글꼴을 모두 기다린다. index.html 링크도 함께 갱신. */
if (typeof document !== 'undefined' && document.fonts) Promise.all([
  '700 120px Oswald,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', '900 120px "Roboto Slab"',
  '400 120px Lobster',
].map(font => document.fonts.load(font, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'))).catch(e => console.warn('유니폼 글꼴 준비:', e));
export const KIT_FONT = "'Roboto Slab', Georgia, serif";
const SLAB = "'Roboto Slab', Georgia, serif";
const SCRIPT = "Lobster, Georgia, serif";
const SCRIPT_STYLE = { height: .115, maxWidth: .305, connected: true, weight: 400, tilt: -7, tracking: 0, arc: 0 };
const WHITE = 0xf4f4f1, PANT_W = 0xefefec, PANT_G = 0xa7abb2, BLACK = 0x1b1b1e, SHOE = 0x141414;
const hex = (h) => '#' + h.toString(16).padStart(6, '0');

/* 구단마다 [주색, 보조색, 모자, 모자 챙, 글자, 홈 줄무늬(없으면 null)] */
const CLUB = {
  기아: { main: 0xd0102c, sub: BLACK, cap: BLACK, brim: 0xd0102c, text: 'KIA', font: SLAB, lettering: { height: .100, maxWidth: .29, tracking: .045, arc: .035 } },
  한화: { main: 0xf26a10, sub: BLACK, cap: BLACK, brim: 0xf26a10, text: 'Hanwha', font: SCRIPT, lettering: SCRIPT_STYLE },
  삼성: { main: 0x0a4aa3, sub: 0x7cb4ea, cap: 0x0a4aa3, brim: 0x0a4aa3, text: 'Samsung', font: SCRIPT, lettering: SCRIPT_STYLE },
  LG: { main: 0xb3054b, sub: BLACK, cap: BLACK, brim: BLACK, text: 'LG', pin: 0x2a2a30, font: SLAB, lettering: { height: .108, maxWidth: .245, tracking: .075 } },
  두산: { main: 0x232b6b, sub: 0xd2263c, cap: 0x232b6b, brim: 0x232b6b, text: 'Doosan', font: SCRIPT, lettering: SCRIPT_STYLE },
  SSG: { main: 0xc8102e, sub: 0xf0b232, cap: 0xc8102e, brim: 0xc8102e, text: 'SSG', font: SLAB, lettering: { height: .100, maxWidth: .29, arc: .10, tracking: .04 } },
  롯데: { main: 0xc8102e, sub: 0x0d1f4a, cap: 0x0d1f4a, brim: 0x0d1f4a, text: 'Lotte', homeInk: 0x0d1f4a, homeLine: 0xc8102e, font: SCRIPT, lettering: SCRIPT_STYLE },
  NC: { main: 0x1e3f78, sub: 0xb8914d, cap: 0x1e3f78, brim: 0x1e3f78, text: 'NC', font: SLAB, lettering: { height: .106, maxWidth: .255, tracking: .07, arc: .025 } },
  KT: { main: BLACK, sub: 0xe4002b, cap: BLACK, brim: 0xe4002b, text: 'KT', font: SLAB, lettering: { height: .105, maxWidth: .245, tracking: .04, tilt: -5 } },
  키움: { main: 0x7c0a2a, sub: 0xa9b0ba, cap: 0x7c0a2a, brim: 0x7c0a2a, text: 'Kiwoom', font: SCRIPT, lettering: SCRIPT_STYLE },
};
export const CLUB_LIST = Object.keys(CLUB);

/* 홈 — 흰 바탕 · 구단 색 글자(보조색 테두리) · 구단 색 선 · 흰 바지 + 구단 색 옆줄 · 구단 색 속소매 */
function home(c) { return { v2: true, tailored: true, font: c.font || KIT_FONT, lettering: { weight: 900, outline: .065, yOffset: -.035, embroidery: true, ...c.lettering }, jersey: WHITE, sleeve: WHITE, trim: c.main, pin: c.pin ?? null, text: c.text, textColor: c.homeInk ?? c.main, textLine: c.homeLine ?? c.sub,
  pants: PANT_W, pantStripe: c.main, belt: c.main === BLACK ? BLACK : c.main, cap: c.cap, brim: c.brim, under: c.main, glove: 0x6b3a1e, num: hex(c.main), numLine: hex(c.sub), shoe: SHOE, socks: c.main }; }   /* socks = 보이지 않는 Y Bot 칠하기용 */
/* 원정 — 구단 색 바탕 · 흰 글자(보조색 테두리) · 보조색 선 · 회색 바지 + 구단 색 옆줄 */
function away(c) { const trim = c.main === BLACK ? 0xe4002b : 0xe8edf5;
  return { v2: true, tailored: true, font: c.font || KIT_FONT, lettering: { weight: 900, outline: .065, yOffset: -.035, embroidery: true, ...c.lettering }, jersey: c.main, sleeve: c.main, trim, pin: null, text: c.text, textColor: 0xffffff, textLine: c.sub,
    pants: PANT_G, pantStripe: c.main, belt: BLACK, cap: c.cap, brim: c.brim, under: c.main, glove: 0x6b3a1e, num: '#ffffff', numLine: hex(trim), shoe: SHOE, socks: c.main }; }

const CACHE = new Map();
/* 구단 · 홈/원정 → 유니폼(같은 객체를 돌려줌 — vrm_body 가 유니폼마다 재질을 한 번만 만들도록) */
export function kitOf(club, isHome) { const k = club + (isHome ? '|H' : '|A'); if (CACHE.has(k)) return CACHE.get(k); const c = CLUB[club]; const kit = c ? (isHome ? home(c) : away(c)) : null; CACHE.set(k, kit); return kit; }
