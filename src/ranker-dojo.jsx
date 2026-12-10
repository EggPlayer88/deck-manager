/* ⚔️ 랭커 도장깨기 — 화면 (2026-12-05 사용자: "이름은 랭커 도장깨기로 하고 1차 범위로 진행해줘")
   1차 = 허브 · 도장깨기(6곳 · 5판 3승 · 하루 3번) · 연습경기(1경기 중계 · 100경기 분석) · 시리즈 결과 · 기본 기록 · 업적 20 · 공유 그림.
   - 내 덱은 연구소(LabHub)가 넘겨 준 엔진 입력 덱(snap — deck-manager.jsx 의 rcDeckSnapshot). 경기 계산은 엔진 서버(ranker-dojo-api.js)
   - 규칙 · 기록 합산 · 업적은 ranker-dojo-data.js, 공유 그림은 ranker-dojo-share.js
   - 가독성 원칙(기획 v2 6절): 한 화면 = 큰 숫자 하나 + 한 줄 해설 · 숫자엔 기준 · 요약 → 자세히 · 색만으로 뜻을 전하지 않음(▲▼ · 글)
   - 스킬 표시(12-04 사용자 확정): 상시 스킬은 회색 칩만 · 타석마다 보이는 건 상황 · 상대 스킬만(켜진 이유와 함께) ·
     '이 스킬이 승부를 바꿨다'는 같은 씨앗으로 그 타석만 스킬을 빼고 다시 판정해 결과가 뒤집힐 때만
   - 3D · 2D 하이라이트 그래픽은 '그래픽 작업' 방 몫 — 여기 중계는 문자 중계 + 점수판 + 상황판 + 승리 확률 그래프.
     그래픽 모듈(src/rc-graphics/index.js)을 넣으면 🎬 단추 · 그림 무대가 저절로 붙는다(그래픽 자리 — GFX_ON)
   - 12-06 화면 다듬기: 허브 = 다음 도장(큰 단추) + 도장 길 + 처음 안내 · 경기 전 = VS + 선발/타순 맞대결 · 시리즈 = 봉인 카드를 하나씩 열기 */
import React from "react";
import {
  RC, DOJO_KEYS, dojoShort, dojoName, TEAM_COLOR, RC_LG, rcDay, gameR, seriesState, seriesFlags, clearProb, clearToday, snapHash,
  EV_KO, POS_SHORT, pName, pCard, skName, playText, baseText, innText, gameSummary, seriesMvp, seriesTurn, ipText, batCalc, pitCalc, pythag,
  rcEmpty, dojoStatus, clearedCount, triesLeft, dayStreak, ACH, ACH_BY, ACH_GROUP, RARE_COLOR, achProgress, nextDojo, oddsWord, pct, f3, f2, alwaysOf,
  DOJO_RANK, engineRank, spRotation, seriesTop, rcGate, RC_CAP, vidGame, rosterOf, skillWorth, manyAwards
} from "./ranker-dojo-data.js";
import { RC_ENGINE, rcPing, rcOdds, rcSeries, rcOne, rcMany, newSeed, loadDojoList, oddsGet, oddsSet, rcLoad, rcCommit, rcMyAccount } from "./ranker-dojo-api.js";
import { saveShareCard } from "./ranker-dojo-share.js";

var useState = React.useState, useEffect = React.useEffect, useMemo = React.useMemo, useRef = React.useRef;

var CSS = [
  ".rcd{--rc-good:var(--vf-ok);--rc-bad:var(--vf-err);--rc-blue:var(--vf-info);--rc-hot:#FF5A5A;--rc-opp:#FF9A4D;--rc-seal:#E53935;max-width:1320px;margin:0 auto;padding:12px 16px 56px;box-sizing:border-box;color:var(--t1)}",
  ".rcd *{box-sizing:border-box}",
  ".rcd-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}",
  ".rcd-ttl{font-size:20px;font-weight:900;letter-spacing:-.2px}.rcd-ttl small{font-size:12.5px;color:var(--t2);font-weight:500;margin-left:8px}",
  ".rcd-nav{margin-left:auto;display:flex;gap:4px;background:var(--inner);border:1px solid var(--bd);border-radius:10px;padding:3px}",
  ".rcd-nav button{font:inherit;font-size:13px;padding:6px 12px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--t2);cursor:pointer;white-space:nowrap}",
  ".rcd-nav button[aria-pressed=true]{background:var(--ta);border-color:var(--acc);color:var(--acc);font-weight:800}",
  ".rcd-card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:14px;min-width:0}",
  ".rcd-card h3{margin:0 0 10px;font-size:15px;font-weight:900;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.rcd-card h3 small{font-size:12px;color:var(--t2);font-weight:500}.rcd-card h3 .r{margin-left:auto}",
  ".rcd-grid{display:grid;gap:12px;align-items:start}.rcd-g21{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}.rcd-g2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.rcd-g3{grid-template-columns:repeat(3,minmax(0,1fr))}",
  ".rcd-stack{display:flex;flex-direction:column;gap:12px;min-width:0}",
  ".rcd-g3h{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr)}.rcd.md .rcd-g3h,.rcd.sm .rcd-g3h{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.rcd.md .rcd-g3h>:first-child,.rcd.sm .rcd-g3h>:first-child{grid-column:1/-1}.rcd.xs .rcd-g3h{grid-template-columns:minmax(0,1fr)}",
  ".rcd-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;font:inherit;font-size:13px;font-weight:800;border-radius:9px;padding:7px 14px;background:var(--acc);color:var(--acc-ink);border:1px solid var(--acc);cursor:pointer;white-space:nowrap;min-height:36px}",
  ".rcd-btn.g{background:var(--inner);color:var(--t1);border-color:var(--bd)}.rcd-btn:disabled{opacity:.42;cursor:default}.rcd-btn.sm{font-size:12px;padding:4px 10px;min-height:30px}",
  ".rcd-btn.xl{font-size:16px;padding:11px 22px;min-height:50px;border-radius:12px;box-shadow:0 6px 18px rgba(255,213,79,.18)}.rcd-btn.xl:disabled{box-shadow:none}",
  ".rcd-chip{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:var(--inner);border:1px solid var(--bd);color:var(--t2);white-space:nowrap}",
  ".rcd-chip.ok{color:var(--bg);background:var(--rc-good);border-color:var(--rc-good)}.rcd-chip.gold{color:var(--acc-ink);background:var(--acc);border-color:var(--acc)}",
  ".rcd-chip.hot{color:#fff;background:var(--rc-hot);border-color:var(--rc-hot)}.rcd-chip.bad{color:var(--rc-bad);border-color:var(--rc-bad);background:transparent}",
  ".rcd-num{font-family:var(--m)}.rcd-big{font-family:var(--h);font-weight:700}.rcd-mut{color:var(--t2)}.rcd-dim{color:var(--td)}",
  ".rcd-say{font-size:13px;line-height:1.6;background:var(--ta);border:1px solid var(--acc);border-radius:10px;padding:9px 12px}.rcd-say b{color:var(--acc)}",
  ".rcd-say.opp{background:rgba(255,154,77,.09);border-color:var(--rc-opp)}.rcd-say.opp b{color:var(--rc-opp)}",
  ".rcd-note{font-size:12.5px;line-height:1.55;border:1px dashed var(--bd);border-radius:10px;padding:8px 11px;color:var(--t2);display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
  ".rcd-note.warn{border-color:var(--vf-warn);color:var(--t1)}",
  ".rcd-bar{height:7px;border-radius:5px;background:var(--bar);overflow:hidden}.rcd-bar i{display:block;height:100%;border-radius:5px;background:var(--acc)}",
  /* 다음 도장 — 허브 맨 위(상대 · 이길 확률 · 큰 도전 단추) */
  ".rcd-next{position:relative;overflow:hidden;border-radius:16px;border:1px solid var(--acc);background:linear-gradient(105deg,var(--ta) 0%,var(--card) 64%);padding:16px 18px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.45fr) minmax(176px,auto);gap:14px 20px;align-items:center}",
  ".rcd-next>*{position:relative;z-index:1}.rcd-next .wm{position:absolute;z-index:0;left:22px;bottom:-38px;font-family:var(--h);font-size:150px;font-weight:700;line-height:1;color:var(--t1);opacity:.05;pointer-events:none;letter-spacing:-3px;white-space:nowrap}",
  ".rcd-next .who{display:flex;gap:12px;align-items:stretch;min-width:0}.rcd-next .who>i{width:8px;border-radius:4px;flex:none}",
  ".rcd-eyebrow{font-size:11.5px;font-weight:800;color:var(--acc);letter-spacing:.3px}",
  ".rcd-next .nm{font-size:27px;font-weight:900;line-height:1.15;margin-top:2px;letter-spacing:-.3px}.rcd-next .sub{font-size:12.5px;color:var(--t2);margin-top:3px}.rcd-next .sub b{color:var(--t1)}",
  ".rcd-next .say{grid-column:1/-1;font-size:12.5px;color:var(--t2);display:flex;gap:8px;flex-wrap:wrap;align-items:center;border-top:1px dashed var(--bd);padding-top:10px}.rcd-next .say b{color:var(--acc)}",
  ".rcd-odds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rcd-odds>div{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:9px 12px;min-width:0}",
  ".rcd-odds small{display:block;font-size:11px;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rcd-odds b{display:block;font-family:var(--h);font-size:30px;font-weight:700;line-height:1.12}.rcd-odds span{display:block;font-size:10.5px;color:var(--td);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rcd-cta{display:flex;flex-direction:column;gap:7px;align-items:stretch}.rcd-cta .rcd-dim{font-size:11px;text-align:center;line-height:1.4}",
  /* 처음 안내 */
  ".rcd-intro{display:flex;gap:14px;align-items:center;flex-wrap:wrap;border:1px dashed var(--acc);border-radius:14px;padding:12px 14px;background:var(--card)}.rcd-intro>b{font-size:14px;white-space:nowrap}",
  ".rcd-intro ol{display:flex;gap:16px;flex-wrap:wrap;margin:0;padding:0;list-style:none;flex:1;min-width:0}.rcd-intro li{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:var(--t2);line-height:1.45;min-width:190px;flex:1}",
  ".rcd-intro li i{font-style:normal;font-family:var(--h);font-size:22px;font-weight:700;color:var(--acc);line-height:1}.rcd-intro li b{color:var(--t1);display:block}",
  /* 도장 길 — 6곳을 한 줄로 잇는다(폰은 세로). 깬 도장엔 격파 도장(印), 지금 도장은 빛나고, 잠긴 도장은 흐리게 */
  ".rcd-path{position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;padding:14px 0 2px}",
  ".rcd-path .ln{position:absolute;left:8.33%;right:8.33%;top:48px;height:4px;border-radius:2px;background:var(--bar)}.rcd-path .ln i{display:block;height:100%;width:var(--fill);border-radius:2px;background:linear-gradient(90deg,var(--acc),var(--rc-seal))}",
  ".rcd-st{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;font:inherit;color:inherit;background:none;border:1px solid transparent;cursor:pointer;padding:0 2px 6px;min-width:0;text-align:center;border-radius:14px}",
  ".rcd-st:hover:not(:disabled) .bd{border-color:var(--acc)}.rcd-st:focus-visible{outline:2px solid var(--acc);outline-offset:2px}.rcd-st:disabled{cursor:default}",
  ".rcd-st .bd{position:relative;width:72px;height:72px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--card);border:3px solid var(--bd);font-family:var(--h);font-weight:700;font-size:22px;line-height:1;z-index:1;flex:none}",
  ".rcd-st .bd small{font-family:inherit;font-size:10.5px;color:var(--t2);font-weight:700;margin-top:2px}",
  ".rcd-st.now .bd{border-color:var(--acc);background:var(--ta);color:var(--acc);animation:rcdPulse 2.4s ease-in-out infinite}.rcd-st.ok .bd{border-color:var(--rc-seal)}.rcd-st.lock .bd,.rcd-st.lock .info{opacity:.5}",
  ".rcd-st .info{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;max-width:100%}",
  ".rcd-st .tm{font-size:12.5px;font-weight:800;display:flex;align-items:center;max-width:100%;white-space:nowrap}.rcd-st .tt{font-size:10.5px;color:var(--td);font-family:var(--m)}",
  ".rcd-st .pc{font-family:var(--h);font-size:22px;font-weight:700;line-height:1.15;margin-top:2px}.rcd-st .lb{font-size:10.5px;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.rcd-st.now .lb{color:var(--acc);font-weight:800}",
  ".rcd-st .crown{position:absolute;top:-17px;left:50%;transform:translateX(-50%);font-size:19px;z-index:2}",
  "@keyframes rcdPulse{0%,100%{box-shadow:0 0 0 4px rgba(255,213,79,.14),0 0 14px rgba(255,213,79,.14)}50%{box-shadow:0 0 0 7px rgba(255,213,79,.07),0 0 28px rgba(255,213,79,.3)}}",
  ".rcd-stamp{position:absolute;right:-16px;top:-10px;width:40px;height:40px;border-radius:50%;border:3px solid var(--rc-seal);color:var(--rc-seal);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;line-height:1;transform:rotate(-14deg);pointer-events:none;box-shadow:inset 0 0 0 2px rgba(229,57,53,.28);background:var(--card);z-index:2}",
  /* 경기 전 — VS · 선발/타순 맞대결 */
  ".rcd-vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:14px;align-items:center;max-width:780px;margin:0 auto}",
  ".rcd-vs .sd{display:flex;gap:10px;align-items:stretch;min-width:0}.rcd-vs .sd.r{flex-direction:row-reverse;text-align:right}.rcd-vs .sd>i{width:8px;border-radius:4px;flex:none}",
  ".rcd-vs .sd small{display:block;font-size:11px;color:var(--t2);font-weight:700}.rcd-vs .sd b{display:block;font-size:22px;font-weight:900;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rcd-vs .sd span{display:block;font-size:12px;color:var(--t2);font-family:var(--m)}",
  ".rcd-vs .mid{text-align:center;min-width:120px}.rcd-vs .mid .x{font-family:var(--h);font-size:14px;font-weight:700;color:var(--td);letter-spacing:3px}.rcd-vs .mid b{display:block;font-family:var(--h);font-size:42px;font-weight:700;line-height:1.05}.rcd-vs .mid small{font-size:11px;color:var(--t2)}",
  "table.rcd-mu{border-collapse:collapse;width:100%;font-size:13px}table.rcd-mu td{padding:7px 6px;border-bottom:1px solid var(--bd);white-space:nowrap}table.rcd-mu tr:last-child td{border-bottom:none}",
  "table.rcd-mu td.n{color:var(--td);font-size:11.5px;width:52px}table.rcd-mu td.v{color:var(--td);font-size:11px;text-align:center;width:30px}table.rcd-mu td.r{text-align:right}table.rcd-mu .h{font-size:11px;color:var(--t2);margin:0 0 0 5px}table.rcd-mu td.r .h{margin:0 5px 0 0}",
  /* 표 */
  ".rcd-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}",
  "table.rcd-t{border-collapse:collapse;width:100%;font-size:12.5px}table.rcd-t th{font-size:11px;color:var(--td);font-weight:600;padding:5px 6px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--bd)}",
  "table.rcd-t td{padding:6px 6px;text-align:right;font-family:var(--m);white-space:nowrap;border-bottom:1px solid var(--bd)}table.rcd-t td.l,table.rcd-t th.l{text-align:left;font-family:inherit}",
  "table.rcd-t td.nm{font-weight:800}table.rcd-t td.hi{color:var(--acc);font-weight:800}table.rcd-t th.sort{cursor:pointer}table.rcd-t th.on{color:var(--acc)}",
  ".rcd-sticky td:first-child,.rcd-sticky th:first-child{position:sticky;left:0;background:var(--bg);z-index:1}",
  /* 시리즈 */
  ".rcd-games{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px}",
  ".rcd-gm{border-radius:12px;border:1px solid var(--bd);background:var(--inner);padding:10px;animation:rcdIn .35s ease both;min-width:0}.rcd-gm.w{border-color:var(--rc-good)}.rcd-gm.l{border-color:var(--rc-bad)}",
  ".rcd-gm .sc{font-family:var(--h);font-size:32px;font-weight:700;line-height:1;margin:4px 0}.rcd-gm .k{font-size:11.5px;color:var(--t2);line-height:1.45}.rcd-gm .k b{color:var(--t1)}",
  ".rcd-gm.seal{border-style:dashed;text-align:left;font:inherit;color:inherit;width:100%;animation:none;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch}.rcd-gm.seal .sc{color:var(--td)}",
  ".rcd-gm.seal.next{border-style:solid;border-color:var(--acc);cursor:pointer;box-shadow:0 0 0 1px var(--acc),0 0 18px rgba(255,213,79,.16)}.rcd-gm.seal.next .rcd-chip{color:var(--acc-ink);background:var(--acc);border-color:var(--acc)}",
  "@keyframes rcdIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}",
  ".rcd-hero{display:flex;align-items:center;gap:18px;flex-wrap:wrap}.rcd-hero .big{font-size:60px;line-height:1;color:var(--acc)}.rcd-hero .tt{font-size:25px;font-weight:900}",
  ".rcd-bigseal{width:92px;height:92px;border-radius:50%;border:4px solid var(--rc-seal);color:var(--rc-seal);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:25px;line-height:1;transform:rotate(-14deg);box-shadow:inset 0 0 0 3px rgba(229,57,53,.25);background:rgba(229,57,53,.07);flex:none;animation:rcdStamp .55s cubic-bezier(.2,1.5,.45,1) both}.rcd-bigseal small{font-size:10px;margin-top:5px;font-weight:800}",
  "@keyframes rcdStamp{0%{opacity:0;transform:rotate(-14deg) scale(1.9)}70%{opacity:1}100%{opacity:1;transform:rotate(-14deg) scale(1)}}",
  ".rcd-ph{width:76px;height:76px;border-radius:12px;overflow:hidden;background:var(--inner);flex:none;display:flex;align-items:flex-start;justify-content:center}.rcd-ph img{width:100%;height:auto}",
  ".rcd-kv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.rcd-kv div{background:var(--inner);border:1px solid var(--bd);border-radius:10px;padding:8px 10px;min-width:0}",
  ".rcd-kv small{display:block;font-size:11px;color:var(--t2)}.rcd-kv b{font-family:var(--h);font-size:22px;font-weight:700}",
  /* 중계 — 상황판 · 점수판 · 문자 중계 */
  ".rcd-gtop{display:grid;grid-template-columns:minmax(230px,1fr) minmax(0,2.4fr);gap:12px;align-items:center;margin-top:10px}",
  ".rcd-sit{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center;background:var(--inner);border:1px solid var(--bd);border-radius:12px;padding:10px 12px;min-width:0}",
  ".rcd-sit .outs{display:flex;gap:4px;justify-content:center;margin-top:3px}.rcd-sit .outs i{width:9px;height:9px;border-radius:50%;border:1.5px solid var(--td)}.rcd-sit .outs i.on{background:var(--rc-bad);border-color:var(--rc-bad)}",
  ".rcd-sit .inn{font-size:12px;font-weight:900;color:var(--t2)}.rcd-sit .sc{font-family:var(--h);font-size:26px;font-weight:700;line-height:1.15;display:flex;align-items:center;gap:4px}.rcd-sit .sc span{color:var(--td);font-size:18px}",
  ".rcd-sit .ev{font-size:12px;color:var(--t2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rcd-sit .ev b{color:var(--t1)}",
  ".rcd-line td,.rcd-line th{text-align:center!important;min-width:24px}.rcd-line td.l{text-align:left!important}.rcd-line td.r{font-weight:900;color:var(--acc)}",
  ".rcd-feed{display:flex;flex-direction:column;gap:2px;max-height:620px;overflow-y:auto;padding-right:4px}",
  ".rcd-half{font-size:12px;font-weight:900;color:var(--t2);padding:9px 2px 4px;display:flex;gap:8px;align-items:center;position:sticky;top:0;background:linear-gradient(var(--card),var(--card)),var(--bg);z-index:1}",
  ".rcd-pa{display:grid;grid-template-columns:74px minmax(0,1fr) auto;gap:8px;align-items:start;font-size:13px;padding:5px 6px;border-radius:8px;animation:rcdIn .25s ease both}",
  ".rcd-pa.big{background:var(--ta)}.rcd-pa .st{font-size:11px;color:var(--td);font-family:var(--m);padding-top:2px;white-space:nowrap}.rcd-pa .tx b{font-weight:800}",
  ".rcd-pa .dw{font-size:11px;font-family:var(--m);font-weight:800;padding-top:2px;white-space:nowrap}",
  ".rcd-sk{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;border-radius:999px;padding:1px 7px;margin:3px 4px 0 0;border:1px solid var(--acc);color:var(--acc);white-space:nowrap}",
  ".rcd-sk.opp{border-color:var(--rc-opp);color:var(--rc-opp)}.rcd-sk.al{border-color:var(--bd);color:var(--td);font-weight:600}",
  ".rcd-flip{font-size:12px;margin-top:4px;padding:5px 8px;border-radius:8px;background:var(--ta);border:1px solid var(--acc)}.rcd-flip.opp{background:rgba(255,154,77,.09);border-color:var(--rc-opp)}",
  ".rcd-pc{font-size:11.5px;color:var(--t2);padding:3px 6px 3px 88px}",
  ".rcd-ctl{display:flex;gap:6px;align-items:center;flex-wrap:wrap}",
  ".rcd-tabs{display:flex;gap:4px;border-bottom:1px solid var(--bd);margin:12px 0 10px;overflow-x:auto}.rcd-tabs button{font:inherit;font-size:13px;padding:8px 12px;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--t2);cursor:pointer;white-space:nowrap}",
  ".rcd-tabs button[aria-pressed=true]{color:var(--acc);border-bottom-color:var(--acc);font-weight:800}",
  /* 그래픽 자리 — 그래픽 방 모듈(src/rc-graphics/index.js)이 있을 때만 보인다 */
  ".rcd-gfxb{display:inline-flex;align-items:center;gap:3px;font:inherit;font-size:11px;font-weight:800;padding:1px 8px;border-radius:999px;border:1px solid var(--acc);background:var(--ta);color:var(--acc);cursor:pointer;white-space:nowrap;margin-left:6px;vertical-align:1px}",
  ".rcd-modal{position:fixed;inset:0;z-index:260;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px}.rcd-modal>div{width:min(980px,100%);max-height:100%;overflow:auto;background:linear-gradient(var(--card),var(--card)),var(--bg);border:1px solid var(--bd);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:10px}",
  ".rcd-gfx{position:relative;width:100%;aspect-ratio:16/9;background:#05070a;border-radius:12px;overflow:hidden}.rcd-stage{width:100%;aspect-ratio:16/6;background:var(--inner);border:1px solid var(--bd);border-radius:12px;overflow:hidden;margin-bottom:10px}",
  /* 중계 화면 PC(12-09) — 위 한 줄(점수판 · 상황판 · 작은 승리 확률) · 아래 두 칸(문자 중계 메인 · 오른쪽 지금 타석 + 🎬 창) */
  ".rcd-gvs{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(210px,.85fr) minmax(220px,1fr);gap:12px;align-items:center;margin-top:10px}.rcd-gvs .rcd-sit{padding:8px 10px}",
  ".rcd-gvwp{min-width:0;background:var(--inner);border:1px solid var(--bd);border-radius:12px;padding:4px 6px}",
  ".rcd-gv{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(340px,1fr);gap:12px;align-items:start}",
  ".rcd-gv-main{min-width:0}.rcd-gv-main .rcd-feed{max-height:none;height:max(380px,calc(100vh - 330px))}",
  ".rcd-gv-side{display:flex;flex-direction:column;gap:12px;position:sticky;top:10px;min-width:0}.rcd-gv-box{padding:10px 12px}.rcd-gv-box .rcd-stage{margin-bottom:0}",
  ".rcd-gv-cap{display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:8px;min-height:26px}.rcd-gv-cap .r{margin-left:auto;flex:none}",
  ".rcd-gv-ph{aspect-ratio:16/9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px dashed var(--bd);border-radius:12px;background:var(--inner);color:var(--t2);font-size:12.5px;text-align:center;padding:14px;line-height:1.55}.rcd-gv-ph b{color:var(--t1);font-size:13px}",
  ".rcd-gv-hl{display:flex;flex-direction:column;gap:3px;margin-top:8px;max-height:150px;overflow-y:auto}.rcd-gv-hl button{display:flex;gap:8px;align-items:center;justify-content:space-between;font:inherit;font-size:12px;text-align:left;padding:4px 8px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--t1);cursor:pointer}",
  ".rcd-gv-hl button:hover{background:var(--inner)}.rcd-gv-hl button[aria-pressed=true]{border-color:var(--acc);background:var(--ta)}.rcd-gv-hl button span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  "@media (max-width:1180px){.rcd-gvs{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.rcd-gvs .rcd-scroll{grid-column:1/-1}.rcd-gv{grid-template-columns:minmax(0,1fr)}.rcd-gv-side{position:static;order:-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}.rcd-gv-main .rcd-feed{height:auto;max-height:620px}}",
  /* 100경기 분석 — 어워드 · 약한 고리(12-10) */
  ".rcd-aw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.rcd-awc{display:flex;gap:9px;align-items:center;background:var(--inner);border:1px solid var(--bd);border-radius:10px;padding:7px 9px;min-width:0}",
  ".rcd-awc .ic{font-size:21px;line-height:1;flex:none}.rcd-awc small{display:block;font-size:10.5px;color:var(--t2);font-weight:800;letter-spacing:.3px}.rcd-awc b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".rcd-awc .v{display:block;font-size:12px;color:var(--acc);font-weight:800}.rcd-awc .s{display:block;font-size:11px;color:var(--td)}.rcd-awc.mvp{grid-column:1/-1;border-color:var(--acc);background:var(--ta)}.rcd-awc.mvp .ic{font-size:26px}.rcd-awc.mvp b{font-size:16px}",
  ".rcd-wk{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;align-items:center;background:var(--inner);border:1px solid var(--bd);border-left:3px solid var(--rc-bad);border-radius:10px;padding:8px 10px}.rcd-wk .tg{font-size:12px;font-weight:900;color:var(--t2)}",
  /* 기록 › 최근 경기(12-09) */
  ".rcd-rg{border:1px solid var(--bd);border-radius:12px;background:var(--inner);padding:8px 10px}.rcd-rg .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;margin-bottom:4px}",
  ".rcd-rgl{display:grid;grid-template-columns:46px 28px 62px minmax(0,1fr) 38px;gap:8px;align-items:center;font-size:12.5px;padding:3px 0;border-top:1px dashed var(--bd)}.rcd-rgl:first-of-type{border-top:none}",
  ".rcd-rgl .n{color:var(--t2);font-size:11.5px}.rcd-rgl .rcd-chip{justify-self:start;padding:0 6px}.rcd-rgl .sc{font-size:13px}.rcd-rgl .sc small{font-size:10.5px;color:var(--t2);font-weight:600}.rcd-rgl .t{min-width:0}.rcd-rgl .d{font-size:11.5px;text-align:right}",
  ".rcd.xs .rcd-rgl{grid-template-columns:38px 24px 50px minmax(0,1fr);row-gap:2px}.rcd.xs .rcd-rgl .d{display:none}.rcd.xs .rcd-rgl .t{grid-column:1/-1;font-size:12px}",
  /* 연습경기 */
  ".rcd-qp{display:flex;gap:6px;flex-wrap:wrap}.rcd-qp button{font:inherit;font-size:12px;padding:5px 11px;border-radius:999px;border:1px solid var(--bd);background:var(--inner);color:var(--t2);cursor:pointer;display:inline-flex;align-items:center;white-space:nowrap}.rcd-qp button[aria-pressed=true]{border-color:var(--acc);color:var(--acc);background:var(--ta);font-weight:800}",
  ".rcd-mode{display:flex;gap:12px;align-items:flex-start;text-align:left;font:inherit;color:inherit;background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:16px;cursor:pointer;min-width:0;width:100%}.rcd-mode:hover:not(:disabled){border-color:var(--acc)}.rcd-mode:disabled{opacity:.5;cursor:default}",
  ".rcd-mode .ic{font-size:28px;line-height:1;flex:none}.rcd-mode b{display:block;font-size:16px;font-weight:900}.rcd-mode .ds{display:block;font-size:12.5px;color:var(--t2);line-height:1.55;margin-top:4px}.rcd-mode em{display:inline-block;font-style:normal;font-size:11px;font-weight:800;color:var(--acc);margin-top:8px}",
  /* 업적 */
  ".rcd-ach{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.rcd-ac{border-radius:12px;border:1px solid var(--bd);background:var(--inner);padding:10px;display:flex;gap:9px;align-items:flex-start;min-width:0}",
  ".rcd-ac .ic{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px;background:var(--bar);flex:none}.rcd-ac b{font-size:13px;font-weight:900;display:block}",
  ".rcd-ac span{font-size:11.5px;color:var(--t2);line-height:1.4;display:block}.rcd-ac.done{border-color:var(--acc)}.rcd-ac.done .ic{background:var(--ta)}.rcd-ac.off{opacity:.62}",
  /* 사이트 카드색(--card)은 반투명 — 떠 있는 창 · 알림 · 붙는 머리줄은 바탕(--bg)을 깔아 뒤 글자가 안 비치게 */
  ".rcd-toast{position:fixed;right:16px;bottom:18px;z-index:240;display:flex;flex-direction:column;gap:6px;max-width:calc(100vw - 32px)}",
  ".rcd-toast div{background:linear-gradient(var(--card),var(--card)),var(--bg);border:1px solid var(--acc);border-radius:12px;padding:10px 14px;font-size:13px;box-shadow:0 8px 28px rgba(0,0,0,.35);animation:rcdIn .3s ease both}",
  ".rcd-spin{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid var(--bd);border-top-color:var(--acc);animation:rcdSpin .8s linear infinite;flex:none}@keyframes rcdSpin{to{transform:rotate(360deg)}}",
  ".rcd-gloss{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;font-size:11.5px;color:var(--t2)}.rcd-gloss div{background:var(--inner);border-radius:8px;padding:6px 8px;line-height:1.45}.rcd-gloss b{color:var(--t1)}",
  "select.rcd-sel{font:inherit;font-size:13px;padding:7px 10px;border-radius:9px;border:1px solid var(--bd);background:var(--inner);color:var(--t1);max-width:100%;min-width:0}",
  /* 승부 예측 · 명예의 전당 */
  ".rcd-pred{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.rcd-pred>button:not(.rcd-btn){font:inherit;font-family:var(--h);font-size:24px;font-weight:700;width:58px;height:58px;border-radius:12px;border:1px solid var(--bd);background:var(--inner);color:var(--t1);cursor:pointer;line-height:1}",
  ".rcd-pred>button:not(.rcd-btn):hover{border-color:var(--acc);color:var(--acc)}",
  ".rcd-hof{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rcd-hof>div{background:var(--inner);border:1px solid var(--bd);border-radius:10px;padding:9px 11px;min-width:0}",
  ".rcd-hof small{display:block;font-size:11px;color:var(--t2)}.rcd-hof b{font-family:var(--h);font-size:22px;font-weight:700}.rcd-hof span{display:block;font-size:11.5px;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  "@media (prefers-reduced-motion:reduce){.rcd *,.rcd *::before,.rcd *::after{animation:none!important;transition:none!important}}",
  /* 배치 — 도장깨기 영역의 실제 바깥 폭으로(.rcd.lg ≥ 1080 · md ≥ 880 · sm ≥ 740 · xs). 사이트 왼쪽 메뉴가 있어도 같은 기준 */
  ".rcd.md .rcd-g21{grid-template-columns:minmax(0,1fr)}.rcd.md .rcd-next{grid-template-columns:minmax(0,1fr) minmax(0,1.35fr) minmax(170px,auto)}",
  ".rcd.sm .rcd-g21{grid-template-columns:minmax(0,1fr)}.rcd.sm .rcd-games{grid-template-columns:repeat(3,minmax(0,1fr))}.rcd.sm .rcd-ach{grid-template-columns:repeat(2,minmax(0,1fr))}",
  ".rcd.sm .rcd-next{grid-template-columns:minmax(0,1fr) auto}.rcd.sm .rcd-next .rcd-odds{grid-column:1/-1;grid-row:2}.rcd.sm .rcd-st .bd{width:64px;height:64px;font-size:19px}.rcd.sm .rcd-path .ln{top:44px}",
  ".rcd.xs{padding:10px 10px 48px}.rcd.xs .rcd-g21,.rcd.xs .rcd-g2,.rcd.xs .rcd-g3{grid-template-columns:minmax(0,1fr)}.rcd.xs .rcd-nav{margin-left:0;width:100%;overflow-x:auto}.rcd.xs .rcd-nav button{flex:1 0 auto;padding:6px 8px}",
  ".rcd.xs .rcd-line td,.rcd.xs .rcd-line th{min-width:19px;padding-left:3px!important;padding-right:3px!important}.rcd.xs .rcd-games{grid-template-columns:repeat(2,minmax(0,1fr))}.rcd.xs .rcd-ach{grid-template-columns:minmax(0,1fr)}.rcd.xs .rcd-kv{grid-template-columns:repeat(2,minmax(0,1fr))}.rcd.xs .rcd-gloss{grid-template-columns:minmax(0,1fr)}",
  ".rcd.xs .rcd-hero{gap:10px}.rcd.xs .rcd-hero .big{font-size:46px}.rcd.xs .rcd-hero .tt{font-size:21px}.rcd.xs .rcd-bigseal{width:70px;height:70px;font-size:19px;border-width:3px}.rcd.xs .rcd-pa{grid-template-columns:66px minmax(0,1fr) auto;font-size:12.5px}.rcd.xs .rcd-pa .st{font-size:10.5px}.rcd.xs .rcd-pc{padding-left:76px}.rcd.xs .rcd-feed{max-height:none}",
  ".rcd.xs .rcd-hof{grid-template-columns:repeat(2,minmax(0,1fr))}.rcd.xs .rcd-pred>button:not(.rcd-btn){width:48px;height:52px}",
  ".rcd.xs .rcd-next{grid-template-columns:minmax(0,1fr);padding:14px;gap:12px}.rcd.xs .rcd-next .nm{font-size:22px}.rcd.xs .rcd-next .wm{display:none}.rcd.xs .rcd-odds{gap:6px}.rcd.xs .rcd-odds>div{padding:8px 9px}.rcd.xs .rcd-odds b{font-size:23px}",
  ".rcd.xs .rcd-path{grid-template-columns:minmax(0,1fr);gap:4px;padding:2px 0 0}.rcd.xs .rcd-path .ln{left:33px;right:auto;top:36px;bottom:36px;width:4px;height:auto}.rcd.xs .rcd-path .ln i{width:100%;height:var(--fill)}",
  ".rcd.xs .rcd-st{flex-direction:row;align-items:center;gap:12px;padding:6px 8px;text-align:left}.rcd.xs .rcd-st.now{background:var(--ta);border-color:var(--acc)}.rcd.xs .rcd-st .bd{width:52px;height:52px;font-size:17px}.rcd.xs .rcd-st .crown{top:-13px;font-size:16px}",
  ".rcd.xs .rcd-st .info{flex:1;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;row-gap:1px}.rcd.xs .rcd-st .tm{grid-row:1;grid-column:1}.rcd.xs .rcd-st .tt{grid-row:2;grid-column:1}.rcd.xs .rcd-st .lb{grid-row:3;grid-column:1}.rcd.xs .rcd-st .pc{grid-row:1/span 3;grid-column:2;font-size:26px;text-align:right}",
  ".rcd.xs .rcd-st .rcd-stamp{width:30px;height:30px;font-size:9.5px;right:-12px;top:-8px;border-width:2px}",
  ".rcd.xs .rcd-vs{gap:6px}.rcd.xs .rcd-vs .sd>i{display:none}.rcd.xs .rcd-vs .sd b{font-size:16px}.rcd.xs .rcd-vs .mid{min-width:0}.rcd.xs .rcd-vs .mid b{font-size:30px}.rcd.xs table.rcd-mu{font-size:12px}.rcd.xs table.rcd-mu td{white-space:normal;padding:6px 3px}",
  ".rcd.xs .rcd-gtop{grid-template-columns:minmax(0,1fr)}.rcd.xs .rcd-intro{flex-direction:column;align-items:stretch;gap:10px}.rcd.xs .rcd-intro>button{align-self:flex-end}.rcd.xs .rcd-intro li{min-width:100%}"
].join("\n");

/* ── 작은 조각 ─────────────────────────────────────────── */
var tc = function (t) { return TEAM_COLOR[t] || "#888"; };
function TeamBar(p) { return <i style={{ display: "inline-block", width: p.w || 6, height: p.h || 14, borderRadius: 3, background: tc(p.team), flex: "none", verticalAlign: -2, marginRight: 6 }} />; }
/* null >= 0 이 참이라(JS) 수가 아닌 것부터 거른다 */
var wrColor = function (wr) { return typeof wr !== "number" || isNaN(wr) ? "var(--t2)" : wr >= 0.6 ? "var(--rc-good)" : wr >= 0.45 ? "var(--acc)" : "var(--rc-bad)"; };
var num = function (x) { return x === null || x === undefined ? "—" : Math.round(x).toLocaleString(); };
var when = function (iso) { var d = new Date(iso); return isNaN(d) ? "" : (d.getMonth() + 1) + "월 " + d.getDate() + "일"; };
/* 카드 이름표를 사람 이름으로 — 문장 속 '김도영 골글24' → '김도영' */
var hlTxt = function (t, h) { var s = clean(t); return h === "B" ? s.replace("— ", "— 상대 ") : s; };
var clean = function (s) { return String(s || "").replace(/(\S+?)'\d\d(?=[\s:,)]|$)/g, "$1").replace(/\s(골글|시그|임팩|올스타|국대|라이브|라\d|시즌)[^\s:,]*/g, ""); };
var nm = function (s) { return pName(s).replace(/'\d\d$/, ""); };
function Sk(p) {   /* 스킬 칩 — side 0 = 내 쪽(노랑) · 1 = 상대(주황) · al = 상시(회색) */
  var s = p.s;
  return <span className={"rcd-sk" + (p.al ? " al" : s.side === 1 ? " opp" : "")} title={nm(s.who) + " · " + s.skill + (s.why ? " — " + clean(s.why) : "")}>{p.al ? "" : "🔥 "}{skName(s.skill)}{p.who ? <span style={{ fontWeight: 500, opacity: 0.8 }}>{" · " + nm(s.who)}</span> : null}</span>;
}
var isCut = function (s) { return s && (s.kind === "상황" || s.kind === "상대"); };
var pctC = function (x) { return x === null || x === undefined || isNaN(x) ? "—" : x >= 0.995 && x < 1 ? "99%+" : pct(x); };
var meName = function (team) { return "내 덱" + (team ? " · " + team : ""); };

/* ── 승리 확률 그래프 — 내 쪽(원정) 승리 확률. upto = 보여 줄 기록 수 ── */
function WpChart(p) {
  var res = p.res, plays = res.plays || [], upto = p.upto === undefined ? plays.length : p.upto;
  var mini = !!p.mini;   /* 작은 판(12-09 — 중계 화면 위 한 줄) */
  var W = mini ? 560 : p.mob ? 380 : 1100, H = mini ? (p.mob ? 92 : 120) : p.mob ? 170 : 230, L = mini ? 30 : 34, R = mini ? 8 : 10, T = mini ? 8 : 12, B = mini ? 18 : 22;
  var pts = [{ x: 0, y: res.wp_start !== undefined ? res.wp_start : 0.5, k: -1 }], innX = [];
  var paN = 0;
  plays.forEach(function (x, k) { if (x.bat && x.wp1 !== undefined) paN++; });
  var n = 0;
  plays.forEach(function (x, k) {
    if (x.ev === "inn" && x.h === "T") innX.push({ n: n, i: x.i });
    if (k >= upto) return;
    if (x.bat && x.wp1 !== undefined) { n++; pts.push({ x: n, y: x.wp1, k: k }); }
  });
  var sx = function (v) { return L + (W - L - R) * v / Math.max(1, paN); }, sy = function (v) { return T + (H - T - B) * (1 - v); };
  var d = pts.map(function (q, i) { return (i ? "L" : "M") + sx(q.x).toFixed(1) + " " + sy(q.y).toFixed(1); }).join(" ");
  var big = (res.highlights || []).slice().sort(function (a, b) { return Math.abs(b.wp1 - b.wp0) - Math.abs(a.wp1 - a.wp0); }).slice(0, 3);
  var bigKey = {}; big.forEach(function (h) { bigKey[h.i + h.h + h.bat + h.wp1] = h; });
  var last = pts[pts.length - 1];
  return (<svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={"승리 확률 그래프 — 지금 " + pct(last.y)}>
    {(mini ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map(function (v) { return (<g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--bd)" strokeDasharray={v === 0.5 ? "4 4" : ""} strokeWidth={v === 0.5 ? 1.4 : 1} />
      <text x={L - 5} y={sy(v) + 4} fontSize="10" textAnchor="end" fill="var(--td)" fontFamily="var(--m)">{v * 100 + "%"}</text></g>); })}
    {innX.map(function (q) { return (<g key={"i" + q.i}><line x1={sx(q.n)} x2={sx(q.n)} y1={T} y2={H - B} stroke="var(--bd)" />
      <text x={sx(q.n) + 3} y={H - 7} fontSize="10" fill="var(--td)" fontFamily="var(--m)">{q.i}</text></g>); })}
    <path d={d} fill="none" stroke="var(--acc)" strokeWidth="2.2" strokeLinejoin="round" />
    {pts.map(function (q) {
      var x = q.k >= 0 ? plays[q.k] : null, h = x && bigKey[x.i + x.h + x.bat + x.wp1];
      if (!h) return null;
      return (<g key={"b" + q.k}><circle cx={sx(q.x)} cy={sy(q.y)} r="5" fill="var(--card)" stroke="var(--acc)" strokeWidth="2.2" /><title>{hlTxt(h.text, h.h)}</title></g>);
    })}
    <circle cx={sx(last.x)} cy={sy(last.y)} r="3.5" fill="var(--acc)" />
    {mini ? <text x={W - R - 2} y={T + 13} textAnchor="end" fontSize="15" fontWeight="800" fill="var(--acc)" fontFamily="var(--m)">{"내 덱 " + pct(last.y)}</text> : null}
  </svg>);
}

/* 지금까지(upto)의 이닝 점수 · 안타 */
function lineAt(res, upto) {
  var plays = res.plays || [];
  if (upto === undefined || upto >= plays.length) return { line: res.line || [[], []], hits: hitsOf(res.box), score: res.score || [0, 0], done: true };
  var L = [[], []], sc = [0, 0], hits = [0, 0];
  for (var k = 0; k < upto; k++) {
    var x = plays[k];
    if (x.ev === "inn") { var sd0 = x.h === "T" ? 0 : 1; if (L[sd0][x.i - 1] === undefined) L[sd0][x.i - 1] = 0; }
    if (x.bat && (x.ev === "1B" || x.ev === "2B" || x.ev === "3B" || x.ev === "HR")) hits[x.h === "T" ? 0 : 1]++;
    var s = x.s1;
    if (s) { for (var sd = 0; sd < 2; sd++) if (s[sd] !== sc[sd]) L[sd][x.i - 1] = (L[sd][x.i - 1] || 0) + (s[sd] - sc[sd]); sc = [s[0], s[1]]; }
  }
  return { line: L, hits: hits, score: sc, done: false };
}
function hitsOf(box) { var f = function (a) { return (a || []).reduce(function (t, b) { return t + (b.H || 0); }, 0); }; return box ? [f(box.bat[0]), f(box.bat[1])] : [0, 0]; }

function LineScore(p) {
  var res = p.res, at = lineAt(res, p.upto), inn = Math.max(9, res.innings || 9, at.line[0].length, at.line[1].length);
  var cols = []; for (var i = 1; i <= inn; i++) cols.push(i);
  var row = function (sd, label, team) {
    return (<tr><td className="l nm" style={{ fontFamily: "inherit" }}><TeamBar team={team} />{label}</td>
      {cols.map(function (c) { var v = at.line[sd][c - 1]; return <td key={c} className="rcd-num">{v === undefined || v === null ? (at.done && sd === 1 && c === inn && res.win === 1 ? "X" : "") : v}</td>; })}
      <td className="r rcd-num">{at.score[sd]}</td><td className="rcd-num">{at.hits[sd]}</td></tr>);
  };
  return (<div className="rcd-scroll"><table className="rcd-t rcd-line"><thead><tr><th className="l">{""}</th>{cols.map(function (c) { return <th key={c}>{c}</th>; })}<th>{"R"}</th><th>{"H"}</th></tr></thead>
    <tbody>{row(0, p.meLabel, p.meTeam)}{row(1, p.oppLabel, p.oppTeam)}</tbody></table></div>);
}

/* 문자 중계 — 반 이닝마다 묶고, 큰 장면(승리 확률 ±8%p 이상)은 칠한다 */
function PlayFeed(p) {
  var res = p.res, plays = res.plays || [], upto = p.upto === undefined ? plays.length : p.upto, ref = useRef(null);
  var rows = [], half = null;
  for (var k = 0; k < Math.min(upto, plays.length); k++) {
    var x = plays[k];
    if (x.ev === "inn") {
      half = { key: "h" + k, i: x.i, h: x.h, p: x.p, rows: [] }; rows.push(half); continue;
    }
    if (!half) { half = { key: "h0", i: x.i || 1, h: x.h || "T", rows: [] }; rows.push(half); }
    half.rows.push({ k: k, x: x });
  }
  useEffect(function () { if (p.follow && ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [upto, p.follow]);
  var meSide = function (h) { return h === "T" ? 0 : 1; };
  return (<div className="rcd-feed" ref={ref}>
    {rows.map(function (hf) {
      var bat = meSide(hf.h) === 0;
      return (<React.Fragment key={hf.key}>
        <div className="rcd-half"><TeamBar team={bat ? p.meTeam : p.oppTeam} h={12} />{innText(hf.i, hf.h)}{" — " + (bat ? "내 덱 공격" : "상대 공격")}{hf.p ? <span className="rcd-dim" style={{ fontWeight: 500 }}>{"· 투수 " + nm(hf.p)}</span> : null}</div>
        {hf.rows.map(function (r) {
          var x = r.x;
          if (x.ev === "pc") return <div key={r.k} className="rcd-pc">{"🔁 투수 교체 — " + nm(x.out) + " → " + nm(x["in"]) + (x.group === "W" ? " (승리조)" : x.group === "C" ? " (추격조)" : x.role === "CP" ? " (마무리)" : "")}</div>;
          if (x.ev === "sb" || x.ev === "cs") return <div key={r.k} className="rcd-pc">{(x.ev === "sb" ? "💨 " : "✋ ") + playText(x)}</div>;
          if (!x.bat) return null;
          var dw = x.wp1 !== undefined && x.wp0 !== undefined ? x.wp1 - x.wp0 : 0, bigP = Math.abs(dw) >= 0.08;
          var cut = (x.skills || []).filter(function (s) { return isCut(s) && !p.alw[s.side + "|" + s.who + "|" + s.skill]; }).slice(0, 3);
          var flips = (x.cf || []).filter(function (c) { return c.flip && (c.gain || 0) >= 0.03; });
          var mine = bat;
          return (<div key={r.k} className={"rcd-pa" + (bigP ? " big" : "")}>
            <div className="st">{baseText(x.o0, x.b0)}</div>
            <div className="tx"><b>{nm(x.bat)}</b>{" "}<span style={{ color: x.ev === "HR" ? "var(--acc)" : undefined, fontWeight: x.ev === "HR" ? 800 : 400 }}>{playText(x)}</span>
              {x.scored && x.scored.length ? <span className="rcd-dim">{" · 득점 " + x.scored.map(nm).join(", ")}</span> : null}
              {p.onGfx && (bigP || x.ev === "HR") ? <button type="button" className="rcd-gfxb" onClick={function () { p.onGfx(r.k); }} aria-label="그래픽으로 보기">{"🎬"}</button> : null}
              {cut.length ? <div>{cut.map(function (s, i) { return <Sk key={i} s={s} who />; })}</div> : null}
              {flips.map(function (c, i) {
                return (<div key={"f" + i} className={"rcd-flip" + (c.side === 1 ? " opp" : "")}>{"🔥 "}<b>{(c.side === 0 ? "이 스킬이 승부를 바꿨다" : "상대 스킬이 승부를 바꿨다") + " — " + skName(c.skill)}</b>{" (" + nm(c.who) + (c.why ? " · " + clean(c.why) : "") + ") — 없었다면 " + (EV_KO[c.ev] || c.ev)}</div>);
              })}
            </div>
            <div className="dw" style={{ color: !bigP ? "var(--td)" : (dw > 0) ? "var(--rc-good)" : "var(--rc-bad)" }}>{Math.abs(dw) >= 0.01 ? (dw > 0 ? "▲" : "▼") + Math.round(Math.abs(dw) * 100) : ""}</div>
          </div>);
        })}
      </React.Fragment>);
    })}
  </div>);
}

function BoxScore(p) {
  var res = p.res, box = res.box || { bat: [[], []], pit: [[], []] }, dec = res.dec || {};
  var decOf = function (n) { return dec.W === n ? "승" : dec.L === n ? "패" : dec.S === n ? "세" : (dec.H || []).indexOf(n) >= 0 ? "홀" : (dec.BS || []).indexOf(n) >= 0 ? "블론" : ""; };
  var bt = function (sd, label, team) {
    var rows = box.bat[sd] || [];
    var tot = rows.reduce(function (a, b) { ["AB", "R", "H", "HR", "RBI", "BB", "K"].forEach(function (k) { a[k] = (a[k] || 0) + (b[k] || 0); }); return a; }, {});
    return (<div className="rcd-scroll" style={{ marginBottom: 10 }}><table className="rcd-t rcd-sticky"><thead><tr><th className="l"><TeamBar team={team} />{label + " 타격"}</th><th>{"타수"}</th><th>{"득점"}</th><th>{"안타"}</th><th>{"홈런"}</th><th>{"타점"}</th><th>{"볼넷"}</th><th>{"삼진"}</th></tr></thead>
      <tbody>{rows.map(function (b, i) { return (<tr key={i}><td className="l"><b>{nm(b.name)}</b> <span className="rcd-dim">{POS_SHORT[b.pos] || b.pos}</span></td><td>{b.AB}</td><td>{b.R}</td><td className={b.H >= 2 ? "hi" : ""}>{b.H}</td><td className={b.HR ? "hi" : ""}>{b.HR}</td><td>{b.RBI}</td><td>{b.BB + (b.HBP || 0)}</td><td>{b.K}</td></tr>); })}
        <tr><td className="l rcd-dim">{"합계"}</td><td>{tot.AB}</td><td>{tot.R}</td><td>{tot.H}</td><td>{tot.HR}</td><td>{tot.RBI}</td><td>{tot.BB}</td><td>{tot.K}</td></tr></tbody></table></div>);
  };
  var pt = function (sd, label, team) {
    var rows = box.pit[sd] || [];
    return (<div className="rcd-scroll" style={{ marginBottom: 10 }}><table className="rcd-t rcd-sticky"><thead><tr><th className="l"><TeamBar team={team} />{label + " 투구"}</th><th>{"이닝"}</th><th>{"안타"}</th><th>{"실점"}</th><th>{"자책"}</th><th>{"볼넷"}</th><th>{"삼진"}</th><th>{"홈런"}</th><th>{"투구 수"}</th></tr></thead>
      <tbody>{rows.map(function (q, i) { var dc = decOf(q.name); return (<tr key={i}><td className="l"><b>{nm(q.name)}</b>{dc ? <span className={"rcd-chip" + (dc === "승" || dc === "세" || dc === "홀" ? " gold" : "")} style={{ marginLeft: 6, padding: "0 6px" }}>{dc}</span> : null}</td>
        <td>{ipText(q.outs)}</td><td>{q.h}</td><td>{q.r}</td><td>{q.er}</td><td>{q.bb}</td><td className={q.k >= 7 ? "hi" : ""}>{q.k}</td><td>{q.hr}</td><td>{q.pc ? Math.round(q.pc) : "—"}</td></tr>); })}</tbody></table></div>);
  };
  return (<div>{bt(0, p.meLabel, p.meTeam)}{pt(0, p.meLabel, p.meTeam)}{bt(1, p.oppLabel, p.oppTeam)}{pt(1, p.oppLabel, p.oppTeam)}</div>);
}

/* 선수 · 스킬 — 상시는 회색 칩, 상황 · 상대는 노랑/주황 칩(스킬도감 원문은 마우스 올림) */
function TeamSheet(p) {
  var teams = p.teams; if (!teams || !teams.length) return <div className="rcd-mut" style={{ fontSize: 12.5 }}>{"선수 칸 자료가 없어요"}</div>;
  var one = function (t, sd, label, team) {
    var list = (t.bats || []).concat(t.pitchers || []);
    return (<div style={{ marginBottom: 12 }}><div style={{ fontWeight: 900, fontSize: 13, marginBottom: 6 }}><TeamBar team={team} />{label}</div>
      {list.map(function (x, i) {
        return (<div key={i} style={{ display: "flex", gap: 6, alignItems: "baseline", flexWrap: "wrap", fontSize: 12.5, padding: "3px 0", borderBottom: "1px solid var(--bd)" }}>
          <b style={{ minWidth: 64 }}>{nm(x.name)}</b><span className="rcd-dim" style={{ fontSize: 11 }}>{x.pos ? (POS_SHORT[x.pos] || x.pos) : x.role === "SP" ? "선발" : x.role === "CP" ? "마무리" : "중계"}</span>
          {(x.skills || []).map(function (s, k) {
            var al = !(s.kind === "상황" || s.kind === "상대");
            return <span key={k} className={"rcd-sk" + (al ? " al" : sd === 1 ? " opp" : "")} title={(s.text || "").replace(/\n/g, " ") + (s.kind ? " (" + s.kind + ")" : "")}>{skName(s.name) + (s.lv ? " " + s.lv : "")}</span>;
          })}
        </div>);
      })}</div>);
  };
  return (<div className="rcd-grid rcd-g2">{one(teams[0], 0, p.meLabel, p.meTeam)}{teams[1] ? one(teams[1], 1, p.oppLabel, p.oppTeam) : null}</div>);
}

/* ── 그래픽 자리(12-06) ── 그래픽 방이 src/rc-graphics/index.js 를 넣으면 저절로 켜진다. 없으면 🎬 단추 · 그림 무대가 아예 안 보인다.
   약속: data/rc_sim/content/그래픽_자리_약속_20261206.md — mountHighlight(el, opts) 필수 · mountStage(el, opts) 선택 */
var GFX_FILES = import.meta.glob(["./rc-graphics/index.js", "./rc-graphics/index.jsx"]);
var GFX_LOAD = GFX_FILES[Object.keys(GFX_FILES)[0]] || null;
var GFX_ON = !!GFX_LOAD;
var _gfxMod = null;
function gfxGet() {
  if (!GFX_LOAD) return Promise.resolve(null);
  if (!_gfxMod) _gfxMod = GFX_LOAD().catch(function (e) { _gfxMod = null; throw e; });
  return _gfxMod;
}
/* 그래픽에 넘길 경기 — 시리즈 2 ~ 5차전은 엔진이 선수 칸(teams)을 첫 판에만 준다(같은 덱이라).
   그대로 넘기면 스킬이 켜진 타석에서 그래픽 대본이 멈춰 '그래픽을 열지 못했어요'가 떴다(12-09 사용자 제보 — 시리즈 명장면 대부분) → 1차전 칸을 붙여 넘긴다 */
function withTeams(g, teams) {
  if (!g || g.teams || !teams) return g;
  /* 그 판 선발(엔진 g.sps — 12-09 엔진부터) — 1차전 칸의 선발 자리를 바꿔 끼운다(손 · 스킬 글이 그 판 선발 것으로) */
  var t = g.sps ? teams.map(function (x, s) { var sp = g.sps[s]; if (!sp || !x) return x;
    return Object.assign({}, x, { pitchers: [sp].concat((x.pitchers || []).filter(function (e) { return e.name !== sp.name && e.role !== "SP"; })) }); }) : teams;
  return Object.assign({}, g, { teams: t });
}
/* 시리즈 전체 선수 칸 — 1차전 칸 + 2 ~ 5차전 선발(g.sps). 스킬 값어치 · 기록용 선수 칸에 */
function seriesTeams(games) {
  var t0 = ((games || [])[0] || {}).teams; if (!t0) return null;
  return t0.map(function (x, s) {
    var ps = ((x || {}).pitchers || []).slice();
    (games || []).forEach(function (g) { var sp = g && g.sps && g.sps[s]; if (sp && !ps.some(function (e) { return e.name === sp.name; })) ps.push(sp); });
    return Object.assign({}, x, { pitchers: ps });
  });
}
/* 스킬 값어치(4번 · 12-09) — 엔진 선수 칸(teams)에서 그 스킬의 레벨 · 보직을 찾아 사이트 스킬 점수(tools.skVal)로. 모르면 null(배율 1) */
function skValOf(teams, tools) {
  if (!teams || !tools || typeof tools.skVal !== "function") return null;
  return function (d) {
    var t = teams[d.side] || {}, e = (t.bats || []).filter(function (x) { return x.name === d.who; })[0], pt = "타자";
    if (!e) { e = (t.pitchers || []).filter(function (x) { return x.name === d.who; })[0]; pt = e && e.role === "SP" ? "선발" : e && e.role === "CP" ? "마무리" : "중계"; }
    var sk = e && (e.skills || []).filter(function (s) { return s.name === d.skill; })[0];
    if (!sk) return null;
    var v = tools.skVal(d.skill, sk.lv, pt);
    return typeof v === "number" && v > 0 ? v : null;
  };
}
/* 그래픽 사진 — 작은 사진(240×360, 없으면 원본)을 넘긴다. 시리즈 MVP 같은 큰 사진은 원본(tools.photo) 그대로 (12-09 그래픽 방 부탁 · 사진 전송량) */
function gfxPhoto(t) { return t ? (t.gphoto || t.photo || null) : null; }
/* 명장면 → plays 순번 — 엔진이 n 을 주면 그것, 아니면 이닝 · 초말 · 타자 · 결과로 찾는다(그래픽 약속 5절) */
function playIdx(plays, h) {
  if (h && typeof h.n === "number") return h.n;
  for (var k = 0; k < (plays || []).length; k++) { var x = plays[k]; if (x.bat && x.i === h.i && x.h === h.h && x.bat === h.bat && (!h.ev || x.ev === h.ev)) return k; }
  return -1;
}
/* 하이라이트 창 — 그래픽 모듈의 mountHighlight 를 띄운다. 실패해도 중계 화면은 그대로 */
function GfxModal(p) {
  var ref = useRef(null), _e = useState(null), err = _e[0], setErr = _e[1];
  useEffect(function () {
    var alive = true, h = null;
    gfxGet().then(function (m) {
      if (!alive || !ref.current) return;
      if (!m || typeof m.mountHighlight !== "function") throw new Error("그래픽 모듈에 mountHighlight 가 없어요");
      h = m.mountHighlight(ref.current, { game: p.game, n: p.n, me: { team: p.meTeam }, opp: { team: p.oppTeam }, mobile: !!p.mob, photo: p.photo || null, onEnd: function () { /* 끝나면 그대로 둔다 — 닫기는 사용자가 */ } });
    }).catch(function (e) { if (alive) setErr(e); });
    var esc = function (e) { if (e.key === "Escape") p.onClose(); };
    window.addEventListener("keydown", esc);
    return function () { alive = false; window.removeEventListener("keydown", esc); try { if (h && h.dispose) h.dispose(); } catch (e) { /* 무시 */ } };
  }, [p.game, p.n]);
  return (<div className="rcd-modal" role="dialog" aria-modal="true" aria-label={p.title} onClick={function (e) { if (e.target === e.currentTarget) p.onClose(); }}>
    <div><div style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{"🎬 " + p.title}</b>
      <button type="button" className="rcd-btn g sm" style={{ marginLeft: "auto" }} onClick={p.onClose}>{"닫기 ✕"}</button></div>
      {err ? <div className="rcd-note warn">{"⚠️ 그래픽을 열지 못했어요 — " + (err.message || String(err))}</div> : <div className="rcd-gfx" ref={ref} />}</div>
  </div>);
}
/* 🎬 창(화면 안 · PC 중계 화면 오른쪽, 12-09) — GfxModal 과 같은 그래픽을 덮개 없이. 끝나면 onEnd(자동 재생이면 중계를 이어 감).
   그래픽을 못 열면(오류) 바로 onEnd — 자동 재생이 거기서 멈춰 있지 않게 */
function GfxInline(p) {
  var ref = useRef(null), endRef = useRef(p.onEnd), _e = useState(null), err = _e[0], setErr = _e[1];
  endRef.current = p.onEnd;
  useEffect(function () {
    var alive = true, h = null;
    gfxGet().then(function (m) {
      if (!alive || !ref.current) return;
      if (!m || typeof m.mountHighlight !== "function") throw new Error("그래픽 모듈에 mountHighlight 가 없어요");
      h = m.mountHighlight(ref.current, { game: p.game, n: p.n, me: { team: p.meTeam }, opp: { team: p.oppTeam }, mobile: !!p.mob, photo: p.photo || null,
        onEnd: function () { if (alive && endRef.current) endRef.current(); } });
      if (p.hRef) p.hRef.current = h;   /* 자동 재생 안전망이 멈춤(info().paused)을 본다 */
    }).catch(function (e) { if (!alive) return; setErr(e); if (endRef.current) endRef.current(); });
    return function () { alive = false; if (p.hRef && p.hRef.current === h) p.hRef.current = null; try { if (h && h.dispose) h.dispose(); } catch (e) { /* 무시 */ } };
  }, [p.game, p.n]);
  return err ? <div className="rcd-note warn">{"⚠️ 그래픽을 열지 못했어요 — " + (err.message || String(err))}</div> : <div className="rcd-gfx" ref={ref} />;
}
/* 큰 장면 — 문자 중계의 🎬 와 같은 잣대(홈런 · 승리 확률 ±8%p 이상) */
function bigPlay(x) { return !!(x && x.bat && (x.ev === "HR" || (x.wp1 !== undefined && x.wp0 !== undefined && Math.abs(x.wp1 - x.wp0) >= 0.08))); }
/* 그림 무대 — 그래픽 모듈에 mountStage 가 있으면 문자 중계 위에 지금 타석을 그린다(없으면 높이 0) */
function GfxStage(p) {
  var ref = useRef(null), hd = useRef(null), _ok = useState(false), ok = _ok[0], setOk = _ok[1];
  useEffect(function () {
    var alive = true;
    gfxGet().then(function (m) {
      if (!alive || !m || typeof m.mountStage !== "function" || !ref.current) return;
      hd.current = m.mountStage(ref.current, { game: p.res, upto: p.upto, me: { team: p.meTeam }, opp: { team: p.oppTeam }, mobile: !!p.mob, photo: p.photo || null });
      setOk(true);
    }).catch(function () { /* 그림 층이 없어도 문자 중계는 그대로 */ });
    return function () { alive = false; try { if (hd.current && hd.current.dispose) hd.current.dispose(); } catch (e) { /* 무시 */ } hd.current = null; };
  }, [p.res]);
  useEffect(function () { try { if (hd.current && hd.current.update) hd.current.update(p.upto); } catch (e) { /* 무시 */ } }, [p.upto]);
  return <div ref={ref} className={ok ? "rcd-stage" : ""} aria-hidden={!ok} />;
}

/* 상황판 — 지금(upto)까지의 이닝 · 아웃 · 주자 · 점수 · 마지막 타석(문자 중계를 따라가기 쉽게) */
function sitAt(res, upto) {
  var plays = res.plays || [], s = { i: 1, h: "T", o: 0, b: [null, null, null], sc: [0, 0], last: null };
  for (var k = 0; k < Math.min(upto, plays.length); k++) {
    var x = plays[k];
    if (x.ev === "inn") { s.i = x.i; s.h = x.h; s.o = 0; s.b = [null, null, null]; if (x.score) s.sc = x.score; s.last = null; continue; }
    if (x.bat) { s.i = x.i; s.h = x.h; s.o = x.o1 || 0; s.b = x.b1 || [null, null, null]; s.sc = x.s1 || s.sc; s.last = x; }
    else if (x.ev === "sb" || x.ev === "cs") { if (typeof x.o1 === "number") s.o = x.o1; if (x.b1) s.b = x.b1; if (x.s1) s.sc = x.s1; }
  }
  return s;
}
function SitBoard(p) {
  var s = sitAt(p.res, p.upto), on = (s.b || []).map(Boolean), started = p.upto > 0;
  var base = function (x, y, f) { return <rect x={x - 7} y={y - 7} width="14" height="14" rx="2" transform={"rotate(45 " + x + " " + y + ")"} fill={f ? "var(--acc)" : "none"} stroke={f ? "var(--acc)" : "var(--td)"} strokeWidth="1.6" />; };
  return (<div className="rcd-sit" aria-live="polite">
    <div>
      <svg width="66" height="56" viewBox="0 0 66 56" role="img" aria-label={baseText(s.o, s.b)}>
        <path d="M33 50 L55 28 L33 6 L11 28 Z" fill="none" stroke="var(--bd)" strokeWidth="1.2" />
        {base(55, 28, on[0])}{base(33, 8, on[1])}{base(11, 28, on[2])}
        <rect x="29" y="46" width="8" height="8" fill="var(--td)" transform="rotate(45 33 50)" />
      </svg>
      <div className="outs" aria-label={s.o + "아웃"}>{[0, 1, 2].map(function (i) { return <i key={i} className={i < s.o ? "on" : ""} />; })}</div>
    </div>
    <div style={{ minWidth: 0 }}>
      <div className="inn">{!started ? "경기 전" : p.done ? "경기 끝" : innText(s.i, s.h) + " · " + (s.h === "T" ? "내 덱 공격" : "상대 공격")}</div>
      <div className="sc"><TeamBar team={p.meTeam} h={16} w={5} />{s.sc[0]}<span>{":"}</span>{s.sc[1]}<TeamBar team={p.oppTeam} h={16} w={5} /></div>
      <div className="ev">{s.last ? <React.Fragment><b>{nm(s.last.bat)}</b>{" — " + playText(s.last)}</React.Fragment> : started ? "새 이닝" : "▶ 계속을 누르면 시작해요"}</div>
    </div>
  </div>);
}

/* ── 한 경기 보기 — 점수판 · 상황판 · 승리 확률 · 문자 중계(재생) · 박스스코어 · 명장면 ──
   12-09 화면 개편(사용자: "승리확률그래프가 너무 많은 비중으로 화면을 잡아먹음 · 명장면 영상은 자연스럽게 시청 · 문자중계가 메인으로 스크롤 안 내려도 · PC 먼저").
   PC(그래픽 있을 때) — 위 한 줄: 점수판 · 상황판 · 작은 승리 확률 / 아래 두 칸: 왼쪽 문자 중계(화면 높이에 맞춘 상자 — 메인) ·
     오른쪽 지금 타석(그림 무대) + 🎬 명장면 창 + 지금까지 큰 장면. 1배속으로 보는 중에 큰 장면(홈런 · 승리 확률 ±8%p)이 나오면
     중계를 잠깐 멈추고 🎬 창에서 3D 로 보여 준 뒤 이어 간다(자동 재생 — 끌 수 있음 · 이 기기에 기억). 🎬 단추도 그 창에서 연다.
   폰 · 그래픽 없을 때 — 한 줄 차례(머리 → 점수판 → 상황판 · 작은 승리 확률 → 그림 무대 → 문자 중계), 🎬 는 창(덮개)으로 */
function GameView(p) {
  var res = p.res, plays = res.plays || [], wide = !p.mob && GFX_ON;
  var _u = useState(p.play ? 0 : plays.length), upto = _u[0], setUpto = _u[1];
  var _on = useState(!!p.play), on = _on[0], setOn = _on[1];
  var _sp = useState(1), speed = _sp[0], setSpeed = _sp[1];
  var _tab = useState("feed"), tab = _tab[0], setTab = _tab[1];
  var _gx = useState(null), gfxN = _gx[0], setGfxN = _gx[1];   /* 덮개 창으로 여는 타석(폰) */
  var _vd = useState(null), vid = _vd[0], setVid = _vd[1];      /* 오른쪽 🎬 창(PC) — { n, auto, key } */
  var _au = useState(function () { try { return localStorage.getItem("rcd-auto") !== "0"; } catch (e) { return true; } }), auto = _au[0], setAutoRaw = _au[1];
  var setAuto = function (v) { setAutoRaw(v); try { localStorage.setItem("rcd-auto", v ? "1" : "0"); } catch (e) { /* 막힘 — 이번만 */ } };
  var lastAuto = useRef(-1), autoWait = useRef(null), vidH = useRef(null);   /* 자동 재생으로 멈춘 타석(이어 가기 전까지) · 🎬 창 그래픽 손잡이 */
  /* 움직임 줄이기 설정이면 그래픽은 정지 화면 + '▶ 움직이는 장면 보기'만 보이고 끝 알림(onEnd)이 없다 → 자동 재생은 하지 않는다(그래픽 방 12-09) */
  var reduce = useMemo(function () { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }, []);
  useEffect(function () {
    if (!on) return;
    if (upto >= plays.length) { setOn(false); return; }
    var x = plays[upto], ms = x && x.bat ? 750 : 250;
    var t = setTimeout(function () { setUpto(function (u) { return Math.min(plays.length, u + 1); }); }, ms / speed);
    return function () { clearTimeout(t); };
  }, [on, upto, speed]);
  var resume = function () { if (autoWait.current === null) return; autoWait.current = null; setVid(function (v) { return v ? Object.assign({}, v, { auto: false }) : v; }); setOn(true); };
  /* 자동 재생 — 1배속으로 보는 중 새로 드러난 타석이 큰 장면이면 멈추고 🎬 창에서. 끝나면(또는 30초) 이어서 */
  useEffect(function () {
    if (!wide || !auto || reduce || !on || speed !== 1) return;
    var k = upto - 1;
    if (k > lastAuto.current && bigPlay(plays[k])) {
      lastAuto.current = k; autoWait.current = k; setOn(false); setVid({ n: k, auto: true, key: Date.now() });
      /* 안전망 30초 — 끝 알림이 안 와도 이어 간다. 다만 3D 를 눌러 멈춰 둔 동안(info().paused)은 10초씩 더 기다린다 */
      var t = setTimeout(function chk() {
        if (autoWait.current !== k) return;
        var inf = null; try { inf = vidH.current && vidH.current.info ? vidH.current.info() : null; } catch (e) { inf = null; }
        if (inf && inf.paused && !inf.ended) { t = setTimeout(chk, 10000); return; }
        resume();
      }, 30000);
      return function () { clearTimeout(t); };
    }
  }, [upto]);
  var done = upto >= plays.length;
  var meL = meName(p.meTeam), oppL = p.oppLabel || p.oppTeam || "상대";
  var r = gameR(res);
  var dec = res.dec || {};
  var hl = (res.highlights || []).slice().sort(function (a, b) { return Math.abs(b.wp1 - b.wp0) - Math.abs(a.wp1 - a.wp0); });
  var gres = useMemo(function () { return withTeams(res, p.teams); }, [res, p.teams]);   /* 그래픽용 — 시리즈 2 ~ 5차전에 선수 칸(+ 그 판 선발) */
  var valOf = useMemo(function () { return skValOf(gres.teams, p.tools); }, [gres, p.tools]);
  var dsk = (res.decisive_skills || []).slice().sort(function (a, b) {   /* 승리 확률 몫 × 스킬 값어치 차례(4번 · 12-09) */
    var wa = (a.gain || 0) * skillWorth(valOf ? valOf(a) : null), wb = (b.gain || 0) * skillWorth(valOf ? valOf(b) : null); return wb - wa; });
  var alw = useMemo(function () { return alwaysOf(res); }, [res]);
  var myFired = {}; (res.fired || []).forEach(function (f) { if (f.side === 0) { var k = f.who + "|" + f.skill; myFired[k] = (myFired[k] || 0) + 1; } });
  var openGfx = GFX_ON ? function (k) { if (k < 0) return; if (wide) { autoWait.current = null; setVid({ n: k, auto: false, key: Date.now() }); } else setGfxN(k); } : null;
  var bigs = []; for (var bk = 0; bk < Math.min(upto, plays.length); bk++) if (bigPlay(plays[bk])) bigs.push(bk);
  var vx = vid ? plays[vid.n] || {} : null;

  var head = (<div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
    <button type="button" className="rcd-btn g sm" onClick={p.onBack}>{"← " + (p.backLabel || "돌아가기")}</button>
    <b style={{ fontSize: 16 }}>{p.title}</b>
    {done ? <span className={"rcd-chip" + (r === "W" ? " ok" : r === "L" ? " bad" : "")}>{r === "W" ? "승" : r === "L" ? "패" : "무"}{res.innings > 9 ? " · " + res.innings + "회" : ""}</span>
      : <span className="rcd-chip hot">{"● 중계 중"}</span>}
    <span className="rcd-dim" style={{ fontSize: 11.5 }}>{"선발 " + nm((res.sp || [])[0]) + " vs " + nm((res.sp || [])[1])}</span>
    <div className="rcd-ctl" style={{ marginLeft: "auto" }}>
      {!done ? (<React.Fragment>
        <button type="button" className="rcd-btn g sm" onClick={function () { autoWait.current = null; setOn(!on); }}>{on ? "⏸ 멈춤" : "▶ 계속"}</button>
        {[1, 2, 4].map(function (s) { return <button key={s} type="button" className={"rcd-btn sm" + (speed === s ? "" : " g")} onClick={function () { setSpeed(s); }}>{s + "x"}</button>; })}
        <button type="button" className="rcd-btn g sm" onClick={function () { autoWait.current = null; setOn(false); setUpto(plays.length); }}>{"⏭ 끝까지"}</button>
      </React.Fragment>) : (<button type="button" className="rcd-btn g sm" onClick={function () { lastAuto.current = -1; setUpto(0); setOn(true); setTab("feed"); }}>{"▶ 처음부터 중계"}</button>)}
      {wide && !reduce ? <button type="button" className={"rcd-btn sm" + (auto ? "" : " g")} aria-pressed={auto} title="1배속으로 보는 중 홈런 · 큰 장면이 나오면 중계를 잠깐 멈추고 오른쪽 🎬 창에서 3D 로 보여 줘요"
        onClick={function () { setAuto(!auto); }}>{"🎬 자동 " + (auto ? "켬" : "끔")}</button> : null}
    </div>
  </div>);
  var decLine = done && (dec.W || dec.L) ? <div className="rcd-mut" style={{ fontSize: 12, marginTop: 6 }}>{"승 " + nm(dec.W) + " · 패 " + nm(dec.L) + (dec.S ? " · 세 " + nm(dec.S) : "") + ((dec.H || []).length ? " · 홀드 " + dec.H.map(nm).join(", ") : "")}</div> : null;
  var wp = (<div className="rcd-gvwp" title="내 덱 승리 확률(타석마다) · 세로줄 = 이닝 · ○ = 가장 크게 움직인 장면(마우스 올림)"><WpChart res={res} upto={upto} mob={p.mob} mini /></div>);
  var tabs = (<div className="rcd-tabs" style={{ marginTop: 0 }}>{[["feed", "문자 중계"], ["box", "박스스코어"], ["hl", "명장면 · 스킬"], ["sheet", "선수 · 스킬"]].map(function (t) {
    return <button key={t[0]} type="button" aria-pressed={tab === t[0]} onClick={function () { setTab(t[0]); }}>{t[1]}</button>; })}</div>);
  var body = tab === "feed" ? (<React.Fragment><div className="rcd-dim" style={{ fontSize: 11.5, marginBottom: 4 }}>{"🔥 = 그 타석에 켜진 상황 · 상대 스킬(노랑 내 쪽 · 주황 상대) — 이 경기에서 거의 매 타석 켜진 스킬은 '선수 · 스킬' 탭에"}</div>
      <PlayFeed res={res} upto={upto} follow={on} meTeam={p.meTeam} oppTeam={p.oppTeam} alw={alw} onGfx={openGfx} /></React.Fragment>)
    : tab === "box" ? (done ? <BoxScore res={res} meLabel={meL} oppLabel={oppL} meTeam={p.meTeam} oppTeam={p.oppTeam} /> : <div className="rcd-mut" style={{ fontSize: 13 }}>{"경기가 끝나면 보여 드려요 (⏭ 끝까지)"}</div>)
    : tab === "hl" ? (done ? (<div className="rcd-stack" style={{ gap: 8 }}>
      {dsk.length ? dsk.map(function (d, i) {
        return (<div key={i} className={"rcd-say" + (d.side === 1 ? " opp" : "")}>{"🔥 "}<b>{(d.side === 0 ? "이 스킬이 승부를 바꿨다" : "상대 스킬이 승부를 바꿨다") + " — " + skName(d.skill)}</b><br />
          {innText(d.i, d.h) + " · " + nm(d.who) + (d.why ? " (" + clean(d.why) + ")" : "") + " — 켜지지 않았다면 " + (EV_KO[d.ev_without] || d.ev_without) + ", 실제는 " + (EV_KO[d.ev] || d.ev) + " · 승리 확률 " + Math.round(Math.abs(d.gain) * 100) + "%p"}</div>);
      }) : <div className="rcd-note">{"이 경기는 스킬 하나로 결과가 뒤집힌 타석이 없어요"}</div>}
      <div style={{ fontWeight: 900, fontSize: 13, marginTop: 6 }}>{"승리 확률을 가장 크게 움직인 장면"}</div>
      {hl.map(function (h, i) {
        var dw = (h.wp1 || 0) - (h.wp0 || 0);
        return (<div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 54px", gap: 8, alignItems: "center", fontSize: 13 }}>
          <div>{hlTxt(h.text, h.h)}{openGfx ? <button type="button" className="rcd-gfxb" onClick={function () { openGfx(playIdx(plays, h)); }}>{"🎬 보기"}</button> : null}
            {(h.skills || []).filter(function (s) { return isCut(s) && !alw[s.side + "|" + s.who + "|" + s.skill]; }).map(function (s, k) { return <Sk key={k} s={s} who />; })}</div>
          <b className="rcd-num" style={{ textAlign: "right", color: dw >= 0 ? "var(--rc-good)" : "var(--rc-bad)" }}>{(dw >= 0 ? "▲" : "▼") + Math.round(Math.abs(dw) * 100)}</b></div>);
      })}
      {Object.keys(myFired).length ? (<div style={{ marginTop: 6 }}><div style={{ fontWeight: 900, fontSize: 13, marginBottom: 4 }}>{"내 스킬이 켜진 타석"}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>{Object.keys(myFired).sort(function (a, b) { return myFired[b] - myFired[a]; }).slice(0, 16).map(function (k) {
          var kk = k.split("|"); return <span key={k} className="rcd-chip">{skName(kk[1]) + " · " + nm(kk[0])}<b className="rcd-num" style={{ color: "var(--t1)" }}>{"×" + myFired[k]}</b></span>; })}</div></div>) : null}
    </div>) : <div className="rcd-mut" style={{ fontSize: 13 }}>{"경기가 끝나면 보여 드려요 (⏭ 끝까지)"}</div>)
    : <TeamSheet teams={gres.teams} meLabel={meL} oppLabel={oppL} meTeam={p.meTeam} oppTeam={p.oppTeam} />;
  var modal = gfxN !== null ? <GfxModal game={gres} n={gfxN} title={(p.title || "") + " · " + innText((plays[gfxN] || {}).i, (plays[gfxN] || {}).h) + " " + nm((plays[gfxN] || {}).bat)}
    meTeam={p.meTeam} oppTeam={p.oppTeam} mob={p.mob} photo={p.photo} onClose={function () { setGfxN(null); }} /> : null;

  if (wide) return (<div className="rcd-stack rcd-gvw">
    <div className="rcd-card">{head}
      <div className="rcd-gvs">
        <LineScore res={res} upto={upto} meLabel={meL} oppLabel={oppL} meTeam={p.meTeam} oppTeam={p.oppTeam} />
        <SitBoard res={res} upto={upto} done={done} meTeam={p.meTeam} oppTeam={p.oppTeam} />
        {wp}
      </div>{decLine}
    </div>
    <div className="rcd-gv">
      <div className="rcd-card rcd-gv-main">{tabs}{body}</div>
      <div className="rcd-gv-side">
        <div className="rcd-card rcd-gv-box">
          <div className="rcd-gv-cap"><b>{"📺 지금 타석"}</b><span className="rcd-dim">{done ? "경기 끝" : upto ? "중계를 따라가요" : "▶ 계속을 누르면 시작"}</span></div>
          <GfxStage res={gres} upto={upto} meTeam={p.meTeam} oppTeam={p.oppTeam} mob={false} photo={p.photo} />
        </div>
        <div className="rcd-card rcd-gv-box">
          <div className="rcd-gv-cap"><b>{"🎬 명장면"}</b>
            <span className="rcd-dim" style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{vx ? innText(vx.i, vx.h) + " · " + nm(vx.bat) + " " + playText(vx) : ""}</span>
            <span className="r">{vid && vid.auto ? <button type="button" className="rcd-btn sm" onClick={resume}>{"⏭ 이어서 중계"}</button>
              : vid ? <button type="button" className="rcd-btn g sm" aria-label="닫기" onClick={function () { setVid(null); }}>{"✕"}</button> : null}</span></div>
          {vid ? <GfxInline key={vid.key} hRef={vidH} game={gres} n={vid.n} meTeam={p.meTeam} oppTeam={p.oppTeam} mob={false} photo={p.photo}
              onEnd={function () { var k = vid.n; setTimeout(function () { if (autoWait.current === k) resume(); }, 900); }} />
            : <div className="rcd-gv-ph"><b>{"홈런 · 큰 장면(승리 확률 ±8%p)이 나오면 여기서 3D 로 보여 드려요"}</b>
              <span>{reduce ? "움직임 줄이기 설정이라 자동 재생은 하지 않아요 — 🎬 를 누르면 여기서 열려요" : auto ? "자동 재생 켬 — 1배속일 때 중계를 잠깐 멈추고 보여 준 뒤 이어 가요" : "자동 재생 끔 — 🎬 를 누르면 여기서 열려요"}</span></div>}
          {bigs.length ? (<div className="rcd-gv-hl" aria-label="지금까지 큰 장면">{bigs.slice().reverse().map(function (k) {
            var x = plays[k], dw = (x.wp1 || 0) - (x.wp0 || 0);
            return (<button key={k} type="button" aria-pressed={!!vid && vid.n === k} onClick={function () { autoWait.current = null; setVid({ n: k, auto: false, key: Date.now() }); }}>
              <span>{"🎬 " + innText(x.i, x.h) + " · " + nm(x.bat) + " " + playText(x)}</span>
              <b className="rcd-num" style={{ color: dw >= 0 ? "var(--rc-good)" : "var(--rc-bad)" }}>{(dw >= 0 ? "▲" : "▼") + Math.round(Math.abs(dw) * 100)}</b></button>);
          })}</div>) : null}
        </div>
      </div>
    </div>
    {modal}
  </div>);
  return (<div className="rcd-stack">
    <div className="rcd-card">
      <div style={{ marginBottom: 10 }}>{head}</div>
      <LineScore res={res} upto={upto} meLabel={p.mob ? (p.meTeam || "내 덱") : meL} oppLabel={p.mob ? (p.oppTeam || "상대") : oppL} meTeam={p.meTeam} oppTeam={p.oppTeam} />
      {decLine}
      <div className="rcd-gtop">
        <SitBoard res={res} upto={upto} done={done} meTeam={p.meTeam} oppTeam={p.oppTeam} />
        {wp}
      </div>
    </div>
    <div className="rcd-card">
      {GFX_ON ? <GfxStage res={gres} upto={upto} meTeam={p.meTeam} oppTeam={p.oppTeam} mob={p.mob} photo={p.photo} /> : null}
      {tabs}{body}
    </div>
    {modal}
  </div>);
}

/* ── 기록 › 최근 경기 (12-09 사용자: "기록에서 지난 경기들 기록과 함께 경기당 명장면 하나씩 정도는 볼 수 있게") ──
   도장 시리즈(최근 30번) · 연습 1경기(최근 10번)를 시각 차례로. 경기마다 승리 확률을 가장 크게 움직인 장면 한 줄,
   🎬 는 최근 도전 5번 · 연습 5경기만(그 전 기록은 글만 — 서버 기록 크기). 12-09 배포 전 기록에는 장면이 없다 */
function RecentGames(p) {
  var st = p.st, _o = useState(false), open = _o[0], setOpen = _o[1];
  var all = [];
  (st.series || []).forEach(function (x) { if (x && x.at) all.push({ k: "d", at: x.at, x: x }); });
  (st.ones || []).forEach(function (x) { if (x && x.at) all.push({ k: "o", at: x.at, x: x }); });
  all.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  var list = open ? all : all.slice(0, 4);
  var row = function (g, key, n, ros, title) {
    var r = g.r, d = g.hl ? g.hl.d : null, can = p.onPlay && g.vid && ros;
    return (<div key={key} className="rcd-rgl">
      <span className="n">{n ? n + "차전" : "1경기"}</span>
      <span className={"rcd-chip" + (r === "W" ? " ok" : r === "L" ? " bad" : "")}>{r === "W" ? "승" : r === "L" ? "패" : "무"}</span>
      <b className="sc rcd-num">{(g.sc || [0, 0])[0] + " : " + (g.sc || [0, 0])[1]}{g.inn > 9 ? <small>{" " + g.inn + "회"}</small> : null}</b>
      <span className="t">{g.hl ? hlTxt(g.hl.t, g.hl.h) : <span className="rcd-dim">{"— 장면 기록 없음"}</span>}
        {can ? <button type="button" className="rcd-gfxb" onClick={function () { var vg = vidGame(g.vid, ros, g.seed, g.sc); if (vg) p.onPlay(vg, title + (g.hl ? " · " + hlTxt(g.hl.t, g.hl.h) : ""), ros); }}>{"🎬 보기"}</button> : null}</span>
      <b className="d rcd-num" style={{ color: d === null ? "var(--td)" : d >= 0 ? "var(--rc-good)" : "var(--rc-bad)" }}>{d === null ? "" : (d >= 0 ? "▲" : "▼") + Math.round(Math.abs(d) * 100)}</b>
    </div>);
  };
  return (<div className="rcd-card"><h3>{"🎬 최근 경기"}<small>{"경기마다 승리 확률을 가장 크게 움직인 장면 · 🎬 는 최근 도전 " + RC.keepVid + "번 · 연습 " + RC.keepVid + "경기"}</small></h3>
    {all.length ? (<div className="rcd-stack" style={{ gap: 10 }}>{list.map(function (e) {
      var x = e.x;
      if (e.k === "d") return (<div key={x.id} className="rcd-rg">
        <div className="hd"><span className="rcd-dim rcd-num">{when(x.at)}</span><b>{dojoName(x.dojo)}</b>
          <span><TeamBar team={x.team} h={12} w={4} />{x.team}</span>
          <span className={"rcd-chip" + (x.won ? " ok" : " bad")}>{(x.won ? "격파 " : "실패 ") + x.w + "승 " + x.l + "패"}</span>
          {x.mvp ? <span className="rcd-mut" style={{ fontSize: 12 }}>{"MVP " + nm(x.mvp)}</span> : null}</div>
        {(x.games || []).map(function (g, k) { return row(g, k, k + 1, x.ros, dojoName(x.dojo) + " " + (k + 1) + "차전"); })}
      </div>);
      return (<div key={x.id} className="rcd-rg">
        <div className="hd"><span className="rcd-dim rcd-num">{when(x.at)}</span><b>{"🎯 연습경기"}</b>
          <span><TeamBar team={x.team} h={12} w={4} />{x.label || x.team}</span></div>
        {row(x, 0, 0, x.ros, "연습경기")}
      </div>);
    })}</div>) : <div className="rcd-mut" style={{ fontSize: 13 }}>{"도장 도전이나 연습경기를 하면 여기에 쌓여요"}</div>}
    {all.length > 4 ? <button type="button" className="rcd-btn g sm" style={{ marginTop: 10 }} onClick={function () { setOpen(!open); }}>{open ? "접기" : "지난 경기 더 보기 (" + all.length + ")"}</button> : null}
  </div>);
}

/* ── 도장 길 · 다음 도장 ─────────────────────────────────── */
function DojoPath(p) {
  var st = p.st, list = p.list, done = clearedCount(st);
  return (<div className="rcd-path" aria-label="도장 길 — 1000등에서 1위까지">
    <div className="ln" aria-hidden="true" style={{ "--fill": (Math.min(done, 5) / 5 * 100) + "%" }}><i /></div>
    {list.dojos.map(function (d, i) {
      var s = dojoStatus(st, d.key), o = p.odds && p.odds[d.deck], dj = st.dojo[d.key] || {}, left = triesLeft(st, d.key);
      var wr = o ? o.wr : null, prev = i ? dojoShort(list.dojos[i - 1].key) : "";
      var lb = s === "ok" ? "격파" + (dj.clearScore ? " · " + dj.clearScore[0] + "승 " + dj.clearScore[1] + "패" : "")
        : s === "now" ? (left > 0 ? "도전 가능 · 오늘 " + left + "/" + RC.triesPerDay : "오늘 도전 끝 · 0시에 다시") : "🔒 " + prev + " 격파 뒤";
      return (<button key={d.key} type="button" className={"rcd-st " + s} disabled={s === "lock"} onClick={function () { if (s !== "lock") p.onPick(d); }}
        aria-label={dojoName(d.key) + " · " + d.team + " — " + (s === "ok" ? "격파" : s === "now" ? "도전 가능" : "잠김") + (o ? " · 이길 확률 " + pct(wr) : "")}>
        <span className="bd">{d.key === "1" ? <span className="crown" aria-hidden="true">{"👑"}</span> : null}{d.key}<small>{d.key === "1" ? "위" : "등"}</small>
          {s === "ok" ? <span className="rcd-stamp" aria-hidden="true">{"격파"}</span> : null}</span>
        <span className="info">
          <span className="tm"><TeamBar team={d.team} h={12} w={5} />{d.team}</span>
          <span className="tt">{"TOTAL " + num(d.tot)}</span>
          <span className="pc" style={{ color: s === "lock" ? "var(--td)" : wrColor(wr) }} title="한 판 이길 확률">{p.oddsBusy && !o ? <span className="rcd-spin" /> : pct(wr)}</span>
          <span className="lb">{lb}</span>
        </span>
      </button>);
    })}
  </div>);
}
/* 다음 도장 — 허브 맨 위. 누구와 · 얼마나 이길지 · 큰 도전 단추가 한눈에 */
function NextDojo(p) {
  var d = p.d, o = p.o, left = p.left, cp = o ? clearProb(o.w / o.n) : null;
  var lbl = p.engOk === false ? "⚙️ 엔진 준비 중" : !p.ready ? "준비하는 중…" : left > 0 ? "⚔️ 도전하기" : "오늘 도전 끝";
  var why = o ? o.n + "번 붙여 본 승률" : p.tooBig ? "덱 숫자를 확인해 주세요" : !p.deckOk ? "라인업을 채우면 보여요" : p.engOk === false ? "엔진이 연결되면 보여요" : "계산하는 중…";
  return (<div className="rcd-next">
    <div className="wm" aria-hidden="true">{d.key === "1" ? "1위" : d.key}</div>
    <div className="who"><i style={{ background: tc(d.team) }} />
      <div style={{ minWidth: 0 }}>
        <div className="rcd-eyebrow">{"다음 도장 · " + (p.idx + 1) + " / 6 관문"}</div>
        <div className="nm">{(d.key === "1" ? "👑 " : "🏯 ") + dojoName(d.key)}</div>
        <div className="sub">{"도장 주인 "}<b>{d.team}</b>{" · TOTAL " + num(d.tot)}</div>
        {d.feat ? <div className="sub">{"🗣 " + d.feat}</div> : null}
      </div></div>
    <div className="rcd-odds">
      <div><small>{"한 판 이길 확률"}</small><b style={{ color: wrColor(o && o.wr) }}>{o ? pct(o.wr) : p.oddsBusy && p.deckOk && p.engOk ? <span className="rcd-spin" /> : "—"}</b><span>{why}</span></div>
      <div><small>{"5판 3승 성공"}</small><b>{pctC(cp)}</b><span>{o ? "기대 " + (o.w / o.n * RC.games).toFixed(1) + "승 / 5판" : "5판 중 3승 이상"}</span></div>
      <div><small>{"오늘 안에 깰 확률"}</small><b>{cp === null ? "—" : pctC(clearToday(cp, left))}</b><span>{"남은 도전 " + left + "번"}</span></div>
    </div>
    <div className="rcd-cta">
      {p.deckOk ? <button type="button" className="rcd-btn xl" disabled={!p.ready || p.busy || left <= 0} onClick={p.onStart}>{lbl}</button>
        : <button type="button" className="rcd-btn xl" disabled={!p.onGoLineup} onClick={p.onGoLineup}>{p.tooBig ? "📋 덱 숫자 확인하러 가기" : "📋 라인업 채우러 가기"}</button>}
      <button type="button" className="rcd-btn g" onClick={p.onPre}>{"상대 전력 보기 ›"}</button>
      <span className="rcd-dim">{left > 0 ? "도전 1번 = 5경기 · 오늘 " + left + "번 남음" : "오늘 도전을 다 썼어요 · 한국 시각 0시에 다시"}</span>
    </div>
    {o ? <div className="say"><b>{oddsWord(o.wr)}</b><span>{"평균 " + (o.rf || 0).toFixed(1) + " : " + (o.ra || 0).toFixed(1) + " · 선발 5명이 한 판씩 · 무승부는 승이 아니에요"}</span></div> : null}
  </div>);
}
/* 6곳을 다 깼을 때 */
function Conquered(p) {
  var one = p.st.dojo["1"] || {};
  return (<div className="rcd-next">
    <div className="wm" aria-hidden="true">{p.season}</div>
    <div className="who"><i style={{ background: "var(--acc)" }} />
      <div style={{ minWidth: 0 }}><div className="rcd-eyebrow">{"시즌 " + p.season + " · 완전 정복"}</div>
        <div className="nm">{"👑 도장 6곳을 모두 깼어요!"}</div>
        <div className="sub">{"새 시즌(in100)이 오면 도장 주인이 바뀌어요 — 그때 다시 1000등부터"}</div></div></div>
    <div className="rcd-odds">
      <div><small>{"격파"}</small><b>{"6 / 6"}</b><span>{"1위 도장까지"}</span></div>
      <div><small>{"도장 도전"}</small><b>{p.tries + "번"}</b><span>{"이번 시즌 합계"}</span></div>
      <div><small>{"1위 격파"}</small><b style={{ fontSize: 22 }}>{one.cleared ? when(one.cleared) : "—"}</b><span>{one.clearTry ? one.clearTry + "번째 도전" : "기록 없음"}</span></div>
    </div>
    <div className="rcd-cta"><button type="button" className="rcd-btn xl" onClick={p.onPractice}>{"🎯 연습경기"}</button>
      <button type="button" className="rcd-btn g" onClick={p.onRecords}>{"기록 보기 ›"}</button></div>
  </div>);
}
/* 처음 온 사람에게 — 세 줄 안내(한 번 닫으면 이 기기에선 다시 안 나옴) */
function DojoIntro(p) {
  return (<div className="rcd-intro" role="note">
    <b>{"⚔️ 이렇게 해요"}</b>
    <ol>
      <li><i>{"1"}</i><span><b>{"1000등 도장부터 차례로"}</b>{"깨면 다음 도장이 열려요 — 마지막은 1위"}</span></li>
      <li><i>{"2"}</i><span><b>{"5판 3승이면 격파"}</b>{"선발 5명이 한 판씩 · 도장마다 하루 " + RC.triesPerDay + "번"}</span></li>
      <li><i>{"3"}</i><span><b>{"공개 전에 승부 예측"}</b>{"문자 중계 · 기록 · 업적 " + ACH.length + "개가 쌓여요"}</span></li>
    </ol>
    <button type="button" className="rcd-btn g sm" onClick={p.onClose}>{"알겠어요"}</button>
  </div>);
}
/* 선발 · 타순 맞대결 — 1 ~ 5차전 선발과 1 ~ 9번 타순을 나란히 */
function MatchTables(p) {
  var me = p.deck, d = p.dojo, ob = d.bats || [], os = d.sp || [];
  var hand = function (h) { return h ? <span className="h">{h}</span> : null; };
  return (<div className="rcd-grid rcd-g2">
    <div className="rcd-card"><h3>{"선발 맞대결"}<small>{"1 ~ 5차전 — 양쪽 k 번째 선발이 한 판씩"}</small></h3>
      <table className="rcd-mu"><tbody>
        {[0, 1, 2, 3, 4].map(function (i) { var a = me.sp[i], b = os[i];
          return (<tr key={i}><td className="n">{(i + 1) + "차전"}</td><td><b>{a ? nm(a.name) : "—"}</b>{hand(a && a.hand)}</td><td className="v">{"vs"}</td>
            <td className="r">{b ? <React.Fragment>{hand(b[1])}<b>{nm(b[0])}</b></React.Fragment> : "—"}</td></tr>); })}
        <tr><td className="n">{"마무리"}</td><td><b>{me.cp ? nm(me.cp.name) : "—"}</b>{hand(me.cp && me.cp.hand)}</td><td className="v">{"vs"}</td>
          <td className="r">{d.cp ? <React.Fragment>{hand(d.cp[1])}<b>{nm(d.cp[0])}</b></React.Fragment> : "—"}</td></tr>
      </tbody></table></div>
    <div className="rcd-card"><h3>{"타순 맞대결"}<small>{"1 ~ 9번 · 수비 자리 · 타석"}</small></h3>
      <table className="rcd-mu"><tbody>{me.batters.map(function (a, i) { var b = ob[i];
        return (<tr key={i}><td className="n">{(i + 1) + "번"}</td><td><b>{nm(a.name)}</b><span className="h">{(POS_SHORT[a.pos] || a.pos) + (a.hand ? " · " + a.hand : "")}</span></td><td className="v">{"vs"}</td>
          <td className="r">{b ? <React.Fragment><span className="h">{(POS_SHORT[b[1]] || b[1]) + (b[2] ? " · " + b[2] : "")}</span><b>{nm(b[0])}</b></React.Fragment> : "—"}</td></tr>); })}</tbody></table></div>
  </div>);
}

function SortTable(p) {
  var _s = useState(p.sort || null), sk = _s[0], setSk = _s[1];
  var rows = p.rows.slice();
  if (sk) { var c = p.cols.filter(function (x) { return x[0] === sk; })[0]; if (c) rows.sort(function (a, b) { var va = c[2](a), vb = c[2](b); va = va === null || va === undefined ? -1e9 : va; vb = vb === null || vb === undefined ? -1e9 : vb; return c[4] ? va - vb : vb - va; }); }
  return (<div className="rcd-scroll"><table className="rcd-t rcd-sticky"><thead><tr>{p.cols.map(function (c, i) {
    return <th key={c[0]} className={(i ? "" : "l ") + (c[2] ? "sort" : "") + (sk === c[0] ? " on" : "")} title={c[5] || ""} onClick={c[2] ? function () { setSk(c[0]); } : undefined}>{c[1] + (sk === c[0] ? " ▼" : "")}</th>; })}</tr></thead>
    <tbody>{rows.map(function (r, i) { return (<tr key={i}>{p.cols.map(function (c, j) { return <td key={c[0]} className={j ? "" : "l"}>{c[3](r)}</td>; })}</tr>); })}</tbody></table></div>);
}
var wpaTxt = function (v) { return typeof v === "number" ? (v >= 0 ? "+" : "") + v.toFixed(2) : "—"; };

/* ═══ 본 화면 ═══════════════════════════════════════════
   게스트는 못 하는 기능(12-06 사용자) — 들어오면 로그인 안내 한 장만 */
export default function RankerDojoPage(p) {
  if (p.guest || !p.userId) return <DojoGate />;
  return <DojoMain {...p} />;
}
function DojoGate() {
  return (<div className="rcd"><style>{CSS}</style>
    <div className="rcd-card" style={{ maxWidth: 560, margin: "28px auto", textAlign: "center", padding: "30px 22px" }}>
      <div style={{ fontSize: 36 }}>{"⚔️"}</div>
      <b style={{ fontSize: 20 }}>{"랭커 도장깨기"}</b>
      <div className="rcd-mut" style={{ fontSize: 13.5, lineHeight: 1.75, marginTop: 8 }}>{"내 라인업으로 1000등부터 1위까지, 랭커 덱의 도장을 하나씩 깨는 미니게임이에요."}<br />{"구글 계정으로 로그인하면 도전할 수 있어요."}</div>
    </div>
  </div>);
}

function DojoMain(p) {
  var mob = !!p.mobile, snap = p.snap, uid = p.userId;
  var _l = useState(null), list = _l[0], setList = _l[1];
  /* 시즌 = 도장 목록(public/rc/dojo.json · 엔진 서버 덱)의 시즌 — 사이트 in100 최신 시즌(IN100_SEASON)이 먼저 바뀌어도
     도장 자료를 바꾸기 전까지는 기록 · 진행이 그 시즌 그대로(12-08: 사이트 244 · 도장 243). 목록을 받기 전에는 0 */
  var season = (list && list.season) || 0;
  var _le = useState(null), listErr = _le[0], setListErr = _le[1];
  var _st = useState(null), st = _st[0], setSt = _st[1];
  var _sw = useState(null), store = _sw[0], setStore = _sw[1];   /* { where, why, pending } */
  var _en = useState(null), eng = _en[0], setEng = _en[1];       /* { ok, ver, err } */
  var _v = useState({ k: "hub" }), view = _v[0], setView = _v[1];
  var _od = useState(null), odds = _od[0], setOdds = _od[1];
  var _ob = useState(false), oddsBusy = _ob[0], setOddsBusy = _ob[1];
  var _oe = useState(null), oddsErr = _oe[0], setOddsErr = _oe[1];
  var _bz = useState(null), busy = _bz[0], setBusy = _bz[1];
  var _er = useState(null), err = _er[0], setErr = _er[1];
  var _se = useState(null), series = _se[0], setSeries = _se[1];
  var _pr = useState(null), prac = _pr[0], setPrac = _pr[1];     /* 연습 상대 덱 id */
  var _mn = useState(null), many = _mn[0], setMany = _mn[1];
  var _to = useState([]), toast = _to[0], setToast = _to[1];
  var _sh = useState(false), sharing = _sh[0], setSharing = _sh[1];
  var _gf = useState(null), gfx = _gf[0], setGfx = _gf[1];         /* 그래픽 하이라이트 창 { game, n, title } — 그래픽 모듈이 있을 때만 */
  var _it = useState(function () { try { return localStorage.getItem("rcd-intro") !== "1"; } catch (e) { return true; } }), intro = _it[0], setIntro = _it[1];
  var closeIntro = function () { setIntro(false); try { localStorage.setItem("rcd-intro", "1"); } catch (e) { /* 막힘 — 이번만 닫힘 */ } };
  var top = useRef(null), root = useRef(null);
  var _wz = useState(mob ? "xs" : "lg"), wz = _wz[0], setWz = _wz[1];   /* 배치 폭 — ResizeObserver */
  var stRef = useRef(null); stRef.current = st;              /* 저장은 늘 가장 새 기록 위에 */
  var chain = useRef(Promise.resolve());                      /* 저장은 한 줄로 — 겹쳐 쓰지 않게 */
  var oddsFor = useRef("");                                   /* 지금 덱의 승률 열쇠 — 늦게 온 옛 덱 결과는 버린다 */
  var deck0 = snap && snap.ok ? snap.deck : null, tooBig = !!(deck0 && deck0.tot > RC.totMax);   /* 게임에서 나올 수 없는 숫자 — 엔진에 안 보냄 */
  var deck = tooBig ? null : deck0;
  var snapKey = useMemo(function () { return deck ? snapHash(deck) : ""; }, [deck]);
  /* 이용 자격(12-07 사용자) — 게임 계정 인증을 받은 사람만 · 덱 TOTAL 은 인증 등수로 정한 상한까지(넘으면 등수 갱신). 관리자는 늘 통과.
     내 인증 상태를 못 읽으면(표 · 인터넷) 서버 답으로 판단한다 — 서버가 'auth' 로 막으면 srvWhy */
  var _ac = useState(null), acct = _ac[0], setAcct = _ac[1];
  var _sw2 = useState(""), srvWhy = _sw2[0], setSrvWhy = _sw2[1];
  var acctSeq = useRef(0);
  var loadAcct = function () {
    var my = ++acctSeq.current;
    rcMyAccount().then(function (a) { if (my === acctSeq.current) { setAcct(a); setSrvWhy(""); } })
      .catch(function () { if (my === acctSeq.current) setAcct({ login: true, unknown: true }); });
  };
  useEffect(function () { loadAcct(); }, [uid, p.verifySeq]);
  var gate = p.isAdmin ? { st: "ok", cap: Infinity } : srvWhy ? { st: srvWhy === "reverify" ? "reverify" : srvWhy === "login" ? "login" : "verify", cap: null, pending: !!(acct && acct.pending) }
    : !acct ? { st: "loading" } : acct.unknown ? { st: "ok", cap: null }
    : rcGate({ login: acct.login, verified: acct.verified, pending: acct.pending, rank: acct.rank, tot: deck0 ? deck0.tot : undefined, rows: p.rankTiers });
  var allowed = gate.st === "ok";
  /* 엔진이 'auth' 로 막으면 그 까닭으로 문을 닫고 내 상태를 다시 읽는다 */
  var authStop = function (e) { if (e && e.code === "auth") { setSrvWhy(e.why || "verify"); loadAcct(); return true; } return false; };
  var ready = !!(deck && eng && eng.ok && list && st && allowed);

  /* 처음 — 목록 · 기록 · 엔진 */
  useEffect(function () {
    var alive = true;
    loadDojoList().then(function (j) { if (alive) setList(j); }).catch(function (e) { if (alive) setListErr(String(e.message || e)); });
    rcPing().then(function (j) { if (alive) setEng({ ok: true, ver: j.engine || "", dev: !!j.dev }); }).catch(function (e) { if (alive) setEng({ ok: false, err: e }); });
    return function () { alive = false; };
  }, []);
  useEffect(function () {
    var alive = true; setSt(null);
    if (!season) return function () { alive = false; };
    rcLoad(uid, season).then(function (r) { if (!alive) return; setSt(r.state); setStore({ where: r.where, why: r.why, pending: r.pending || 0 }); })
      .catch(function () { if (alive) { setSt(rcEmpty(season)); setStore({ where: "local", why: "offline" }); } });
    return function () { alive = false; };
  }, [uid, season]);
  /* 도장 승률 — 덱 스냅숏 · 시즌 · 엔진 판이 같으면 이 기기에 둔 값 */
  var oddsKey = list && eng && eng.ok && snapKey && allowed ? [list.season, snapKey, RC.oddsN, eng.ver].join(":") : "";
  /* 도장 하나씩 차례로 센다(1000등부터) — 타일이 하나씩 채워지고, 센 것은 바로 이 기기에 둔다 */
  var runOdds = function (force) {
    var key = oddsKey;
    if (!key) return;
    oddsFor.current = key;
    var ids = list.dojos.map(function (d) { return d.deck; });
    var acc = force ? {} : Object.assign({}, oddsGet(uid, key) || {});
    var todo = ids.filter(function (id) { return !acc[id]; });
    setOdds(Object.keys(acc).length ? Object.assign({}, acc) : null); setOddsErr(null);
    if (!todo.length) { setOddsBusy(false); return; }
    setOddsBusy(true);
    var step = function (i) {
      if (oddsFor.current !== key) return;
      if (i >= todo.length) { setOddsBusy(false); return; }
      rcOdds(deck, [todo[i]], RC.oddsN).then(function (j) {
        (j.list || []).forEach(function (x) { acc[x.opp] = x; });
        oddsSet(uid, key, acc);
        if (oddsFor.current === key) { setOdds(Object.assign({}, acc)); step(i + 1); }
      }).catch(function (e) { if (oddsFor.current === key) { authStop(e); setOddsErr(e); setOddsBusy(false); } });
    };
    step(0);
  };
  useEffect(function () { setOdds(null); setOddsErr(null); if (oddsKey) runOdds(false); else oddsFor.current = ""; }, [oddsKey]);
  useEffect(function () {
    var el = root.current; if (!el || typeof ResizeObserver === "undefined") return;
    /* 바깥 폭(여백 포함)으로 잰다 — 안쪽 폭으로 재면 폰 배치의 좁은 여백 때문에 768 근처에서 폰 ↔ 태블릿 배치가 끝없이 바뀐다 */
    var ro = new ResizeObserver(function () { var w = el.getBoundingClientRect().width; setWz(w < 740 ? "xs" : w < 880 ? "sm" : w < 1080 ? "md" : "lg"); });
    ro.observe(el); return function () { ro.disconnect(); };
  }, []);
  useEffect(function () { if (!toast.length) return; var t = setTimeout(function () { setToast([]); }, 5200); return function () { clearTimeout(t); }; }, [toast]);
  var go = function (v) { setView(v); setErr(null); try { if (top.current) top.current.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) { /* 무시 */ } };

  /* quiet — 업적 알림을 바로 띄우지 않음(도장 도전은 다섯 판을 다 공개한 뒤에 — 결과를 미리 알려 주지 않게) */
  var commit = function (run, quiet) {
    var job = chain.current.then(function () { return rcCommit(uid, season, run, stRef.current); });
    chain.current = job.catch(function () { /* 다음 저장은 이어서 */ });
    return job.then(function (c) {
      stRef.current = c.state; setSt(c.state);
      if (!c.saved || c.where !== (store && store.where)) setStore(function (s) { return Object.assign({}, s || {}, { where: c.where, why: c.why || (s && s.why) || "", lastFail: !c.saved }); });
      if (!quiet && c.fresh && c.fresh.length) setToast(c.fresh);
      return c;
    });
  };
  /* 승부 예측 — 다섯 판을 다 보면 맞혔는지 기록(시리즈 기록 뒤에 — 저장은 한 줄로) */
  useEffect(function () {
    var S = series;
    if (!S || S.pred === null || S.pred === undefined || S.predSent || S.reveal < S.sums.length) return;
    setSeries(Object.assign({}, S, { predSent: true }));
    commit({ id: "p-" + S.run.id, at: new Date().toISOString(), kind: "pred", season: season, series: S.run.id, pred: S.pred, actual: seriesState(S.sums).w });
  }, [series && series.reveal, series && series.pred]);
  /* 도장 도전 업적 알림 — 다섯 판을 다 공개한 뒤 */
  useEffect(function () {
    var S = series;
    if (!S || S.toastShown || !S.fresh || !S.fresh.length || S.reveal < S.sums.length) return;
    setSeries(Object.assign({}, S, { toastShown: true })); setToast(S.fresh);
  }, [series && series.reveal, series && series.fresh]);

  /* 도장 도전 — 결과를 받자마자 기록(하루 3번 차감)부터 하고, 승부 예측 → 한 판씩 공개 */
  /* 서버는 '같은 씨앗 + 같은 덱'이면 도전 횟수를 다시 세지 않는다(약속 v1.2) — 인터넷 · 시간 초과 · 붐빔으로 답을 못 받았으면
     다음에 누를 때 같은 씨앗으로 다시 보낸다(덱을 바꿨으면 서버가 새 도전으로 셈) */
  var retrySeed = useRef({});
  var startSeries = function (d) {
    if (!ready || busy || triesLeft(st, d.key) <= 0 || dojoStatus(st, d.key) === "lock") return;
    setBusy({ kind: "series", key: d.key }); setErr(null);
    var seed = retrySeed.current[d.key] || newSeed();
    retrySeed.current[d.key] = seed;
    rcSeries(deck, d.deck, seed, RC.games, RC.need).then(function (j) {
      delete retrySeed.current[d.key];
      var games = j.games || [];
      if (!games.length) throw new Error("경기 결과가 비었어요");
      var sums = games.map(function (g, i) { return gameSummary(g, i + 1); });
      var run = { id: "d-" + (j.seed || seed), at: new Date().toISOString(), kind: "dojo", season: season, dojo: d.key, opp: d.deck, oppTeam: d.team, oppLabel: dojoName(d.key) + " · " + d.team, snap: snapKey, games: sums,
        ros: rosterOf(seriesTeams(games), sums.map(function (x) { return x.vid; })) };   /* 기록 › 최근 경기 🎬(12-09) */
      var o = odds && odds[d.deck];
      setSeries({ d: d, games: games, sums: sums, reveal: 0, pred: null, run: run, fresh: null, miss: j.miss || [], exp: o ? o.w / o.n * RC.games : null });
      go({ k: "series" });
      return commit(run, true).then(function (c) { setSeries(function (s) { return s && s.run.id === run.id ? Object.assign({}, s, { fresh: c.fresh || [] }) : s; }); });
    }).catch(function (e) {
      if (!(e && (e.code === "net" || e.code === "timeout" || e.code === "busy"))) delete retrySeed.current[d.key];
      /* 도장 하루 3번은 서버가 기준(다른 기기 · 답을 못 받은 도전) — 서버가 다 썼다고 하면 이 기기 기록도 오늘 3번으로 맞춘다 */
      if (e && e.code === "limit" && e.why === "dojo") {
        var s2 = JSON.parse(JSON.stringify(stRef.current)); s2.dojo = s2.dojo || {};
        s2.dojo[d.key] = Object.assign({}, s2.dojo[d.key] || {}, { tries: { day: rcDay(), n: RC.triesPerDay } });
        stRef.current = s2; setSt(s2);
      }
      if (!authStop(e)) setErr(e);
    }).then(function () { setBusy(null); });
  };
  /* 연습 1경기 — 하루 횟수와 무관, 기록에는 들어간다 */
  var practiceOne = function (oppId) {
    if (!ready || busy) return;
    var o = oppOf(oppId); if (!o) return;
    setBusy({ kind: "one" }); setErr(null);
    var seed = newSeed(), k = Math.floor(Math.random() * 5);
    rcOne(deck, oppId, seed, [k, k]).then(function (j) {
      var g = j.game; if (!g) throw new Error("경기 결과가 비었어요");
      var sum1 = gameSummary(g, 1);
      var run = { id: "o-" + (j.seed || seed), at: new Date().toISOString(), kind: "one", season: season, opp: oppId, oppTeam: o.team, oppLabel: o.label, snap: snapKey, games: [sum1], ros: rosterOf(g.teams, [sum1.vid]) };
      go({ k: "game", res: g, play: true, title: "연습경기 · " + o.label, oppTeam: o.team, oppLabel: o.short, back: { k: "practice" }, backLabel: "연습경기" });
      return commit(run);
    }).catch(function (e) { if (!authStop(e)) setErr(e); }).then(function () { setBusy(null); });
  };
  var practiceMany = function (oppId) {
    if (!ready || busy) return;
    var o = oppOf(oppId); if (!o) return;
    setBusy({ kind: "many" }); setErr(null);
    var seed = newSeed();
    rcMany(deck, oppId, RC.manyN, seed).then(function (j) {
      setMany({ o: o, r: j });
      go({ k: "many" });
      return commit({ id: "m-" + seed, at: new Date().toISOString(), kind: "many", season: season, opp: oppId, oppTeam: o.team, snap: snapKey, games: [] });
    }).catch(function (e) { if (!authStop(e)) setErr(e); }).then(function () { setBusy(null); });
  };
  var oppOf = function (id) {
    if (!list) return null;
    var dj = list.dojos.filter(function (d) { return d.deck === id; })[0];
    if (dj) return { id: id, team: dj.team, tot: dj.tot, label: dojoName(dj.key) + " · " + dj.team, short: dj.team + " · " + dojoShort(dj.key) };
    var x = (list.practice || []).filter(function (d) { return d.deck === id; })[0];
    return x ? { id: id, team: x.team, tot: x.tot, label: "시즌 " + list.season + " " + x.rank + "위 " + x.team, short: x.team + " " + x.rank + "위" } : null;
  };
  /* 엔진으로 본 내 덱 실력 — 도장 6곳이 다 세졌을 때 */
  var myRank = useMemo(function () {
    if (!list || !odds) return null;
    var a = list.dojos.map(function (d) { var o = odds[d.deck]; return o ? { rank: DOJO_RANK[d.key], wr: o.wr } : null; });
    return a.every(Boolean) ? engineRank(a) : null;
  }, [list, odds]);

  /* ── 머리 ── */
  var NAV = [["hub", "도장깨기"], ["practice", "연습경기"], ["records", "기록"], ["ach", "업적"]];
  var navK = view.k === "pre" || view.k === "series" ? "hub" : view.k === "many" ? "practice" : view.k === "game" ? (view.back && view.back.k === "practice" ? "practice" : "hub") : view.k;
  var head = (<div className="rcd-hd" ref={top}>
    <div className="rcd-ttl">{"⚔️ 랭커 도장깨기"}<small>{mob ? "" : "내 덱으로 랭커의 도장을 하나씩 깬다"}</small></div>
    <div className="rcd-nav" role="group" aria-label="도장깨기 메뉴">{NAV.map(function (t) { return <button key={t[0]} type="button" aria-pressed={navK === t[0]} onClick={function () { go({ k: t[0] }); }}>{t[1]}</button>; })}</div>
  </div>);

  /* ── 알림 줄(엔진 · 덱 · 저장) ── */
  var notes = [];
  if (p.preview) notes.push(<div key="pv" className="rcd-note">{"🔒 관리자 미리 보기 — 엔진 주소(VITE_RC_ENGINE_URL)를 넣고 배포하면 모두에게 열려요. 지금은 관리자에게만 보여요"}</div>);
  if (eng && !eng.ok) notes.push(<div key="eng" className="rcd-note warn">{"⚙️ " + ((eng.err && eng.err.message) || "경기 엔진에 닿지 못했어요")}<button type="button" className="rcd-btn g sm" onClick={function () { setEng(null); rcPing().then(function (j) { setEng({ ok: true, ver: j.engine || "", dev: !!j.dev }); }).catch(function (e) { setEng({ ok: false, err: e }); }); }}>{"다시 확인"}</button></div>);
  if (tooBig) notes.push(<div key="big" className="rcd-note warn">{"⚠️ 덱 숫자가 게임에서 나올 수 있는 범위를 크게 넘어요(TOTAL " + num(deck0.tot) + ") — 라인업의 훈련 · 특훈 · 직접 등록 카드 숫자를 확인해 주세요"}{p.onGoLineup ? <button type="button" className="rcd-btn g sm" onClick={p.onGoLineup}>{"라인업으로"}</button> : null}</div>);
  if (snap && !snap.ok) notes.push(<div key="deck" className="rcd-note warn">{snap.err ? "⚠️ 덱을 읽다 문제가 생겼어요 — 라인업을 다시 열어 주세요" : "📋 라인업을 다 채워야 도전할 수 있어요 — 빈 자리 " + (snap.missing || []).join(" · ")}{p.onGoLineup ? <button type="button" className="rcd-btn g sm" onClick={p.onGoLineup}>{"라인업으로"}</button> : null}</div>);
  if (store && store.where === "local" && store.why !== "guest") notes.push(<div key="store" className="rcd-note">{store.why === "notable" ? "💾 지금은 이 기기에만 저장돼요 (서버 저장 준비 중)" : "💾 서버에 닿지 못해 이 기기에 저장했어요 — 다음에 열 때 다시 올려요"}</div>);
  if (err) notes.push(<div key="err" className="rcd-note warn">{"⚠️ " + (err.message || String(err))}</div>);
  if (listErr) notes.push(<div key="list" className="rcd-note warn">{"⚠️ " + listErr}</div>);

  var body;
  if (!list || !st) body = (<div className="rcd-card" style={{ textAlign: "center", padding: 40, color: "var(--td)" }}><span className="rcd-spin" style={{ verticalAlign: -3, marginRight: 8 }} />{"도장 문을 여는 중…"}</div>);
  else if (!allowed && gate.st !== "loading" && view.k !== "records" && view.k !== "ach") body = renderGate();   /* 기록 · 업적은 볼 수 있다 */
  else if (view.k === "game" && view.res) body = (<GameView key={view.res.seed} res={view.res} play={view.play} title={view.title} teams={view.teams} meTeam={deck ? deck.team : p.teamName} oppTeam={view.oppTeam} oppLabel={view.oppLabel}
    mob={mob} photo={gfxPhoto(p.tools)} tools={p.tools} onBack={function () { go(view.back || { k: "hub" }); }} backLabel={view.backLabel} />);
  else if (view.k === "series" && series) body = renderSeries();
  else if (view.k === "pre" && view.d) body = renderPre(view.d);
  else if (view.k === "practice") body = renderPractice();
  else if (view.k === "many" && many) body = renderMany();
  else if (view.k === "records") body = renderRecords();
  else if (view.k === "ach") body = renderAch();
  else body = renderHub();

  return (<div className={"rcd " + wz} ref={root}>
    <style>{CSS}</style>
    {head}
    {notes.length ? <div className="rcd-stack" style={{ gap: 6, marginBottom: 12 }}>{notes}</div> : null}
    {busy ? (<div className="rcd-card" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, borderColor: "var(--acc)" }}><span className="rcd-spin" />
      <b>{busy.kind === "series" ? dojoName(busy.key) + " — 5판을 치르는 중…" : busy.kind === "one" ? "1경기를 치르는 중…" : RC.manyN + "경기를 돌리는 중…"}</b>
      <span className="rcd-mut" style={{ fontSize: 12 }}>{busy.kind === "series" ? "몇 초 걸려요 · 공개 전에 몇 승 할지 맞혀 보세요" : "몇 초 걸려요"}</span></div>) : null}
    {body}
    {gfx ? <GfxModal game={gfx.game} n={gfx.n} title={gfx.title} meTeam={gfx.meTeam || (deck ? deck.team : p.teamName)} oppTeam={gfx.oppTeam !== undefined ? gfx.oppTeam : series ? series.d.team : ""} mob={mob} photo={gfxPhoto(p.tools)} onClose={function () { setGfx(null); }} /> : null}
    {toast.length && mob ? (<div className="rcd-toast" role="status"><div>{"🏅 업적 " + (toast.length > 1 ? toast.length + "개 " : "") + "달성 — "}<b>{(ACH_BY[toast[0]] || [])[2] || ""}</b>{toast.length > 1 ? " 외" : ""}</div></div>)
      : toast.length ? <div className="rcd-toast" role="status">{toast.slice(0, 2).map(function (id) { var a = ACH_BY[id]; return a ? <div key={id}>{"🏅 업적 달성 — "}<b>{a[1] + " " + a[2]}</b>{" "}<span style={{ color: RARE_COLOR[a[4]], fontWeight: 800, fontSize: 11 }}>{a[4]}</span></div> : null; })}
      {toast.length > 2 ? <div>{"🏅 업적 " + (toast.length - 2) + "개 더 — 업적 도감에서"}</div> : null}</div> : null}
  </div>);

  /* ── 문(이용 자격, 12-07) — 인증 안 됨 · 심사 중 · 덱이 인증 등수보다 셈 · 로그인 풀림. 단추는 계정 인증 창(App)을 바로 그 화면으로 연다 ── */
  function renderGate() {
    var g = gate, rk = acct && acct.rank;
    var vbtn = function (label, start, cls) { return p.onVerify ? <button key={label} type="button" className={"rcd-btn" + (cls ? " " + cls : "")} onClick={function () { p.onVerify(start); }}>{label}</button> : null; };
    var again = <button key="again" type="button" className="rcd-btn g" onClick={loadAcct}>{"다시 확인"}</button>;
    var card = function (icon, title, lines, btns) {
      return (<div className="rcd-card" style={{ maxWidth: 600, margin: "8px auto", textAlign: "center", padding: mob ? "24px 16px" : "30px 26px" }}>
        <div style={{ fontSize: 34 }}>{icon}</div>
        <b style={{ fontSize: mob ? 17 : 19, display: "block", marginTop: 4 }}>{title}</b>
        {lines.filter(Boolean).map(function (t, i) { return <div key={i} className="rcd-mut" style={{ fontSize: 13.5, lineHeight: 1.75, marginTop: i ? 6 : 10 }}>{t}</div>; })}
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 16 }}>{btns.filter(Boolean)}</div>
      </div>);
    };
    if (g.st === "login") return card("🔑", "로그인이 풀렸어요", ["다시 로그인하면 이어서 도전할 수 있어요."], []);
    if (g.st === "verify") return card("🎮", "게임 계정 인증을 받은 분만 도전할 수 있어요",
      ["랭커 도장깨기는 실제 게임 덱으로 랭커와 겨루는 곳이라, 게임 계정을 인증한 분께만 열려요.", "게임 프로필 통계 탭 캡처 한 장이면 돼요 — 보통 하루 안에 심사가 끝나요."],
      [vbtn("🎮 계정 인증하러 가기", "form"), again]);
    if (g.st === "pending") return card("⏳", "계정 인증 심사 중이에요", ["승인되면 바로 도전할 수 있어요 — 보통 하루 안에 끝나요."], [vbtn("인증 상태 보기", "", "g"), again]);
    var capTxt = g.cap && isFinite(g.cap) ? "TOTAL " + num(g.cap) : "";
    var basis = rk ? "인증 때 지난 시즌 " + num(rk) + "위 — 그 등수 덱의 보통 점수 + " + RC_CAP.plus + "점" : "인증 등수가 아직 없어 " + num(RC_CAP.noRank) + "위로 셈해요 — 그 등수 덱의 보통 점수 + " + RC_CAP.plus + "점";
    return card("📈", g.pending ? "등수 갱신 심사 중이에요" : "이 덱은 인증 등수에 비해 점수가 높아요",
      [basis + (capTxt ? "인 " + capTxt + "까지 도전할 수 있어요" : "까지 도전할 수 있어요") + (deck0 ? " (지금 덱 TOTAL " + num(deck0.tot) + ")" : ""),
        g.pending ? "승인되면 새 등수로 다시 셈해요." : "랭커 도장깨기는 실제로 쓰는 덱으로 겨루는 게 원칙이에요. 실제 덱으로 바꾸거나, 지금 캡처로 등수를 갱신해 주세요."],
      [g.pending ? again : vbtn("📈 등수 갱신(재인증)", "reverify"), p.onGoLineup ? <button key="lu" type="button" className="rcd-btn g" onClick={p.onGoLineup}>{"라인업에서 덱 바꾸기"}</button> : null]);
  }

  /* ── 허브 — 다음 도장(큰 단추) → 도장 길 → 최근 도전 · 내 덱 · 기록 ── */
  function renderHub() {
    var nk = nextDojo(st), ni = nk ? DOJO_KEYS.indexOf(nk) : -1, nd = nk ? list.dojos.filter(function (d) { return d.key === nk; })[0] : null, no = nd && odds ? odds[nd.deck] : null;
    var done = clearedCount(st), rec = st.rec, achN = ACH.filter(function (a) { return st.ach[a[0]]; }).length;
    var recent = st.series.slice(0, 5), showIntro = intro && !st.series.length;
    var tries = DOJO_KEYS.reduce(function (t, k) { return t + ((st.dojo[k] || {}).runs || 0); }, 0);
    var latest = ACH.filter(function (a) { return st.ach[a[0]]; }).sort(function (a, b) { return String(st.ach[b[0]]).localeCompare(String(st.ach[a[0]])); }).slice(0, 2);
    var nx = ACH.filter(function (a) { return !st.ach[a[0]]; }).map(function (a) { var pr = achProgress(st, a); return { a: a, r: pr[0] / pr[1] }; }).sort(function (x, y) { return y.r - x.r; })[0];
    return (<div className="rcd-stack">
      {showIntro ? <DojoIntro onClose={closeIntro} /> : null}
      {nd ? <NextDojo d={nd} idx={ni} o={no} left={triesLeft(st, nk)} oddsBusy={oddsBusy} deckOk={!!deck} ready={ready} busy={!!busy} engOk={eng ? eng.ok : null}
          onStart={function () { startSeries(nd); }} onPre={function () { go({ k: "pre", d: nd }); }} onGoLineup={p.onGoLineup} tooBig={tooBig} />
        : <Conquered season={list.season} st={st} tries={tries} onPractice={function () { go({ k: "practice" }); }} onRecords={function () { go({ k: "records" }); }} />}
      {oddsErr ? <div className="rcd-note warn">{"⚠️ 이길 확률을 못 셌어요 — " + oddsErr.message}<button type="button" className="rcd-btn g sm" onClick={function () { runOdds(true); }}>{"다시"}</button></div> : null}
      <div className="rcd-card"><h3>{"시즌 " + list.season + " 도장 길"}<small>{"1000등부터 차례로 · 도장을 누르면 상대 전력"}</small><span className="r rcd-chip gold">{done + " / 6 격파"}</span></h3>
        <DojoPath list={list} st={st} odds={odds} oddsBusy={oddsBusy} onPick={function (d) { go({ k: "pre", d: d }); }} />
      </div>
      <div className="rcd-grid rcd-g3h">
        <div className="rcd-card"><h3>{"최근 도전"}<small>{"이번 시즌"}</small><span className="r"><button type="button" className="rcd-btn g sm" onClick={function () { go({ k: "records" }); }}>{"기록 보기 ›"}</button></span></h3>
          {recent.length ? (<div className="rcd-stack" style={{ gap: 7 }}>{recent.map(function (s) {
            return (<div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 13 }}>
              <span className="rcd-dim rcd-num" style={{ fontSize: 11 }}>{when(s.at)}</span><b>{dojoShort(s.dojo) + " 도장"}</b>
              <span className={"rcd-chip" + (s.won ? " ok" : " bad")}>{(s.won ? "격파 " : "실패 ") + s.w + "승 " + s.l + "패" + (s.seq.split("D").length - 1 ? " " + (s.seq.split("D").length - 1) + "무" : "")}</span>
              <span className="rcd-num" style={{ fontSize: 12, letterSpacing: 1 }}>{s.seq.split("").map(function (c, i) { return <b key={i} style={{ color: c === "W" ? "var(--rc-good)" : c === "L" ? "var(--rc-bad)" : "var(--td)" }}>{c === "W" ? "승" : c === "L" ? "패" : "무"}</b>; })}</span>
              {s.perfect ? <span className="rcd-chip hot">{"5전 전승"}</span> : s.reverse ? <span className="rcd-chip hot">{"역스윕"}</span> : s.unbeaten ? <span className="rcd-chip gold">{"무패"}</span> : null}
              {s.predHit ? <span className="rcd-chip">{"🔮 적중"}</span> : null}
              {s.mvp ? <span className="rcd-mut" style={{ fontSize: 12 }}>{"MVP " + nm(s.mvp)}</span> : null}</div>);
          })}</div>) : <div className="rcd-mut" style={{ fontSize: 13, lineHeight: 1.6 }}>{"아직 도전 기록이 없어요 — 위의 '도전하기'로 1000등 도장부터 시작해 보세요."}</div>}
        </div>
          <div className="rcd-card"><h3>{"내 덱"}<small>{"지금 라인업 그대로 · 늘 원정"}</small></h3>
            {deck ? (<React.Fragment>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}><TeamBar team={deck.team} w={8} h={36} /><div style={{ minWidth: 0 }}><b style={{ fontSize: 18 }}>{deck.team || "내 덱"}</b> <span className="rcd-mut rcd-num">{"TOTAL " + num(deck.tot)}</span>
                <div className="rcd-dim" style={{ fontSize: 11.5 }}>{"라인업 · 훈련 · 스킬을 바꾸면 이길 확률을 다시 세요"}</div></div></div>
              <div className="rcd-say" style={{ marginTop: 10, display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }} title="도장 6곳 이길 확률이 50% 가 되는 상대 등수 — 엔진으로 본 추정이에요">
                <span>{"⚙️ 엔진으로 본 실력"}</span><b className="rcd-big" style={{ fontSize: 24 }}>{myRank ? myRank.text : oddsBusy ? "…" : "—"}</b>
                <span className="rcd-mut" style={{ fontSize: 11.5 }}>{myRank ? (myRank.top ? "1위 덱도 반 넘게 이겨요" : myRank.below ? "1000등 덱에도 반을 못 이겨요" : "이 등수 덱과 붙으면 반반") : "도장 6곳 이길 확률이 다 나오면 보여요"}</span></div>
            </React.Fragment>) : <div className="rcd-mut" style={{ fontSize: 13 }}>{"라인업을 다 채우면 여기에 보여요"}</div>}
          </div>
          <div className="rcd-card"><h3>{"기록 · 업적"}<span className="r" style={{ display: "flex", gap: 4 }}><button type="button" className="rcd-btn g sm" onClick={function () { go({ k: "records" }); }}>{"기록 ›"}</button><button type="button" className="rcd-btn g sm" onClick={function () { go({ k: "ach" }); }}>{"업적 ›"}</button></span></h3>
            <div className="rcd-kv" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
              <div><small>{"경기"}</small><b>{rec.g}</b></div>
              <div><small>{"승 · 패 · 무"}</small><b style={{ fontSize: 18 }}>{rec.w + " · " + rec.l + " · " + rec.d}</b></div>
              <div><small>{"승률"}</small><b>{rec.w + rec.l ? f3(rec.w / (rec.w + rec.l)) : "—"}</b></div>
              <div><small>{"연승 · 최다"}</small><b style={{ fontSize: 18 }}>{(rec.streak || {}).cur + " · " + (rec.streak || {}).best}</b></div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12, fontSize: 12.5 }}><b>{"🏅 업적"}</b><div className="rcd-bar" style={{ flex: 1 }}><i style={{ width: achN / ACH.length * 100 + "%" }} /></div><span className="rcd-num">{achN + " / " + ACH.length}</span></div>
            <div className="rcd-stack" style={{ gap: 5, marginTop: 8 }}>
              {latest.map(function (a) { return <div key={a[0]} style={{ fontSize: 12.5 }}>{a[1] + " "}<b>{a[2]}</b>{" "}<span style={{ color: RARE_COLOR[a[4]], fontSize: 11, fontWeight: 800 }}>{a[4]}</span></div>; })}
              {nx ? <div className="rcd-mut" style={{ fontSize: 12 }}>{"다음: " + nx.a[2] + " — " + nx.a[3]}</div> : null}
            </div>
          </div>
      </div>
    </div>);
  }

  /* ── 경기 전 — 내 덱 VS 도장 주인 · 확률 · 선발/타순 맞대결 ── */
  function renderPre(d) {
    var o = odds && odds[d.deck], s = dojoStatus(st, d.key), left = triesLeft(st, d.key), dj = st.dojo[d.key] || {};
    var cp = o ? clearProb(o.w / o.n) : null, myTeam = (deck && deck.team) || p.teamName || "";
    return (<div className="rcd-stack">
      <div className="rcd-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <button type="button" className="rcd-btn g sm" onClick={function () { go({ k: "hub" }); }}>{"← 도장 목록"}</button>
          <b style={{ fontSize: 17 }}>{(d.key === "1" ? "👑 " : "🏯 ") + dojoName(d.key)}</b>
          {s === "ok" ? <span className="rcd-chip ok">{"✓ 격파 " + (dj.clearScore ? dj.clearScore[0] + "승 " + dj.clearScore[1] + "패" : "")}</span> : s === "lock" ? <span className="rcd-chip">{"🔒 앞 도장을 깨야 열려요"}</span> : null}
          {dj.runs ? <span className="rcd-mut" style={{ fontSize: 12 }}>{"이 도장 도전 " + dj.runs + "번 · 격파 " + (dj.wins || 0) + "번"}</span> : null}
        </div>
        <div className="rcd-vs">
          <div className="sd"><i style={{ background: tc(myTeam) }} /><div style={{ minWidth: 0 }}><small>{"내 덱"}</small><b>{myTeam || "내 덱"}</b><span>{"TOTAL " + num(deck && deck.tot)}</span></div></div>
          <div className="mid"><div className="x">{"VS"}</div><b style={{ color: wrColor(o && o.wr) }}>{o ? pct(o.wr) : oddsBusy ? "…" : "—"}</b><small>{"한 판 이길 확률"}</small></div>
          <div className="sd r"><i style={{ background: tc(d.team) }} /><div style={{ minWidth: 0 }}><small>{"도장 주인"}</small><b>{d.team}</b><span>{"TOTAL " + num(d.tot)}</span></div></div>
        </div>
        <div className="rcd-odds" style={{ marginTop: 14 }}>
          <div><small>{"5판 3승 성공"}</small><b>{pctC(cp)}</b><span>{o ? "기대 " + (o.w / o.n * RC.games).toFixed(1) + "승 / 5판" : "5판 중 3승 이상"}</span></div>
          <div><small>{"오늘 안에 깰 확률"}</small><b>{cp === null ? "—" : pctC(clearToday(cp, left))}</b><span>{"남은 도전 " + left + " / " + RC.triesPerDay}</span></div>
          <div><small>{"평균 점수"}</small><b>{o ? (o.rf || 0).toFixed(1) + " : " + (o.ra || 0).toFixed(1) : "—"}</b><span>{o ? o.n + "번 붙여 본 평균(내 덱 : 상대)" : "엔진이 계산하면 보여요"}</span></div>
        </div>
        {o ? <div className="rcd-say" style={{ marginTop: 10 }}><b>{oddsWord(o.wr)}</b>{" — 선발 5명이 한 판씩 던지는 5경기에서 3승이면 격파예요(무승부는 승이 아니에요)." + (d.feat ? " 🗣 " + d.feat : "")}</div> : null}
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" className="rcd-btn xl" disabled={!ready || !!busy || left <= 0 || s === "lock"} onClick={function () { startSeries(d); }}>{s === "lock" ? "🔒 잠긴 도장" : left > 0 ? "⚔️ 도전 시작 (오늘 " + left + "/" + RC.triesPerDay + ")" : "오늘 도전 끝 — 0시에 다시"}</button>
          <button type="button" className="rcd-btn g" disabled={!ready || !!busy} onClick={function () { setPrac(d.deck); practiceOne(d.deck); }}>{"연습 1경기"}</button>
          <span className="rcd-dim" style={{ fontSize: 11.5 }}>{"도전 1번 = 5경기 · 결과를 열기 전에 승부 예측부터"}</span>
        </div>
      </div>
      {deck ? <MatchTables deck={deck} dojo={d} /> : null}
    </div>);
  }

  /* ── 시리즈(5판 3승) ── */
  function renderSeries() {
    var S = series, d = S.d, shown = S.sums.slice(0, S.reveal), all = S.reveal >= S.sums.length, asking = S.reveal === 0;
    var ss = seriesState(shown), fin = seriesState(S.sums), fl = seriesFlags(S.sums);
    var mvp = all ? seriesMvp(S.sums) : null, turn = all ? seriesTurn(S.sums, skValOf(seriesTeams(S.games), p.tools)) : null, rot = all ? spRotation(S.sums) : [], tops = all ? seriesTop(S.sums, 3) : [];
    var left = triesLeft(st, d.key), nk = nextDojo(st), nd = nk && nk !== d.key ? list.dojos.filter(function (x) { return x.key === nk; })[0] : null;
    var mvpRow = mvp && deck ? deck.batters.concat(deck.sp, deck.rp, [deck.cp]).filter(function (x) { return x && x.name === mvp.who; })[0] : null;
    var photo = mvpRow && p.tools && p.tools.photo ? p.tools.photo(pName(mvpRow.name), mvpRow.team) : "";
    var slots = S.sums.map(function (g, i) { return i; });   /* 다섯 판 모두 — 안 연 판은 봉인 카드(선발 매치업) */
    var close = all && !fin.won ? S.sums.filter(function (g) { return g.r === "L"; }).sort(function (a, b) { return (a.score[1] - a.score[0]) - (b.score[1] - b.score[0]); })[0] : null;
    var oo = odds && odds[d.deck];
    var batTot = {};
    if (all) S.sums.forEach(function (g) { (g.bat || []).forEach(function (b) { var x = batTot[b.name] || (batTot[b.name] = { name: b.name, pos: b.pos, AB: 0, H: 0, HR: 0, RBI: 0, BB: 0, K: 0 }); ["AB", "H", "HR", "RBI", "BB", "K"].forEach(function (k) { x[k] += b[k] || 0; }); }); });
    var pred = st.pred || {};
    var share = function () {
      if (sharing) return; setSharing(true);
      saveShareCard({ season: list.season, dojo: dojoName(d.key), dojoKey: d.key, oppTeam: d.team, won: fin.won, w: fin.w, l: fin.l, d: fin.d, seq: fin.seq,
        games: S.sums.map(function (g) { return { r: g.r, sc: g.score, inn: g.innings }; }), mvp: mvp ? nm(mvp.who) : "", mvpLine: mvp ? mvp.line : "", mvpWpa: mvp ? mvp.wpa : 0,
        team: deck ? deck.team : p.teamName, tot: deck ? deck.tot : null, perfect: fl.perfect, unbeaten: fl.unbeaten, reverse: fl.reverse, cleared: clearedCount(st), date: rcDay(),
        pred: S.pred, predHit: S.pred !== null && S.pred !== undefined ? S.pred === fin.w : null },
        photo).catch(function (e) { setErr(e); }).then(function () { setSharing(false); });
    };
    var startReveal = function (n) { setSeries(Object.assign({}, S, { pred: n, reveal: 1 })); };
    return (<div className="rcd-stack">
      <div className="rcd-card"><div className="rcd-hero">
        <div><div className="rcd-mut" style={{ fontSize: 13, fontWeight: 700 }}>{"시즌 " + list.season + " · " + dojoName(d.key) + " · 5판 3승"}</div>
          <div className="tt">{asking ? "5판이 끝났어요 — 몇 승 했을까요?" : all ? (fin.won ? "도장 격파! 🏯" : "도장 주인이 버텼다") : S.reveal + "차전 결과"}</div></div>
        {asking ? null : <div className="rcd-big big" style={{ color: all ? (fin.won ? "var(--acc)" : "var(--rc-bad)") : "var(--t1)" }}>{ss.w + " : " + ss.l}</div>}
        {all && fin.won ? <div className="rcd-bigseal" aria-hidden="true">{"격파"}<small>{dojoName(d.key)}</small></div> : null}
        <div style={{ minWidth: 0 }}><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {!all && !asking && ss.clinched ? <span className="rcd-chip gold">{"🏯 격파 확정! 남은 판도 볼 수 있어요"}</span> : null}
          {!all && !asking && ss.out ? <span className="rcd-chip bad">{"이번엔 격파 못 해요 — 남은 판도 기록에 들어가요"}</span> : null}
          {all && fl.perfect ? <span className="rcd-chip hot">{"5전 전승"}</span> : null}
          {all && !fl.perfect && fl.unbeaten ? <span className="rcd-chip gold">{"무패 격파"}</span> : null}
          {all && fl.reverse ? <span className="rcd-chip hot">{"역스윕 — 2패 뒤 3연승"}</span> : null}
          {all && fin.won && st.dojo[d.key] && st.dojo[d.key].clearTry === st.dojo[d.key].runs ? <span className="rcd-chip gold">{"첫 격파 — 도전 " + st.dojo[d.key].runs + "번째"}</span> : null}
          {fin.d && all ? <span className="rcd-chip">{"무승부 " + fin.d}</span> : null}
          {close ? <span className="rcd-chip">{"😣 가장 아까운 판 — " + close.n + "차전 " + close.score[0] + " : " + close.score[1]}</span> : null}
          {all && !fin.won && oo ? <span className="rcd-chip">{"다시 도전하면 성공 확률 " + pctC(clearProb(oo.w / oo.n))}</span> : null}</div>
          <div className="rcd-mut" style={{ fontSize: 12, marginTop: 6 }}>{"상대 " + d.team + " · TOTAL " + num(d.tot)}</div></div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
          {asking ? null : !all ? (<React.Fragment><button type="button" className="rcd-btn" onClick={function () { setSeries(Object.assign({}, S, { reveal: S.reveal + 1 })); }}>{"다음 경기 ▶"}</button>
            <button type="button" className="rcd-btn g" onClick={function () { setSeries(Object.assign({}, S, { reveal: S.sums.length })); }}>{"결과 바로 보기"}</button></React.Fragment>)
            : (<React.Fragment>
              {fin.won && nd ? <button type="button" className="rcd-btn" onClick={function () { go({ k: "pre", d: nd }); }}>{"다음 도장 ▶"}</button> : null}
              {!fin.won ? <button type="button" className="rcd-btn" disabled={left <= 0 || !!busy} onClick={function () { startSeries(d); }}>{left > 0 ? "다시 도전 (" + left + "/" + RC.triesPerDay + ")" : "오늘 도전 끝"}</button> : null}
              <button type="button" className="rcd-btn g" disabled={sharing} onClick={share}>{sharing ? "그리는 중…" : "📸 공유 그림"}</button>
              <button type="button" className="rcd-btn g" onClick={function () { go({ k: "hub" }); }}>{"도장 목록"}</button></React.Fragment>)}
        </div>
      </div>
        {asking ? (<div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 13.5, marginBottom: 8 }}>{"🔮 승부 예측 — 다섯 판 중 몇 승일까요? 맞히면 '예언자' 업적에 한 걸음"}{S.exp !== null && S.exp !== undefined ? <span className="rcd-mut">{" · 엔진 기대 " + S.exp.toFixed(1) + "승"}</span> : null}</div>
          <div className="rcd-pred">{[0, 1, 2, 3, 4, 5].map(function (n) { return <button key={n} type="button" onClick={function () { startReveal(n); }} aria-label={n + "승 예측"}>{n}<small style={{ display: "block", fontSize: 10, fontFamily: "inherit", fontWeight: 600, color: "var(--t2)" }}>{"승"}</small></button>; })}
            <button type="button" className="rcd-btn g" style={{ width: "auto", height: 58, fontSize: 13, fontFamily: "inherit" }} onClick={function () { startReveal(null); }}>{"건너뛰기"}</button></div>
          <div className="rcd-dim" style={{ fontSize: 11.5, marginTop: 8 }}>{"결과는 이미 나왔고 도전 1번이 쓰였어요 — 예측은 기록에만 남아요 (지금까지 " + (pred.hit || 0) + " / " + (pred.n || 0) + " 적중)"}</div>
        </div>) : null}
        {all && S.pred !== null && S.pred !== undefined ? (<div className={"rcd-say" + (S.pred === fin.w ? "" : " opp")} style={{ marginTop: 12 }}>{"🔮 예측 " + S.pred + "승 → 실제 " + fin.w + "승 · "}<b>{S.pred === fin.w ? "적중!" : "빗나감"}</b>
          <span className="rcd-mut">{" (지금까지 " + (pred.hit || 0) + " / " + (pred.n || 0) + " 적중" + ((pred.streak || 0) > 1 ? " · " + pred.streak + "번 연속" : "") + ")"}</span></div>) : null}
      </div>
      {(<div className="rcd-games" aria-label={asking ? "봉인된 다섯 판" : "다섯 판"}>{slots.map(function (i) {
        var g = S.sums[i], res = S.games[i];
        if (asking || i >= S.reveal) {   /* 봉인 — 예측하는 동안은 다섯 판 모두, 공개 중엔 다음 판만 눌러서 연다 */
          var spx = (g && g.sp) || [], nxt = !asking && i === S.reveal;
          var inner = (<React.Fragment><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 800 }}><span>{(i + 1) + "차전"}</span><span className="rcd-chip">{nxt ? "▶ 눌러서 열기" : "🔒 봉인"}</span></div>
            <div className="sc">{"? : ?"}</div><div className="k">{"선발 "}<b>{nm(spx[0])}</b>{" vs " + nm(spx[1])}</div></React.Fragment>);
          return nxt ? <button key={i} type="button" className="rcd-gm seal next" onClick={function () { setSeries(Object.assign({}, S, { reveal: S.reveal + 1 })); }} aria-label={(i + 1) + "차전 결과 열기"}>{inner}</button>
            : <div key={i} className="rcd-gm seal">{inner}</div>;
        }
        var top = (g.wpa || []).slice().sort(function (a, b) { return b.v - a.v; })[0], tb = top ? (g.bat || []).filter(function (b) { return b.name === top.who; })[0] : null, tp = top ? (g.pit || []).filter(function (x) { return x.name === top.who; })[0] : null;
        var hl = (g.hl || []).slice().sort(function (a, b) { return g.r === "L" ? a.d - b.d : b.d - a.d; })[0];   /* 이긴 판은 내 결정타, 진 판은 상대 결정타 */
        var sp0 = (g.pit || [])[0];
        return (<div key={i} className={"rcd-gm " + (g.r === "W" ? "w" : g.r === "L" ? "l" : "")}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800 }}><span>{g.n + "차전"}</span><span className={"rcd-chip" + (g.r === "W" ? " ok" : g.r === "L" ? " bad" : "")}>{g.r === "W" ? "승" : g.r === "L" ? "패" : "무"}</span></div>
          <div className="sc">{g.score[0] + " : " + g.score[1]}</div>
          <div className="k">{"선발 "}<b>{nm(sp0 && sp0.name)}</b>{sp0 ? " " + ipText(sp0.outs) + "이닝 " + sp0.er + "자책" : ""}{g.innings > 9 ? <b>{" · " + g.innings + "회 연장"}</b> : null}</div>
          {top ? <div className="k" style={{ marginTop: 5 }}>{"⭐ "}<b>{nm(top.who)}</b>{tb ? " " + tb.AB + "타수 " + tb.H + "안타" + (tb.HR ? " " + tb.HR + "홈런" : "") + (tb.RBI ? " " + tb.RBI + "타점" : "") : tp ? " " + ipText(tp.outs) + "이닝 " + tp.er + "자책 " + tp.k + "삼진" : ""}</div> : null}
          {hl ? <div className="k" style={{ marginTop: 4 }}>{hlTxt(hl.t, hl.h).slice(0, 52)}</div> : null}
          <button type="button" className="rcd-btn g sm" style={{ marginTop: 8, width: "100%" }} onClick={function () {
            go({ k: "game", res: res, play: true, teams: S.games[0].teams, title: g.n + "차전 · " + dojoName(d.key), oppTeam: d.team, oppLabel: d.team + " · " + dojoShort(d.key), back: { k: "series" }, backLabel: "시리즈" }); }}>{"▶ 중계 보기"}</button>
        </div>);
      })}</div>)}
      {all ? (<div className="rcd-grid rcd-g3">
        <div className="rcd-card"><h3>{"시리즈 MVP"}<small>{"승리 확률을 가장 많이 올린 선수(WPA)"}</small></h3>
          {mvp ? (<div style={{ display: "flex", gap: 12, alignItems: "center" }}><div className="rcd-ph">{photo ? <img src={photo} alt="" /> : <span style={{ fontSize: 30, marginTop: 18 }}>{"⭐"}</span>}</div>
            <div style={{ minWidth: 0 }}><b style={{ fontSize: 19 }}>{nm(mvp.who)}</b><div className="rcd-mut" style={{ fontSize: 12 }}>{pCard(mvp.who)}</div>
              <div style={{ fontSize: 13, marginTop: 5 }}>{mvp.line}</div><div className="rcd-dim rcd-num" style={{ fontSize: 11.5, marginTop: 2 }}>{"WPA " + wpaTxt(mvp.wpa) + " (1.00 = 한 경기를 혼자 이긴 몫)"}</div></div></div>)
            : <div className="rcd-mut">{"—"}</div>}
          {turn ? (<div className={"rcd-say" + (turn.opp ? " opp" : "")} style={{ marginTop: 10 }}>{"🔥 "}<b>{(turn.opp ? "상대 스킬이 승부를 바꿨다" : "이 스킬이 승부를 바꿨다") + " — " + skName(turn.skill)}</b><br />
            {turn.n + "차전" + (turn.opp ? " (" + turn.score[0] + " : " + turn.score[1] + " 패)" : "") + " " + innText(turn.i, turn.h) + " · " + nm(turn.who) + (turn.why ? "(" + clean(turn.why) + ")" : "") + " — 켜지지 않았다면 " + (EV_KO[turn.evw] || turn.evw) + ", 실제는 " + (EV_KO[turn.ev] || turn.ev)}<br />
            <span className="rcd-mut" style={{ fontSize: 11 }}>{"같은 씨앗으로 그 타석만 그 스킬을 빼고 다시 판정 · 승리 확률을 바꾼 몫 × 스킬 점수가 큰 것"}</span></div>) : null}
        </div>
        <div className="rcd-card"><h3>{"선발 로테이션"}<small>{"선발 5명이 한 판씩"}</small></h3>
          <div className="rcd-scroll"><table className="rcd-t rcd-sticky"><thead><tr><th className="l">{"선발"}</th><th>{"이닝"}</th><th>{"피안타"}</th><th>{"자책"}</th><th>{"삼진"}</th><th>{"결과"}</th></tr></thead>
            <tbody>{rot.map(function (x) {
              return (<tr key={x.n}><td className="l"><span className="rcd-dim">{x.n + "차전 "}</span><b>{nm(x.name)}</b>{x.qs ? <span className="rcd-chip gold" style={{ marginLeft: 5, padding: "0 6px" }} title="퀄리티 스타트 — 6이닝 이상 · 3자책 이하">{"QS"}</span> : null}</td>
                <td>{ipText(x.outs)}</td><td>{x.h}</td><td className={x.er === 0 ? "hi" : ""}>{x.er}</td><td className={x.k >= 7 ? "hi" : ""}>{x.k}</td>
                <td style={{ fontFamily: "inherit", color: x.r === "W" ? "var(--rc-good)" : x.r === "L" ? "var(--rc-bad)" : "var(--td)" }}>{(x.r === "W" ? "승" : x.r === "L" ? "패" : "무") + (x.dec === "승" ? " · 선발승" : x.dec === "패" ? " · 선발패" : "")}</td></tr>);
            })}</tbody></table></div>
          <div className="rcd-dim" style={{ fontSize: 11.5, marginTop: 8 }}>{(function () { var q = rot.filter(function (x) { return x.qs; }).length, best = rot.slice().sort(function (a, b) { return (a.er * 27 / Math.max(1, a.outs)) - (b.er * 27 / Math.max(1, b.outs)) || b.outs - a.outs; })[0];
            return "퀄리티 스타트 " + q + "번" + (best ? " · 가장 잘 던진 선발 " + nm(best.name) + "(" + ipText(best.outs) + "이닝 " + best.er + "자책)" : ""); })()}</div>
        </div>
        <div className="rcd-card"><h3>{"시리즈 명장면"}<small>{"승리 확률을 가장 크게 움직인 3장면"}</small></h3>
          <div className="rcd-stack" style={{ gap: 8 }}>{tops.map(function (h, k) {
            return (<div key={k} style={{ display: "grid", gridTemplateColumns: "24px minmax(0,1fr) 48px", gap: 8, alignItems: "center", fontSize: 13 }}>
              <span className="rcd-big" style={{ fontSize: 18, color: "var(--acc)" }}>{k + 1}</span>
              <span><span className="rcd-dim">{h.n + "차전 "}</span>{hlTxt(h.t, h.h)}{GFX_ON ? <button type="button" className="rcd-gfxb" onClick={function () {
                var gm = S.games[h.n - 1] || {}, k2 = playIdx(gm.plays || [], { i: h.i, h: h.h, bat: h.bat, ev: h.ev });   /* h.n 은 몇 차전 — 타석 순번이 아니다 */
                if (k2 >= 0) setGfx({ game: withTeams(gm, (S.games[0] || {}).teams), n: k2, title: h.n + "차전 · " + hlTxt(h.t, h.h) }); }}>{"🎬 보기"}</button> : null}</span>
              <b className="rcd-num" style={{ textAlign: "right", color: h.d >= 0 ? "var(--rc-good)" : "var(--rc-bad)" }}>{(h.d >= 0 ? "▲" : "▼") + Math.round(Math.abs(h.d) * 100)}</b></div>);
          })}</div>
          <div className="rcd-dim" style={{ fontSize: 11, marginTop: 8 }}>{"▲▼ = 내 덱 승리 확률이 그 타석에서 몇 %p 움직였나"}</div>
        </div>
      </div>) : null}
      {all ? (<div className="rcd-grid rcd-g21">
        <div className="rcd-card"><h3>{"이 시리즈 타선"}<small>{S.sums.length + "경기 합계"}</small></h3>
          <div className="rcd-scroll"><table className="rcd-t rcd-sticky"><thead><tr><th className="l">{"선수"}</th><th>{"타수"}</th><th>{"안타"}</th><th>{"홈런"}</th><th>{"타점"}</th><th>{"볼넷"}</th><th>{"삼진"}</th><th>{"타율"}</th></tr></thead>
            <tbody>{Object.keys(batTot).map(function (k) { return batTot[k]; }).map(function (x) {
              return (<tr key={x.name}><td className="l"><b>{nm(x.name)}</b> <span className="rcd-dim">{POS_SHORT[x.pos] || x.pos}</span></td><td>{x.AB}</td><td className={x.H >= 6 ? "hi" : ""}>{x.H}</td><td className={x.HR ? "hi" : ""}>{x.HR}</td><td>{x.RBI}</td><td>{x.BB}</td><td>{x.K}</td><td>{x.AB ? f3(x.H / x.AB) : "—"}</td></tr>); })}</tbody></table></div>
        </div>
        <div className="rcd-card"><h3>{"이번 도전으로"}</h3>
          <div className="rcd-stack" style={{ gap: 7, fontSize: 13 }}>
            {fin.won ? <div>{"🏯 "}<b>{dojoName(d.key) + " 격파"}</b>{nd ? " — 다음은 " + dojoName(nd.key) : clearedCount(st) === 6 ? " — 시즌 도장 완전 정복!" : ""}</div> : <div>{"오늘 남은 도전 " + left + "번 · 이 도장 성공 확률은 도장 목록에"}</div>}
            {S.fresh === null ? <div className="rcd-dim">{"기록 저장 중…"}</div> : S.fresh.length ? S.fresh.map(function (id) { var a = ACH_BY[id]; return a ? <div key={id}>{"🏅 업적 "}<b>{a[1] + " " + a[2]}</b>{" "}<span style={{ color: RARE_COLOR[a[4]], fontWeight: 800, fontSize: 11 }}>{a[4]}</span></div> : null; }) : <div className="rcd-dim">{"새 업적은 없어요"}</div>}
            {S.miss && S.miss.length ? <div className="rcd-note">{"엔진이 모르는 스킬 " + S.miss.length + "개는 빼고 계산했어요: " + S.miss.slice(0, 4).join(", ")}</div> : null}
            <div className="rcd-dim" style={{ fontSize: 11.5 }}>{"경기마다 '중계 보기'로 문자 중계 · 승리 확률 그래프 · 박스스코어를 볼 수 있어요"}</div>
          </div>
        </div>
      </div>) : null}
    </div>);
  }

  /* ── 연습경기 ── */
  function renderPractice() {
    var id = prac || (list.dojos[0] && list.dojos[0].deck), o = oppOf(id), pr = list.practice || [];
    var byRank = function (r) { return pr.filter(function (x) { return x.rank === r; })[0]; };
    var myTop = deck ? pr.filter(function (x) { return x.team === deck.team; })[0] : null;
    var quick = list.dojos.map(function (d) { return { id: d.deck, label: dojoName(d.key), team: d.team }; })
      .concat([1, 10, 50, 100].map(byRank).filter(Boolean).map(function (x) { return { id: x.deck, label: "랭커 " + x.rank + "위", team: x.team }; }))
      .concat(myTop ? [{ id: myTop.deck, label: "내 구단 최고 " + myTop.rank + "위", team: myTop.team }] : []);
    return (<div className="rcd-stack">
      <div className="rcd-card"><h3>{"🎯 연습경기"}<small>{"아무 상대와 · 횟수 제한 없음 · 도장 진행엔 안 들어가요"}</small></h3>
        <div className="rcd-dim" style={{ fontSize: 12, marginBottom: 6 }}>{"상대 고르기"}</div>
        <div className="rcd-qp">{quick.map(function (q) { return <button key={q.label} type="button" aria-pressed={q.id === id} onClick={function () { setPrac(q.id); }}><TeamBar team={q.team} h={11} w={4} />{q.label}</button>; })}</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
          <select className="rcd-sel" value={id || ""} onChange={function (e) { setPrac(e.target.value); }} aria-label="연습 상대 — 전체 목록">
            <optgroup label="도장 주인">{list.dojos.map(function (d) { return <option key={d.deck} value={d.deck}>{dojoName(d.key) + " · " + d.team + " · " + num(d.tot)}</option>; })}</optgroup>
            <optgroup label={"랭커 덱(in100 시즌 " + list.season + ")"}>{pr.map(function (x) { return <option key={x.deck} value={x.deck}>{x.rank + "위 " + x.team + " · " + num(x.tot)}</option>; })}</optgroup>
          </select>
          {o ? <span style={{ fontSize: 13 }}><TeamBar team={o.team} /><b>{o.label}</b><span className="rcd-mut rcd-num">{" · TOTAL " + num(o.tot)}</span></span> : null}
        </div>
      </div>
      <div className="rcd-grid rcd-g2" style={{ alignItems: "stretch" }}>
        <button type="button" className="rcd-mode" disabled={!ready || !!busy || !o} onClick={function () { practiceOne(id); }}>
          <span className="ic">{"📺"}</span><span style={{ minWidth: 0 }}><b>{"1경기 중계"}</b>
            <span className="ds">{"문자 중계(1x · 2x · 4x) · 상황판 · 승리 확률 그래프 · 박스스코어 · 명장면. 선발은 양쪽에서 무작위 한 명."}</span><em>{"기록 · 업적에 들어가요"}</em></span></button>
        <button type="button" className="rcd-mode" disabled={!ready || !!busy || !o} onClick={function () { practiceMany(id); }}>
          <span className="ic">{"📊"}</span><span style={{ minWidth: 0 }}><b>{RC.manyN + "경기 분석"}</b>
            <span className="ds">{"같은 상대와 " + RC.manyN + "번 — 승률 · 점수 차 분포 · 어워드 · 약한 고리 · 진기록 · 선수 합계."}</span><em>{"분석이라 기록엔 안 들어가요"}</em></span></button>
      </div>
    </div>);
  }
  function renderMany() {
    var r = many.r, o = many.o, n = r.n || RC.manyN;
    var ms = r.margins || {}, ks = Object.keys(ms).map(Number).sort(function (a, b) { return a - b; }), mx = Math.max.apply(null, ks.map(function (k) { return ms[k]; }).concat([1]));
    var W = 420, H = 150;
    var bats = Object.keys(r.batters || {}).map(function (k) { return Object.assign({ name: k }, r.batters[k]); });
    var pits = Object.keys(r.pitchers || {}).map(function (k) { return Object.assign({ name: k }, r.pitchers[k]); });
    var aw = manyAwards(r, deck);   /* 🏆 어워드 · 🔧 약한 고리 · ✨ 진기록(12-10 — '자주 켜진 내 스킬' 대신) */
    return (<div className="rcd-stack">
      <div className="rcd-card">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <button type="button" className="rcd-btn g sm" onClick={function () { go({ k: "practice" }); }}>{"← 연습경기"}</button>
          <b style={{ fontSize: 16 }}>{n + "경기 분석 · " + o.label}</b></div>
        <div className="rcd-hero"><div className="rcd-big big" style={{ color: wrColor(r.wr) }}>{pct(r.wr)}</div>
          <div><div style={{ fontSize: 15, fontWeight: 900 }}>{oddsWord(r.wr)}</div>
            <div className="rcd-mut rcd-num" style={{ fontSize: 12.5 }}>{r.w + "승 " + r.l + "패 " + r.d + "무 · 오차 ±" + pct(r.wr_se, 1) + " · 평균 " + (r.runs_for || 0).toFixed(1) + " : " + (r.runs_against || 0).toFixed(1) + " · 1점 차 " + pct((r.one_run || 0) / n)}</div>
            <div className="rcd-dim" style={{ fontSize: 11.5 }}>{"5판 3승이라면 성공 확률 " + pctC(clearProb(r.w / n)) + " · 기대 " + (r.w / n * RC.games).toFixed(1) + "승"}</div></div></div>
      </div>
      <div className="rcd-grid rcd-g2">
        <div className="rcd-card"><h3>{"점수 차 분포"}<small>{"오른쪽 = 이김"}</small></h3>
          <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto" }} role="img" aria-label="점수 차 분포">{ks.map(function (k, i) {
            var h = ms[k] / mx * 108, bw = (W - 28) / Math.max(1, ks.length), x = 14 + i * bw;
            return (<g key={k}><rect x={x} y={120 - h} width={Math.max(2, bw - 3)} height={h} rx="2" fill={k > 0 ? "var(--rc-good)" : k < 0 ? "var(--rc-bad)" : "var(--td)"} opacity=".85"><title>{(k > 0 ? "+" + k : k) + "점 차 — " + ms[k] + "경기"}</title></rect>
              {k % 2 === 0 ? <text x={x + bw / 2 - 1} y="136" fill="var(--td)" fontSize="10" textAnchor="middle" fontFamily="var(--m)">{k > 0 ? "+" + k : k}</text> : null}</g>);
          })}<text x="14" y="148" fill="var(--td)" fontSize="10">{"← 진 점수 차"}</text><text x={W - 14} y="148" fill="var(--td)" fontSize="10" textAnchor="end">{"이긴 점수 차 →"}</text></svg>
        </div>
        <div className="rcd-card"><h3>{"🏆 " + n + "경기 어워드"}<small>{"이 상대와 " + n + "경기 — 시즌처럼"}</small></h3>
          {aw.awards.length ? <div className="rcd-aw">{aw.awards.map(function (x) {
            return (<div key={x.k} className={"rcd-awc" + (x.k === "mvp" ? " mvp" : "")}>
              <span className="ic" aria-hidden="true">{x.icon}</span>
              <div style={{ minWidth: 0 }}><small>{x.t}</small><b>{nm(x.who)}</b><span className="v rcd-num">{x.v}</span>{x.sub ? <span className="s">{x.sub}</span> : null}</div></div>);
          })}</div> : <div className="rcd-mut" style={{ fontSize: 13 }}>{"기록이 모자라요"}</div>}
        </div>
      </div>
      <div className="rcd-grid rcd-g2">
        <div className="rcd-card"><h3>{"🔧 약한 고리"}<small>{"이 상대에게 가장 아쉬웠던 자리 — 바꿔 보고 다시 " + n + "경기"}</small></h3>
          {aw.weak.length ? <div className="rcd-stack" style={{ gap: 8 }}>{aw.weak.map(function (x) {
            return (<div key={x.k} className="rcd-wk">
              <span className="tg">{x.t}</span>
              <div style={{ minWidth: 0 }}>{x.who && x.k !== "pen" ? <b>{nm(x.who)}</b> : null}{x.pos ? <span className="rcd-dim">{" " + (POS_SHORT[x.pos] || x.pos)}</span> : null}
                <div className="rcd-num" style={{ fontSize: 12.5 }}><span style={{ color: "var(--rc-bad)", fontWeight: 800 }}>{x.v}</span><span className="rcd-dim">{x.ref ? " · " + x.ref : ""}</span></div>
                {x.k === "pen" && x.worst ? <div className="rcd-dim" style={{ fontSize: 11.5 }}>{x.worst + " — " + nm(x.who)}</div> : null}</div></div>);
          })}{p.onGoLineup ? <button type="button" className="rcd-btn g sm" style={{ alignSelf: "flex-start" }} onClick={p.onGoLineup}>{"라인업에서 바꾸기 ›"}</button> : null}</div>
            : <div className="rcd-mut" style={{ fontSize: 13 }}>{"기록이 모자라요"}</div>}
        </div>
        <div className="rcd-card"><h3>{"✨ 진기록"}<small>{n + "경기 동안 나온 드문 장면"}</small></h3>
          {aw.rare.length ? <div className="rcd-stack" style={{ gap: 6 }}>{aw.rare.map(function (x) {
            return (<div key={x.kind} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 8, alignItems: "baseline", fontSize: 13 }}>
              <span><b>{x.kind}</b>{x.who.length ? <span className="rcd-mut">{" — " + x.who.slice(0, 4).map(function (w) { return nm(w[0]) + (w[1] > 1 ? " " + w[1] : ""); }).join(" · ") + (x.who.length > 4 ? " 외" : "")}</span> : null}</span>
              <b className="rcd-num" style={{ color: "var(--acc)" }}>{"×" + x.n}</b></div>);
          })}</div> : <div className="rcd-mut" style={{ fontSize: 13, lineHeight: 1.6 }}>{"이번 " + n + "경기엔 진기록이 없었어요 — 완봉 · 사이클링 히트 · 만루홈런 · 15탈삼진 · 큰 역전승 같은 장면이 나오면 여기 모여요"}</div>}
        </div>
      </div>
      <div className="rcd-card"><h3>{"타자 합계"}<small>{n + "경기"}</small></h3>
        <SortTable rows={bats} sort="ops" cols={[
          ["nm", "선수", null, function (x) { return <b>{nm(x.name)}</b>; }],
          ["pa", "타석", function (x) { return x.PA; }, function (x) { return x.PA; }],
          ["avg", "타율", function (x) { return x.AVG; }, function (x) { return f3(x.AVG); }],
          ["obp", "출루율", function (x) { return x.OBP; }, function (x) { return f3(x.OBP); }],
          ["slg", "장타율", function (x) { return x.SLG; }, function (x) { return f3(x.SLG); }],
          ["ops", "OPS", function (x) { return x.OPS; }, function (x) { return f3(x.OPS); }, false, "출루율 + 장타율"],
          ["hr", "홈런", function (x) { return x.HR; }, function (x) { return x.HR; }],
          ["rbi", "타점", function (x) { return x.RBI; }, function (x) { return x.RBI; }],
          ["bb", "볼넷", function (x) { return x.BB; }, function (x) { return x.BB; }],
          ["k", "삼진", function (x) { return x.K; }, function (x) { return x.K; }]]} />
      </div>
      <div className="rcd-card"><h3>{"투수 합계"}<small>{n + "경기"}</small></h3>
        <SortTable rows={pits} sort="ip" cols={[
          ["nm", "선수", null, function (x) { return <b>{nm(x.name)}</b>; }],
          ["g", "경기", function (x) { return x.G; }, function (x) { return x.G; }],
          ["ip", "이닝", function (x) { return x.outs; }, function (x) { return ipText(x.outs); }],
          ["era", "평균자책", function (x) { return x.outs ? -x.ERA : null; }, function (x) { return x.outs ? f2(x.ERA) : "—"; }],
          ["k", "삼진", function (x) { return x.k; }, function (x) { return x.k; }],
          ["bb", "볼넷", function (x) { return x.bb; }, function (x) { return x.bb; }],
          ["hr", "피홈런", function (x) { return x.hr; }, function (x) { return x.hr; }]]} />
      </div>
    </div>);
  }

  /* ── 기록 ── */
  function renderRecords() {
    var rec = st.rec, g = rec.g, py = pythag(rec.rf, rec.ra), dec = rec.w + rec.l, xw = py !== null ? py * dec : null;
    var bats = Object.keys(rec.bat).map(function (k) { return Object.assign({ name: k, c: batCalc(rec.bat[k]) }, rec.bat[k]); });
    var pits = Object.keys(rec.pit).map(function (k) { return Object.assign({ name: k, c: pitCalc(rec.pit[k]) }, rec.pit[k]); });
    var teams = Object.keys(rec.byTeam).map(function (t) { return Object.assign({ team: t }, rec.byTeam[t]); }).sort(function (a, b) { return (b.w + b.l + b.d) - (a.w + a.l + a.d); });
    var best = rec.best || {}, sk = rec.streak || {}, pr = st.pred || {};
    var hero = bats.concat(pits).filter(function (x) { return typeof x.WPA === "number"; }).sort(function (a, b) { return b.WPA - a.WPA; })[0];
    var hofCell = function (label, b, unit) {   /* 두 줄 — 누가 / 상대 · 날짜 (한 줄이면 폰에서 잘렸다) */
      return (<div key={label}><small>{label}</small><b>{b ? b.v + unit : "—"}</b>
        {b ? <React.Fragment><span>{b.who ? nm(b.who) : b.opp ? "vs " + b.opp : ""}</span><span>{(b.who && b.opp ? "vs " + b.opp + " · " : "") + when(b.at)}</span></React.Fragment> : <span>{"아직 없음"}</span>}</div>);
    };
    return (<div className="rcd-stack">
      <RecentGames st={st} mob={mob} onPlay={GFX_ON ? function (vg, title, ros) { setGfx({ game: vg.game, n: vg.n, title: title, meTeam: (ros && ros[0] && ros[0].club) || "", oppTeam: (ros && ros[1] && ros[1].club) || "" }); } : null} />
      <div className="rcd-card"><h3>{"내 기록"}<small>{"도장 시리즈 · 연습 1경기 합계 (100경기 분석은 빼요)"}</small></h3>
        <div className="rcd-kv">
          <div><small>{"경기 · 승률"}</small><b>{g}</b>{" "}<span className="rcd-mut rcd-num">{dec ? f3(rec.w / dec) : ""}</span></div>
          <div><small>{"승 · 패 · 무"}</small><b style={{ fontSize: 19 }}>{rec.w + " · " + rec.l + " · " + rec.d}</b></div>
          <div><small>{"득점 · 실점(경기당)"}</small><b style={{ fontSize: 19 }}>{g ? (rec.rf / g).toFixed(2) + " · " + (rec.ra / g).toFixed(2) : "—"}</b></div>
          <div title="득점^1.83 / (득점^1.83 + 실점^1.83) — 득실로 본 기대 승률"><small>{"득실로 본 승률 · 운"}</small><b style={{ fontSize: 19 }}>{py !== null ? f3(py) : "—"}</b>{xw !== null ? <span className="rcd-num" style={{ fontSize: 12, color: rec.w - xw >= 0 ? "var(--rc-good)" : "var(--rc-bad)" }}>{" " + (rec.w - xw >= 0 ? "▲" : "▼") + Math.abs(rec.w - xw).toFixed(1) + "승"}</span> : null}</div>
        </div>
        {g ? <div className="rcd-mut" style={{ fontSize: 12.5, marginTop: 8 }}>{xw !== null ? (Math.abs(rec.w - xw) < 1 ? "득실만큼 이겼어요 — 운은 보통" : rec.w > xw ? "득실보다 " + (rec.w - xw).toFixed(1) + "승 더 — 접전에 강했어요(운도 따랐고요)" : "득실보다 " + (xw - rec.w).toFixed(1) + "승 덜 — 접전에서 운이 없었어요") : ""}</div> : null}
      </div>
      <div className="rcd-card"><h3>{"🏛 명예의 전당"}<small>{"한 경기 최고 기록 · 연승 · 예측"}</small></h3>
        <div className="rcd-hof">
          {hofCell("한 경기 최다 홈런(선수)", best.hr, "개")}
          {hofCell("한 경기 최다 안타(선수)", best.hit, "개")}
          {hofCell("한 경기 최다 탈삼진(투수)", best.k, "개")}
          {hofCell("한 경기 최다 득점", best.runs, "점")}
          {hofCell("가장 큰 점수 차 승리", best.margin, "점 차")}
          {(function () { var b = best.wpa; return (<div key="wpa"><small>{"한 경기 최고 WPA"}</small><b>{b ? wpaTxt(b.v) : "—"}</b>{b ? <React.Fragment><span>{nm(b.who)}</span><span>{(b.opp ? "vs " + b.opp + " · " : "") + when(b.at)}</span></React.Fragment> : <span>{"아직 없음"}</span>}</div>); })()}
          <div><small>{"최다 연승"}</small><b>{(sk.best || 0) + "연승"}</b><span>{"지금 " + (sk.cur || 0) + "연승 중"}</span></div>
          <div><small>{"🔮 승부 예측"}</small><b>{(pr.hit || 0) + " / " + (pr.n || 0)}</b><span>{pr.n ? "적중률 " + pct(pr.hit / pr.n) + " · 최다 " + (pr.best || 0) + "번 연속" : "도장 도전 때 맞혀 보세요"}</span></div>
          <div><small>{"엔진으로 본 실력"}</small><b>{myRank ? myRank.text : "—"}</b><span>{"도장 6곳 이길 확률로 본 추정"}</span></div>
        </div>
      </div>
      <div className="rcd-grid rcd-g2">
        <div className="rcd-card"><h3>{"도장별"}<small>{"시즌 " + list.season}</small></h3>
          <div className="rcd-scroll"><table className="rcd-t"><thead><tr><th className="l">{"도장"}</th><th>{"도전"}</th><th>{"격파"}</th><th>{"가장 좋은 시리즈"}</th><th>{"첫 격파"}</th></tr></thead>
            <tbody>{DOJO_KEYS.map(function (k) { var x = st.dojo[k] || {}; return (<tr key={k}><td className="l"><b>{dojoShort(k)}</b></td><td>{x.runs || 0}</td><td>{x.wins || 0}</td><td>{x.best ? x.best[0] + "승 " + x.best[1] + "패" : "—"}</td><td>{x.cleared ? when(x.cleared) + (x.clearTry ? " (" + x.clearTry + "번째)" : "") : "—"}</td></tr>); })}</tbody></table></div>
          {Object.keys(st.past || {}).length ? <div className="rcd-dim" style={{ fontSize: 12, marginTop: 8 }}>{"지난 시즌: " + Object.keys(st.past).map(function (se) { return "시즌 " + se + " " + ((st.past[se].cleared || []).length) + "/6 격파"; }).join(" · ")}</div> : null}
        </div>
        <div className="rcd-card"><h3>{"상대 구단별"}</h3>
          {teams.length ? (<div className="rcd-stack" style={{ gap: 6 }}>{teams.map(function (t) {
            var n2 = t.w + t.l; return (<div key={t.team} style={{ display: "grid", gridTemplateColumns: "70px minmax(0,1fr) 92px", gap: 8, alignItems: "center", fontSize: 13 }}>
              <span><TeamBar team={t.team} />{t.team}</span><div className="rcd-bar"><i style={{ width: (n2 ? t.w / n2 : 0) * 100 + "%", background: "var(--rc-good)" }} /></div>
              <span className="rcd-num" style={{ textAlign: "right", fontSize: 12 }}>{t.w + "승 " + t.l + "패" + (t.d ? " " + t.d + "무" : "")}</span></div>); })}</div>)
            : <div className="rcd-mut" style={{ fontSize: 13 }}>{"아직 경기 기록이 없어요"}</div>}
        </div>
      </div>
      {hero ? (<div className="rcd-say">{"🦸 "}<b>{"클러치 히어로 — " + nm(hero.name)}</b>{" 통산 WPA " + wpaTxt(hero.WPA) + " — 승리 확률을 가장 많이 올린 선수예요" + (hero.PA !== undefined ? " (타석 " + hero.PA + ")" : " (" + ipText(hero.outs) + "이닝)")}</div>) : null}
      <div className="rcd-card"><h3>{"타격"}<small>{"OPS+ 100 = 랭커 평균 · WPA = 승리 확률을 올린 몫 · 머리를 누르면 정렬"}</small></h3>
        {bats.length ? <SortTable rows={bats} sort="ops" cols={[
          ["nm", "선수", null, function (x) { return <span><b>{nm(x.name)}</b> <span className="rcd-dim">{POS_SHORT[x.pos] || x.pos || ""}</span></span>; }],
          ["g", "경기", function (x) { return x.G; }, function (x) { return x.G; }],
          ["pa", "타석", function (x) { return x.PA; }, function (x) { return x.PA; }],
          ["avg", "타율", function (x) { return x.c.avg; }, function (x) { return f3(x.c.avg); }],
          ["obp", "출루율", function (x) { return x.c.obp; }, function (x) { return f3(x.c.obp); }],
          ["slg", "장타율", function (x) { return x.c.slg; }, function (x) { return f3(x.c.slg); }],
          ["ops", "OPS", function (x) { return x.c.ops; }, function (x) { return f3(x.c.ops); }, false, "출루율 + 장타율"],
          ["opsp", "OPS+", function (x) { return x.c.opsP; }, function (x) { return x.c.opsP === null ? "—" : x.c.opsP; }, false, "랭커 평균 = 100 (출루율 · 장타율을 랭커 평균과 견줌)"],
          ["wpa", "WPA", function (x) { return x.WPA; }, function (x) { return wpaTxt(x.WPA); }, false, "승리 확률을 얼마나 올렸나(통산) — 1.00 = 한 경기를 혼자 이긴 몫"],
          ["hr", "홈런", function (x) { return x.HR; }, function (x) { return x.HR; }],
          ["rbi", "타점", function (x) { return x.RBI; }, function (x) { return x.RBI; }],
          ["bbp", "볼넷%", function (x) { return x.c.bbp; }, function (x) { return pct(x.c.bbp, 1); }],
          ["kp", "삼진%", function (x) { return x.c.kp === null ? null : -x.c.kp; }, function (x) { return pct(x.c.kp, 1); }],
          ["babip", "BABIP", function (x) { return x.c.babip; }, function (x) { return f3(x.c.babip); }, false, "인플레이 타구 타율 — 운의 척도(랭커 평균 " + f3(RC_LG.babip) + ")"],
          ["sb", "도루", function (x) { return x.SB; }, function (x) { return x.SB || 0; }]]} /> : <div className="rcd-mut" style={{ fontSize: 13 }}>{"경기를 치르면 쌓여요"}</div>}
      </div>
      <div className="rcd-card"><h3>{"투구"}<small>{"FIP = 수비 빼고 투수 몫만 본 평균자책"}</small></h3>
        {pits.length ? <SortTable rows={pits} sort="ip" cols={[
          ["nm", "선수", null, function (x) { return <span><b>{nm(x.name)}</b> <span className="rcd-dim">{x.role === "SP" ? "선발" : x.role === "CP" ? "마무리" : "중계"}</span></span>; }],
          ["g", "경기", function (x) { return x.G; }, function (x) { return x.G; }],
          ["ip", "이닝", function (x) { return x.outs; }, function (x) { return ipText(x.outs); }],
          ["era", "평균자책", function (x) { return x.c.era === null ? null : -x.c.era; }, function (x) { return f2(x.c.era); }],
          ["fip", "FIP", function (x) { return x.c.fip === null ? null : -x.c.fip; }, function (x) { return f2(x.c.fip); }, false, "(13홈런 + 3볼넷 − 2삼진) / 이닝 + 랭커 상수 " + RC_LG.fipC],
          ["whip", "WHIP", function (x) { return x.c.whip === null ? null : -x.c.whip; }, function (x) { return f2(x.c.whip); }, false, "이닝당 출루 허용(안타 + 볼넷)"],
          ["k9", "K/9", function (x) { return x.c.k9; }, function (x) { return f2(x.c.k9); }],
          ["wpa", "WPA", function (x) { return x.WPA; }, function (x) { return wpaTxt(x.WPA); }, false, "승리 확률을 얼마나 지켰나(통산)"],
          ["wl", "승-패", function (x) { return x.W; }, function (x) { return x.W + "-" + x.L; }],
          ["sv", "세 · 홀", function (x) { return x.S + x.HLD; }, function (x) { return x.S + " · " + x.HLD; }]]} /> : <div className="rcd-mut" style={{ fontSize: 13 }}>{"경기를 치르면 쌓여요"}</div>}
      </div>
      <div className="rcd-card"><h3>{"용어"}<small>{"랭커 평균 = 시즌 243 구단별 대표 in100 덱 10팀을 엔진으로 144경기씩 돌린 리그"}</small></h3>
        <div className="rcd-gloss">
          <div><b>{"OPS+"}</b>{" — OPS 를 랭커 평균 100 으로. 120 이면 평균보다 20% 잘 침"}</div>
          <div><b>{"BABIP"}</b>{" — 인플레이 타구가 안타가 된 비율. 평균(" + f3(RC_LG.babip) + ")보다 크게 높으면 운도 따른 것"}</div>
          <div><b>{"FIP"}</b>{" — 홈런 · 볼넷 · 삼진만으로 본 평균자책. 평균자책보다 낮으면 수비 · 운이 나빴던 것"}</div>
          <div><b>{"WHIP"}</b>{" — 이닝마다 내보낸 주자(안타 + 볼넷)"}</div>
          <div><b>{"WPA"}</b>{" — 승리 확률을 얼마나 올렸나. 시리즈 MVP · 클러치 히어로를 이걸로 뽑아요"}</div>
          <div><b>{"득실로 본 승률"}</b>{" — 득점 · 실점만으로 본 기대 승률(피타고리안). 실제 승수와의 차이 = 운"}</div>
        </div>
      </div>
    </div>);
  }

  /* ── 업적 ── */
  function renderAch() {
    var doneN = ACH.filter(function (a) { return st.ach[a[0]]; }).length;
    return (<div className="rcd-card"><h3>{"업적 도감"}<small>{doneN + " / " + ACH.length + " · 일반 · 희귀 · 전설"}</small><span className="r rcd-dim" style={{ fontSize: 11.5 }}>{"연속 도전 " + dayStreak(st.days) + "일째"}</span></h3>
      {ACH_GROUP.map(function (gr) {
        var items = ACH.slice(gr[1], gr[2]), dn = items.filter(function (a) { return st.ach[a[0]]; }).length;
        return (<div key={gr[0]} style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 900, color: "var(--t2)", margin: "4px 0 8px" }}>{gr[0] + " · " + dn + " / " + items.length}</div>
          <div className="rcd-ach">{items.map(function (a) {
            var on = !!st.ach[a[0]], pr = achProgress(st, a);
            return (<div key={a[0]} className={"rcd-ac" + (on ? " done" : " off")}><div className="ic">{on ? a[1] : "🔒"}</div>
              <div style={{ minWidth: 0, flex: 1 }}><b>{a[2]}</b><span>{a[3]}</span>
                <span style={{ color: RARE_COLOR[a[4]], fontWeight: 800, fontSize: 10.5, marginTop: 3 }}>{a[4] + (on ? " · " + when(st.ach[a[0]]) + " 달성" : "")}</span>
                {!on && pr[1] > 1 ? <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}><div className="rcd-bar" style={{ flex: 1 }}><i style={{ width: (pr[0] / pr[1]) * 100 + "%" }} /></div><span className="rcd-num" style={{ fontSize: 10.5, color: "var(--t2)" }}>{pr[0] + "/" + pr[1]}</span></div> : null}
              </div></div>);
          })}</div></div>);
      })}
    </div>);
  }
}
