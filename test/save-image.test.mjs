/* 그림 저장 — 앱 안 브라우저 알아보기 (src/save-image.js · 2026-12-22 고객센터 04bd361e)
   실행:  node test/save-image.test.mjs */
import { inAppName } from '../src/save-image.js';
let pass = 0, fail = 0;
const ok = (label, got, want) => { if (got === want) { pass++; console.log('  ok  ', label); } else { fail++; console.log('  FAIL', label, JSON.stringify(got)); } };
const A = 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36';
ok('카카오톡(안드로이드)', inAppName(A + ' KAKAOTALK 2411010 (INAPP)'), '카카오톡');
ok('카카오톡(아이폰)', inAppName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 11.1.0 (INAPP)'), '카카오톡');
ok('네이버 앱', inAppName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 NAVER(inapp; search; 2000; 12.9.1; 15PRO)'), '네이버');
ok('인스타그램', inAppName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Mobile/15E148 Instagram 350.0'), '인스타그램');
ok('그 밖의 안드로이드 앱 안 화면', inAppName(A), '앱');
ok('안드로이드 크롬은 바로 내려받기', inAppName('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'), '');
ok('삼성 인터넷', inAppName('Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36'), '');
ok('아이폰 사파리', inAppName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), '');
ok('PC 크롬', inAppName('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'), '');
ok('빈 값', inAppName(undefined), '');
console.log('\n통과', pass, '· 실패', fail);
process.exit(fail ? 1 : 0);
