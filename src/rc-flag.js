/* ⚔️ 랭커 도장깨기 — 공개 스위치 (2026-12-06)
   빌드 값 VITE_RC_ENGINE_URL(엔진 서버 주소)이 있으면 모두에게 열리고, 없으면 관리자에게만 보인다(운영 화면 미리 보기 — '엔진 준비 중').
   VITE_RC_OPEN = "0" 이면 엔진이 있어도 관리자만(운영에서 조용히 시험) · "1" 이면 엔진이 없어도 모두에게(쓰지 말 것 — 준비 중 화면만 보임).
   연구소 탭 · 연구소 NEW · 사용설명서가 이 값을 본다. 배포 절차는 data/rc_sim/content/배포_체크리스트_20261206.md */
var ENV = (typeof import.meta !== "undefined" && import.meta.env) || {};
/* 12-08: Vercel 화면에서 넣은 값에 앞뒤 빈칸이 섞여도 같게 본다 — OPEN 이 " 0" 이라 '관리자만'이 풀려 모두에게 열리는 일이 없게 */
var envTxt = function (v) { return v == null ? "" : String(v).trim(); };
var OPEN = envTxt(ENV.VITE_RC_OPEN);
export var RC_ENGINE_SET = !!envTxt(ENV.VITE_RC_ENGINE_URL);
export var RC_PUBLIC = OPEN === "0" ? false : OPEN === "1" ? true : RC_ENGINE_SET;
export function rcVisible(isAdmin) { return RC_PUBLIC || !!isAdmin; }
