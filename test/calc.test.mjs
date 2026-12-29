/* 덱 보정 시트(260814) 대조 회귀 테스트
   실행:  node test/calc.test.mjs
   calc-extract.mjs 는 src/deck-manager.jsx 에서 순수 계산 함수만 뽑아낸 것이다.
   (재생성이 필요하면 시트 분석 스크립트의 mkharness 를 다시 돌린다) */
import {
  pctFromDist, histFromDist, skillDistKey, slotGroupOf, isWinGroupSlot, rpGroupOf, batMult, BAT_MULT, strMult, strRanks, STR_MULT, getRPWeight, rpAppearance, rpOrderMove, rpOrderOf, RP_WEIGHTS, BPC, RP_ALL, BN_ALL, bpcAt, bpcN, rpSlotsOf, bnSlotsOf, bpcReady, bpcListOf, rpNReady, winTacOk, chaseTacOk, bpcFor, rpTactic, rpChaseTactic, rpTacKey, rpTacNorm, rpTacLabel, spMult, rpBudget, SP_MULT, skillSlotHint, skillRoleOf, variantAllowed, pickPaegi, isNatOnlySkill, natSkillMismatch, buffName, skillPickable, canonSkillName, canonPlayerName, playerNameGroup, PLAYER_RENAME, PLAYER_RENAME_BY_TEAM, PLAYER_NAME_GROUPS, choseong, isChoQuery, dexHay, dexScore, buildDexIndex, dexFitsSlot, dexRank, dexSearch, skillAllowedAt, DEFAULT_MAJOR, calcSDBonus, sdPick, buildDist, TRAIN_POINTS, TRAIN_MY_STATS, hasTrainInput, getPercentile, PEAK_SKILLS, PEAK_TRAIN, PEAK_SPEC, PEAK_POT, PEAK_AWK, peakPl, peakSkillSum, peakBuffState,
  __setLiveWeights, __setGlobalPotm, __setSkillData, resolveSkills, DEFAULT_SKILLS, getEnhVal, calcBat, calcPit, getSkillScore,
  getPotScoreByType, awkTypesFor, POT_GRADES_AWK, POT_TYPES_AWK_BAT, POT_TYPES_AWK_PIT,
  potmKey, isPotmFor, getPotmBonus, potmEffect, applyPotmPot, deckPl, getPotmInfo, potmSummary, awakenScore, maxSkillLv, autoSkillLv, effSkillLv, isLvManual, parseHotColdZone, zonesFromRow,
  liveSynCount, LIVE_SYN_TYPES,
  launchAngleReq, launchAngleBonus, launchAngleSkillAdj, launchAngleGain, zonePenalty, getW, makeDeckWriter, cardSetScore, computeLineupSetDeck, detectTeamBuffs, normPlayerSkills,
  ptSkillCount, PT_GROUP_SIZE, PT_GROUPS, PT_MAX_SAME,
  dexAll, setCustomPlayers, isCustomCard, CUSTOM_MAX, mergePl, normPlayerList, hasPtSkill, optimizeSetDeck, SD_TIE_SIDE, SD_YEAR_ROWS,
  skillTableName,
  isSelTeam, sdLeagueOf, matchOne, buildIndex, SD_RULES, SD_ROWS, SD_BAT_ALL, SD_PIT_ALL, suggestDeckTeam, sdSideOf, toDeckFormat, deckLosesAllPlayers, canonJson, normDeck, deckSnap, classifyDeckSave, classifyKeySave, deckShrinkNote, pushAudit,
  isOtherTeam, applyTeamFlags, teamFlagStatAdj, specTrialsOf, specDistKey, cardSetPenalty, parseCardCode,
  LAB_TIERS, distValueAt, labCat, labScale, labPl, PREBUILT_DIST, PREBUILT_SKILL_DIST,
  LAB_GG_BASE, LAB_GG_OWN_BONUS, LAB_FA_MAX, LAB_GG_STEP, LAB_GG_ANTI_MAX, LAB_OS_ANTI_MAX, LAB_OS_BASE, LAB_OS_OWN_BONUS, LAB_OS_STEP, LAB_BPC_IDX, LAB_SET_POINT, LAB_SLOTS,
  LAB_PRESET, KBO_TEAMS, sqName, shareGrade, SHARE_GRADE, sharePot, shareEnh, NO_AWAKEN_CARDS,
  SKILL_POS_LIMIT, SKILL_FIXED_BY_POS, SKILL_ALIAS, ORDER_SKILLS, orderAdjust, orderPl, skillBaseName, shareTrainScore, shareTrainPct, shareSkillPct, labCard, labSdState, labSeatOrder, labBestOrder, labLimits, labYears, labRun,
  lineupLu, lineupOpts, lineupBat, lineupPit, calcLineupTotal, BAT_SLOTS, SP_SLOTS, RP_SLOTS, CP_MULT,
} from './calc-extract.mjs';
import { POS_TRAIN } from './calc-extract.mjs';
import { PLAB_TOPS, PLAB_SRP_TOP, PLAB_POT_CAP, plabPotRule, plabSlotOf, plabCtx, plabUsable, plabScore, plabParts, PEAK_TRAIN as PL_PEAK_TRAIN, getPW as PL_getPW } from './calc-extract.mjs';
import { plabSet, PEAK_SKILLS as PS_PEAK, PEAK_SPEC as PS_SPEC, TRAIN_POINTS as PS_TP, skillPickable as PS_pick, skillAllowedAt as PS_at, variantAllowed as PS_var, isNatOnlySkill as PS_nat } from './calc-extract.mjs';
import { PLAB_SETS } from '../src/player-lab-sets.js';
import { SD_RECENT_YEAR as SD7_Y, sdRangeStarts as SD7_starts, LAB_SP_MAX as SD7_LABMAX, enhOptsOf as GG_opts, GG_AWK_EXT as GG_EXT, awkLv as GG_awk, ENHANCE_LEVELS as GG_LV, manualSkillLv, calcSDBonus as SD7_sdb } from './calc-extract.mjs';
import { DH_SKILL as DH_S, dhSkillName as DH_name, dhPl as DH_pl, pickDhSkill as DH_pick, skillDistHave as DH_have } from './calc-extract.mjs';
import { LEADER_TABLE as L_TABLE, LEADER_STEPS as L_STEPS, LEADER_SELF_BONUS as L_SELF, leaderGains as L_gains, leaderLv as L_lv, computeLineupSetDeck as L_csd, calcSDBonus as L_sdb, calcPit as L_pit, lineupLu as L_lu, velCounts as L_vc, rankTrainMissing as L_rtm } from './calc-extract.mjs';
import { LEADER_MAX_LV as L_MAX } from './calc-extract.mjs';
import { velWeighted as V_velWeighted, velMissing as V_velMissing, getPW as V_getPW, getEnhVal as V_getEnhVal, calcSDBonus as V_calcSDBonus, calcPit as V_calcPit, pitStatScore as V_pitStatScore, CATCH_LEAD_PIT as V_CATCH, v11EditCopy as V_v11EditCopy, applyV11 as V_applyV11, v11WeightsOk as V_v11WeightsOk, rankTrainMissing as V_rankTrainMissing, lineupLu as V_lineupLu, __setSeed as V_setSeed, mergePl as V_mergePl, peakPl as V_peakPl, LAB_STD_FIELDS as V_LAB_STD_FIELDS } from './calc-extract.mjs';
import { LAB_STD_SD, LAB_STD_HOME, labStdCtx, labStdPl, labStdScore, labStdGet, labDeckSlots, SKILL_TAIL_TOPS, PREBUILT_SKILL_TAIL, LAB_USAGE, LAB_USAGE_AT, LAB_BENCH_N, labUseGroup, labUsageList, labNextEmpty, labSetOf, labRealCounts, labPickWarn, labStdSdYear, labStdCtxYear, labStdYearGet, labAutoYears, labFaLimit, labGgLimit, isOldOlstar, cardLvType, OLSTAR_SET_POINTS_OLD, findCard } from './calc-extract.mjs';
import { __setScoreVer, withScoreVer, getPW, PIT_W_V11, SKILLS_V11, MAJOR_V11, CATCH_LEAD_PIT, ctlMissing, applyV11, v11EditCopy, V11_TABLE_VERSION, SKILLS_V11_CODE } from './calc-extract.mjs';
import { RANK_TIER_VERSION, RANK_TIERS_CODE, RANK_OPS, rankTierCheck, rankTiersOf, rankTierOf, rankTierColor, rankTrainMissing } from './calc-extract.mjs';
import { RANK_REC_MAX, rankRecNum, rankRecOk, rankRecIdx, rankRecCmp, rankRecSame, rankRecMake, rankRecPut, rankRecWdl, rankRecGames } from './calc-extract.mjs';
import { bestBatOrder, bestOrderCore, bestLineup, bestLineupSig, BL_SLOTS27, BL_SD_KEYS, blGain } from './calc-extract.mjs';
import { CARD_TYPES, myOrderPut, myOrderMove, myOrderRestore, MY_SORTS, myOrderSort, myLineupRank } from './calc-extract.mjs';
import { BAT_ORDER_W, BAT_ORDER_KEYS, batOrderW, batShare, batShareOf, bestOrderAssign, batOrderRow as batOrderRow2, labBestOrder as labBestOrder2 } from './calc-extract.mjs';
/* 타순 가중치 v2 확정본 (2026-11-20 · 21 사용자 확정, data/batter_weights/타순가중치_확정본_20261120.xlsx) — 시험이 소스와 따로 들고 있는 값 */
const BATW2 = { p: [1.14, 1.16, 1.19, 1.21, 1.16, 1.10, 1.06, 1.01, 0.97], a: [1.20, 1.20, 1.20, 1.19, 1.13, 1.05, 1.02, 1.01, 1.00],
  e: [1.27, 1.25, 1.21, 1.16, 1.09, 1.00, 0.99, 1.00, 1.03], n: [1.22, 1.21, 1.20, 1.18, 1.11, 1.04, 1.02, 1.01, 1.01], etc: [1.18, 1.19, 1.20, 1.19, 1.13, 1.07, 1.04, 1.01, 0.99] };
/* calcBat 결과가 k 번 타순에 설 때의 몫 — 소스의 batShareOf 를 쓰지 않고 화면 능력치(파 · 정 · 선 · 인)와 능력치 가중치로 따로 센다 (nat = 국대에이스로 오른 파워 · 정확) */
const batShareRef = (c, k, nat) => { const w2 = getW(), nb = nat || 0;
  const ab = [(c.power + nb) * w2.p, (c.accuracy + nb) * w2.a, c.eye * w2.e, c.patience * w2.n], etc = c.total - (ab[0] + ab[1] + ab[2] + ab[3]);
  return ab[0] * BATW2.p[k] + ab[1] * BATW2.a[k] + ab[2] * BATW2.e[k] + ab[3] * BATW2.n[k] + etc * BATW2.etc[k]; };

/* 아래 시험들은 v1.1(제구 반영) 이전의 계산을 지킨다 — 구버전(v10) 기준으로 돈다.
   새 점수(v11) 시험은 이 파일 끝의 'v1.1 제구 반영' 칸에 있다 (2026-10-21) */
__setScoreVer('v10');

let pass = 0, fail = 0;
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
function eq(label, got, want, tol) {
  if (near(got, want, tol)) { pass++; console.log(`  ok   ${label}  = ${got}`); }
  else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); }
}

console.log('\n[가중치] 시트 260814 기준');
const w = getW();
eq('파워', w.p, 1.0); eq('정확', w.a, 0.85); eq('선구', w.e, 0.4);
eq('인내', w.n, 0.15);
eq('변화', w.c, 1.05); eq('구위', w.s, 1.35);

console.log('\n[스킬점수] 시트 스킬점수표와 일치해야 한다');
eq('정밀타격 Lv5', getSkillScore('정밀타격', 5, '타자'), 20.7);
eq('정밀타격 Lv10', getSkillScore('정밀타격', 10, '타자'), 40.15);
eq('스위치히터(양타) Lv5', getSkillScore('스위치히터(양타)', 5, '타자'), 21.9);
eq('좌승사자(좌투) Lv10', getSkillScore('좌승사자(좌투)', 10, '선발'), 57.32);
eq('마당쇠(불펜) Lv5', getSkillScore('마당쇠(불펜)', 5, '중계'), 24.45);

console.log('\n[스킬 개명] 구 이름으로도 조회돼야 한다');
eq('철완(지구력140-149) → 철완(140149)', getSkillScore('철완(지구력140-149)', 5, '선발'), getSkillScore('철완(140149)', 5, '선발'));
eq('약속의8회 → 약속의 8회', getSkillScore('약속의8회', 5, '마무리'), getSkillScore('약속의 8회', 5, '마무리'));
eq('오버페이스(중계 카테고리)', getSkillScore('오버페이스', 5, '중계'), getSkillScore('오버페이스(중계)', 5, '중계'));

console.log('\n[이상한 스킬 이름] 표 칸 이름 · 역할 이름이어도 계산이 멈추지 않는다 (2026-10-19 — 스킬 이름이 \'선발\' 로 들어간 덱)');
{
  const okBat = getSkillScore('정밀타격', 5, '타자');
  const okCross = getSkillScore('정밀타격', 5, '선발');
  /* 서버 스킬표처럼 _major(메이저 분류) · potScoresByType 칸이 같이 든 표, 레벨 칸이 빈 스킬 하나 */
  const live = Object.assign({}, DEFAULT_SKILLS, {
    _major: { '타자': { '정밀타격': true }, '선발': { '집념': true }, '중계': {}, '마무리': {} },
    potScoresByType: { '풀스윙': { S: 3, A: 2 } },
    '타자': Object.assign({}, DEFAULT_SKILLS['타자'], { '빈칸스킬': [10, null, 12] }) });
  __setSkillData(live);
  eq('스킬 이름이 선발 이면 0점 (예전엔 _major.선발 을 읽다 멈췄다)', getSkillScore('선발', 6, '선발'), 0);
  eq('타자 도 0점', getSkillScore('타자', 6, '타자'), 0);
  eq('표 칸 이름 _major 도 0점', getSkillScore('_major', 6, '선발'), 0);
  eq('잠재력 이름(풀스윙)을 스킬 값으로 읽지 않는다', getSkillScore('풀스윙', 5, '타자'), 0);
  eq('constructor 같은 이름도 0점', getSkillScore('constructor', 5, '타자'), 0);
  eq('레벨 칸이 비면 그 레벨은 0점', getSkillScore('빈칸스킬', 6, '타자'), 0);
  eq('빈칸 스킬도 다른 레벨은 그대로', getSkillScore('빈칸스킬', 7, '타자'), 12);
  eq('정상 스킬은 그대로', getSkillScore('정밀타격', 5, '타자'), okBat);
  eq('다른 역할 표 교차 조회도 그대로', getSkillScore('정밀타격', 5, '선발'), okCross);
  let threw = 0;
  try { calcPit({ role: '투수', position: '선발', change: 100, stuff: 100, cardType: '시즌', sLvManual: true }, { skill1: '선발', s1Lv: 6 }, null); } catch (e) { threw = 1; }
  eq('스킬 이름이 선발 인 투수도 점수가 나온다', threw, 0);
  __setSkillData(null);
  eq('표를 되돌리면 기본 표', getSkillScore('정밀타격', 5, '타자'), okBat);
}

console.log('\n[라이브 시너지] 라이브 · 국가대표 · 올스타 합쳐 7장 (2026-10-19 사용자 확인 — 올스타도 센다)');
{
  eq('세는 카드 종류 셋 (라이브 · 국가대표 · 올스타)', LIVE_SYN_TYPES.join(',') === '라이브,국가대표,올스타' ? 1 : 0, 1);
  eq('라이브 3 · 국대 2 · 올스타 2 = 7', liveSynCount({ '라이브': 3, '국가대표': 2, '올스타': 2 }), 7);
  eq('다른 종류는 안 센다', liveSynCount({ '골든글러브': 9, '임팩트': 4, '라이브': 1 }), 1);
  eq('빈 값도 0', liveSynCount(null), 0);
  const pl = { role: '타자', cardType: '골든글러브', name: 'ㅇ', power: 100, accuracy: 100, eye: 100, patience: 100 };
  const sdOf = (c) => ({ teamName: '롯데', _synCounts: c });
  const p7 = calcSDBonus(pl, 'DH', sdOf({ '라이브': 3, '국가대표': 2, '올스타': 2 }), 0).p;
  const p6 = calcSDBonus(pl, 'DH', sdOf({ '라이브': 3, '국가대표': 2, '올스타': 1 }), 0).p;
  eq('올스타를 넣어 7장이면 라이브 시너지 — 파워 +1', p7 - p6, 1);
  const pOld = calcSDBonus(pl, 'DH', sdOf({ '라이브': 4, '국가대표': 3 }), 0).p;
  eq('라이브 4 · 국대 3 은 예전처럼 켜진다', pOld - p6, 1);
  const pOff = calcSDBonus(pl, 'DH', Object.assign(sdOf({ '라이브': 3, '국가대표': 2, '올스타': 2 }), { synLive: false }), 0).p;
  eq('직접 끈 값은 그대로 따른다', p7 - pOff, 1);
}

console.log('\n[발사각] 2026-10-19 수치 — 필요파워 13~16도 162 · 17도 165 · 18도 168 · 1도마다 +3 / 스킬 보정 45점 +1 · 3점마다 +1 / 보너스 13~14도 +3 · 15~18도 +7 · 19도~ +5');
eq('발사각 12 → 미달(null)', launchAngleReq(12) === null ? 1 : 0, 1);
eq('발사각 13 필요파워', launchAngleReq(13), 162);
eq('발사각 16 필요파워', launchAngleReq(16), 162);
eq('발사각 17 필요파워', launchAngleReq(17), 165);
eq('발사각 18 필요파워', launchAngleReq(18), 168);
eq('발사각 20 필요파워', launchAngleReq(20), 174);
eq('발사각 22 필요파워', launchAngleReq(22), 180);
eq('발사각 12 보너스', launchAngleBonus(12), 0);
eq('발사각 13 보너스', launchAngleBonus(13), 3);
eq('발사각 14 보너스', launchAngleBonus(14), 3);
eq('발사각 15 보너스', launchAngleBonus(15), 7);
eq('발사각 18 보너스', launchAngleBonus(18), 7);
eq('발사각 19 보너스', launchAngleBonus(19), 5);
eq('발사각 30 보너스', launchAngleBonus(30), 5);
eq('스킬 44.99 → 보정 0', launchAngleSkillAdj(44.99), 0);
eq('스킬 45 → 보정 1', launchAngleSkillAdj(45), 1);
eq('스킬 47.99 → 보정 1', launchAngleSkillAdj(47.99), 1);
eq('스킬 48 → 보정 2', launchAngleSkillAdj(48), 2);
eq('스킬 51 → 보정 3', launchAngleSkillAdj(51), 3);
eq('스킬 60 → 보정 6', launchAngleSkillAdj(60), 6);
eq('세 스킬 합의 소수 오차(47.9999999)는 48 로 본다', launchAngleSkillAdj(47.9999999), 2);
eq('스킬 없음 → 보정 0', launchAngleSkillAdj(undefined), 0);
eq('파워 미달이면 0', launchAngleGain(20, 173), 0);
eq('파워 충족이면 지급', launchAngleGain(20, 174), 5);
eq('예시 최정 — 스킬 51 · 파워 177 · 22도 → +5', launchAngleGain(22, 177, 51), 5);
eq('예시 올스틴 — 스킬 60 · 파워 156 · 14도 → +3', launchAngleGain(14, 156, 60), 3);
eq('보정이 모자라면 0 — 스킬 50(+2) · 파워 177 · 22도', launchAngleGain(22, 177, 50), 0);
eq('15도 파워 162 → +7', launchAngleGain(15, 162, 0), 7);
eq('16도 파워 161 → 0 (예전 160 문턱보다 2 올랐다)', launchAngleGain(16, 161, 0), 0);

console.log('\n[핫콜존 파싱] 선수도감 양식의 「핫콜존」 칸 (흰=흰존, 파=콜존)');
/* 실제 파일에 나온 20가지 형식을 모두 확인한다 */
const hz = (v) => { const r = parseHotColdZone(v); return r.whiteZone * 10 + r.coldZone; };  /* 흰*10+콜 로 압축 비교 */
eq('빈칸', hz(''), 0);
eq('null', hz(null), 0);
eq('"0"', hz('0'), 0);
eq('숫자 0', hz(0), 0);
eq('흰1', hz('흰1'), 10);
eq('흰4', hz('흰4'), 40);
eq('파1', hz('파1'), 1);
eq('파5', hz('파5'), 5);
eq('파1흰1', hz('파1흰1'), 11);
eq('파2흰2', hz('파2흰2'), 22);
eq('파1흰3', hz('파1흰3'), 31);
eq('파3흰1', hz('파3흰1'), 13);
eq('파4흰2', hz('파4흰2'), 24);
eq('공백 섞임', hz(' 파2 흰1 '), 12);
/* 감점으로 이어지는지 */
eq('파2흰1 감점 = -7.5', zonePenalty(parseHotColdZone('파2흰1')), -7.5);
eq('흰3 감점 = -4.5', zonePenalty(parseHotColdZone('흰3')), -4.5);

console.log('\n[양식 호환] 「핫콜존」 한 칸이든 「흰존」·「콜존」 두 칸이든 받는다');
const zr = (row) => { const r = zonesFromRow(row); return r.whiteZone * 10 + r.coldZone; };
eq('핫콜존 한 칸', zr({ '핫콜존': '파1흰2' }), 21);
eq('흰존/콜존 두 칸', zr({ '흰존': 2, '콜존': 1 }), 21);
eq('두 칸이 있으면 우선', zr({ '흰존': 3, '콜존': 0, '핫콜존': '파9흰9' }), 30);
eq('흰존만 있어도 동작', zr({ '흰존': 4 }), 40);
eq('콜존만 있어도 동작', zr({ '콜존': 2 }), 2);
eq('둘 다 비면 핫콜존으로', zr({ '흰존': '', '콜존': '', '핫콜존': '흰1' }), 10);
eq('아무것도 없으면 0', zr({}), 0);

console.log('\n[흰존/콜존] 흰존 -1.5, 콜존 -3');
eq('흰존 2 · 콜존 1', zonePenalty({ whiteZone: 2, coldZone: 1 }), -6);
eq('없으면 0', zonePenalty({}), 0);

console.log('\n[calcBat] 손계산 대조');
/* 파워200 정확100 선구50, 좌타, 발사각20, 흰존2 콜존1, 강화없음, 스킬없음
   200*1.0 + 100*0.85 + 50*0.4 = 305
   좌타 -4 → 301 / 존 -6 → 295 / 발사각 +5 → 300   (좌타 감점은 2026-10-12 에 2.5 → 4)
   발사각 20도 필요파워는 2026-10-19 에 172 → 174, 19도 이상 보너스는 그대로 +5 */
const batL = calcBat(
  { hand: '좌', power: 200, accuracy: 100, eye: 50, launchAngle: 20, whiteZone: 2, coldZone: 1, cardType: '시즌' },
  {}, null);
eq('좌타 종합', batL.total, 300);
eq('발사각 필요파워', batL.laReq, 174);
eq('발사각 획득', batL.laGain, 5);
eq('스킬 없음 → 보정 0', batL.laAdj, 0);

/* calcBat 이 스킬점수로 보정하는지 — 파워 177 · 22도 · 스킬 51점(수동 레벨)이면 필요파워 180 을 보정 +3 으로 넘는다 */
{
  const sk51 = (() => {
    /* 스킬 표에서 세 스킬 합이 51~54 가 되는 조합을 고른다 (표가 바뀌어도 시험이 깨지지 않게) */
    const names = Object.keys(DEFAULT_SKILLS['타자'] || {}).filter((n) => !/타순/.test(n));
    for (const a of names) for (const b of names) for (const c of names) {
      if (a >= b || b >= c) continue;
      const t = getSkillScore(a, 5, '타자') + getSkillScore(b, 5, '타자') + getSkillScore(c, 5, '타자');
      if (t >= 51 && t < 54) return [a, b, c];
    }
    return null;
  })();
  if (sk51) {
    const lu51 = { skill1: sk51[0], s1Lv: 5, skill2: sk51[1], s2Lv: 5, skill3: sk51[2], s3Lv: 5 };
    const b51 = calcBat({ hand: '우', power: 177, accuracy: 100, eye: 50, launchAngle: 22, cardType: '시즌', sLvManual: true }, lu51, null);
    const b0 = calcBat({ hand: '우', power: 177, accuracy: 100, eye: 50, launchAngle: 22, cardType: '시즌', sLvManual: true }, {}, null);
    eq('calcBat 스킬 51점대 → 보정 3', b51.laAdj, 3);
    eq('calcBat 스킬 51점대 → 22도 달성 +5', b51.laGain, 5);
    eq('calcBat 스킬 없음 → 22도 미달 0', b0.laGain, 0);
    eq('보정은 판정에만 — 점수의 파워는 그대로', b51.power, 177);
  } else {
    eq('스킬 51점대 조합을 찾았다', 0, 1);
  }
}

/* 같은 조건에 우타면 좌타 감점 4가 없다 */
const batR = calcBat(
  { hand: '우', power: 200, accuracy: 100, eye: 50, launchAngle: 20, whiteZone: 2, coldZone: 1, cardType: '시즌' },
  {}, null);
eq('우타 종합', batR.total, 304);
eq('좌타 감점 폭', batR.total - batL.total, 4);

/* 양타는 감점 대상이 아니다 (시트는 "좌"만 검사) */
const batS = calcBat({ hand: '양', power: 200, accuracy: 100, eye: 50, cardType: '시즌' }, {}, null);
eq('양타 = 우타와 동일', batS.total, calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌' }, {}, null).total);

console.log('\n[인내] 시트 J15 의 인내 × 0.15');
/* 파워200 정확100 선구50 인내60 → 305 + 60*0.15 = 314 */
const batN = calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, patience: 60, cardType: '시즌' }, {}, null);
eq('인내 60 반영', batN.total, 314);
eq('최종 인내 노출', batN.patience, 60);
/* 훈련(trainN) + 특훈(specPatience) 도 인내에 합산된다 */
const batN2 = calcBat(
  { hand: '우', power: 200, accuracy: 100, eye: 50, patience: 60, specPatience: 10, cardType: '시즌' },
  { trainN: 20 }, null);
eq('인내 60+훈련20+특훈10 = 90', batN2.patience, 90);
eq('종합 = 305 + 90*0.15', batN2.total, 305 + 13.5);
/* 인내가 없으면 예전과 동일해야 한다 */
eq('인내 0이면 영향 없음', calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌' }, {}, null).total, 305);

console.log('\n[강화표 인내] 인게임 「강화 능력치 표」(5성) 누적값');
eq('시즌 5강', getEnhVal('시즌', '인내', '5강'), 7);
eq('시즌 10강', getEnhVal('시즌', '인내', '10강'), 17);
eq('라이브 10강', getEnhVal('라이브', '인내', '10강'), 20);
eq('올스타 10강', getEnhVal('올스타', '인내', '10강'), 20);
eq('임팩트 5강', getEnhVal('임팩트', '인내', '5강'), 5);
eq('임팩트 10강', getEnhVal('임팩트', '인내', '10강'), 10);
eq('시그니처 10강', getEnhVal('시그니처', '인내', '10강'), 20);
eq('국가대표 10강', getEnhVal('국가대표', '인내', '10강'), 20);
eq('골든글러브 10강', getEnhVal('골든글러브', '인내', '10강'), 21);

console.log('\n[각성표 인내] 「각성 능력치 표」 = 10강값 + 누적 델타');
/* 골글: 3각 +2, 4각 +2, 8각 +2  →  21 / 21 / 23 / 25 … 27 */
eq('골글 1각', getEnhVal('골든글러브', '인내', '1각성'), 21);
/* 별 수에 맞는 강화 (2026-12-09 고객센터 e1c2a34a) — 게임 '강화 능력치 표' 누적값과 같아야 한다. 별을 모르거나 5성이면 예전 그대로 */
eq('라이브 4성 10강 파워', getEnhVal('라이브', '파워', '10강', 4), 14);
eq('라이브 4성 10강 정확', getEnhVal('라이브', '정확', '10강', 4), 14);
eq('라이브 4성 10강 선구', getEnhVal('라이브', '선구', '10강', 4), 12);
eq('라이브 4성 10강 인내', getEnhVal('라이브', '인내', '10강', 4), 10);
eq('라이브 4성 10강 구위', getEnhVal('라이브', '구위', '10강', 4), 12);
eq('라이브 1성 10강 파워', getEnhVal('라이브', '파워', '10강', 1), 9);
eq('라이브 3성 5강 인내', getEnhVal('라이브', '인내', '5강', 3), 3);
eq('시즌 3성 5강 파워', getEnhVal('시즌', '파워', '5강', 3), 3);
eq('시즌 4성 10강 정확', getEnhVal('시즌', '정확', '10강', 4), 10);
eq('골든글러브 4성 10강 파워', getEnhVal('골든글러브', '파워', '10강', 4), 15);
eq('골든글러브 4성 8강 제구', getEnhVal('골든글러브', '제구', '8강', 4), 10);
eq('라이브 5성 10강 파워(그대로)', getEnhVal('라이브', '파워', '10강', 5), 24);
eq('라이브 별 모름 10강 파워(그대로)', getEnhVal('라이브', '파워', '10강'), 24);
eq('라이브 4성 9각성 = 10강', getEnhVal('라이브', '파워', '9각성', 4), getEnhVal('라이브', '파워', '10강', 4));
eq('골글 4성 1각성 = 5성 1각성 − 10', getEnhVal('골든글러브', '인내', '1각성', 4), getEnhVal('골든글러브', '인내', '1각성') - 10);
eq('별 "4" 글자도 4성', getEnhVal('라이브', '파워', '10강', '4'), 14);
eq('임팩트는 4성 표 그대로', getEnhVal('임팩트', '인내', '10강', 4), 10);
{ const lu10 = { enhance: '10강' }; const base = { role: '타자', hand: '좌', cardType: '라이브', power: 74, accuracy: 74, eye: 77, patience: 77, sLvManual: true };
  const t5 = calcBat(Object.assign({}, base, { stars: 5 }), lu10, null).total, t4 = calcBat(Object.assign({}, base, { stars: 4 }), lu10, null).total;
  eq('4성 라이브 10강 타자 점수 < 5성', t4 < t5, true); }
eq('골글 3각', getEnhVal('골든글러브', '인내', '3각성'), 23);
eq('골글 4각', getEnhVal('골든글러브', '인내', '4각성'), 25);
eq('골글 9각', getEnhVal('골든글러브', '인내', '9각성'), 27);
/* 임팩: 4각 +1, 8각 +1 */
eq('임팩 3각', getEnhVal('임팩트', '인내', '3각성'), 10);
eq('임팩 4각', getEnhVal('임팩트', '인내', '4각성'), 11);
eq('임팩 9각', getEnhVal('임팩트', '인내', '9각성'), 12);
/* 시그·국대: 3각 +1, 4각 +1, 8각 +2 */
eq('시그 9각', getEnhVal('시그니처', '인내', '9각성'), 24);
eq('국대 9각', getEnhVal('국가대표', '인내', '9각성'), 24);
/* 강화 단계만 있는 카드는 각성에서 마지막 값이 유지된다 (다른 스탯과 동일 규칙) */
eq('시즌 9각 = 10강 유지', getEnhVal('시즌', '인내', '9각성'), 17);

console.log('\n[기존 스탯 무영향] 인내를 넣어도 다른 능력치는 그대로여야 한다');
eq('시즌 파워 10강', getEnhVal('시즌', '파워', '10강'), 18);
eq('라이브 정확 10강', getEnhVal('라이브', '정확', '10강'), 24);
eq('골글 파워 9각', getEnhVal('골든글러브', '파워', '9각성'), 31);
eq('임팩 구위 8각', getEnhVal('임팩트', '구위', '8각성'), 14);

console.log('\n[강화 포함 종합] 골든글러브 9각성 타자');
/* 파워100+31=131, 정확80+31=111, 선구60+29=89, 인내40+27=67
   131*1.0 + 111*0.85 + 89*0.4 + 67*0.15 = 131 + 94.35 + 35.6 + 10.05 = 271 */
const batEnh = calcBat(
  { hand: '우', power: 100, accuracy: 80, eye: 60, patience: 40, cardType: '골든글러브' },
  { enhance: '9각성' }, null);
eq('최종 파워', batEnh.power, 131);
eq('최종 인내', batEnh.patience, 67);
eq('종합', batEnh.total, 271);

console.log('\n[calcPit] 손계산 대조');
/* 변화150 구위180: 150*1.05 + 180*1.35 = 157.5 + 243 = 400.5, 좌완 +1 */
const pitL = calcPit({ hand: '좌', change: 150, stuff: 180, position: '선발', cardType: '시즌' }, {}, null);
const pitR = calcPit({ hand: '우', change: 150, stuff: 180, position: '선발', cardType: '시즌' }, {}, null);
eq('우완 종합', pitR.total, 400.5);
eq('좌완 종합', pitL.total, 401.5);
eq('좌완 가산 폭', pitL.total - pitR.total, 1);

console.log('\n[가중치 하위호환] 예전에 저장된 가중치에 없는 키는 기본값으로 채워야 한다');
/* 인내(n)가 추가되기 전에 저장된 가중치. 그대로 쓰면 인내가 통째로 0이 된다. */
__setLiveWeights({ p: 1.0, a: 0.85, e: 0.4, c: 1.05, s: 1.35 });
eq('빠진 인내는 기본값', getW().n, 0.15);
eq('저장된 값은 유지', getW().a, 0.85);
eq('레거시 가중치에서도 인내 반영',
   calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, patience: 60, cardType: '시즌' }, {}, null).total, 314);
/* 관리자가 인내를 0으로 명시했다면 그 값이 이긴다 */
__setLiveWeights({ p: 1.0, a: 0.85, e: 0.4, n: 0, c: 1.05, s: 1.35 });
eq('명시한 0은 존중', getW().n, 0);
__setLiveWeights(null);

console.log('\n[스킬표 승계] 낡은 저장본은 새 표로 바뀌되 관리자 설정은 살아남아야 한다');
/* 배포 전 상태를 흉내낸 저장본: 구 성분식 스킬 + 구 가중치 + 관리자 커스터마이징 */
const legacyStored = {
  '타자': { '정밀타격': [{ pV: 0, pF: 1, aV: 6, aF: 1, eV: 6, eF: 1, cV: 5, cF: 1, sV: 5, sF: 1 }] },
  '선발': {}, '중계': {}, '마무리': {},
  weights: { p: 1.0, a: 0.9, e: 0.3, c: 1.175, s: 1.275 },
  potScoresByType: { '풀스윙': { 'SR+': 99 } },
  _major: { '타자': { '정밀타격': true } },
};
const resolved = resolveSkills(legacyStored);
eq('스킬표가 새 값으로', resolved['타자']['정밀타격'][0], 20.7);
eq('타자 스킬 수', Object.keys(resolved['타자']).length, 92);
eq('신규 스킬 반영', resolved['타자']['빈틈없는타선(타순O)'][1], 23.83);
eq('국대 테이블세터', resolved['타자']['국대 테이블세터'][0], 14.97);
eq('대타스페셜 점수 생김', resolved['타자']['대타스페셜'][5], 11.54);
eq('매의눈 점수 생김', resolved['타자']['매의눈'][5], 6);
eq('투수 신규 - 타순공략', resolved['선발']['타순공략'][1], 24.5);
eq('투수 신규 - 위기탈출', resolved['중계']['위기탈출'][0], 19.9);
eq('2레벨짜리는 Lv6 이 상한', maxSkillLv('빈틈없는타선(타순O)', '타자'), 6);
eq('가중치도 새 값으로', resolved.weights.a, 0.85);
eq('인내 가중치 포함', resolved.weights.n, 0.15);
/* v3 부터는 잠재력 등급별 점수를 시트 기준으로 통일한다 — 예전 입력값은 덮인다 */
eq('잠재력 점수는 시트값으로 통일', resolved.potScoresByType['풀스윙']['SR+'], 14);
eq('주요스킬 표시 보존', resolved._major['타자']['정밀타격'] ? 1 : 0, 1);
/* 이미 최신이면 그대로 둔다 (관리자가 나중에 손댄 값을 덮지 않는다) */
const current = JSON.parse(JSON.stringify(DEFAULT_SKILLS));
current['타자']['정밀타격'] = [1, 2, 3, 4, 5, 6];
eq('최신본은 건드리지 않음', resolveSkills(current)['타자']['정밀타격'][0], 1);
/* 저장본이 없으면 기본값 */
eq('빈 저장본 → 기본값', resolveSkills(null)['타자']['정밀타격'][0], 20.7);

/* 2026-09 새 스킬 — 소방수 (마무리 전용, 메이저) */
eq('소방수 Lv5', DEFAULT_SKILLS['마무리']['소방수'][0], 22.91);
eq('소방수 Lv10', DEFAULT_SKILLS['마무리']['소방수'][5], 52.65);
eq('소방수 6레벨 다 참', DEFAULT_SKILLS['마무리']['소방수'].filter(v => v > 0).length, 6);
eq('소방수 상한은 Lv10', maxSkillLv('소방수', '마무리'), 10);
eq('소방수는 메이저', DEFAULT_MAJOR['마무리']['소방수'] ? 1 : 0, 1);
/* 마무리 전용 — 다른 세 분류에는 없어야 한다 */
eq('타자엔 없음', DEFAULT_SKILLS['타자']['소방수'] === undefined ? 1 : 0, 1);
eq('선발엔 없음', DEFAULT_SKILLS['선발']['소방수'] === undefined ? 1 : 0, 1);
eq('중계엔 없음', DEFAULT_SKILLS['중계']['소방수'] === undefined ? 1 : 0, 1);
eq('마무리 스킬 수', Object.keys(DEFAULT_SKILLS['마무리']).length, 73);   /* 73 = 철완(150159) · 철완(160166) 추가 (2026-11-30) */
/* 총점은 파1.0 정0.85 변1.05 구1.35 로 맞아떨어진다 (Lv10: 파7.7 정7.7 변16 구16) */
eq('소방수 Lv10 검산',
   Math.round((7.7 * 1.0 + 7.7 * 0.85 + 16 * 1.05 + 16 * 1.35) * 100) / 100, 52.65, 0.01);
/* 낡은 저장본에도 새 스킬이 들어가야 한다 */
eq('낡은 저장본에 소방수 반영', resolveSkills(legacyStored)['마무리']['소방수'][5], 52.65);

console.log('\n[각성 잠재력] 등급은 C~S 만, 타자/투수 종류가 다르다');
eq('등급 7개', POT_GRADES_AWK.length, 7);
eq('마지막 등급 S', POT_GRADES_AWK[6] === 'S' ? 1 : 0, 1);
eq('SS 없음', POT_GRADES_AWK.indexOf('SS') < 0 ? 1 : 0, 1);
eq('타자 종류 6개', POT_TYPES_AWK_BAT.length, 6);
eq('투수 종류 6개', POT_TYPES_AWK_PIT.length, 6);
eq('타자는 좌투선호', awkTypesFor('타자').indexOf('좌투선호') >= 0 ? 1 : 0, 1);
eq('투수는 좌타선호', awkTypesFor('투수').indexOf('좌타선호') >= 0 ? 1 : 0, 1);
eq('타자에 좌타선호 없음', awkTypesFor('타자').indexOf('좌타선호') < 0 ? 1 : 0, 1);
eq('땅볼형은 양쪽 공용', (POT_TYPES_AWK_BAT.indexOf('땅볼형') >= 0 && POT_TYPES_AWK_PIT.indexOf('땅볼형') >= 0) ? 1 : 0, 1);
/* C 3 / C+ 6.5 에서 사이 등급 0.2 씩, S 는 10 */
eq('C 점수', getPotScoreByType('C', '속구대처', null), 3);
eq('C+ 점수', getPotScoreByType('C+', '속구대처', null), 6.5);
eq('B 점수', getPotScoreByType('B', '좌투선호', null), 6.7);
eq('A+ 점수', getPotScoreByType('A+', '땅볼형', null), 7.3);
eq('S 점수', getPotScoreByType('S', '좌투선호', null), 10);
eq('투수 종류도 같은 표', getPotScoreByType('S', '변화구연마', null), 10);
eq('총점에 반영', calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌', role: '타자', pot3: 'S', potType3: '좌투선호' }, {}, null).total, 315);

console.log('\n[잠재력 등급별 점수] 종류마다 표가 다르다');
eq('풀스윙 C 는 감점', getPotScoreByType('C', '풀스윙', null), -5);
eq('침착 C 는 -3', getPotScoreByType('C', '침착', null), -3);
eq('등급 미입력은 0', getPotScoreByType('', '풀스윙', null), 0);
eq('각성 C 는 3 유지', getPotScoreByType('C', '좌투선호', null), 3);
eq('풀스윙 C+', getPotScoreByType('C+', '풀스윙', null), 1);
eq('풀스윙 A+', getPotScoreByType('A+', '풀스윙', null), 2);
eq('풀스윙 S', getPotScoreByType('S', '풀스윙', null), 5);
eq('풀스윙 SR+', getPotScoreByType('SR+', '풀스윙', null), 14);
eq('침착 S', getPotScoreByType('S', '침착', null), 3);
eq('침착 SR+', getPotScoreByType('SR+', '침착', null), 9);
/* 클러치 = 침착 + S 이상 구간에 1점씩 */
eq('클러치 A+ = 침착 A+', getPotScoreByType('A+', '클러치', null), getPotScoreByType('A+', '침착', null));
eq('클러치 S = 침착 S + 1', getPotScoreByType('S', '클러치', null), getPotScoreByType('S', '침착', null) + 1);
eq('클러치 SR = 침착 SR + 1', getPotScoreByType('SR', '클러치', null), getPotScoreByType('SR', '침착', null) + 1);
/* 장타억제 = 풀스윙, 단 SR+ 는 별도 (확인 전이라 SR 과 동일) */
eq('장타억제 S = 풀스윙 S', getPotScoreByType('S', '장타억제', null), getPotScoreByType('S', '풀스윙', null));
eq('장타억제 SR = 풀스윙 SR', getPotScoreByType('SR', '장타억제', null), getPotScoreByType('SR', '풀스윙', null));
eq('장타억제 SR+ 는 풀스윙보다 높다', getPotScoreByType('SR+', '장타억제', null), 16);
/* 어드민이 점수를 채우면 곧바로 반영된다 */
eq('점수 지정 시 반영', getPotScoreByType('S', '좌투선호', { potScoresByType: { '좌투선호': { 'S': 4 } } }), 4);
eq('종류 없으면 0', calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌', role: '타자', pot3: 'S' }, {}, null).total, 305);
eq('등급 없으면 0', calcBat({ hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌', role: '타자', potType3: '좌투선호' }, {}, null).total, 305);

console.log('\n[스킬 레벨 자동 설정] 카드 종류 기본값 + 포지션 특훈 보너스');
/* 기본값: 골글·라이브 6/6/6, 올스타 8/7/7, 그 외 6/5/5 */
eq('골글 1번', autoSkillLv('정밀타격', '골든글러브', 1, '타자', []), 6);
eq('골글 3번', autoSkillLv('정밀타격', '골든글러브', 3, '타자', []), 6);
eq('라이브 2번', autoSkillLv('정밀타격', '라이브', 2, '타자', []), 7);
eq('라이브 1번', autoSkillLv('정밀타격', '라이브', 1, '타자', []), 7);
eq('라이브 3번', autoSkillLv('정밀타격', '라이브', 3, '타자', []), 7);
eq('올스타 1번', autoSkillLv('정밀타격', '올스타', 1, '타자', []), 8);
eq('올스타 2번', autoSkillLv('정밀타격', '올스타', 2, '타자', []), 7);
eq('올스타 3번', autoSkillLv('정밀타격', '올스타', 3, '타자', []), 7);
eq('시즌 1번', autoSkillLv('정밀타격', '시즌', 1, '타자', []), 6);
eq('시즌 2번', autoSkillLv('정밀타격', '시즌', 2, '타자', []), 5);
eq('임팩트 3번', autoSkillLv('정밀타격', '임팩트', 3, '타자', []), 5);
/* 포지션 특훈 스킬 보너스 → +1 */
eq('보너스 걸리면 +1', autoSkillLv('정밀타격', '시즌', 1, '타자', ['정밀타격']), 7);
eq('다른 스킬이면 그대로', autoSkillLv('정밀타격', '시즌', 1, '타자', ['대도']), 6);
/* 2026-09-23 사용자 확인 — 보너스는 3개 묶음 둘이라 같은 스킬이 최대 두 번 들어가고,
   들어간 수만큼 레벨이 오른다 (예전에는 몇 개를 골라도 +1 이었다) */
eq('두 묶음에 같은 스킬 → +2', autoSkillLv('정밀타격', '시즌', 1, '타자', ['정밀타격', '대도', '', '정밀타격', '', '']), 8);
eq('한 묶음에만 → +1', autoSkillLv('정밀타격', '시즌', 1, '타자', ['정밀타격', '대도', '', '호타준족', '', '']), 7);
eq('띄어쓰기가 달라도 같은 스킬로 센다', autoSkillLv('정밀타격', '시즌', 1, '타자', ['정밀 타격', '정밀타격']), 8);
eq('셋 이상 들어 있어도 최대 +2', autoSkillLv('정밀타격', '시즌', 1, '타자', ['정밀타격', '정밀타격', '정밀타격']), 8);
eq('개수 세기 — 0/1/2', [ptSkillCount([], '정밀타격'), ptSkillCount(['정밀타격'], '정밀타격'),
  ptSkillCount(['정밀타격', '정밀타격'], '정밀타격')].join() === '0,1,2' ? 1 : 0, 1);
eq('hasPtSkill 은 그대로 동작', hasPtSkill(['정밀타격'], '정밀타격') && !hasPtSkill(['대도'], '정밀타격') ? 1 : 0, 1);
eq('묶음 3칸 · 묶음 2개 · 같은 스킬 최대 2', [PT_GROUP_SIZE, PT_GROUPS, PT_MAX_SAME].join() === '3,2,2' ? 1 : 0, 1);
/* 적용 레벨(effSkillLv)도 같은 규칙 */
eq('적용 레벨도 +2', effSkillLv('정밀타격', 0, false, '시즌', 1, '타자', ['정밀타격', '', '', '정밀타격', '', '']), 8);
/* 스킬 최고 레벨을 넘지 않는다 — 황금세대는 Lv6 까지만 값이 있다 */
eq('황금세대 최고 레벨', maxSkillLv('황금세대', '타자'), 6);
eq('정밀타격 최고 레벨', maxSkillLv('정밀타격', '타자'), 10);
eq('올스타 황금세대는 6에서 멈춤', autoSkillLv('황금세대', '올스타', 1, '타자', []), 6);
eq('보너스 있어도 6 초과 안 함', autoSkillLv('황금세대', '올스타', 1, '타자', ['황금세대']), 6);
eq('두 번 걸려도 최고 레벨은 못 넘는다', autoSkillLv('황금세대', '올스타', 1, '타자', ['황금세대', '', '', '황금세대', '', '']), 6);
eq('스킬 없으면 0', autoSkillLv('', '올스타', 1, '타자', []), 0);
/* 수동 지정이면 저장값을 그대로 쓴다 */
eq('수동 우선', effSkillLv('정밀타격', 10, true, '시즌', 1, '타자', ['정밀타격']), 10);
eq('자동이면 계산값', effSkillLv('정밀타격', 10, false, '시즌', 1, '타자', ['정밀타격']), 7);

console.log('\n[기존 선수 보존] sLvManual 이 없으면 수동으로 본다');
eq('필드 없으면 수동', isLvManual({ cardType: '시즌' }) ? 1 : 0, 1);
eq('false 면 자동', isLvManual({ sLvManual: false }) ? 1 : 0, 0);
eq('true 면 수동', isLvManual({ sLvManual: true }) ? 1 : 0, 1);
/* 기존 선수(필드 없음)는 저장된 Lv8 을 출발점으로 쓴다 */
const plLegacy = { hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌', role: '타자' };
eq('기존 선수는 저장값이 출발점',
   calcBat(plLegacy, { skill1: '정밀타격', s1Lv: 8 }, { p:0,a:0,e:0,n:0, ptSkills: [] }).total, 337.37);
/* 포지션 특훈 보너스는 카드 속성이 아니라 배치 효과라, 수동 선수에도 얹힌다. 단 기본 레벨보다 높게 넣은 값은 보너스가 이미 든 게임 화면 레벨이라 다시 안 더한다 (2026-12-22 사용자) */
eq('수동 — 기본 레벨(시즌 1칸 6)로 넣었으면 특훈 보너스 +1', effSkillLv('정밀타격', 6, true, '시즌', 1, '타자', ['정밀타격']), 7);
eq('수동 — 기본보다 낮게 넣은 값도 +1', effSkillLv('정밀타격', 5, true, '시즌', 1, '타자', ['정밀타격']), 6);
eq('수동 — 게임 화면 레벨(7 = 6 + 특훈 1)은 다시 안 더한다', effSkillLv('정밀타격', 7, true, '시즌', 1, '타자', ['정밀타격']), 7);
eq('수동 — 특훈 2개인데 1개만 든 값이면 나머지만', effSkillLv('정밀타격', 7, true, '시즌', 1, '타자', ['정밀타격', '', '', '정밀타격']), 8);
eq('수동 — 기본 + 보너스보다 높게 넣은 값은 그대로', effSkillLv('정밀타격', 8, true, '시즌', 1, '타자', ['정밀타격']), 8);
eq('수동 — 사이트 포특에 없는 스킬은 넣은 값 그대로', effSkillLv('정밀타격', 8, true, '시즌', 1, '타자', ['배팅머신']), 8);
eq('calcBat 도 같다 — 포특이 있든 없든 Lv8',
   calcBat(plLegacy, { skill1: '정밀타격', s1Lv: 8 }, { p:0,a:0,e:0,n:0, ptSkills: ['정밀타격'] }).total, 337.37);
eq('칸마다 기본 레벨이 다르다 — 시그 2칸 6 은 5 + 특훈', effSkillLv('정밀타격', 6, true, '시그니처', 2, '타자', ['정밀타격']), 6);
eq('올스타 2칸은 기본 7 이라 +1', effSkillLv('정밀타격', 7, true, '올스타', 2, '타자', ['정밀타격']), 8);
{
  const sw = { s1Lv: 5, s2Lv: 6, s3Lv: 5 };   /* 스킬 순서를 게임과 다르게 넣은 시그 — 6 은 기본 레벨 */
  eq('순서를 바꿔 넣은 선수는 기본 레벨로 본다', effSkillLv('정밀타격', 6, true, '시그니처', 2, '타자', ['정밀타격'], 0, sw), 7);
  eq('그 선수의 낮은 칸도 예전처럼 +1', effSkillLv('배팅머신', 5, true, '시그니처', 1, '타자', ['배팅머신'], 0, sw), 6);
  eq('순서가 맞으면 겹친 것으로 본다', effSkillLv('정밀타격', 6, true, '시그니처', 2, '타자', ['정밀타격'], 0, { s1Lv: 6, s2Lv: 6, s3Lv: 5 }), 6);
}
/* 골글 12각 +2 — manualSkillLv(넣은 값, 기본, 특훈, +2) */
eq('12각 +2 칸 — 6 → 8 · 7(특훈만 든 값) → 9 · 8(+2 든 값) → 8 · 9 → 9', [6, 7, 8, 9].map((v) => manualSkillLv(v, 6, 0, 2)).join() === '8,9,8,9' ? 1 : 0, 1);
eq('12각 +2 + 특훈 1 — 6 → 9 · 7 → 9 · 8 → 9 · 9 → 9 · 10 → 10', [6, 7, 8, 9, 10].map((v) => manualSkillLv(v, 6, 1, 2)).join() === '9,9,9,9,10' ? 1 : 0, 1);
eq('12각 +2 + 특훈 2 — 모두 10', [6, 7, 8, 9, 10].map((v) => manualSkillLv(v, 6, 2, 2)).join() === '10,10,10,10,10' ? 1 : 0, 1);
eq('수동 Lv10 은 상한', effSkillLv('정밀타격', 10, true, '시즌', 1, '타자', ['정밀타격']), 10);
eq('수동 Lv6 황금세대는 6에서 멈춤', effSkillLv('황금세대', 6, true, '시즌', 1, '타자', ['황금세대']), 6);
eq('레벨 미설정(0)이면 0', effSkillLv('정밀타격', 0, true, '시즌', 1, '타자', ['정밀타격']), 0);

console.log('\n[자동 레벨이 점수에 반영]');
const plAuto = { hand: '우', power: 200, accuracy: 100, eye: 50, cardType: '시즌', role: '타자', sLvManual: false };
const luAuto = { skill1: '정밀타격' };
eq('보너스 없음 = 305 + Lv6(24.59)', calcBat(plAuto, luAuto, { p:0,a:0,e:0,n:0, ptSkills: [] }).total, 329.59);
eq('보너스 있음 = 305 + Lv7(28.48)', calcBat(plAuto, luAuto, { p:0,a:0,e:0,n:0, ptSkills: ['정밀타격'] }).total, 333.48);
const plMan = Object.assign({}, plAuto, { sLvManual: true });
eq('수동은 저장값 유지', calcBat(plMan, { skill1: '정밀타격', s1Lv: 10 }, { p:0,a:0,e:0,n:0, ptSkills: ['정밀타격'] }).total, 345.15);


console.log('\n[세트덱 인내] "타자 +1" 은 파·정·선·인 넷 다 오른다');
/* 30·90·150·170·200 은 선택 팀(덱 구단 선수) 효과라 덱 구단과 선수 구단을 맞춰 둔다 */
var sdBat = function(sp, side, extra){
  var st = { teamName: "키움" }; if (side) st["s" + sp] = side;
  if (extra) for (var k in extra) st[k] = extra[k];
  return calcSDBonus({ role:"타자", cardType:"시즌", stars:5, year:"2020", team:"키움" }, "DH", st, sp, 8);
};
var sdPit = function(sp, side){
  var st = {}; if (side) st["s" + sp] = side;
  return calcSDBonus({ role:"투수", cardType:"시즌", stars:5, position:"선발" }, "SP1", st, sp);
};
/* 포지션 특훈·유니폼 등이 같이 들어오므로 "고른 것과 안 고른 것의 차이"로 본다 */
eq('40 좌 - 인내도 +1', sdBat(40, "L").n - sdBat(40, "").n, 1);
eq('40 좌 - 파워도 +1', sdBat(40, "L").p - sdBat(40, "").p, 1);
eq('200 좌 - 인내 +2', sdBat(200, "L").n - sdBat(200, "").n, 2);
var atSP = function(sp){ return calcSDBonus({ role:"타자", cardType:"시즌", stars:5, team:"키움" }, "DH", { teamName:"키움" }, sp, 8); };
eq('30 자동 - 인내 +1', atSP(30).n - atSP(29).n, 1);
eq('90 자동 - 인내 +2', atSP(90).n - atSP(89).n, 2);
/* 110 은 2026-09 부터 드림/나눔 선택 — 아래 [세트덱 인게임 대조] 에서 본다 */
eq('150 자동 - 인내 +2', atSP(150).n - atSP(149).n, 2);
eq('170 자동 - 인내 +1', atSP(170).n - atSP(169).n, 1);
eq('투수는 인내 없음', sdPit(40, "R").n === undefined ? 1 : 0, 1);

console.log('\n[세트덱 95·125] 자동에서 좌우 선택으로');
eq('저장값 없으면 95 는 예전대로 우', sdPick({}, 95) === "R" ? 1 : 0, 1);
eq('저장값 없으면 125 는 예전대로 좌', sdPick({}, 125) === "L" ? 1 : 0, 1);
eq('고르면 그 값', sdPick({ s95:"L" }, 95) === "L" ? 1 : 0, 1);
eq('빈 문자열이면 아무것도 안 켠다', sdPick({ s95:"" }, 95) === "" ? 1 : 0, 1);
/* 95 좌 = 내야+포수 인내 +2, 우 = 외야+지명 선구 +2 */
var in95 = calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "SS", { s95:"L" }, 95, 0);
var of95 = calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "RF", { s95:"L" }, 95, 0);
eq('95 좌 - 내야는 인내 +2', in95.n - calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "SS", { s95:"" }, 95, 0).n, 2);
eq('95 좌 - 외야는 안 받음', of95.n - calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "RF", { s95:"" }, 95, 0).n, 0);
eq('95 우 - 외야 선구 +2', calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "RF", { s95:"R" }, 95, 0).e
   - calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "RF", { s95:"" }, 95, 0).e, 2);
/* 125 좌 = 4성 타자 정·선·인 +2, 우 = 5성 타자 인내 +1 */
var b4 = { role:"타자", cardType:"시즌", stars:4 }, b5 = { role:"타자", cardType:"시즌", stars:5 };
eq('125 좌 - 4성 인내 +2', calcSDBonus(b4, "DH", { s125:"L", s95:"" }, 125, 8).n - calcSDBonus(b4, "DH", { s125:"", s95:"" }, 125, 8).n, 2);
eq('125 우 - 5성 인내 +1', calcSDBonus(b5, "DH", { s125:"R", s95:"" }, 125, 8).n - calcSDBonus(b5, "DH", { s125:"", s95:"" }, 125, 8).n, 1);
eq('125 우 - 4성은 안 받음', calcSDBonus(b4, "DH", { s125:"R", s95:"" }, 125, 8).n - calcSDBonus(b4, "DH", { s125:"", s95:"" }, 125, 8).n, 0);
/* 65 우 = 4성 타자 정확 +2 · 인내 +2 */
eq('65 우 - 4성 타자 정확 +2', calcSDBonus(b4, "DH", { s65:"R", s95:"" }, 65, 8).a - calcSDBonus(b4, "DH", { s65:"", s95:"" }, 65, 8).a, 2);
eq('65 우 - 4성 타자 인내 +2', calcSDBonus(b4, "DH", { s65:"R", s95:"" }, 65, 8).n - calcSDBonus(b4, "DH", { s65:"", s95:"" }, 65, 8).n, 2);
/* 155 = 1~2번 파·선·인 +2 / 175 = 타자 파·선·인 +1 */
eq('155 좌 - 1번타자 인내 +2', calcSDBonus(b5, "C", { s155:"L", s95:"" }, 155, 0).n - calcSDBonus(b5, "C", { s155:"", s95:"" }, 155, 0).n, 2);
eq('155 좌 - 3번타자는 안 받음', calcSDBonus(b5, "C", { s155:"L", s95:"" }, 155, 2).n - calcSDBonus(b5, "C", { s155:"", s95:"" }, 155, 2).n, 0);
/* 포지션 특훈 레벨 0 = 보너스 없음. 예전엔 || 때문에 만렙으로 둔갑했다 */
var ptAt = function(lv){ var st = { s95:"", s125:"" }; if (lv !== null) st.pt_DH = { level: lv, r0:0, r1:0, r2:0, r3:0 };
  return calcSDBonus({ role:"타자", cardType:"시즌", stars:5 }, "DH", st, 0, 8); };
console.log('\n[국가대표 전용 스킬] 표에 Lv7 이상 값이 없으면 국대 전용이다');
eq('황금세대는 Lv6 상한', maxSkillLv('황금세대', '타자'), 6);
eq('빈틈없는타선도 국대 전용', isNatOnlySkill('빈틈없는타선(타순O)', '타자') ? 1 : 0, 1);
eq('타순공략(투수)도 국대 전용', isNatOnlySkill('타순공략', '선발') ? 1 : 0, 1);
eq('정밀타격은 아니다', isNatOnlySkill('정밀타격', '타자') ? 1 : 0, 0);
/* 포지션 특훈 +1 이 상한을 넘기지 못한다 */
eq('국대 스킬은 보너스를 받아도 6', effSkillLv('황금세대', 6, true, '국가대표', 1, '타자', ['황금세대']), 6);
eq('일반 스킬은 보너스로 7', effSkillLv('정밀타격', 6, true, '국가대표', 1, '타자', ['정밀타격']), 7);
/* 수동으로 Lv10 을 적어도 국대 스킬은 6 으로 깎인다 */
eq('수동 Lv10 도 6 으로', effSkillLv('황금세대', 10, true, '시그니처', 1, '타자', []), 6);
eq('자동 레벨도 6 상한', autoSkillLv('황금세대', '올스타', 1, '타자', []), 6);
/* 국민계투 도 Lv6 상한 — 국대 전용으로 분류된다 */
eq('국민계투 국대 전용', isNatOnlySkill('국민계투', '중계') ? 1 : 0, 1);
eq('해결사 국대 전용', isNatOnlySkill('해결사', '마무리') ? 1 : 0, 1);
/* 표 끝이 비었다고 다 국대는 아니다 — 패기(임팩)은 Lv8 까지 값이 있다 */
eq('패기(임팩)은 국대 아님', isNatOnlySkill('패기(임팩)', '타자') ? 1 : 0, 0);

console.log('\n[포지션 제한 스킬] 해당 포지션에만 뜬다');
eq('포수리드는 포수만', skillAllowedAt('포수리드(버프포함)', '타자', false) ? 1 : 0, 0);
eq('포수면 뜬다', skillAllowedAt('포수리드(버프포함)', '타자', true) ? 1 : 0, 1);
eq('마당쇠는 선발에 안 뜬다', skillAllowedAt('마당쇠(불펜)', '선발', false) ? 1 : 0, 0);
eq('마당쇠는 중계에 뜬다', skillAllowedAt('마당쇠(불펜)', '중계', false) ? 1 : 0, 1);
eq('집념은 선발만', skillAllowedAt('집념', '중계', false) ? 1 : 0, 0);
eq('라이징스타는 마무리에 안 뜬다', skillAllowedAt('라이징스타(추격조)', '마무리', false) ? 1 : 0, 0);
eq('국민계투는 선발에 안 뜬다', skillAllowedAt('국민계투', '선발', false) ? 1 : 0, 0);
eq('제한 없는 스킬은 어디서나', skillAllowedAt('정밀타격', '타자', false) ? 1 : 0, 1);

console.log('%s[조건부 변형] 그 선수에게 실제로 뜨는 하나만 풀에 넣는다');
var cB = function(h, buff){ return { hand:h, cardType:"골든글러브", cat:"타자", catchBuff:!!buff }; };
var cP = function(h, ct, cat){ return { hand:h, cardType:ct||"골든글러브", cat:cat||"선발" }; };
eq('우타는 스위치히터(우타)만', variantAllowed('스위치히터(우타)', cB('우')) ? 1 : 0, 1);
eq('우타에 양타는 안 뜬다', variantAllowed('스위치히터(양타)', cB('우')) ? 1 : 0, 0);
eq('양타는 양타만', variantAllowed('스위치히터(양타)', cB('양')) ? 1 : 0, 1);
eq('좌투는 좌승사자(좌투)', variantAllowed('좌승사자(좌투)', cP('좌')) ? 1 : 0, 1);
eq('우투에 좌승사자(좌투) 안 뜬다', variantAllowed('좌승사자(좌투)', cP('우')) ? 1 : 0, 0);
/* 고정 가정 — 주루·지구력 2구간, 타순·선발 배치, 5성 */
eq('5툴플레이어는 267274 만', variantAllowed('5툴플레이어(267274)', cB('우')) ? 1 : 0, 1);
eq('5툴플레이어 275299 는 제외', variantAllowed('5툴플레이어(275299)', cB('우')) ? 1 : 0, 0);
eq('철완은 134139 만', variantAllowed('철완(134139)', cP('우')) ? 1 : 0, 1);
eq('선봉장은 타순O+주루2구간', variantAllowed('선봉장(타순O,주루130~141)', cB('우')) ? 1 : 0, 1);
eq('선봉장 미배치는 제외', variantAllowed('선봉장(타순X,주루142+)', cB('우')) ? 1 : 0, 0);
eq('핵타선은 타순O', variantAllowed('핵타선(타순O)', cB('우')) ? 1 : 0, 1);
eq('원투펀치는 배치O', variantAllowed('원투펀치(배치O)', cP('우')) ? 1 : 0, 1);
eq('도전정신은 5성', variantAllowed('도전정신(5성)', cB('우')) ? 1 : 0, 1);
/* 패기는 카드종류·역할로 갈린다 */
eq('타자 임팩 패기', pickPaegi('타자', '임팩트') === '패기(임팩)' ? 1 : 0, 1);
eq('중계 임팩 패기는 불펜', pickPaegi('중계', '임팩트') === '패기(임팩불펜)' ? 1 : 0, 1);
eq('선발 시그 패기', pickPaegi('선발', '시그니처') === '패기(시그/올스타선발)' ? 1 : 0, 1);
/* 포수리드는 이름으로 고정하지 않는다 — 버프 포함 여부는 getSkillScore 의 withBuff 가 정한다.
   목록에서는 skillPickable 이 버프포함본을 숨기므로 뽑기 풀에는 '포수리드' 하나만 남는다 */
eq('포수리드는 이름 고정 안 함', variantAllowed('포수리드', cB('우')) ? 1 : 0, 1);
eq('버프포함본은 목록에서 숨김', skillPickable('포수리드(버프포함)', '타자') ? 1 : 0, 0);
eq('조건 없는 스킬은 통과', variantAllowed('정밀타격', cB('우')) ? 1 : 0, 1);

console.log('\n[분포 조회] 미리 구운 분위수에서 상위 % 를 뽑는다');
/* 0,1,2,...,100 을 101개 분위점으로 둔 배열 — 값 v 의 상위 % 는 100-v 여야 한다 */
var d101 = []; for (var _i = 0; _i <= 100; _i++) d101.push(_i);
eq('중앙값은 상위 50%', pctFromDist(d101, 50), 50);
/* "상위 0%" 는 말이 안 되므로 바닥을 0.1 로 둔다 */
eq('최댓값은 상위 0.1%', pctFromDist(d101, 100), 0.1);
eq('최솟값은 상위 100%', pctFromDist(d101, 0), 100);
eq('범위를 넘으면 0.1%', pctFromDist(d101, 999), 0.1);
eq('범위 아래면 100%', pctFromDist(d101, -5), 100);
eq('사이값은 보간', pctFromDist(d101, 90), 10);
eq('빈 배열이면 null', pctFromDist([], 5) === null ? 1 : 0, 1);
eq('히스토그램 20구간', histFromDist(d101, 20).length, 20);
eq('히스토그램 합 = 100%', Math.round(histFromDist(d101, 20).reduce(function(a,b){return a+b.pct;},0)), 100);
eq('분포 키', skillDistKey('타자','임팩트','좌',false) === '타자|임팩트|좌|-' ? 1 : 0, 1);
eq('포수는 키가 다르다', skillDistKey('타자','임팩트','좌',true) === '타자|임팩트|좌|포수' ? 1 : 0, 1);
eq('투수는 포수 구분 없음', skillDistKey('선발','임팩트','좌',true) === '선발|임팩트|좌|-' ? 1 : 0, 1);

console.log('\n[슬롯 자리 판정] 앱의 패전조 = 스킬의 추격조');
eq('2/2/2 RP1 은 승리조', slotGroupOf('RP1', 4, false) === '승리조' ? 1 : 0, 1);
eq('2/2/2 RP3 은 패전조', slotGroupOf('RP3', 4, false) === '패전조' ? 1 : 0, 1);
eq('2/2/2 RP5 은 롱릴리프', slotGroupOf('RP5', 4, false) === '롱릴리프' ? 1 : 0, 1);
eq('CP 는 마무리', slotGroupOf('CP', 4, false) === '마무리' ? 1 : 0, 1);
eq('SP1 은 선발', slotGroupOf('SP1', 4, false) === '선발' ? 1 : 0, 1);
eq('3/3/0 분업 — 1번째(RP1)는 승리조 그대로', slotGroupOf('RP1', 8, true) === '승리조' ? 1 : 0, 1);
eq('3/3/0 분업 — 2번째(RP2)는 셋업1 · 3번째(RP3)는 셋업2', slotGroupOf('RP2', 8, true) === '셋업1' && slotGroupOf('RP3', 8, true) === '셋업2' ? 1 : 0, 1);
eq('분업 꺼져 있으면 승리조', slotGroupOf('RP1', 8, false) === '승리조' ? 1 : 0, 1);

console.log('\n[자리 불일치] 라인업을 옮기면 조용히 틀어지는 것을 잡는다');
eq('승리조에 긴급투입(추격조)', skillSlotHint('긴급투입(추격조)', '승리조', '중계') === '긴급투입(필승조/마무리)' ? 1 : 0, 1);
eq('패전조면 맞다', skillSlotHint('긴급투입(추격조)', '패전조', '중계') === '' ? 1 : 0, 1);
eq('승리조에 수호신(셋업2)', skillSlotHint('수호신(셋업2)', '승리조', '중계') === '수호신(승리조)' ? 1 : 0, 1);
eq('셋업1 에 수호신(승리조)', skillSlotHint('수호신(승리조)', '셋업1', '중계') === '수호신(셋업1)' ? 1 : 0, 1);
eq('셋업2 에 수호신(승리조)', skillSlotHint('수호신(승리조)', '셋업2', '중계') === '수호신(셋업2)' ? 1 : 0, 1);
eq('불펜에 마당쇠(선발)', skillSlotHint('마당쇠(선발)', '패전조', '중계') === '마당쇠(불펜)' ? 1 : 0, 1);
eq('조건 괄호는 자리가 아니다', skillSlotHint('철완(134139)', '승리조', '중계') === '' ? 1 : 0, 1);
eq('괄호 없는 스킬도 통과', skillSlotHint('파이어볼', '승리조', '중계') === '' ? 1 : 0, 1);
eq('타자는 검사하지 않는다', skillSlotHint('컨택트히터(타순O)', '타자', '타자') === '' ? 1 : 0, 1);

console.log('\n[배치 자리별 변형] 포지션마다 대표 자리 하나로 고정한다');
var vc = function(cat){ return { hand:"우", cardType:"골든글러브", cat:cat }; };
eq('중계 수호신은 승리조', variantAllowed('수호신(승리조)', vc('중계')) ? 1 : 0, 1);
eq('중계 수호신 셋업2는 제외', variantAllowed('수호신(셋업2)', vc('중계')) ? 1 : 0, 0);
eq('중계 긴급투입은 추격조', variantAllowed('긴급투입(추격조)', vc('중계')) ? 1 : 0, 1);
eq('중계 승리의함성은 필승조', variantAllowed('승리의함성(필승조)', vc('중계')) ? 1 : 0, 1);
/* 연결 고리 (V.5.08.00 · 2026-12-16) — v1.1 규칙으로 다시 세어 표와 견줌 · 확률은 사용자 지정 */
{
  const own = [5, 5, 6, 6, 7, 7], deb = [5, 6, 8, 10, 12, 14], nx = [2, 2, 3, 3, 3, 4];
  const c8 = (q) => (q >= 0.9 ? 1 : 0.8);
  [['중계', '필승조', 0.3, 0.6], ['중계', '분업', 0.3, 0.9], ['중계', '추격조', 0.9, 0.3], ['중계', '롱릴리프', 0.7, 0.4], ['마무리', '마무리', 0.15, 0.1]].forEach(([c, r, p, q]) => {
    const t = SKILLS_V11[c]['연결 고리(' + r + ')'];
    const bad = own.filter((o, i) => Math.abs(t[i] - (o * 2.4 + deb[i] * 2.25 * 1.1 * p * c8(p) + nx[i] * 2.15 * 0.9 * q * c8(q))) > 0.0051).length;
    eq('연결 고리(' + r + ') Lv5 ~ 10 = 규칙대로', bad, 0);
    eq('연결 고리(' + r + ') 는 메이저', SKILLS_V11._major[c]['연결 고리(' + r + ')'] ? 1 : 0, 1);
  });
  eq('중계 연결 고리는 뽑기 풀에 필승조 줄 하나', ['필승조', '분업', '추격조', '롱릴리프'].filter((r) => variantAllowed('연결 고리(' + r + ')', vc('중계'))).join() === '필승조' ? 1 : 0, 1);
  eq('마무리 줄은 마무리 풀에', variantAllowed('연결 고리(마무리)', vc('마무리')) && skillAllowedAt('연결 고리(마무리)', '마무리', false) ? 1 : 0, 1);
  eq('선발에는 안 뜬다', skillAllowedAt('연결 고리(추격조)', '선발', false) ? 1 : 0, 0);
  eq('승리조 자리에 추격조 줄이면 필승조로 알려 줌', skillSlotHint('연결 고리(추격조)', '승리조', '중계') === '연결 고리(필승조)' ? 1 : 0, 1);
  eq('셋업 자리에 필승조 줄이면 분업으로', ['셋업1', '셋업2'].every((g) => skillSlotHint('연결 고리(필승조)', g, '중계') === '연결 고리(분업)') ? 1 : 0, 1);
  eq('맞는 자리면 알림 없음', skillSlotHint('연결 고리(추격조)', '패전조', '중계') + skillSlotHint('연결 고리(롱릴리프)', '롱릴리프', '중계') + skillSlotHint('연결 고리(분업)', '셋업2', '중계') === '' ? 1 : 0, 1);
}
eq('중계 기선제압은 셋업제외', variantAllowed('기선제압(셋업제외불펜)', vc('중계')) ? 1 : 0, 1);
eq('선발 라이징스타는 3~5선발', variantAllowed('라이징스타(3~5선발)', vc('선발')) ? 1 : 0, 1);
eq('마무리 타선지원은 (마무리)', variantAllowed('타선지원(마무리)', vc('마무리')) ? 1 : 0, 1);
eq('마무리 수호신은 그대로', variantAllowed('수호신(마무리)', vc('마무리')) ? 1 : 0, 1);

console.log('\n[역할별 변형] 포지션을 고르면 그 역할 변형만 남는다');
var pool = function(names, pos){ return names.filter(function(n){ return skillAllowedAt(n, pos, false); }); };
var 기선 = ['기선제압(선발)','기선제압(셋업/마무리)','기선제압(셋업제외불펜)'];
eq('선발은 (선발) 하나', pool(기선, '선발').join('|') === '기선제압(선발)' ? 1 : 0, 1);
eq('마무리는 (셋업/마무리) 하나', pool(기선, '마무리').join('|') === '기선제압(셋업/마무리)' ? 1 : 0, 1);
eq('중계는 둘 — 셋업 여부로 갈린다', pool(기선, '중계').length, 2);
var 수호 = ['수호신(선발)','수호신(셋업1)','수호신(셋업2)','수호신(승리조)','수호신(추격조/롱릴리프)','수호신(마무리)'];
eq('수호신 선발은 1개', pool(수호, '선발').length, 1);
eq('수호신 마무리는 1개', pool(수호, '마무리').length, 1);
eq('수호신 중계는 4개', pool(수호, '중계').length, 4);
eq('긴급투입 추격조는 선발에 안 뜬다', skillAllowedAt('긴급투입(추격조)', '선발', false) ? 1 : 0, 0);
/* 역할이 아닌 괄호는 걸러지면 안 된다 */
eq('철완 구간은 역할이 아니다', skillRoleOf('철완(134139)') === null ? 1 : 0, 1);
eq('좌투는 역할이 아니다', skillRoleOf('좌승사자(좌투)') === null ? 1 : 0, 1);
eq('4성도 역할이 아니다', skillRoleOf('도전정신(4성)') === null ? 1 : 0, 1);
eq('카드종류 접두는 떼고 본다', skillRoleOf('패기(임팩불펜)').join(',').indexOf('중계') >= 0 ? 1 : 0, 1);
eq('타자 괄호는 역할 취급 안 함', skillAllowedAt('컨택트히터(타순O)', '타자', false) ? 1 : 0, 1);

console.log('\n[메이저 분류] 확정본');
eq('타자 메이저 76개', Object.keys(DEFAULT_MAJOR['타자']).length, 76);
eq('선발 메이저 62개', Object.keys(DEFAULT_MAJOR['선발']).length, 62);   /* 62 = 철완(150159) · 철완(160166) 추가 (2026-11-30) */
/* 검토에서 잡힌 두 건 — 킬러 계열은 전부 일반, 흐름끊기는 역할 전부 메이저 */
eq('우완킬러 일반', DEFAULT_MAJOR['타자']['우완킬러'] ? 1 : 0, 0);
eq('좌완킬러도 일반', DEFAULT_MAJOR['타자']['좌완킬러'] ? 1 : 0, 0);
eq('우타킬러(좌투) 일반', DEFAULT_MAJOR['선발']['우타킬러(좌투)'] ? 1 : 0, 0);
eq('흐름끊기(선발) 메이저', DEFAULT_MAJOR['선발']['흐름끊기(선발)'] ? 1 : 0, 1);
eq('흐름끊기(셋업/마무리) 메이저', DEFAULT_MAJOR['중계']['흐름끊기(셋업/마무리)'] ? 1 : 0, 1);
eq('스위치히터(양타) 메이저', DEFAULT_MAJOR['타자']['스위치히터(양타)'] ? 1 : 0, 1);
eq('포수리드(버프포함) 메이저', DEFAULT_MAJOR['타자']['포수리드(버프포함)'] ? 1 : 0, 1);
eq('타선연결은 비메이저', DEFAULT_MAJOR['타자']['타선연결'] ? 1 : 0, 0);
eq('투수 타순공략 메이저', DEFAULT_MAJOR['선발']['타순공략'] ? 1 : 0, 1);
eq('투수 평정심은 비메이저', DEFAULT_MAJOR['선발']['평정심'] ? 1 : 0, 0);

eq('포특 레벨 0 이면 파워 보너스 없음', ptAt(0).p, 0);
eq('포특 레벨 0 이면 인내 보너스 없음', ptAt(0).n, 0);
eq('포특 레벨 안 정했으면 만렙', ptAt(null).p, ptAt(20).p);
eq('포특 만렙 DH 인내 +7', ptAt(20).n, 7);
eq('175 좌 - 타자 인내 +1', calcSDBonus(b5, "DH", { s175:"L", s95:"" }, 175, 8).n - calcSDBonus(b5, "DH", { s175:"", s95:"" }, 175, 8).n, 1);

console.log('\n[POTM] 전역 명단 + 덱별 사용자 설정');
const potmPl = { name: '홍길동', team: '키움', cardType: '라이브', stars: 5 };
eq('키 형식', potmKey(potmPl) === '홍길동|키움' ? 1 : 0, 1);
__setGlobalPotm([{ name: '홍길동', team: '키움' }]);
eq('전역 POTM 인정', isPotmFor(potmPl, {}) ? 1 : 0, 1);
eq('라이브 5성 보너스 +8 (2026-09-18)', getPotmBonus(potmPl, { teamName: '키움' }), 8);
eq('구단 다르면 0', getPotmBonus(potmPl, { teamName: '삼성' }), 0);
/* 유저가 끄면 이 덱에서는 POTM 이 아니다 */
eq('사용자 해제', getPotmBonus(potmPl, { teamName: '키움', potmOff: ['홍길동|키움'] }), 0);
/* 전역에 없어도 유저가 켜면 POTM */
__setGlobalPotm([]);
eq('전역에 없으면 0', getPotmBonus(potmPl, { teamName: '키움' }), 0);
eq('사용자 지정', getPotmBonus(potmPl, { teamName: '키움', potmOn: ['홍길동|키움'] }), 8);
eq('사용자 지정도 구단 일치 필요', getPotmBonus(potmPl, { teamName: '삼성', potmOn: ['홍길동|키움'] }), 0);
/* 끄기가 켜기보다 우선 */
eq('해제가 우선', getPotmBonus(potmPl, { teamName: '키움', potmOn: ['홍길동|키움'], potmOff: ['홍길동|키움'] }), 0);
/* 카드 종류별 보너스 */
eq('임팩트', getPotmBonus({ name: 'A', team: '키움', cardType: '임팩트' }, { teamName: '키움', potmOn: ['A|키움'] }), 2);
eq('골든글러브', getPotmBonus({ name: 'A', team: '키움', cardType: '골든글러브' }, { teamName: '키움', potmOn: ['A|키움'] }), 1);
eq('라이브 4성 +14', getPotmBonus({ name: 'A', team: '키움', cardType: '라이브', stars: 4 }, { teamName: '키움', potmOn: ['A|키움'] }), 14);
__setGlobalPotm([]);

console.log('\n[POTM 규칙] 2026-09-18 — (구단, 선수) 한 쌍 · 라이브 / 올스타(2026) / 스페셜');
{
  const K = '키움';
  const on = (pl, extra) => Object.assign({ teamName: K, potmOn: [potmKey(pl)] }, extra || {});
  const live = (o) => Object.assign({ name: '라', team: K, cardType: '라이브', role: '타자', stars: 5, setScore: 4, year: '2026' }, o);
  const ol = (o) => Object.assign({ name: '올', team: K, cardType: '올스타', role: '타자', stars: 5, year: '2026' }, o);
  const sp = (o) => Object.assign({ name: '스', team: K, cardType: '임팩트', role: '타자', stars: 4 }, o);

  /* 명단 매칭 — 이름과 원래 구단이 둘 다 맞아야 */
  __setGlobalPotm([{ name: '라', team: K }]);
  eq('명단 — 이름·구단 일치', isPotmFor(live(), {}) ? 1 : 0, 1);
  eq('명단 — 같은 이름 다른 구단은 아님', isPotmFor(live({ team: '두산' }), {}) ? 1 : 0, 0);
  __setGlobalPotm([{ name: '라', team: 'KIA' }]);
  eq('명단 — KIA 는 기아로', isPotmFor(live({ team: '기아' }), {}) ? 1 : 0, 1);
  eq('키 — KIA 는 기아로', potmKey({ name: '라', team: 'KIA' }) === '라|기아' ? 1 : 0, 1);
  __setGlobalPotm([]);

  /* 라이브 — 자팀만 */
  eq('라이브 5성 능력치 +8', potmEffect(live(), on(live())).stat, 8);
  eq('라이브 4성 능력치 +14', potmEffect(live({ stars: 4 }), on(live())).stat, 14);
  eq('라이브 3성 능력치 +18', potmEffect(live({ stars: 3 }), on(live())).stat, 18);
  eq('라이브 1성 능력치 +18', potmEffect(live({ stars: 1 }), on(live())).stat, 18);
  eq('라이브 셋포 4 → 10', potmEffect(live(), on(live())).setScore, 10);
  eq('라이브 셋포 차이 +6', potmEffect(live(), on(live())).setDelta, 6);
  eq('라이브 셋포 10 → 11', potmEffect(live({ setScore: 10 }), on(live())).setScore, 11);
  eq('라이브 타팀은 효과 없음', potmEffect(live({ team: '두산' }), { teamName: K, potmOn: ['라|두산'] }).on ? 1 : 0, 0);
  const lp = applyPotmPot(live({ pot1: 'SR+', pot2: 'C', pot3: 'S', potType3: '뜬공형' }), on(live()));
  eq('라이브 잠재력 모두 A · 각성 없음', lp.pot1 === 'A' && lp.pot2 === 'A' && lp.pot3 === '' && lp.potmPot === 'live' ? 1 : 0, 1);
  eq('POTM 아니면 잠재력 그대로 (같은 객체)', applyPotmPot(live({ pot1: 'SR+' }), { teamName: K }).pot1 === 'SR+' ? 1 : 0, 1);

  /* 라이브 POTM 은 50·130 우(임국시골)를 골라도 받는다 */
  const sd50 = (pl, v, st) => calcSDBonus(pl, 'DH', Object.assign({ s95: '', s125: '', s110: '', s50: v }, st), 50, 8).p;
  eq('50 우 — POTM 라이브 +1', sd50(live(), 'R', on(live())) - sd50(live(), '', on(live())), 1);
  eq('50 우 — POTM 아닌 라이브 0', sd50(live(), 'R', { teamName: K }) - sd50(live(), '', { teamName: K }), 0);
  eq('50 좌 — POTM 라이브도 라이브로 +1', sd50(live(), 'L', on(live())) - sd50(live(), '', on(live())), 1);
  eq('130 우 — POTM 라이브 +1', calcSDBonus(live(), 'DH', Object.assign({ s95: '', s125: '', s110: '', s130: 'R' }, on(live())), 130, 8).a
     - calcSDBonus(live(), 'DH', Object.assign({ s95: '', s125: '', s110: '', s130: '' }, on(live())), 130, 8).a, 1);
  /* 2026-09-20 사용자 확인 — POTM 으로 뽑힌 선수는 카드 종류와 무관하게 우쪽 "모두 적용" 구간을 받는다 */
  eq('50 우 — 올스타 POTM 도 받는다', sd50(ol(), 'R', on(ol())) - sd50(ol(), '', on(ol())), 1);
  eq('50 우 — POTM 아닌 올스타는 못 받는다', sd50(ol(), 'R', { teamName: K }) - sd50(ol(), '', { teamName: K }), 0);
  /* "라이브/스페셜 세트덱 효과 모두 적용" 은 30·50·90·130·150·170 의 우에만 있다 (2026-09-18 사용자 확인) */
  const sdAt = (sp, v, st) => calcSDBonus(live(), 'DH', Object.assign({ s95: '', s125: '', s110: '', s30: '', s90: '', s150: '', s170: '', ['s' + sp]: v }, st), sp, 8).p;
  eq('30·90·150·170 우 — POTM 라이브도 받는다',
    [30, 90, 150, 170].every((sp) => sdAt(sp, 'R', on(live())) - sdAt(sp, '', on(live())) > 0) ? 1 : 0, 1);
  /* 올스타 POTM 도 같은 여섯 구간을 받는다 (올러 사례 — 50·130 우에서 각 +1) */
  const sdOl = (sp, v, st) => calcSDBonus(ol(), 'DH', Object.assign({ s95: '', s125: '', s110: '', s30: '', s50: '', s90: '', s130: '', s150: '', s170: '', ['s' + sp]: v }, st), sp, 8).p;
  eq('여섯 구간 우 — POTM 올스타도 받는다',
    [30, 50, 90, 130, 150, 170].every((sp) => sdOl(sp, 'R', on(ol())) - sdOl(sp, '', on(ol())) > 0) ? 1 : 0, 1);
  eq('여섯 구간 우 — POTM 아닌 올스타는 0',
    [30, 50, 90, 130, 150, 170].every((sp) => sdOl(sp, 'R', { teamName: K }) - sdOl(sp, '', { teamName: K }) === 0) ? 1 : 0, 1);
  eq('그 구간 우 — POTM 아닌 라이브는 0',
    [30, 90, 150, 170].every((sp) => sdAt(sp, 'R', { teamName: K }) - sdAt(sp, '', { teamName: K }) === 0) ? 1 : 0, 1);
  eq('모두 적용 표시는 우에만 · 여섯 구간뿐',
    SD_RULES.filter((r) => r.who && r.who.potm).map((r) => r.sp + r.side).join() === '30R,50R,90R,130R,150R,170R' ? 1 : 0, 1);

  /* 능력치 +N 은 모든 능력치 (인내·주루·수비 포함) */
  const b0 = calcSDBonus(live(), 'DH', { teamName: K, s95: '', s125: '', s110: '' }, 0, 8);
  const b1 = calcSDBonus(live(), 'DH', Object.assign({ s95: '', s125: '', s110: '' }, on(live())), 0, 8);
  eq('POTM 타자 인내도 +8', b1.n - b0.n, 8);
  eq('POTM 타자 주루 +8 (기록)', b1.run - b0.run, 8);
  eq('POTM 타자 수비 +8 (기록)', b1.def - b0.def, 8);
  const pitL = live({ role: '투수', position: '선발' });
  const p0 = calcSDBonus(pitL, 'SP1', { teamName: K, s95: '', s125: '', s110: '' }, 0);
  const p1 = calcSDBonus(pitL, 'SP1', Object.assign({ s95: '', s125: '', s110: '' }, on(pitL)), 0);
  eq('POTM 투수 변화 +8', p1.c - p0.c, 8);
  eq('POTM 투수 제구 +8 (기록)', p1.ctl - p0.ctl, 8);

  /* 올스타 — 2026 카드만, 자팀 / 같은 군 / 다른 군 */
  const eOwn = potmEffect(ol(), on(ol()));
  eq('올스타 자팀 +6 · 셋포 12 (평소 8 에서 +4)', eOwn.stat === 6 && eOwn.setScore === 12 && eOwn.setDelta === 4 && eOwn.rel === 'own' ? 1 : 0, 1);
  const lg = ol({ team: 'LG' });   /* 키움·LG 모두 나눔 */
  const eLg = potmEffect(lg, on(lg));
  eq('올스타 같은 군 +3 · 셋포 8', eLg.stat === 3 && eLg.setScore === 8 && eLg.setDelta === 4 && eLg.rel === 'league' ? 1 : 0, 1);
  const ds = ol({ team: '두산' }); /* 두산은 드림 */
  const eDs = potmEffect(ds, on(ds));
  eq('올스타 다른 군 +3 · 셋포 4 (평소 2 에서 +2)', eDs.stat === 3 && eDs.setScore === 4 && eDs.setDelta === 2 && eDs.rel === 'other' ? 1 : 0, 1);
  eq('올스타 2025 카드는 효과 없음', potmEffect(ol({ year: '2025' }), on(ol())).on ? 1 : 0, 0);
  eq('올스타 연도 숫자도 인식', potmEffect(ol({ year: 2026 }), on(ol())).on ? 1 : 0, 1);
  const op = applyPotmPot(ol({ pot1: 'C', pot2: 'B', potType2: '풀스윙', pot3: '', potType3: '' }), on(ol()));
  eq('올스타 타자 잠재력 A · 클러치 SR+', op.pot1 === 'A' && op.pot2 === 'SR+' && op.potType2 === '클러치' && op.potmPot === 'olstar' ? 1 : 0, 1);
  /* 2026-11-04 — POTM 은 올스타의 각성 잠재력을 건드리지 않는다 (인게임 in100 POTM 올스타 36장 확인 · 고객센터 제보).
     9-27 ~ 11-04 에는 A 와 견줘 높은 쪽으로 올렸다 */
  const opA = applyPotmPot(ol({ pot1: 'C', pot2: 'B', pot3: 'S', potType3: '뜬공형' }), on(ol()));
  eq('POTM 올스타 — 내 각성 S 그대로', opA.pot3 === 'S' && opA.potType3 === '뜬공형' ? 1 : 0, 1);
  eq('POTM 올스타 — 일반 잠재력은 그래도 고정', opA.pot1 === 'A' && opA.pot2 === 'SR+' ? 1 : 0, 1);
  const opB = applyPotmPot(ol({ pot3: 'C', potType3: '뜬공형' }), on(ol()));
  eq('POTM 올스타 — 내 각성 C 는 C 그대로 (A 로 안 올림)', opB.pot3 === 'C' && opB.potType3 === '뜬공형' ? 1 : 0, 1);
  eq('POTM 올스타 — 각성 C 점수 = POTM 아닌 같은 카드', awakenScore(opB), awakenScore(ol({ pot3: 'C', potType3: '뜬공형' })));
  const opC = applyPotmPot(ol({ pot3: '', potType3: '' }), on(ol()));
  eq('POTM 올스타 — 각성이 없으면 그대로 없음', opC.pot3 === '' && opC.potType3 === '' ? 1 : 0, 1);
  eq('POTM 올스타 — 그때 각성 점수 0', awakenScore(opC), 0);
  /* 라이브는 각성이 아예 없어 그대로 비어 있어야 한다 */
  const lpA = applyPotmPot(live({ pot3: 'S', potType3: '뜬공형' }), on(live()));
  eq('POTM 라이브 — 각성은 여전히 없음', lpA.pot3 === '' ? 1 : 0, 1);
  const olP = ol({ role: '투수', position: '선발' });
  const opp = applyPotmPot(olP, on(olP));
  eq('올스타 투수 침착 SR+', opp.pot2 === 'SR+' && opp.potType2 === '침착' ? 1 : 0, 1);

  /* 스페셜 — 자팀만. FA·와일드카드로 데려온 타팀 선수는 원래 구단 기준이라 받지 않는다 (2026-10-22 사용자 정정) */
  eq('스페셜 임팩트 자팀 +2 · 셋포 +1', potmEffect(sp(), on(sp())).stat === 2 && potmEffect(sp(), on(sp())).setDelta === 1 ? 1 : 0, 1);
  eq('스페셜 골글 +1', potmEffect(sp({ cardType: '골든글러브' }), on(sp())).stat, 1);
  eq('스페셜 시그 +2', potmEffect(sp({ cardType: '시그니처' }), on(sp())).stat, 2);
  eq('스페셜 국대 +2', potmEffect(sp({ cardType: '국가대표' }), on(sp())).stat, 2);
  eq('스페셜 셋포 — 임팩트 8', potmEffect(sp(), on(sp())).setScore, 8);
  eq('스페셜 셋포 — 골글 8 (특훈 4레벨로 7 + 1, 2026-12-16)', potmEffect(sp({ cardType: '골든글러브' }), on(sp())).setScore, 8);
  const spO = sp({ team: '두산' });
  eq('스페셜 타팀은 효과 없음', potmEffect(spO, on(spO)).on ? 1 : 0, 0);
  const spFa = sp({ team: '두산', isFa: true });
  const eFa = potmEffect(spFa, on(spFa));
  eq('스페셜 타팀 FA 는 받지 않는다 (원래 구단 기준)', eFa.on ? 1 : 0, 0);
  const natWc = sp({ team: '두산', cardType: '국가대표', isWildcard: true });
  eq('스페셜 타팀 와일드카드 국대도 받지 않는다', potmEffect(natWc, on(natWc)).on ? 1 : 0, 0);
  const selfFa = sp({ isFa: true });
  eq('자팀 선수의 FA 표시는 무시 — 셋포 7 + 1 = 8', potmEffect(selfFa, on(selfFa)).setScore, 8);
  eq('시즌 카드는 스페셜 POTM 아님', potmEffect(sp({ cardType: '시즌' }), on(sp())).on ? 1 : 0, 0);
  eq('스페셜은 잠재력 고정 없음', applyPotmPot(sp({ pot1: 'SR+' }), on(sp())).pot1 === 'SR+' ? 1 : 0, 1);

  /* 총 셋포 — 덱별 설정(끄기·가정)도 따른다 */
  const total = (d, sd) => computeLineupSetDeck((s) => d[s] || null, Object.assign({ liveSetPo: 0 }, sd));
  const deck = { C: live(), SP1: ol({ role: '투수', position: '선발' }) };
  eq('총 셋포 — POTM 없음 라이브 4 + 자팀 올스타 8', total(deck, { teamName: K }), 12);
  eq('총 셋포 — 둘 다 가정하면 10 + 12', total(deck, { teamName: K, potmOn: ['라|키움', '올|키움'] }), 22);
  __setGlobalPotm([{ name: '라', team: K }, { name: '올', team: K }]);
  eq('총 셋포 — 명단 적용', total(deck, { teamName: K }), 22);
  eq('총 셋포 — 덱에서 끈 선수는 평소 셋포 (10 + 8)', total(deck, { teamName: K, potmOff: ['올|키움'] }), 18);
  __setGlobalPotm([]);

  /* 올스타 평소 셋포 — 자팀 8, 같은 군 4, 다른 군 2 (2026-09-19) */
  eq('올스타 평소 셋포 — 자팀 8', cardSetScore(ol(), K), 8);
  eq('올스타 평소 셋포 — 같은 군 타팀 4', cardSetScore(ol({ team: 'LG' }), K), 4);
  eq('올스타 평소 셋포 — 다른 군 타팀 2', cardSetScore(ol({ team: '두산' }), K), 2);
  eq('올스타 평소 셋포 — 덱 구단 모르면 2 (다른 군과 같게)', cardSetScore(ol(), ''), 2);
  eq('올스타 평소 셋포 — KIA 는 기아로 (자팀 8)', cardSetScore(ol({ team: 'KIA' }), '기아'), 8);
  eq('올스타 평소 셋포 — 2025 는 자팀 4 (2026-10-26 사용자: 2025 올스타는 4 · 2 · 0)', cardSetScore(ol({ year: '2025' }), K), 4);
  eq('총 셋포 — 다른 군 올스타 2', total({ C: ol({ team: '두산' }) }, { teamName: K }), 2);
  eq('총 셋포 — 같은 군 올스타 4', total({ C: ol({ team: 'LG' }) }, { teamName: K }), 4);
  eq('올스타 다른 군 POTM — 셋포 2 → 4', potmEffect(ol({ team: '두산' }), on(ol({ team: '두산' }))).setDelta, 2);

  /* 라이브·올스타는 각성 잠재력이 없다 — 입력값이 있어도 점수에 넣지 않는다 */
  const lu0 = { enhance: '' };
  const withAwk = (o) => Object.assign({ pot3: 'S', potType3: '뜬공형', power: 80, accuracy: 80, eye: 80 }, o);
  eq('각성 무시 — 라이브', calcBat(withAwk(live()), lu0, { p: 0, a: 0, e: 0, n: 0 }).total - calcBat(Object.assign(withAwk(live()), { pot3: '' }), lu0, { p: 0, a: 0, e: 0, n: 0 }).total, 0);
  /* 올스타는 2026-09-27 부터 각성 잠재력을 가질 수 있다 — 이제 점수에 들어간다 */
  eq('각성 반영 — 올스타도 점수에 들어간다', calcBat(withAwk(ol()), lu0, { p: 0, a: 0, e: 0, n: 0 }).total - calcBat(Object.assign(withAwk(ol()), { pot3: '' }), lu0, { p: 0, a: 0, e: 0, n: 0 }).total > 0 ? 1 : 0, 1);
  eq('각성 반영 — 임팩트는 그대로', calcBat(withAwk(sp()), lu0, { p: 0, a: 0, e: 0, n: 0 }).total - calcBat(Object.assign(withAwk(sp()), { pot3: '' }), lu0, { p: 0, a: 0, e: 0, n: 0 }).total > 0 ? 1 : 0, 1);
  eq('각성 점수 함수 — 라이브만 0', awakenScore(withAwk(live())) === 0 && awakenScore(withAwk(ol())) > 0 ? 1 : 0, 1);
  const pkOl = peakPl(ol({ potType3: '', pot3: '' }), 'DH');
  /* 고점 각성은 임팩트·올스타가 S, 나머지는 A (PEAK_AWK · 2026-09-27 사용자 지정) */
  eq('고점판독 — 올스타는 각성 S 로 채움', pkOl.pot3 === 'S' && pkOl.potType3 === awkTypesFor('타자')[0] ? 1 : 0, 1);
  eq('고점판독 — 골글은 그대로 A', peakPl(ol({ cardType: '골든글러브', potType3: '', pot3: '' }), 'DH').pot3 === 'A' ? 1 : 0, 1);
  eq('고점판독 — 올스타가 내 A 보다 높은 S 를 준다',
    peakPl(ol({ potType3: '뜬공형', pot3: 'A' }), 'DH').pot3 === 'S' ? 1 : 0, 1);
  const pkImp = peakPl(sp({ potType3: '', pot3: '' }), 'DH');
  eq('고점판독 — 임팩트는 각성 S 로 채움', pkImp.pot3 === 'S' && !!pkImp.potType3 ? 1 : 0, 1);
  __setGlobalPotm([]);

  /* 덱 기준 선수 — FA 정리 + 잠재력 고정, 고점판독기는 고정 잠재력을 건드리지 않는다 */
  const dp = deckPl(live({ pot1: 'C' }), on(live()));
  eq('deckPl — POTM 잠재력 고정', dp.pot1 === 'A' && dp.potmPot === 'live' ? 1 : 0, 1);
  const pk = peakPl(Object.assign({}, dp, { potType1: '풀스윙' }), 'DH');
  eq('고점판독 — POTM 고정 잠재력은 그대로', pk.pot1 === 'A' && pk.pot3 === '' ? 1 : 0, 1);
  /* POTM 올스타 — 풀스윙 · 클러치는 고정 그대로, 각성은 POTM 과 상관없어 다른 올스타처럼 S 까지 굴린다 (2026-11-04) */
  const dpo = deckPl(ol({ pot1: 'C', pot2: 'B', pot3: 'C', potType3: '뜬공형' }), on(ol()));
  const pko = peakPl(dpo, 'DH');
  eq('고점판독 — POTM 올스타 일반 잠재력은 고정 그대로', pko.pot1 === 'A' && pko.pot2 === 'SR+' && pko.potmPot === 'olstar' ? 1 : 0, 1);
  eq('고점판독 — POTM 올스타 각성 C → S', pko.pot3 === 'S' && pko.potType3 === '뜬공형' ? 1 : 0, 1);
  const pko0 = peakPl(deckPl(ol({ pot3: '', potType3: '' }), on(ol())), 'DH');
  eq('고점판독 — POTM 올스타 각성 없음 → 첫 종류 S', pko0.pot3 === 'S' && pko0.potType3 === awkTypesFor('타자')[0] ? 1 : 0, 1);

  /* 요약 문구 */
  eq('요약 — 라이브', potmSummary(potmEffect(live(), on(live()))).startsWith('라이브 POTM — 능력치 +8 · 셋포 10') ? 1 : 0, 1);
  eq('요약 — 올스타 같은 군', potmSummary(eLg).startsWith('올스타 POTM (같은 군) — 능력치 +3 · 셋포 8') ? 1 : 0, 1);
  eq('요약 — 효과 없으면 빈 문자열', potmSummary(potmEffect(spO, on(spO))), '');
  eq('요약 — 올스타 타자는 클러치 SR+ 만', potmSummary(eLg, '타자').includes('잠재력 A (클러치 SR+)') ? 1 : 0, 1);
  eq('요약 — 올스타 투수는 침착 SR+ 만', potmSummary(eLg, '투수').includes('잠재력 A (침착 SR+)') ? 1 : 0, 1);
  const info = getPotmInfo(ds, on(ds));
  eq('표시 정보 — 올스타 다른 군도 POTM', info.isPotm && info.isOlstar && info.rel === 'other' && info.bonus === 3 ? 1 : 0, 1);
}


console.log('\n[팀 버프 스킬] 라인업은 버프 뺀 값, 데이터센터는 넣은 값');
eq('포수리드 버프X', getSkillScore('포수리드', 5, '타자'), 5);
eq('포수리드 버프O', getSkillScore('포수리드', 5, '타자', true), 13.51);
/* 어느 쪽 이름이 저장돼 있든 결과가 같아야 마이그레이션이 필요 없다 */
eq('구 이름도 버프X 로', getSkillScore('포수리드(버프포함)', 5, '타자'), 5);
eq('구 이름도 버프O 로', getSkillScore('포수리드(버프포함)', 5, '타자', true), 13.51);
eq('Lv10 버프O', getSkillScore('포수리드', 10, '타자', true), 46.46);
/* 버프포함 항목은 고를 수 있는 선택지가 아니다 */
eq('버프포함은 목록에서 숨김', skillPickable('포수리드(버프포함)', '타자') ? 1 : 0, 0);
eq('포수리드는 고를 수 있다', skillPickable('포수리드', '타자') ? 1 : 0, 1);
eq('다른 스킬은 그대로', skillPickable('정밀타격', '타자') ? 1 : 0, 1);
eq('버프 없는 스킬은 양쪽 같음',
   getSkillScore('정밀타격', 7, '타자', true) - getSkillScore('정밀타격', 7, '타자'), 0);

console.log('\n[패기(임팩)] Lv9/10 이 채워졌다');
eq('Lv8', getSkillScore('패기(임팩)', 8, '타자'), 14.4);
eq('Lv9', getSkillScore('패기(임팩)', 9, '타자'), 15.84);
eq('Lv10', getSkillScore('패기(임팩)', 10, '타자'), 17.28);
eq('이제 국대로 오인 안 함', isNatOnlySkill('패기(임팩)', '타자') ? 1 : 0, 0);

console.log('\n[국대 오배치 경고]');
eq('시그에 황금세대는 경고', natSkillMismatch('황금세대', '타자', '시그니처') ? 1 : 0, 1);
eq('국대면 경고 없음', natSkillMismatch('황금세대', '타자', '국가대표') ? 1 : 0, 0);
eq('일반 스킬은 경고 없음', natSkillMismatch('정밀타격', '타자', '시그니처') ? 1 : 0, 0);


console.log('\n[띄어쓰기 다른 옛 이름] 표에서 못 찾아 0점 되던 것을 맞춰준다');
eq('"포수 리드" 도 찾는다', getSkillScore('포수 리드', 6, '타자'), 6);
eq('버프도 같이 돈다', getSkillScore('포수 리드', 6, '타자', true), 25.44);
eq('공백 여러 개도', getSkillScore('포 수 리 드', 6, '타자'), 6);
eq('반대로 붙여 쓴 것도', getSkillScore('국대테이블세터', 6, '타자'), 22.9);
eq('역할별 표기가 갈린 것도', getSkillScore('약속의8회', 6, '선발'), 15.12);
eq('maxSkillLv 도', maxSkillLv('포수 리드', '타자'), 10);
eq('국대 판정도', isNatOnlySkill('황금 세대', '타자') ? 1 : 0, 1);
/* 없는 이름은 여전히 0 이어야 한다 — 아무 이름이나 붙는 일은 없어야 */
eq('없는 이름은 그대로 0', getSkillScore('없는스킬입니다', 6, '타자'), 0);
eq('정확히 있는 이름은 그대로', canonSkillName('정밀타격', '타자') === '정밀타격' ? 1 : 0, 1);


console.log('\n[중계 전술] 구버전 값 — 적극 = 승리조·추격조 +1 / 분업 = 승리조만 +2 — 화면 능력치가 아니라 점수에만 (신버전 값은 끝의 v1.1 칸)');
var rp = { role:"투수", position:"중계", cardType:"시즌", stars:5 };
/* 전술 보너스는 calcSDBonus 가 tac 으로 따로 돌려준다. 화면에 보이는 능력치(c · s)는 전술을 켜도 그대로다
   (라인업의 능력치는 인게임 덱 화면 수치와 같아야 한다 — 2026-10-12 사용자 지정) */
/* 2/2/2 편성(bpcIdx 4) → RP1,RP2 가 승리조 */
var off = { bpcIdx:4, s95:"", s125:"" };
var on  = { bpcIdx:4, s95:"", s125:"", rpActive:true };
eq('승리조 RP1 전술 보너스 1', calcSDBonus(rp,"RP1",on,0).tac, 1);
eq('승리조 RP1 화면 변화는 그대로', calcSDBonus(rp,"RP1",on,0).c - calcSDBonus(rp,"RP1",off,0).c, 0);
eq('승리조 RP1 화면 구위는 그대로', calcSDBonus(rp,"RP1",on,0).s - calcSDBonus(rp,"RP1",off,0).s, 0);
eq('전술을 끄면 보너스 0', calcSDBonus(rp,"RP1",off,0).tac, 0);
eq('승리조 RP2 도 오름', calcSDBonus(rp,"RP2",on,0).tac, 1);
eq('추격조 RP3 도 +1', calcSDBonus(rp,"RP3",on,0).tac, 1);
eq('롱릴리프 RP5 는 안 받음', calcSDBonus(rp,"RP5",on,0).tac, 0);
var cp = { role:"투수", position:"마무리", cardType:"시즌", stars:5 };
eq('마무리는 안 받음', calcSDBonus(cp,"CP",on,0).tac, 0);
var sp = { role:"투수", position:"선발", cardType:"시즌", stars:5 };
eq('선발도 안 받음', calcSDBonus(sp,"SP1",on,0).tac, 0);
var bat = { role:"타자", cardType:"시즌", stars:5 };
eq('타자는 무관', calcSDBonus(bat,"C",on,0,0).p - calcSDBonus(bat,"C",off,0,0).p, 0);
eq('타자 쪽에는 전술 칸이 없다', calcSDBonus(bat,"C",on,0,0).tac === undefined ? 1 : 0, 1);
/* 편성이 바뀌면 승리조 자리도 바뀐다 — 3/1/2(bpcIdx 6) 이면 RP3 까지 승리조 */
var on3 = { bpcIdx:6, s95:"", s125:"", rpActive:true };
var off3 = { bpcIdx:6, s95:"", s125:"" };
eq('3/1/2 면 RP3 도 승리조', calcSDBonus(rp,"RP3",on3,0).tac, 1);
/* 3/1/2 는 추격조가 1명이라 추격조 적극을 못 고른다 (2026-10-29 게임 규칙) — 옛 rpActive 여도 추격조는 0 */
eq('3/1/2 의 RP4 는 추격조 1명이라 추격조 적극이 안 걸려 0', calcSDBonus(rp,"RP4",on3,0).tac, 0);
eq('3/2/1 의 RP4 는 추격조 2명이라 +1', calcSDBonus(rp,"RP4",{ bpcIdx:7, s95:"", s125:"", rpActive:true },0).tac, 1);
eq('3/1/2 의 RP5 는 롱릴이라 0', calcSDBonus(rp,"RP5",on3,0).tac, 0);
/* 분업 — 승리조만 +2. 추격조·롱릴·마무리는 받지 않는다 */
var onSplit = { bpcIdx:6, s95:"", s125:"", isWinSplit:true };
eq('분업이면 승리조 +2', calcSDBonus(rp,"RP1",onSplit,0).tac, 2);
eq('분업이면 3번째 승리조도 +2', calcSDBonus(rp,"RP3",onSplit,0).tac, 2);
eq('분업이어도 화면 구위는 그대로', calcSDBonus(rp,"RP1",onSplit,0).s - calcSDBonus(rp,"RP1",off3,0).s, 0);
eq('분업은 추격조를 안 올린다', calcSDBonus(rp,"RP4",onSplit,0).tac, 0);
eq('분업은 마무리도 안 올린다', calcSDBonus(cp,"CP",onSplit,0).tac, 0);
/* 라인업에 보이는 수치와 점수 — 같은 중계 투수를 승리조 자리에 놓고 전술만 바꾼다 */
{
  const rel = { id:'tac1', role:"투수", position:"중계", cardType:"골든글러브", hand:"우", change:80, stuff:80, enhance:"9각성", sLvManual:true };
  const at = (sd, slot) => lineupPit(rel, slot, sd, lineupOpts(sd, 0));
  const w0 = getW();
  const b0 = at(off3, 'RP1'), a1 = at(on3, 'RP1'), s2 = at(onSplit, 'RP1');
  eq('적극을 켜도 화면의 변화 · 구위는 그대로', (a1.change === b0.change && a1.stuff === b0.stuff) ? 1 : 0, 1);
  eq('분업을 켜도 화면의 변화 · 구위는 그대로', (s2.change === b0.change && s2.stuff === b0.stuff) ? 1 : 0, 1);
  eq('적극이면 점수는 능력치 1 만큼 오른다', Math.round((a1.total - b0.total) * 100) / 100, Math.round((w0.c + w0.s) * 100) / 100);
  eq('분업이면 점수는 능력치 2 만큼 오른다', Math.round((s2.total - b0.total) * 100) / 100, Math.round(2 * (w0.c + w0.s) * 100) / 100);
  eq('롱릴리프는 점수도 그대로', at(on3, 'RP5').total, at(off3, 'RP5').total);
  eq('마무리는 점수도 그대로', lineupPit({ ...rel, position:'마무리' }, 'CP', on3, lineupOpts(on3, 0)).total, lineupPit({ ...rel, position:'마무리' }, 'CP', off3, lineupOpts(off3, 0)).total);
}
eq('승리조 판정 자체', isWinGroupSlot("RP1", 4) ? 1 : 0, 1);
eq('RP3 은 2/2/2 에서 승리조 아님', isWinGroupSlot("RP3", 4) ? 1 : 0, 0);
eq('CP 는 승리조 아님', isWinGroupSlot("CP", 4) ? 1 : 0, 0);
eq('RP4 는 3/1/2 에서 패전조', rpGroupOf("RP4", 6) === "패전조" ? 1 : 0, 1);
eq('RP5 는 3/1/2 에서 롱릴리프', rpGroupOf("RP5", 6) === "롱릴리프" ? 1 : 0, 1);
eq('CP 는 불펜조가 아님', rpGroupOf("CP", 6) === "" ? 1 : 0, 1);

console.log('\n[타순 가중치 · 구버전(v10) 점수] 자리의 값 — 3~4번이 정점, 6번부터 내려간다');
eq('1~2번 1.100', batMult(0), 1.100);
eq('3~4번 1.150', batMult(2), 1.150);
eq('5번 1.000', batMult(4), 1.000);
eq('6~7번 0.900', batMult(5), 0.900);
eq('8~9번 0.850', batMult(8), 0.850);
eq('타순 가중치 합', Math.round(BAT_MULT.reduce(function(a,b){return a+b;},0)*1000)/1000, 9.000);
/* 5번이 1~2번보다 낮다 — 클린업을 3~4번으로 좁힌 결과다 */
eq('5번 < 1번', batMult(4) < batMult(0) ? 1 : 0, 1);

console.log('\n[강함 가중치 · 구버전(v10) 점수] 라인업 안에서 점수 높은 순으로 곱한다');
eq('1~2위 1.350', strMult(0), 1.350);
eq('3~5위 1.200', strMult(4), 1.200);
eq('6~7위 1.000', strMult(6), 1.000);
eq('8~9위 0.850', strMult(8), 0.850);
eq('강함 가중치 합', Math.round(STR_MULT.reduce(function(a,b){return a+b;},0)*1000)/1000, 10.000);
/* 순위 매기기 — 점수가 같으면 앞선 자리가 위로 간다 */
eq('가장 강한 자리가 0위', strRanks([300,500,400])[1], 0);
eq('가장 약한 자리가 꼴찌', strRanks([300,500,400])[0], 2);
eq('동점이면 앞자리 우선', strRanks([400,400])[0], 0);
eq('빈 자리(0점)는 꼴찌', strRanks([0,350,340])[0], 2);
/* 최적 배치에서 타순 x 강함 합 */
var sortedOrd = BAT_MULT.slice().sort(function(a,b){ return b-a; });
/* 투수 10.00 보다 1.9% 높다 — 배치를 잘 한 덱이 그만큼 대우받게 한 확인된 값이다 */
eq('최적 배치 Σ(타순x강함)',
   Math.round(sortedOrd.reduce(function(t,w,i){ return t + w*STR_MULT[i]; },0)*1000)/1000, 10.190);
/* 최대 = 최강 타자를 3번에 / 최소 = 최약 타자를 8~9번에 */
eq('최대 배율', Math.round(Math.max.apply(null,BAT_MULT)*Math.max.apply(null,STR_MULT)*10000)/10000, 1.5525);
eq('최소 배율', Math.round(Math.min.apply(null,BAT_MULT)*Math.min.apply(null,STR_MULT)*10000)/10000, 0.7225);
eq('최대/최소 비', Math.round(1.5525/0.7225*100)/100, 2.15);


console.log('\n[투수 가중치] 총합 10 · 마무리 고정(CP_MULT) · 선발이 깎인 만큼 중계가 가져간다 — 표: 11-05 틀 (선발 7.30 · 마무리 0.85)');
var RPS = ["RP1","RP2","RP3","RP4","RP5","RP6"];
var r3 = function(v){ return Math.round(v*1000)/1000; };
var sumSP = function(t){ var a=SP_MULT[t], s=0; for(var i=0;i<a.length;i++) s+=a[i]; return s; };
var sumRP = function(i,t){ var s=0; RPS.forEach(function(sl){ s+=getRPWeight(i,sl,t); }); return s; };
/* 이번 표의 기준값 (보고서 '최종 가중치' 위 칸) — 가중치를 바꾸면 여기 다섯 줄만 새 값으로 고친다 */
eq('선발 기본 합 7.30', r3(sumSP('기본')), 7.3);
eq('선발 적극 합 7.25', r3(sumSP('적극')), 7.25);
eq('선발 분업 합 7.10', r3(sumSP('분업')), 7.1);
eq('마무리 0.85', CP_MULT, 0.85);
var RP_POOL = { '기본': 1.85, '적극': 1.9, '분업': 2.05 };
eq('중계 기본 몫 1.85', r3(sumRP(4,'기본')), RP_POOL['기본']);
eq('중계 적극 몫 1.90', r3(sumRP(4,'적극')), RP_POOL['적극']);
eq('중계 분업 몫 2.05', r3(sumRP(6,'분업')), RP_POOL['분업']);
/* 편성 11종 어디서나 총합이 예산과 맞아야 한다 */
for (var bi = 0; bi < 11; bi++) {
  eq('편성 ' + bi + ' 기본 합', r3(sumRP(bi,'기본')), RP_POOL['기본']);
  /* 승리조 1명 편성도 적극을 고른다 (2026-11-02 게임 규칙 정정) */
  eq('편성 ' + bi + ' 적극 합', r3(sumRP(bi,'적극')), RP_POOL['적극']);
}
/* 투수 전체 합 = 10 */
eq('투수 총합 기본', r3(sumSP('기본') + sumRP(4,'기본') + CP_MULT), 10);
eq('투수 총합 적극', r3(sumSP('적극') + sumRP(4,'적극') + CP_MULT), 10);
eq('투수 총합 분업', r3(sumSP('분업') + sumRP(6,'분업') + CP_MULT), 10);
/* 전술 표는 자리마다 손으로 잡은 값이라 "승리조만 커진다" 같은 규칙은 없다.
   총 몫이 커진다는 것과, 분업에서 승리조 순서가 뒤집힌다는 것만 고정한다. */
eq('적극이면 중계 몫이 커진다', sumRP(4,'적극') > sumRP(4,'기본') ? 1 : 0, 1);
eq('분업이면 더 커진다', sumRP(6,'분업') > sumRP(6,'적극') ? 1 : 0, 1);
eq('편성마다 값이 다르다', getRPWeight(0,'RP2','기본') === getRPWeight(3,'RP2','기본') ? 1 : 0, 0);
eq('없는 분업 표는 기본으로 떨어진다', getRPWeight(4,'RP1','분업'), getRPWeight(4,'RP1','기본'));
/* 분업은 승리조 순서가 뒤집힌다 (셋업 배치) */
eq('분업이면 3번째 승리조가 가장 큼', getRPWeight(6,'RP3','분업') > getRPWeight(6,'RP1','분업') ? 1 : 0, 1);
/* 분업 승리조 — 승1 · 셋업1(7회) · 셋업2(8회). 8회를 맡는 셋업2 가 가장 크고 승1 < 셋업1 < 셋업2 (11-05 틀: 셋업2 0.65 ~ 0.68) */
[6, 7, 8].forEach(function (bi) {
  var a = ['RP1', 'RP2', 'RP3'].map(function (s) { return getRPWeight(bi, s, '분업'); });
  eq('분업 셋업2(3번째)가 승리조에서 가장 큼 (편성 ' + bi + ')', a[2] > a[0] && a[2] > a[1] ? 1 : 0, 1);
  eq('분업 승리조 승1 < 셋1 < 셋2 · 셋2 0.65 ~ 0.68 (편성 ' + bi + ')', a[0] < a[1] && a[1] < a[2] && a[2] >= 0.65 && a[2] <= 0.68 ? 1 : 0, 1);
});
eq('기본이면 1번째가 가장 큼', getRPWeight(6,'RP1','기본') > getRPWeight(6,'RP3','기본') ? 1 : 0, 1);
/* 전술 판정 */
eq('아무것도 아니면 기본', rpTactic({}) === '기본' ? 1 : 0, 1);
eq('rpActive 면 적극', rpTactic({rpActive:true}) === '적극' ? 1 : 0, 1);
/* 분업은 승리조 3명 편성(6,7,8 = 3/1/2, 3/2/1, 3/3/0)에서만 성립한다 */
eq('3/1/2 + isWinSplit 이면 분업', rpTactic({isWinSplit:true, bpcIdx:6}) === '분업' ? 1 : 0, 1);
eq('분업이 적극보다 우선', rpTactic({isWinSplit:true, rpActive:true, bpcIdx:6}) === '분업' ? 1 : 0, 1);
/* 시트 가져오기가 2/4/0 + 분업 같은 조합을 넣어도 편성이 이기게 한다.
   안 걸러내면 선발만 분업 배율을 쓰고 중계는 기본 몫으로 떨어져 투수 합이 10 이 안 된다. */
eq('2/4/0 + isWinSplit 이면 기본', rpTactic({isWinSplit:true, bpcIdx:9}) === '기본' ? 1 : 0, 1);
eq('2/4/0 + 분업 + 적극이면 적극', rpTactic({isWinSplit:true, rpActive:true, bpcIdx:9}) === '적극' ? 1 : 0, 1);
/* 어떤 편성/전술 조합이 와도 투수 합은 10 근처여야 한다 */
for (var bpc = 0; bpc < 11; bpc++) {
  for (var fl = 0; fl < 4; fl++) {
    var st = { bpcIdx: bpc, isWinSplit: !!(fl & 1), rpActive: !!(fl & 2) };
    var tac = rpTactic(st);
    var tot = sumSP(tac) + sumRP(bpc, tac) + CP_MULT;
    eq('편성' + bpc + ' 분업' + (fl&1?'O':'X') + ' 적극' + (fl&2?'O':'X') + ' 합',
       Math.round(tot * 10) / 10, 10);
  }
}
/* 선발 배율 */
eq('1선발 기본', spMult('기본',0), 1.56);
eq('5선발 분업', spMult('분업',4), 1.32);


console.log('\n[선수 개명] 옛 이름으로 적힌 시트·도감도 같은 선수로 본다');
eq('벤릭 → 벤자민', canonPlayerName('벤릭') === '벤자민' ? 1 : 0, 1);
eq('로우먼 → 로건S', canonPlayerName('로우먼') === '로건S' ? 1 : 0, 1);
eq('새 이름은 그대로', canonPlayerName('벤자민') === '벤자민' ? 1 : 0, 1);
eq('앞뒤 공백 제거', canonPlayerName('  벤릭 ') === '벤자민' ? 1 : 0, 1);
eq('상관없는 이름은 그대로', canonPlayerName('김도영') === '김도영' ? 1 : 0, 1);
eq('빈 값은 빈 값', canonPlayerName('') === '' ? 1 : 0, 1);
eq('null 도 안전', canonPlayerName(null) === '' ? 1 : 0, 1);
/* 비슷한 이름을 잘못 끌어오지 않는지 — 로건B 는 다른 선수다 */
eq('로건B 는 건드리지 않는다', canonPlayerName('로건B') === '로건B' ? 1 : 0, 1);

/* 2026-09 개명 — 같은 선수는 어느 카드에서든 이름이 하나여야 한다 */
eq('조용호 → 조용호S', canonPlayerName('조용호') === '조용호S' ? 1 : 0, 1);
eq('조용호S 는 그대로', canonPlayerName('조용호S') === '조용호S' ? 1 : 0, 1);
eq('레이예스 → 레이예스S', canonPlayerName('레이예스') === '레이예스S' ? 1 : 0, 1);
eq('레이예스S 는 그대로', canonPlayerName('레이예스S') === '레이예스S' ? 1 : 0, 1);

/* 이진영은 동명이인이라 팀으로 갈린다 — 한화가 S, 나머지가 B */
eq('이진영 + 한화 → 이진영S', canonPlayerName('이진영', '한화') === '이진영S' ? 1 : 0, 1);
eq('이진영 + SSG → 이진영B', canonPlayerName('이진영', 'SSG') === '이진영B' ? 1 : 0, 1);
eq('이진영 + LG → 이진영B', canonPlayerName('이진영', 'LG') === '이진영B' ? 1 : 0, 1);
eq('이진영 + KT → 이진영B', canonPlayerName('이진영', 'KT') === '이진영B' ? 1 : 0, 1);
eq('팀을 모르면 이진영B', canonPlayerName('이진영') === '이진영B' ? 1 : 0, 1);
eq('이진영B 는 팀을 줘도 그대로', canonPlayerName('이진영B', '한화') === '이진영B' ? 1 : 0, 1);
eq('이진영S 는 팀을 줘도 그대로', canonPlayerName('이진영S', 'SSG') === '이진영S' ? 1 : 0, 1);
/* 팀 인자는 다른 이름에 영향이 없어야 한다 */
eq('팀 인자가 벤릭을 흔들지 않는다', canonPlayerName('벤릭', '한화') === '벤자민' ? 1 : 0, 1);

/* 팀이 안 적힌 보관함 시트는 두 이진영을 다 후보로 봐야 한다 */
eq('이진영B 무리는 둘', playerNameGroup('이진영B').length, 2);
eq('이진영S 도 같은 무리', playerNameGroup('이진영S').join('|') === '이진영B|이진영S' ? 1 : 0, 1);
eq('보통 선수는 무리가 자기 하나', playerNameGroup('김도영').join('|') === '김도영' ? 1 : 0, 1);
eq('개명한 선수도 무리는 자기 하나', playerNameGroup('벤자민').length, 1);

/* 2026-09 접미사 정리 — 도감 44명. 대표만 짚어 본다 */
eq('양현종 → 양현종B', canonPlayerName('양현종') === '양현종B' ? 1 : 0, 1);
eq('김태균 → 김태균S', canonPlayerName('김태균') === '김태균S' ? 1 : 0, 1);
eq('마틴 → 마틴C', canonPlayerName('마틴') === '마틴C' ? 1 : 0, 1);
eq('이상훈 → 이상훈C', canonPlayerName('이상훈') === '이상훈C' ? 1 : 0, 1);
eq('페르난데스 → 페르난데스S', canonPlayerName('페르난데스') === '페르난데스S' ? 1 : 0, 1);
eq('개명 안 한 선수는 그대로', canonPlayerName('김도영') === '김도영' ? 1 : 0, 1);
eq('이미 접미사가 붙었으면 그대로', canonPlayerName('김상진B') === '김상진B' ? 1 : 0, 1);

/* 팀으로 갈리는 7명 — 기본값과 예외가 둘 다 맞아야 한다 */
eq('김상훈 + 기아 → 김상훈S', canonPlayerName('김상훈', '기아') === '김상훈S' ? 1 : 0, 1);
eq('김상훈 + LG → 김상훈B', canonPlayerName('김상훈', 'LG') === '김상훈B' ? 1 : 0, 1);
eq('박찬호 + 기아 → 박찬호S', canonPlayerName('박찬호', '기아') === '박찬호S' ? 1 : 0, 1);
eq('박찬호 + 한화 → 박찬호B', canonPlayerName('박찬호', '한화') === '박찬호B' ? 1 : 0, 1);
eq('윤석민 + 기아 → 윤석민S', canonPlayerName('윤석민', '기아') === '윤석민S' ? 1 : 0, 1);
eq('윤석민 + KT → 윤석민B', canonPlayerName('윤석민', 'KT') === '윤석민B' ? 1 : 0, 1);
eq('이승호 + SSG → 이승호S', canonPlayerName('이승호', 'SSG') === '이승호S' ? 1 : 0, 1);
eq('이승호 + 키움 → 이승호C', canonPlayerName('이승호', '키움') === '이승호C' ? 1 : 0, 1);
eq('정대현 + 두산 → 정대현S', canonPlayerName('정대현', '두산') === '정대현S' ? 1 : 0, 1);
eq('정대현 + SSG → 정대현B', canonPlayerName('정대현', 'SSG') === '정대현B' ? 1 : 0, 1);
eq('최원준 + 기아 → 최원준B', canonPlayerName('최원준', '기아') === '최원준B' ? 1 : 0, 1);
eq('최원준 + 두산 → 최원준S', canonPlayerName('최원준', '두산') === '최원준S' ? 1 : 0, 1);
eq('팀을 모르면 기본값', canonPlayerName('이승호') === '이승호S' ? 1 : 0, 1);
/* 팀 인자가 갈리지 않는 이름을 흔들면 안 된다 */
eq('팀 인자가 양현종을 흔들지 않는다', canonPlayerName('양현종', '키움') === '양현종B' ? 1 : 0, 1);

/* 팀 칸이 없는 보관함 시트는 갈라진 이름을 다 후보로 봐야 한다 */
eq('갈라진 이름 무리 7개', PLAYER_NAME_GROUPS.length, 7);
eq('최원준 무리', playerNameGroup('최원준S').join('|') === '최원준B|최원준S' ? 1 : 0, 1);
eq('이승호 무리', playerNameGroup('이승호C').join('|') === '이승호C|이승호S' ? 1 : 0, 1);
eq('안 갈라진 이름은 무리가 자기 하나', playerNameGroup('김태균S').length, 1);
/* 무리마다 서로 다른 이름 둘 이상 — 표가 꼬이면 여기서 걸린다 */
eq('무리 원소가 모두 2개', PLAYER_NAME_GROUPS.filter(g => g.length === 2).length, 7);
/* 팀별 예외의 목적지는 전부 기본값과 달라야 한다 */
eq('팀 예외가 기본값과 겹치지 않는다',
   Object.keys(PLAYER_RENAME_BY_TEAM).every(k =>
     Object.values(PLAYER_RENAME_BY_TEAM[k]).every(v => v !== PLAYER_RENAME[k])) ? 1 : 0, 1);
/* 개명 결과가 또 개명 대상이면 무한 꼬임 — 그런 항목이 없어야 한다 */
eq('개명 결과는 더 안 바뀐다',
   Object.values(PLAYER_RENAME).every(v => PLAYER_RENAME[v] === undefined) ? 1 : 0, 1);

console.log('\n[도감 검색] 이름·팀·임팩트종류·초성으로 찾고, 센 카드부터 보여준다');
eq('초성 — 김도영', choseong('김도영') === 'ㄱㄷㅇ' ? 1 : 0, 1);
eq('초성 — 쌍자음', choseong('쌍둥이') === 'ㅆㄷㅇ' ? 1 : 0, 1);
eq('초성 — 한글 아닌 글자는 그대로', choseong('로하스B') === 'ㄹㅎㅅB' ? 1 : 0, 1);
eq('초성 — 빈 값', choseong('') === '' ? 1 : 0, 1);
eq('초성질의 판정 O', isChoQuery('ㄱㄷㅇ') ? 1 : 0, 1);
eq('초성질의 판정 X (완성형)', isChoQuery('김도') ? 1 : 0, 0);
eq('초성질의 판정 X (섞임)', isChoQuery('ㄱ도') ? 1 : 0, 0);

const W = { p: 1.0, a: 0.85, e: 0.4, n: 0.15, c: 1.05, s: 1.35 };
const DEX = [
  { id: 'a', name: '김도영', role: '타자', cardType: '임팩트', team: '기아', impactType: '여름사나이',
    subPosition: '3B', power: 90, accuracy: 85, eye: 70, patience: 60 },
  { id: 'b', name: '김도영', role: '타자', cardType: '시그니처', team: '기아', year: '2024',
    subPosition: '3B', power: 70, accuracy: 70, eye: 60, patience: 55 },
  { id: 'c', name: '최정', role: '타자', cardType: '임팩트', team: 'SSG', impactType: '여름사나이',
    subPosition: '3B', power: 87, accuracy: 85, eye: 73, patience: 64 },
  { id: 'd', name: '양현종B', role: '투수', cardType: '임팩트', team: '기아', position: '선발',
    impactType: '여름사나이', change: 64, stuff: 66 },
  { id: 'e', name: '박준표', role: '투수', cardType: '임팩트', team: '기아', position: '중계',
    impactType: '여름사나이', change: 78, stuff: 77 },
];
const IX = buildDexIndex(DEX, W);
const ids = (arr) => arr.map(x => x.sp.id).join('');

eq('인덱스 길이', IX.length, 5);
eq('검색용 한 줄에 임팩트종류가 들어간다', dexHay(DEX[0]).indexOf('여름사나이') >= 0 ? 1 : 0, 1);
eq('검색용 한 줄에 팀이 들어간다', dexHay(DEX[0]).indexOf('기아') >= 0 ? 1 : 0, 1);
/* 도감 정렬 점수는 9각성 기준이다 — 기본 능력치로 세면 강화 폭이 큰 카드가 낮아 보인다 */
const enhB = (ct) => getEnhVal(ct, '파워', '9각성') * W.p + getEnhVal(ct, '정확', '9각성') * W.a
  + getEnhVal(ct, '선구', '9각성') * W.e + getEnhVal(ct, '인내', '9각성') * W.n;
const enhP = (ct) => getEnhVal(ct, '변화', '9각성') * W.c + getEnhVal(ct, '구위', '9각성') * W.s;
eq('타자 점수 = (기본 + 9각성) x 파1 정0.85 선0.4 인0.15',
   Math.round(dexScore(DEX[0], W) * 100) / 100,
   Math.round((90 + 85 * 0.85 + 70 * 0.4 + 60 * 0.15 + enhB('임팩트')) * 100) / 100);
eq('9각성 가산이 실제로 들어간다', dexScore(DEX[0], W) > 90 + 85 * 0.85 + 70 * 0.4 + 60 * 0.15 ? 1 : 0, 1);
eq('강화 폭이 큰 카드가 더 많이 오른다', enhB('골든글러브') > enhB('임팩트') ? 1 : 0, 1);
eq('라이브는 각성이 없어도 표 끝으로 잘린다', enhB('라이브') > 0 ? 1 : 0, 1);
eq('투수 점수 = (기본 + 9각성) x 변1.05 구1.35',
   Math.round(dexScore(DEX[3], W) * 100) / 100,
   Math.round((64 * 1.05 + 66 * 1.35 + enhP('임팩트')) * 100) / 100);

/* 자리 구분 — 투수는 보직까지 맞아야 한다 */
eq('타자 자리엔 타자만', ids(dexSearch(IX, '타자', '', '', '')) === 'acb' ? 1 : 0, 1);
eq('선발 자리엔 선발만', ids(dexSearch(IX, '선발', '', '', '')) === 'd' ? 1 : 0, 1);
eq('중계 자리엔 중계만', ids(dexSearch(IX, '중계', '', '', '')) === 'e' ? 1 : 0, 1);
eq('마무리는 없음', dexSearch(IX, '마무리', '', '', '').length, 0);

/* 질의 없으면 센 카드부터 */
eq('점수 내림차순', ids(dexSearch(IX, '타자', '', '', '')) === 'acb' ? 1 : 0, 1);

/* 이름으로 찾으면 그 선수 카드가 뭉친다 */
eq('이름 검색', ids(dexSearch(IX, '타자', '김도영', '', '')) === 'ab' ? 1 : 0, 1);
eq('초성 검색', ids(dexSearch(IX, '타자', 'ㄱㄷㅇ', '', '')) === 'ab' ? 1 : 0, 1);
eq('임팩트종류 검색', ids(dexSearch(IX, '타자', '여름사나이', '', '')) === 'ac' ? 1 : 0, 1);
eq('팀 검색', ids(dexSearch(IX, '타자', 'SSG', '', '')) === 'c' ? 1 : 0, 1);
eq('연도 검색', ids(dexSearch(IX, '타자', '2024', '', '')) === 'b' ? 1 : 0, 1);
eq('카드종류 검색', ids(dexSearch(IX, '타자', '시그니처', '', '')) === 'b' ? 1 : 0, 1);
eq('없는 말', dexSearch(IX, '타자', '없는말', '', '').length, 0);
eq('앞뒤 공백·대소문자', ids(dexSearch(IX, '투수', '', '', '')) === '' ? 1 : 0, 1);

/* 이름 일치가 다른 항목 일치보다 위 */
eq('이름 일치가 먼저', dexRank(IX[0], '김도영', false) < dexRank(IX[0], '여름사나이', false) ? 1 : 0, 1);
eq('앞부분 일치가 부분 일치보다 위', dexRank(IX[0], '김도', false) < dexRank(IX[0], '도영', false) ? 1 : 0, 1);
eq('안 맞으면 3', dexRank(IX[0], '없는말', false), 3);

/* 칩 필터 */
eq('카드종류 칩', ids(dexSearch(IX, '타자', '', '임팩트', '')) === 'ac' ? 1 : 0, 1);
eq('팀 칩', ids(dexSearch(IX, '타자', '', '', '기아')) === 'ab' ? 1 : 0, 1);
eq('칩 두 개 겹치기', ids(dexSearch(IX, '타자', '', '시그니처', '기아')) === 'b' ? 1 : 0, 1);
eq('칩 + 검색어', ids(dexSearch(IX, '타자', 'ㄱㄷㅇ', '임팩트', '기아')) === 'a' ? 1 : 0, 1);
eq('칩이 결과를 다 걸러내면 0', dexSearch(IX, '타자', '', '라이브', '').length, 0);

/* 자리 판정 단독 */
eq('dexFitsSlot 타자', dexFitsSlot(IX[0], '타자') ? 1 : 0, 1);
eq('dexFitsSlot 타자에 투수 아님', dexFitsSlot(IX[3], '타자') ? 1 : 0, 0);
eq('dexFitsSlot 선발', dexFitsSlot(IX[3], '선발') ? 1 : 0, 1);
eq('dexFitsSlot 선발에 중계 아님', dexFitsSlot(IX[4], '선발') ? 1 : 0, 0);


console.log('\n[최대 훈련 포인트] 2026-09 국가대표 66 · 올스타 90');
eq('골든글러브 75', TRAIN_POINTS['골든글러브'], 75);
eq('시그니처 75', TRAIN_POINTS['시그니처'], 75);
eq('라이브 75', TRAIN_POINTS['라이브'], 75);
eq('임팩트 54', TRAIN_POINTS['임팩트'], 54);
eq('국가대표 66', TRAIN_POINTS['국가대표'], 66);
eq('올스타 90', TRAIN_POINTS['올스타'], 90);
eq('훈련 포인트는 전부 3 단위', Object.values(TRAIN_POINTS).every(v => v % 3 === 0) ? 1 : 0, 1);
{
  /* 유효 능력치로 가는 비율은 카드마다 같으니, 중앙값은 훈련 포인트에 비례해야 한다 */
  const D = buildDist({}, 20000);
  const med = (k) => D[k][Math.floor(D[k].length / 2)];
  eq('분포 키 26개 (훈련 12 + 특훈 14 — 와일드카드 2 포함)', Object.keys(D).length, 26);
  eq('올스타 타자 / 골글 타자 ≈ 90/75', Math.round(med('train_bat_올스타') / med('train_bat_골든글러브') * 100) / 100, 1.2, 0.05);
  eq('올스타 투수 / 골글 투수 ≈ 90/75', Math.round(med('train_pit_올스타') / med('train_pit_골든글러브') * 100) / 100, 1.2, 0.05);
  eq('국대 타자 / 골글 타자 ≈ 66/75', Math.round(med('train_bat_국가대표') / med('train_bat_골든글러브') * 100) / 100, 0.88, 0.04);
  eq('국대 투수 / 골글 투수 ≈ 66/75', Math.round(med('train_pit_국가대표') / med('train_pit_골든글러브') * 100) / 100, 0.88, 0.04);
  eq('라이브 = 골글 (둘 다 75)', Math.round(med('train_bat_라이브') / med('train_bat_골든글러브') * 100) / 100, 1.0, 0.03);
  /* 상한 — 수비 하나가 고정이라 유효 칸에 전부 몰아도 올스타 90pt 를 넘을 수 없다 */
  const top = (k) => D[k][D[k].length - 1];
  eq('올스타 타자 최댓값 ≤ 90', top('train_bat_올스타') <= 90 ? 1 : 0, 1);
  eq('국대 타자 최댓값 ≤ 66', top('train_bat_국가대표') <= 66 ? 1 : 0, 1);
  /* 특훈은 훈련 포인트와 무관 — 올스타·라이브는 특훈 분포가 없어야 한다 */
  eq('올스타 특훈 분포 없음', D['spec_bat_올스타'] === undefined ? 1 : 0, 1);
  eq('국대 특훈 분포 있음', Array.isArray(D['spec_bat_국가대표']) ? 1 : 0, 1);
  /* 특훈 기본값 = 특훈 횟수 (국가대표 +4, 와일드카드 +6) — 어떤 표본도 기본값 × 가중치 아래로 내려가지 않는다 */
  const low = (k) => D[k][0];
  const atLeast = (k, v) => low(k) >= v - 0.001 ? 1 : 0;
  eq('국대 타자 특훈 ≥ 파워 4', atLeast('spec_bat_국가대표', 4), 1);
  eq('국대 투수 특훈 ≥ 구위 4 × 1.35', atLeast('spec_pit_국가대표', 5.4), 1);
  eq('와일드카드 타자 특훈 ≥ 파워 6', atLeast('spec_bat_wc_국가대표', 6), 1);
  eq('와일드카드 투수 특훈 ≥ 구위 6 × 1.35', atLeast('spec_pit_wc_국가대표', 8.1), 1);
  eq('FA 시그 타자 특훈 ≥ 파워 5', atLeast('spec_bat_fa_시그니처', 5), 1);
  eq('골글 타자 특훈 ≥ 파워 3', atLeast('spec_bat_골든글러브', 3), 1);
  eq('와일드카드는 국가대표에만', D['spec_bat_wc_시그니처'] === undefined && D['spec_bat_fa_국가대표'] === undefined ? 1 : 0, 1);
  eq('와일드카드 특훈 중앙값 > 국대', med('spec_bat_wc_국가대표') > med('spec_bat_국가대표') ? 1 : 0, 1);
}

console.log('\n[훈재분 계산기 — 내 입력 판정]');
eq('타자 입력칸 = 파워·정확·선구·인내', TRAIN_MY_STATS['타자'].join(',') === '파워,정확,선구,인내' ? 1 : 0, 1);
eq('투수 입력칸 = 변화·구위', TRAIN_MY_STATS['투수'].join(',') === '변화,구위' ? 1 : 0, 1);
eq('타자 값만 있으면 투수는 미입력', hasTrainInput({ 파워: 12, 정확: 12, 선구: 12, 인내: 12 }, '투수') ? 1 : 0, 0);
eq('투수 값만 있으면 타자는 미입력', hasTrainInput({ 변화: 15, 구위: 15 }, '타자') ? 1 : 0, 0);
eq('타자 입력 인식', hasTrainInput({ 파워: 12 }, '타자') ? 1 : 0, 1);
eq('인내만 넣어도 입력', hasTrainInput({ 인내: 3 }, '타자') ? 1 : 0, 1);
eq('투수 입력 인식 (반대쪽 값이 남아 있어도)', hasTrainInput({ 파워: 12, 구위: 9 }, '투수') ? 1 : 0, 1);
eq('0 은 입력이 아님', hasTrainInput({ 변화: 0, 구위: 0 }, '투수') ? 1 : 0, 0);
eq('빈 입력', hasTrainInput({}, '타자') ? 1 : 0, 0);
eq('알 수 없는 포지션', hasTrainInput({ 파워: 5 }, '포수') ? 1 : 0, 0);

console.log('\n[고점판독기] 가정값은 전부 메이저이고 실제로 뜰 수 있는 조합, 상위 0.5% 안이어야 한다');
{
  __setLiveWeights(null);
  /* 앱이 백분위를 보여 줄 때 쓰는 구워 둔 분포를 소스에서 그대로 읽는다 */
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../src/deck-manager.jsx', import.meta.url), 'utf8');
  const obj = (name) => { const i = src.indexOf('var ' + name + ' = '); return JSON.parse(src.slice(src.indexOf('{', i), src.indexOf('};', i) + 1)); };
  const SKD = obj('PREBUILT_SKILL_DIST'), TRD = obj('PREBUILT_DIST');
  const LV = { '골든글러브': [6, 6, 6], '라이브': [7, 7, 7], '올스타': [8, 7, 7], '올스타25': [7, 6, 6], '시그니처': [6, 5, 5], '국가대표': [6, 5, 5], '임팩트': [6, 5, 5] };
  const base = (n) => n.replace(/\(.*?\)/g, '').trim();
  /* 조건부 스킬 — 배치·타순·능력치 구간·성급·불펜 자리·이닝에 따라 켜지고 꺼진다.
     베스트포지션은 선호 스킬이라 쓴다 (사용자 지정) */
  const COND = ['철완', '5툴플레이어', '선봉장', '도전정신', '라이징스타', '국대에이스', '리드오프', '핵타선', '공포의하위타선', '수비안정성', '빈틈없는타선', '컨택트히터',
    '원투펀치', '수호신', '긴급투입', '승리의함성', '원포인트릴리프', '얼리스타트', '흐름끊기', '기선제압', '타선지원', '대타스페셜', '약속의8회', '약속의 8회'];

  eq('스킬 경우 84가지 (구워 둔 스킬 분포와 같은 키 — 2025 올스타 12가지 포함)', Object.keys(PEAK_SKILLS).filter(k => SKD[k]).length, 84);
  let bad = [];
  for (const [key, names] of Object.entries(PEAK_SKILLS)) {
    const [cat, ct, hand, c] = key.split('|');
    const fixed = ct === '임팩트' || ct === '올스타' || ct === '올스타25';
    if (names.length !== 3) bad.push(key + ' 개수');
    const cond = { hand, cardType: ct, cat };
    names.forEach(n => {
      if (!Array.isArray(SKILLS_V11[cat][n])) bad.push(key + ' 표에 없음 ' + n);
      if (!MAJOR_V11[cat][n]) bad.push(key + ' 메이저 아님 ' + n);
      if (!skillPickable(n, cat) || !skillAllowedAt(n, cat, c === '포수') || !variantAllowed(n, cond)) bad.push(key + ' 뜰 수 없음 ' + n);
      if (ct !== '국가대표' && isNatOnlySkill(n, cat)) bad.push(key + ' 국대 전용 ' + n);
      if (COND.includes(base(n))) bad.push(key + ' 조건부 ' + n);
      if (base(n) === '패기' && (ct === '라이브' || ct === '국가대표')) bad.push(key + ' 다른 카드 이름의 패기 ' + n);
    });
    if (new Set(names.map(base)).size !== 3) bad.push(key + ' 같은 스킬 중복');
    /* 1옵션 (2026-10-25 사용자 지정) — 타자 우타해결사 · 좌타해결사 · 스위치히터(양타), 선발 우투 저니맨 · 좌투 좌승사자,
       불펜(중계 · 마무리)은 마당쇠(불펜). 포수 칸은 포수리드 다음 2옵션에 손잡이 스킬. 임팩트 · 올스타도 같은 1옵션 (골라 고정 — 2 · 3옵션으로 0.1%) */
    const handSig = cat === '타자' ? (({ '좌': '좌타해결사(좌타)', '양': '스위치히터(양타)' })[hand] || '우타해결사(우타)') : (cat === '선발' ? (hand === '좌' ? '좌승사자(좌투)' : '저니맨') : '마당쇠(불펜)');
    if (c === '포수' ? (names[0] !== '포수리드' || names[1] !== handSig) : names[0] !== handSig) bad.push(key + ' 1옵션 ' + names.slice(0, 2).join(','));
    /* 백분위 — 임팩트·올스타는 1옵션을 빼고 2·3옵션만으로 */
    const sc = Math.round(names.reduce((t2, n, k) => t2 + ((fixed && k === 0) ? 0 : getSkillScore(n, LV[ct][k], cat, true)), 0) * 100) / 100;
    const pct = pctFromDist(SKD[key], sc);
    if (!(pct <= 0.5)) bad.push(key + ' 백분위 ' + pct);
    if (sc >= SKD[key][SKD[key].length - 1]) bad.push(key + ' 표본 최고점 이상 ' + sc);
  }
  eq('스킬 84가지 — 메이저·실제로 뜸·1옵션 규칙·상위 0.5% 안 (' + (bad.slice(0, 3).join(' / ') || '문제 없음') + ')', bad.length, 0);
  eq('골글 우타 — 우타해결사 · 대표타자 · 베스트포지션 (상위 0.1%)', PEAK_SKILLS['타자|골든글러브|우|-'].join(',') === '우타해결사(우타),대표타자,베스트포지션' ? 1 : 0, 1);
  eq('투수 42가지 — 1옵션 선발 우투 저니맨 · 좌투 좌승사자, 불펜 마당쇠', Object.entries(PEAK_SKILLS).filter(([k, v]) => { const [cat, , hand] = k.split('|'); return cat !== '타자' && v[0] === (cat === '선발' ? (hand === '좌' ? '좌승사자(좌투)' : '저니맨') : '마당쇠(불펜)'); }).length, 42);
  eq('우타 14가지 모두 우타해결사', Object.entries(PEAK_SKILLS).filter(([k, v]) => k.split('|')[0] === '타자' && k.split('|')[2] === '우' && v.includes('우타해결사(우타)')).length, 14);
  eq('양타 14가지 모두 스위치히터', Object.entries(PEAK_SKILLS).filter(([k, v]) => k.split('|')[0] === '타자' && k.split('|')[2] === '양' && v.includes('스위치히터(양타)')).length, 14);
  eq('타자 비포수 21가지 모두 대표타자 · 베스트포지션 중 하나 이상 (포수 칸은 남는 칸이 하나라 0.1% 맞추기가 먼저)', Object.entries(PEAK_SKILLS).filter(([k, v]) => k.startsWith('타자|') && k.endsWith('|-') && v.some(n => n === '대표타자' || n === '베스트포지션')).length, 21);
  eq('포수 21가지 모두 1옵션 포수리드', Object.entries(PEAK_SKILLS).filter(([k, v]) => k.endsWith('|포수') && v[0] === '포수리드').length, 21);
  eq('좌타 14가지 모두 좌타해결사', Object.entries(PEAK_SKILLS).filter(([k, v]) => k.split('|')[0] === '타자' && k.split('|')[2] === '좌' && v.includes('좌타해결사(좌타)')).length, 14);

  bad = [];
  /* v1.1(2026-10-21): 투수는 [변화, 구위, 제구] 세 칸 · 선발(pit) · 불펜(rp) 가중치 따로 */
  const PW3 = { pit: [1.0, 1.15, 0.25], rp: [0.9, 1.25, 0.25] };
  for (const [key, v] of Object.entries(PEAK_TRAIN)) {
    const [role, ct] = key.split('_');
    const sc = role === 'bat' ? v[0] * 1 + v[1] * 0.85 + v[2] * 0.4 + v[3] * 0.15 : v[0] * PW3[role][0] + v[1] * PW3[role][1] + (v[2] || 0) * PW3[role][2];
    if (v.reduce((a, b) => a + b, 0) > TRAIN_POINTS[ct]) bad.push(key + ' 포인트 초과');
    const pct = getPercentile(TRD['train_' + key], Math.round(sc * 100) / 100);
    if (!(pct >= 0.1 && pct <= 0.5)) bad.push(key + ' 백분위 ' + pct);
  }
  eq('훈련 18가지(투수 선발 · 불펜 · 제구) — 포인트 안이고 상위 0.1~0.5% (' + (bad.join(' / ') || '문제 없음') + ')', bad.length + (Object.keys(PEAK_TRAIN).length === 18 ? 0 : 100), 0);

  bad = [];
  for (const [key, v] of Object.entries(PEAK_SPEC)) {
    const parts = key.split('_'), role = parts[0], ct = parts[parts.length - 1];
    /* 특훈 횟수 = 기본 보너스 (골글·시그·임팩트 3, 국대 4, FA·와일드카드 +2) */
    const trials = specTrialsOf({ cardType: ct, isFa: parts[1] === 'fa', isWildcard: parts[1] === 'wc' });
    const b0 = trials;
    const perTrial = ct === '임팩트' ? 2 : 3;
    if (v.some(x => x > 15)) bad.push(key + ' 15 초과');
    if (v[role === 'bat' ? 0 : 1] < b0) bad.push(key + ' 기본값 미만');
    if (v.reduce((a, b) => a + b, 0) - b0 > trials * perTrial) bad.push(key + ' 시행 초과');
    const sc = role === 'bat' ? v[0] * 1 + v[1] * 0.85 + v[2] * 0.4 + v[3] * 0.15 : v[0] * PW3[role][0] + v[1] * PW3[role][1] + (v[2] || 0) * PW3[role][2];
    const pct = getPercentile(TRD['spec_' + key], Math.round(sc * 100) / 100);
    if (!(pct >= 0.1 && pct <= 0.5)) bad.push(key + ' 백분위 ' + pct);
  }
  eq('특훈 21가지(투수 선발 · 불펜 · 제구, 와일드카드 포함) — 15 이하·기본값 포함·상위 0.1~0.5% (' + (bad.join(' / ') || '문제 없음') + ')', bad.length + (Object.keys(PEAK_SPEC).length === 21 ? 0 : 100), 0);
  /* 앱 분포에도 와일드카드 특훈 키가 있다 */
  eq('앱 분포 — 와일드카드 특훈 타자·투수', Array.isArray(TRD['spec_bat_wc_국가대표']) && Array.isArray(TRD['spec_pit_wc_국가대표']) ? 1 : 0, 1);
  eq('앱 분포 — 국대 특훈 최솟값은 기본 +4 (파워 4)', TRD['spec_bat_국가대표'][0], 4);
  eq('앱 분포 — 와일드카드 특훈 최솟값은 기본 +6 (선발 구위 6 × 1.15)', TRD['spec_pit_wc_국가대표'][0], 6.9);
  eq('앱 분포 — 와일드카드 특훈 최솟값은 기본 +6 (불펜 구위 6 × 1.25)', TRD['spec_rp_wc_국가대표'][0], 7.5);

  eq('잠재력 — 풀스윙·장타억제 SR+, 클러치·침착 A', PEAK_POT['풀스윙'] === 'SR+' && PEAK_POT['장타억제'] === 'SR+' && PEAK_POT['클러치'] === 'A' && PEAK_POT['침착'] === 'A' ? 1 : 0, 1);
  eq('각성 — 임팩트·올스타가 S, 나머지는 A', PEAK_AWK['임팩트'] === 'S' && PEAK_AWK['올스타'] === 'S' && Object.keys(PEAK_AWK).length === 2 ? 1 : 0, 1);

  /* peakPl */
  const bat = { id: 'x', role: '타자', cardType: '골든글러브', hand: '우', name: '가', team: 'LG', power: 80, accuracy: 80, eye: 70, patience: 60,
    enhance: '9각성', sLvManual: false, skill1: '', skill2: '', skill3: '', pot1: '', pot2: '' };
  const snap = JSON.stringify(bat);
  const pb = peakPl(bat, '1B');
  const sk3 = (p) => [p.skill1, p.skill2, p.skill3].join(',');
  eq('원본은 그대로', JSON.stringify(bat) === snap ? 1 : 0, 1);
  eq('골글 우타 — 스킬', sk3(pb) === PEAK_SKILLS['타자|골든글러브|우|-'].join(',') ? 1 : 0, 1);
  eq('골글 우타 — 레벨 6/6/6 (수동)', pb.sLvManual && pb.s1Lv === 6 && pb.s2Lv === 6 && pb.s3Lv === 6 ? 1 : 0, 1);
  eq('골글 우타 — 훈련', [pb.trainP, pb.trainA, pb.trainE, pb.trainN].join(',') === PEAK_TRAIN.bat_골든글러브.join(',') ? 1 : 0, 1);
  eq('골글 우타 — 특훈', [pb.specPower, pb.specAccuracy, pb.specEye, pb.specPatience].join(',') === PEAK_SPEC.bat_골든글러브.join(',') ? 1 : 0, 1);
  eq('타자 잠재력 — 풀스윙 SR+ · 클러치 A', pb.pot1 === 'SR+' && pb.pot2 === 'A' && pb.potType1 === '풀스윙' && pb.potType2 === '클러치' ? 1 : 0, 1);
  eq('각성 — 골글은 A, 종류가 없으면 첫 종류', pb.pot3 === 'A' && pb.potType3 === POT_TYPES_AWK_BAT[0] ? 1 : 0, 1);
  eq('잠재력 종류를 바꿔 둔 칸은 종류대로', (() => { const q = peakPl({ ...bat, potType1: '클러치', potType2: '풀스윙' }, '1B'); return q.pot1 === 'A' && q.pot2 === 'SR+'; })() ? 1 : 0, 1);
  eq('강화·카드 정보는 그대로', pb.enhance === '9각성' && pb.name === '가' && pb.team === 'LG' && pb.power === 80 ? 1 : 0, 1);
  eq('포수 자리는 포수 조합 — 1옵션 포수리드 Lv6', (() => { const q = peakPl(bat, 'C'); return sk3(q) === PEAK_SKILLS['타자|골든글러브|우|포수'].join(',') && q.skill1 === '포수리드' && q.s1Lv === 6; })() ? 1 : 0, 1);
  eq('좌타는 좌타해결사부터', peakPl({ ...bat, hand: '좌' }, 'RF').skill1 === '좌타해결사(좌타)' ? 1 : 0, 1);
  eq('양타는 스위치히터부터', peakPl({ ...bat, hand: '양' }, 'DH').skill1 === '스위치히터(양타)' ? 1 : 0, 1);
  eq('빈 선수는 그대로', peakPl(null, 'C') === null ? 1 : 0, 1);

  /* 임팩트·올스타 — 1옵션은 골라 고정할 수 있어 표의 1옵션(손잡이 스킬)으로, 2 · 3옵션은 그 두 칸 분포의 0.1% (2026-10-25) */
  const imp = { ...bat, cardType: '임팩트', skill1: '대표타자', s1Lv: 0, sLvManual: false };
  const pi = peakPl(imp, 'LF');
  eq('임팩트 타자 — 1옵션 우타해결사 Lv6 (골라 고정)', pi.skill1 === '우타해결사(우타)' && pi.s1Lv === 6 ? 1 : 0, 1);
  eq('임팩트 타자 — 2·3옵션 Lv5', pi.skill2 === PEAK_SKILLS['타자|임팩트|우|-'][1] && pi.s2Lv === 5 && pi.s3Lv === 5 ? 1 : 0, 1);
  eq('임팩트 좌타 — 좌타해결사부터', (() => { const q = peakPl({ ...imp, hand: '좌' }, 'LF'); return q.skill1 === '좌타해결사(좌타)' && sk3(q) === PEAK_SKILLS['타자|임팩트|좌|-'].join(','); })() ? 1 : 0, 1);
  eq('임팩트 각성 — S', pi.pot3 === 'S' ? 1 : 0, 1);
  eq('임팩트 포수 — 1옵션 포수리드, 2옵션 우타해결사', (() => { const q = peakPl(imp, 'C'); return q.skill1 === '포수리드' && q.s1Lv === 6 && q.skill2 === '우타해결사(우타)' && q.s2Lv === 5; })() ? 1 : 0, 1);
  const impM = { ...imp, sLvManual: true, s1Lv: 7 };
  eq('FA 시그 — FA 특훈', peakPl({ ...bat, cardType: '시그니처', isFa: true }, '1B').specPower === PEAK_SPEC.bat_fa_시그니처[0] ? 1 : 0, 1);
  eq('라이브 — 특훈 없음, 내 값 그대로', peakPl({ ...bat, cardType: '라이브', specPower: 2 }, '1B').specPower === 2 ? 1 : 0, 1);
  const season = peakPl({ ...bat, cardType: '시즌', trainP: 4 }, '1B');
  eq('시즌 — 스킬은 시그니처 표, 훈련 그대로, 각성 A', sk3(season) === PEAK_SKILLS['타자|시그니처|우|-'].join(',') && season.trainP === 4 && season.pot3 === 'A' ? 1 : 0, 1);

  /* 투수 */
  const pit = { id: 'p', role: '투수', position: '선발', cardType: '골든글러브', hand: '좌', change: 80, stuff: 80, enhance: '9각성', sLvManual: false };
  const pp = peakPl(pit, 'SP1');
  eq('선발 좌투 — 좌승사자부터', sk3(pp) === PEAK_SKILLS['선발|골든글러브|좌|-'].join(',') && pp.skill1 === '좌승사자(좌투)' ? 1 : 0, 1);
  eq('선발 — 훈련·특훈', pp.trainC === PEAK_TRAIN.pit_골든글러브[0] && pp.specStuff === PEAK_SPEC.pit_골든글러브[1] ? 1 : 0, 1);
  eq('투수 잠재력 — 장타억제 SR+ · 침착 A, 각성 A', pp.pot1 === 'SR+' && pp.pot2 === 'A' && pp.potType1 === '장타억제' && pp.potType2 === '침착' && pp.pot3 === 'A' && pp.potType3 === POT_TYPES_AWK_PIT[0] ? 1 : 0, 1);
  eq('올스타 좌투 선발 — 좌승사자 Lv8', (() => { const q = peakPl({ ...pit, cardType: '올스타' }, 'SP1'); return q.skill1 === '좌승사자(좌투)' && q.s1Lv === 8; })() ? 1 : 0, 1);
  eq('임팩트 우투 선발 — 저니맨', peakPl({ ...pit, cardType: '임팩트', hand: '우' }, 'SP2').skill1 === '저니맨' ? 1 : 0, 1);
  eq('임팩트 중계·마무리 — 1옵션 마당쇠 Lv6 (골라 고정)', (() => { const a = peakPl({ ...pit, cardType: '임팩트', position: '중계' }, 'RP1'), b = peakPl({ ...pit, cardType: '임팩트', position: '마무리', hand: '우' }, 'CP'); return a.skill1 === '마당쇠(불펜)' && a.s1Lv === 6 && b.skill1 === '마당쇠(불펜)'; })() ? 1 : 0, 1);
  eq('마무리 자리 — 표대로 마당쇠부터', (() => { const q = peakPl({ ...pit, position: '마무리', hand: '우' }, 'CP'); return sk3(q) === PEAK_SKILLS['마무리|골든글러브|우|-'].join(',') && q.skill1 === '마당쇠(불펜)'; })() ? 1 : 0, 1);
  eq('임팩트 마무리 — 1옵 Lv6, 2·3옵 Lv5 (표대로)', (() => { const q = peakPl({ ...pit, cardType: '임팩트', position: '마무리' }, 'CP'); return sk3(q) === PEAK_SKILLS['마무리|임팩트|좌|-'].join(',') && q.s1Lv === 6 && q.s2Lv === 5 && q.s3Lv === 5; })() ? 1 : 0, 1);

  /* 내 값이 더 좋으면 그대로 */
  const strong = { ...bat, sLvManual: true, skill1: '정밀타격', s1Lv: 10, skill2: '워크에식', s2Lv: 10, skill3: '빅게임헌터', s3Lv: 10,
    trainP: 40, trainA: 30, specPower: 15, specAccuracy: 15, pot1: 'SR+', pot2: 'S', potType3: '속구대처', pot3: 'S' };
  const ps = peakPl(strong, '1B');
  eq('더 좋은 스킬은 그대로', ps.skill3 === '빅게임헌터' && ps.s1Lv === 10 ? 1 : 0, 1);
  eq('더 좋은 훈련은 그대로', ps.trainP === 40 && ps.trainA === 30 ? 1 : 0, 1);
  eq('더 좋은 특훈은 그대로', ps.specPower === 15 ? 1 : 0, 1);
  eq('잠재력은 칸마다 — 클러치 S 는 A 보다 좋아 그대로', ps.pot1 === 'SR+' && ps.pot2 === 'S' ? 1 : 0, 1);
  eq('각성 — 내 S 가 A 보다 좋아 그대로', ps.potType3 === '속구대처' && ps.pot3 === 'S' ? 1 : 0, 1);
  const pw = peakPl({ ...bat, pot1: 'C', pot2: 'C', potType3: '속구대처', pot3: 'C' }, '1B');
  eq('낮은 잠재력은 올린다', pw.pot1 === 'SR+' && pw.pot2 === 'A' && pw.pot3 === 'A' && pw.potType3 === '속구대처' ? 1 : 0, 1);

  const lu = (p) => ({ enhance: p.enhance, trainP: p.trainP || 0, trainA: p.trainA || 0, trainE: p.trainE || 0, trainN: p.trainN || 0, trainC: p.trainC || 0, trainS: p.trainS || 0,
    skill1: p.skill1 || '', s1Lv: p.s1Lv || 0, skill2: p.skill2 || '', s2Lv: p.s2Lv || 0, skill3: p.skill3 || '', s3Lv: p.s3Lv || 0 });
  let down = 0;
  for (const p of [bat, imp, impM, strong, { ...bat, hand: '좌', trainP: 25, trainA: 25 }, { ...bat, hand: '양', pot2: 'SR+' }]) {
    const q = peakPl(p, '1B');
    if (calcBat(q, lu(q)).total < calcBat(p, lu(p)).total) down++;
  }
  for (const p of [pit, { ...pit, position: '중계' }, { ...pit, position: '마무리', trainC: 30, trainS: 30 }, { ...pit, cardType: '임팩트', hand: '우' }]) {
    const q = peakPl(p, 'SP1');
    if (calcPit(q, lu(q)).total < calcPit(p, lu(p)).total) down++;
  }
  eq('고점을 켜서 점수가 떨어지는 선수 없음', down, 0);

  /* peakBuffState — 고점 계산용 팀 버프. 내 덱 값(여러 화면이 같이 쓰는 객체)은 안 바뀐다 */
  const realSd = { bpcIdx: 3, catchLead: '', _autoCatch: '없음', _autoNatBat: '6렙', _autoNatPit: '없음' };
  const realCopy = JSON.stringify(realSd);
  const pbs = peakBuffState(realSd, { ...realSd, _autoCatch: '6렙', _autoNatBat: '5렙', _autoNatPit: '5렙' });
  eq('팀 버프 — 고점 포수의 포수리드를 쓴다', pbs._autoCatch === '6렙' ? 1 : 0, 1);
  eq('팀 버프 — 고점 투수의 국대에이스를 쓴다', pbs._autoNatPit === '5렙' ? 1 : 0, 1);
  eq('팀 버프 — 내 덱이 더 높으면 내 값 (국대에이스 6렙 유지)', pbs._autoNatBat === '6렙' ? 1 : 0, 1);
  eq('팀 버프 — 나머지 설정은 그대로', pbs.bpcIdx === 3 && pbs.catchLead === '' ? 1 : 0, 1);
  eq('팀 버프 — 내 덱 객체는 그대로 두고 새 객체', JSON.stringify(realSd) === realCopy && pbs !== realSd ? 1 : 0, 1);
  eq('팀 버프 — 값이 비어 있어도 된다', peakBuffState({}, { _autoCatch: '7렙' })._autoCatch === '7렙' && peakBuffState({ _autoCatch: '8렙' }, {})._autoCatch === '8렙' ? 1 : 0, 1);
  const pitSD = (sd) => calcPit(pit, lu(pit), calcSDBonus(pit, 'SP1', sd, 0)).total;
  eq('고점 포수의 포수리드 6렙이 투수 점수에 들어간다 (변화 1.05 + 구위 1.35)',
    pitSD(peakBuffState({ _autoCatch: '없음' }, { _autoCatch: '6렙' })) - pitSD({ _autoCatch: '없음' }), 2.4, 0.011);
}

console.log('\n[특수 스킬 자동 감지] 2026-09-18 — 점수 계산과 같은 실제 적용 레벨(effSkillLv)로 본다');
{
  const S27 = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH', 'SP1', 'SP2', 'SP3', 'SP4', 'SP5',
    'RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6', 'CP', 'BN1', 'BN2', 'BN3', 'BN4', 'BN5', 'BN6'];
  const find = (d, sd) => detectTeamBuffs(S27, (s) => d[s] || null, sd || {});
  /* 레벨을 "자동"으로 둔 선수 (신규 선수 기본값) */
  const auto = (o) => ({ sLvManual: false, ...o });
  const natB = (o) => auto({ role: '타자', cardType: '국가대표', ...o });
  const natP = (o) => auto({ role: '투수', position: '선발', cardType: '국가대표', ...o });
  const catcher = (ct, o) => auto({ role: '타자', cardType: ct, skill1: '포수리드', ...o });

  eq('국대에이스 1옵 · 자동 레벨 국가대표 → 6렙', find({ DH: natB({ skill1: '국대에이스' }) }).natBat === '6렙' ? 1 : 0, 1);
  eq('국대에이스 2옵 · 자동 레벨 → 5렙', find({ DH: natB({ skill2: '국대에이스' }) }).natBat === '5렙' ? 1 : 0, 1);
  eq('새 이름(국대에이스(버프X))도 같다', find({ DH: natB({ skill1: '국대에이스(버프X)' }) }).natBat === '6렙' ? 1 : 0, 1);
  eq('투수 카드면 투수용으로 잡는다', (() => { const r = find({ SP1: natP({ skill1: '국대에이스' }) }); return r.natPit === '6렙' && r.natBat === '없음'; })() ? 1 : 0, 1);
  eq('레벨을 직접 넣은 선수는 그 레벨 (5렙)', find({ DH: { role: '타자', cardType: '국가대표', sLvManual: true, skill1: '국대에이스', s1Lv: 5 } }).natBat === '5렙' ? 1 : 0, 1);
  eq('직접 넣었는데 레벨이 0이면 없음', find({ DH: { role: '타자', cardType: '국가대표', sLvManual: true, skill1: '국대에이스', s1Lv: 0 } }).natBat === '없음' ? 1 : 0, 1);
  eq('국대에이스는 6렙 상한 — 옛 저장값 10렙도 6렙',
    find({ DH: { role: '타자', cardType: '국가대표', sLvManual: true, skill1: '국대에이스', s1Lv: 10 } }).natBat === '6렙' ? 1 : 0, 1);
  eq('버프 스킬이 아니면 안 잡는다', find({ DH: auto({ role: '타자', cardType: '라이브', skill1: '정밀타격' }) }).natBat === '없음' ? 1 : 0, 1);

  eq('포수리드 · 자동 레벨 골든글러브 1옵 → 6렙', find({ C: catcher('골든글러브') }).catchLead === '6렙' ? 1 : 0, 1);
  eq('포수리드 · 자동 레벨 라이브 1옵 → 7렙', find({ C: catcher('라이브') }).catchLead === '7렙' ? 1 : 0, 1);
  eq('포수리드 · 자동 레벨 올스타 1옵 → 8렙', find({ C: catcher('올스타') }).catchLead === '8렙' ? 1 : 0, 1);
  eq('포수리드 · 포지션 특훈 스킬 보너스 +1 (라이브 7 → 8)',
    find({ C: catcher('라이브') }, { pts_C: ['포수리드', ''] }).catchLead === '8렙' ? 1 : 0, 1);
  eq('포수리드 · 10렙 상한 (수동 10 + 특훈 보너스)',
    find({ C: { role: '타자', cardType: '라이브', sLvManual: true, skill1: '포수리드', s1Lv: 10 } }, { pts_C: ['포수리드'] }).catchLead === '10렙' ? 1 : 0, 1);
  eq('포수리드 · 옛 이름 "포수 리드" 도 잡는다', find({ C: catcher('라이브', { skill1: '포수 리드' }) }).catchLead === '7렙' ? 1 : 0, 1);
  eq('국대에이스는 후보 칸도 본다', find({ BN3: natB({ skill1: '국대에이스' }) }).natBat === '6렙' ? 1 : 0, 1);
  eq('국대에이스 여럿이면 가장 높은 레벨',
    find({ DH: natB({ skill2: '국대에이스' }), BN1: natB({ skill1: '국대에이스' }) }).natBat === '6렙' ? 1 : 0, 1);
  /* 포수리드는 포수로 나가야 걸린다 (2026-09-18 사용자 확인) */
  eq('포수리드 · 다른 자리 선수 것은 안 본다', find({ DH: catcher('올스타') }).catchLead === '없음' ? 1 : 0, 1);
  eq('포수리드 · 후보 포수 것도 안 본다', find({ BN1: catcher('올스타') }).catchLead === '없음' ? 1 : 0, 1);
  eq('포수리드 · 포수 자리 값만 쓴다 (후보에 더 높은 포수가 있어도)',
    find({ C: catcher('골든글러브'), BN1: catcher('올스타') }).catchLead === '6렙' ? 1 : 0, 1);
  eq('빈 라인업은 모두 없음', (() => { const r = find({}); return r.natBat === '없음' && r.natPit === '없음' && r.catchLead === '없음'; })() ? 1 : 0, 1);

  /* computeLineupSetDeck 이 sdState 에 채우고, 그 값이 점수에 들어간다 */
  const sd = { liveSetPo: 0 };
  computeLineupSetDeck((s) => ({ C: catcher('라이브'), DH: natB({ skill1: '국대에이스' }), SP1: natP({ skill2: '국대에이스' }) })[s] || null, sd);
  eq('sdState 에 채운다', sd._autoCatch === '7렙' && sd._autoNatBat === '6렙' && sd._autoNatPit === '5렙' ? 1 : 0, 1);
  const pitOnly = { role: '투수', position: '선발', cardType: '골든글러브', change: 100, stuff: 100 };
  const luP = (p) => ({ enhance: p.enhance, trainC: 0, trainS: 0, skill1: '', s1Lv: 0, skill2: '', s2Lv: 0, skill3: '', s3Lv: 0 });
  const pitWith = (s) => calcPit(pitOnly, luP(pitOnly), calcSDBonus(pitOnly, 'SP1', s, 0)).total;
  eq('자동 레벨 포수의 포수리드 7렙이 투수 점수에 들어간다 (변화 1.05 + 구위 1.35)',
    pitWith(sd) - pitWith({ liveSetPo: 0, _autoCatch: '없음', _autoNatPit: '없음' }),
    1.05 + 1.35 + (1.05 + 1.35), 0.011);   /* 포수리드 7렙 + 국대에이스(투수) 5렙 */
  eq('패널에서 직접 고른 값이 자동 감지보다 우선',
    pitWith({ ...sd, catchLead: '없음', natPit: '없음' }) - pitWith({ liveSetPo: 0 }), 0, 0.011);
}

console.log('\n[스킬 레벨 저장] 2026-09-18 사용자 확인 — 자동이면 계산된 레벨을 저장한다');
{
  const nat = (o) => ({ role: '타자', cardType: '국가대표', sLvManual: false, ...o });
  eq('자동 1옵 — 저장 레벨이 6', normPlayerSkills(nat({ skill1: '국대에이스' })).s1Lv, 6);
  eq('자동 2옵 — 저장 레벨이 5', normPlayerSkills(nat({ skill2: '국대에이스' })).s2Lv, 5);
  eq('자동 라이브 1옵 — 저장 레벨이 7',
    normPlayerSkills({ role: '타자', cardType: '라이브', sLvManual: false, skill1: '포수리드' }).s1Lv, 7);
  eq('자동이라도 포지션 특훈 보너스는 저장하지 않는다 (자리마다 다르므로)',
    normPlayerSkills({ role: '타자', cardType: '라이브', sLvManual: false, skill1: '포수리드' }).s1Lv, 7);
  eq('직접 넣은 레벨은 그대로',
    normPlayerSkills({ role: '타자', cardType: '라이브', sLvManual: true, skill1: '포수리드', s1Lv: 9 }).s1Lv, 9);
  eq('국가대표 전용 스킬은 직접 넣어도 6 상한',
    normPlayerSkills({ role: '타자', cardType: '국가대표', sLvManual: true, skill1: '국대에이스', s1Lv: 10 }).s1Lv, 6);
  eq('띄어쓰기만 다른 옛 이름은 표 이름으로 정리',
    normPlayerSkills(nat({ skill1: '포수 리드' })).skill1 === '포수리드' ? 1 : 0, 1);
  eq('스킬이 없으면 그대로 둔다', normPlayerSkills({ role: '타자', cardType: '라이브', sLvManual: false }).s1Lv === undefined ? 1 : 0, 1);
  eq('고칠 게 없으면 같은 객체', (() => { const p = nat({ skill1: '국대에이스', s1Lv: 6 }); return normPlayerSkills(p) === p; })() ? 1 : 0, 1);
  eq('목록도 같은 규칙', normPlayerList([nat({ skill1: '국대에이스' })])[0].s1Lv, 6);

  /* 포지션 특훈 스킬 보너스는 띄어쓰기가 달라도 붙는다 */
  eq('특훈 보너스 — 띄어쓰기 무시', hasPtSkill(['포수 리드'], '포수리드') ? 1 : 0, 1);
  eq('특훈 보너스 — 다른 스킬은 아님', hasPtSkill(['정밀타격'], '포수리드') ? 1 : 0, 0);
  eq('효과 레벨에도 반영 (라이브 7 + 보너스 = 8)',
    effSkillLv('포수리드', 0, false, '라이브', 1, '타자', ['포수 리드']), 8);
}

console.log('\n[자동 최적화] 2026-09-18 — 구간마다 총점을 견주고, 연도 구간은 연도덱 설정을 따른다');
{
  /* 가짜 총점: 켠 쪽마다 미리 정한 점수를 더한다. 연도가 붙으면 그 연도 점수를 쓴다 */
  const mk = (table) => (sd) => {
    let t = 0;
    for (const k of Object.keys(sd)) {
      if (!/^s\d+$/.test(k) || !sd[k]) continue;
      const side = String(sd[k]).charAt(0), yr = String(sd[k]).split(':')[1] || '';
      t += (table[k.slice(1) + side + (yr ? ':' + yr : '')] || 0);
    }
    return t;
  };
  const base = { s95: '', s125: '', s110: '', teamName: '키움' };

  /* 높은 쪽을 고른다 */
  let r = optimizeSetDeck(base, 200, mk({ '40L': 5, '40R': 9, '60L': 3, '60R': 1 }), {});
  eq('총점이 높은 쪽을 고른다 (40 우, 60 좌)', r.next.s40 === 'R' && r.next.s60 === 'L' ? 1 : 0, 1);
  eq('110 은 건드리지 않는다 (덱 구단이 정함)', r.next.s110 === '' ? 1 : 0, 1);
  eq('연도덱을 안 고르면 다섯 구간을 비운다',
    r.blanks.join('·') === '55·75·180·185·190' && [55, 75, 180, 185, 190].every((sp) => r.next['s' + sp] === '') ? 1 : 0, 1);

  /* 좌·우가 같으면 굳어 있는 쪽 (전원 자팀 스페셜 덱의 30·90·150·170 처럼) */
  r = optimizeSetDeck(base, 200, mk({}), {});
  eq('같으면 30·90·150·170 은 좌', [30, 90, 150, 170].every((sp) => r.next['s' + sp] === 'L') ? 1 : 0, 1);
  eq('같으면 50·130·105·165·195·115·95 는 우',
    [50, 130, 105, 165, 195, 115, 95].every((sp) => r.next['s' + sp] === 'R') ? 1 : 0, 1);
  eq('같으면 125·175 는 좌', [125, 175].every((sp) => r.next['s' + sp] === 'L') ? 1 : 0, 1);
  eq('70·135 는 굳어 있지 않다 (덱에 따라 갈림)', SD_TIE_SIDE[70] === undefined && SD_TIE_SIDE[135] === undefined ? 1 : 0, 1);

  /* 열리지 않은 구간은 그대로 둔다 */
  r = optimizeSetDeck(base, 100, mk({ '40L': 5 }), {});
  eq('셋포가 모자란 구간은 손대지 않는다', r.next.s120 === undefined && r.next.s40 === 'L' ? 1 : 0, 1);

  /* 연도덱 — 체크한 쪽만 채운다 */
  r = optimizeSetDeck(base, 200, mk({}), { pitOn: true, pitYears: ['2024'] });
  eq('투수 연도덱 — 55·190 우에 그 연도', r.next.s55 === 'R:2024' && r.next.s190 === 'R:2024' ? 1 : 0, 1);
  eq('투수만 체크하면 75 는 우', r.next.s75 === 'R:2024' ? 1 : 0, 1);
  eq('투수만 체크하면 타자 구간은 비운다', r.blanks.join('·') === '180·185' ? 1 : 0, 1);
  r = optimizeSetDeck(base, 200, mk({}), { batOn: true, batYears: ['2026'] });
  eq('타자 연도덱 — 180·185 우에 그 연도', r.next.s180 === 'R:2026' && r.next.s185 === 'R:2026' ? 1 : 0, 1);
  eq('타자만 체크하면 75 는 좌', r.next.s75 === 'L:2026' ? 1 : 0, 1);
  eq('타자만 체크하면 투수 구간은 비운다', r.blanks.join('·') === '55·190' ? 1 : 0, 1);

  /* 둘 다 체크하면 75 는 좌·우를 견준다 */
  r = optimizeSetDeck(base, 200, mk({ '75L:2026': 10, '75R:2024': 4 }), { batOn: true, batYears: ['2026'], pitOn: true, pitYears: ['2024'] });
  eq('둘 다 체크 — 75 는 총점이 높은 쪽 (타자)', r.next.s75 === 'L:2026' ? 1 : 0, 1);
  r = optimizeSetDeck(base, 200, mk({ '75L:2026': 3, '75R:2024': 12 }), { batOn: true, batYears: ['2026'], pitOn: true, pitYears: ['2024'] });
  eq('둘 다 체크 — 75 는 총점이 높은 쪽 (투수)', r.next.s75 === 'R:2024' ? 1 : 0, 1);
  eq('둘 다 체크하면 비우는 구간이 없다', r.blanks.length, 0);

  /* 연도 후보가 여럿이면 총점이 가장 높은 연도 */
  r = optimizeSetDeck(base, 200, mk({ '185R:2020': 4, '185R:2026': 11, '180R:2020': 9, '180R:2026': 2 }),
    { batOn: true, batYears: ['2020', '2026'] });
  eq('연도 자동 — 구간마다 가장 높은 연도', r.next.s185 === 'R:2026' && r.next.s180 === 'R:2020' ? 1 : 0, 1);

  /* 원본 sdState 는 그대로 */
  const keep = JSON.stringify(base);
  optimizeSetDeck(base, 200, mk({ '40R': 9 }), {});
  eq('sdState 는 건드리지 않고 새 객체', JSON.stringify(base) === keep ? 1 : 0, 1);

  /* 구간끼리 영향을 주는 덱(발사각 문턱·강함 순위처럼) — 한 번 눌러도 제자리에 와야 한다.
     여기서는 200 을 우로 둘 때만 40 의 우가 커지도록 얽어 둔다. 한 바퀴만 훑으면 40 을 먼저 보고
     좌로 굳은 뒤 200 이 우가 되어, 다시 누르면 40 이 우로 바뀐다 */
  const linked = (sd) => {
    let t = 0;
    if (sd.s200 === 'R') t += 20;
    t += sd.s40 === 'R' ? (sd.s200 === 'R' ? 12 : 1) : 5;
    return t;
  };
  const one = optimizeSetDeck(base, 200, linked, {});
  eq('얽힌 구간도 한 번에 제자리 (40 우 · 200 우)', one.next.s40 === 'R' && one.next.s200 === 'R' ? 1 : 0, 1);
  const twice = optimizeSetDeck(one.next, 200, linked, {});
  eq('다시 눌러도 그대로', JSON.stringify(twice.next) === JSON.stringify(one.next) ? 1 : 0, 1);
  eq('점수도 그대로', linked(twice.next) - linked(one.next), 0);
  /* 번갈아 나오는 경우에도 가장 높은 판을 남긴다 */
  const flip = (sd) => (sd.s40 === 'R' ? 10 : 0) + (sd.s60 === (sd.s40 === 'R' ? 'L' : 'R') ? 3 : 0);
  const fr = optimizeSetDeck(base, 200, flip, {});
  eq('오락가락해도 점수가 가장 높은 판', flip(fr.next) >= 10 ? 1 : 0, 1);
}

console.log('\n[세트덱 인게임 대조] 2026-09-17 사용자 확인 — 선택 팀 · 드림/나눔 · 올스타 · 연도');
{
  const K = '키움';
  const on = (sp, v, team) => Object.assign({ s95: '', s125: '', s110: '', teamName: team === undefined ? K : team },
    v === undefined ? {} : { ['s' + sp]: v });
  /* 그 구간을 켰을 때 오르는 값. v 가 없으면 좌 고정 구간 — 셋포 sp 와 sp-1 을 비교한다 */
  const gain = (pl, slot, sp, v, key, ord) => {
    const forced = v === undefined;
    const a = calcSDBonus(pl, slot, on(sp, v), sp, ord);
    const b = calcSDBonus(pl, slot, on(sp, forced ? undefined : ''), forced ? sp - 1 : sp, ord);
    return (a[key] || 0) - (b[key] || 0);
  };
  const bat = (o) => Object.assign({ role: '타자', cardType: '시즌', stars: 5, team: K, year: '2010' }, o);
  const pit = (o) => Object.assign({ role: '투수', cardType: '시즌', stars: 5, team: K, year: '2010', position: '선발' }, o);

  eq('선택 팀 — 덱 구단 선수', isSelTeam(bat(), { teamName: K }) ? 1 : 0, 1);
  eq('선택 팀 — 타팀 선수는 아님', isSelTeam(bat({ team: '두산' }), { teamName: K }) ? 1 : 0, 0);
  eq('선택 팀 — 타팀 골든글러브는 선택 팀', isSelTeam(bat({ team: '두산', cardType: '골든글러브' }), { teamName: K }) ? 1 : 0, 1);
  eq('선택 팀 — FA 로 쓴 타팀 선수', isSelTeam(bat({ team: '두산', cardType: '임팩트', isFa: true }), { teamName: K }) ? 1 : 0, 1);
  eq('선택 팀 — 와일드카드 국가대표', isSelTeam(bat({ team: '두산', cardType: '국가대표', isWildcard: true }), { teamName: K }) ? 1 : 0, 1);
  eq('선택 팀 — 와일드카드 표시가 있어도 국가대표가 아니면 아님', isSelTeam(bat({ team: '두산', cardType: '라이브', isWildcard: true }), { teamName: K }) ? 1 : 0, 0);
  /* 덱 구단은 반드시 고르게 했으므로(구단 선택 창) 구단 없는 덱의 예외는 없다 */
  eq('선택 팀 — 덱 구단이 없으면 선수 구단으로는 안 됨', isSelTeam(bat({ team: '두산' }), { teamName: '내 덱' }) ? 1 : 0, 0);
  eq('선택 팀 — 덱 구단이 없어도 골든글러브는 선택 팀', isSelTeam(bat({ team: '두산', cardType: '골든글러브' }), { teamName: '내 덱' }) ? 1 : 0, 1);
  eq('선택 팀 — 빈 덱 구단과 구단 없는 선수는 같은 팀이 아님', isSelTeam(bat({ team: '' }), { teamName: '' }) ? 1 : 0, 0);
  eq('선택 팀 — sdState 가 없어도 오류 없이 아님', isSelTeam(bat({ team: '두산' }), undefined) ? 1 : 0, 0);

  /* 2026-09-19 사용자 확인 — 올스타는 드림·나눔 군 단위 카드다.
     같은 군이면 선택 팀 효과를 받고 다른 군이면 못 받는다 (키움·LG·기아 나눔 / 두산 드림) */
  eq('선택 팀 — 자팀 올스타', isSelTeam(bat({ cardType: '올스타' }), { teamName: K }) ? 1 : 0, 1);
  eq('선택 팀 — 같은 군 올스타', isSelTeam(bat({ team: 'LG', cardType: '올스타' }), { teamName: K }) ? 1 : 0, 1);
  eq('선택 팀 — 다른 군 올스타는 아님', isSelTeam(bat({ team: '두산', cardType: '올스타' }), { teamName: K }) ? 1 : 0, 0);
  eq('선택 팀 — 덱 구단이 없으면 올스타도 아님', isSelTeam(bat({ team: 'LG', cardType: '올스타' }), { teamName: '내 덱' }) ? 1 : 0, 0);
  eq('선택 팀 — 같은 군이어도 올스타가 아니면 아님', isSelTeam(bat({ team: 'LG' }), { teamName: K }) ? 1 : 0, 0);

  /* 110 구간에서 볼 군 — 골든글러브는 어느 군도 되고(깍두기), FA·와일드카드는 덱 구단 선수로 본다 */
  eq('군 — 그냥 타팀 선수는 원 소속팀의 군', sdLeagueOf(bat({ team: '두산' }), { teamName: K }) === '드림' ? 1 : 0, 1);
  eq('군 — 골든글러브는 어느 군도 된다', sdLeagueOf(bat({ team: '두산', cardType: '골든글러브' }), { teamName: K }) === '*' ? 1 : 0, 1);
  eq('군 — FA 로 쓴 타팀 선수는 덱 구단의 군', sdLeagueOf(bat({ team: '두산', cardType: '임팩트', isFa: true }), { teamName: K }) === '나눔' ? 1 : 0, 1);
  eq('군 — 와일드카드 국가대표도 덱 구단의 군', sdLeagueOf(bat({ team: '두산', cardType: '국가대표', isWildcard: true }), { teamName: K }) === '나눔' ? 1 : 0, 1);
  eq('군 — 자팀 선수에게 켜 둔 FA 표시는 무시된다', sdLeagueOf(bat({ cardType: '임팩트', isFa: true }), { teamName: K }) === '나눔' ? 1 : 0, 1);
  eq('군 — 올스타는 원 소속팀의 군 그대로', sdLeagueOf(bat({ team: '두산', cardType: '올스타' }), { teamName: K }) === '드림' ? 1 : 0, 1);

  /* 110 — 좌 드림 / 우 나눔. 골든글러브는 어느 쪽을 골라도 받는다 */
  const g110 = (pl, side) => calcSDBonus(pl, 'DH', on(110, side), 110, 8).p - calcSDBonus(pl, 'DH', on(110, side), 109, 8).p;
  eq('110 — 나눔 선수는 우에서 받는다', g110(bat({ team: 'LG' }), 'R'), 1);
  eq('110 — 드림 선수는 우에서 못 받는다', g110(bat({ team: '두산' }), 'R'), 0);
  eq('110 — 골든글러브는 좌에서도 받는다', g110(bat({ team: '기아', cardType: '골든글러브' }), 'L'), 1);
  eq('110 — 골든글러브는 우에서도 받는다', g110(bat({ team: '두산', cardType: '골든글러브' }), 'R'), 1);
  eq('110 — FA 로 쓴 드림 선수는 우(덱 구단 군)에서 받는다', g110(bat({ team: '두산', cardType: '임팩트', isFa: true }), 'R'), 1);
  eq('110 — FA 로 쓴 드림 선수는 좌에서는 못 받는다', g110(bat({ team: '두산', cardType: '임팩트', isFa: true }), 'L'), 0);

  /* 선택 팀 구간 — 같은 군 올스타가 실제로 받는지 (30 좌 "모두 +1") */
  const g30 = (pl) => calcSDBonus(pl, 'DH', on(30, 'L'), 30, 8).p - calcSDBonus(pl, 'DH', on(30, 'L'), 29, 8).p;
  eq('30 좌 — 같은 군 올스타는 받는다', g30(bat({ team: 'LG', cardType: '올스타' })), 1);
  eq('30 좌 — 다른 군 올스타는 못 받는다', g30(bat({ team: '두산', cardType: '올스타' })), 0);
  const at30 = (team, sp) => calcSDBonus(bat(), 'DH', on(30, undefined, team), sp, 8).p;
  eq('30 — 키움 덱의 키움 선수는 +1', at30(K, 30) - at30(K, 29), 1);
  eq('30 — 구단 없는 덱의 선수는 안 받음', at30('내 덱', 30) - at30('내 덱', 29), 0);

  /* 30·90·150·170 은 예전에 좌 고정이었다. 이제 좌/우를 고르고, 저장값이 없으면 예전처럼 좌다 (SD_LEGACY_AUTO) */
  eq('30 기본값 좌 — 선택 팀 타자 파워 +1', gain(bat(), 'DH', 30, undefined, 'p', 8), 1);
  eq('30 기본값 좌 — 선택 팀 타자 주루 +1 (기록만)', gain(bat(), 'DH', 30, undefined, 'run', 8), 1);
  eq('30 기본값 좌 — 타팀 타자는 0', gain(bat({ team: '두산' }), 'DH', 30, undefined, 'p', 8), 0);
  eq('90 기본값 좌 — 타팀 골든글러브 투수 구위 +2', gain(pit({ team: '두산', cardType: '골든글러브' }), 'SP1', 90, undefined, 's'), 2);
  eq('150 기본값 좌 — 선택 팀 투수 지구력 +2 (기록만)', gain(pit(), 'SP1', 150, undefined, 'sta'), 2);
  eq('170 기본값 좌 — 타팀 투수 변화 0', gain(pit({ team: 'LG' }), 'SP1', 170, undefined, 'c'), 0);
  eq('30·90·150·170 저장값이 없으면 좌',
    [30, 90, 150, 170].every((sp) => sdPick({ teamName: K }, sp) === 'L') ? 1 : 0, 1);
  eq('30 좌를 끄면(빈 값) 아무 효과 없음', gain(bat(), 'DH', 30, '', 'p', 8), 0);

  /* 30·90·150·170 우 — 인게임처럼 고를 수 있다 (2026-09-18 사용자 확인) */
  eq('30 우 — 타팀 임팩트 타자 +1', gain(bat({ team: '두산', cardType: '임팩트' }), 'DH', 30, 'R', 'p', 8), 1);
  eq('30 우 — 자팀이어도 라이브는 안 받음', gain(bat({ cardType: '라이브' }), 'DH', 30, 'R', 'p', 8), 0);
  eq('90 우 — 국가대표 투수 구위 +2', gain(pit({ cardType: '국가대표' }), 'SP1', 90, 'R', 's'), 2);
  eq('150 우 — 시그니처 타자 인내 +2', gain(bat({ cardType: '시그니처' }), 'DH', 150, 'R', 'n', 8), 2);
  eq('170 우 — 골든글러브 투수 변화 +1', gain(pit({ cardType: '골든글러브' }), 'SP1', 170, 'R', 'c'), 1);
  eq('170 우 — 시즌 카드는 안 받음', gain(pit({ cardType: '시즌' }), 'SP1', 170, 'R', 'c'), 0);
  eq('좌에는 카드 종류 조건이 없다 (선택 팀 전원)',
    [30, 90, 150, 170].every((sp) => gain(bat({ cardType: '라이브' }), 'DH', sp, 'L', 'p', 8) > 0) ? 1 : 0, 1);

  eq('110 좌(드림) — 두산 타자 +1', gain(bat({ team: '두산' }), 'DH', 110, 'L', 'p', 8), 1);
  eq('110 좌(드림) — 키움 타자 0', gain(bat(), 'DH', 110, 'L', 'p', 8), 0);
  eq('110 우(나눔) — 키움 투수 +1', gain(pit(), 'SP1', 110, 'R', 'c'), 1);
  eq('110 기본 — 키움 덱은 나눔(우)', sdPick({ teamName: '키움' }, 110) === 'R' ? 1 : 0, 1);
  eq('110 기본 — 두산 덱은 드림(좌)', sdPick({ teamName: '두산' }, 110) === 'L' ? 1 : 0, 1);
  eq('110 기본 — 덱 구단이 없으면 선택 없음', sdPick({ teamName: '내 덱' }, 110) === '' ? 1 : 0, 1);
  eq('110 기본 — teamName 이 없어도 선택 없음', sdPick({}, 110) === '' ? 1 : 0, 1);
  eq('양쪽("B") 저장값은 더 이상 쪽으로 보지 않음', sdSideOf('B').side === '' ? 1 : 0, 1);
  const byDefault = (pl, key) => {
    const st = { s95: '', s125: '', teamName: K };
    return (calcSDBonus(pl, 'DH', st, 110, 8)[key] || 0) - (calcSDBonus(pl, 'DH', st, 109, 8)[key] || 0);
  };
  eq('110 기본 적용 — 키움 덱의 키움 타자 +1', byDefault(bat(), 'p'), 1);
  eq('110 기본 적용 — 키움 덱의 두산 타자 0', byDefault(bat({ team: '두산' }), 'p'), 0);

  eq('50 좌 — 올스타 +1', gain(bat({ cardType: '올스타' }), 'DH', 50, 'L', 'a', 8), 1);
  eq('130 좌 — 올스타 투수 +1', gain(pit({ cardType: '올스타' }), 'SP1', 130, 'L', 's'), 1);
  eq('180 좌 — 올스타 +2', gain(bat({ cardType: '올스타' }), 'DH', 180, 'L', 'p', 8), 2);
  eq('180 좌 — 시즌은 0', gain(bat(), 'DH', 180, 'L', 'p', 8), 0);
  eq('195 좌 — 선택 팀 올스타 +1', gain(bat({ cardType: '올스타' }), 'DH', 195, 'L', 'p', 8), 1);
  eq('195 좌 — 타팀 라이브 0', gain(bat({ cardType: '라이브', team: 'LG' }), 'DH', 195, 'L', 'p', 8), 0);
  eq('195 우 — 타팀 시그니처 0', gain(pit({ cardType: '시그니처', team: 'LG' }), 'SP1', 195, 'R', 'c'), 0);
  eq('195 우 — FA 로 쓴 타팀 시그니처 +1', gain(pit({ cardType: '시그니처', team: 'LG', isFa: true }), 'SP1', 195, 'R', 'c'), 1);
  eq('200 좌 — 타팀 타자 0', gain(bat({ team: 'LG' }), 'DH', 200, 'L', 'p', 8), 0);
  eq('200 우 — 선택 팀 투수 +2', gain(pit(), 'SP1', 200, 'R', 's'), 2);

  eq('85 좌 — 4성 타자 선구 +2', gain(bat({ stars: 4 }), 'DH', 85, 'L', 'e', 8), 2);
  eq('85 좌 — 4성 타자 인내는 0', gain(bat({ stars: 4 }), 'DH', 85, 'L', 'n', 8), 0);
  eq('85 좌 — 4성 투수 제구 +2 (기록만)', gain(pit({ stars: 4 }), 'SP1', 85, 'L', 'ctl'), 2);
  eq('120 우 — 선발 변화 +1', gain(pit(), 'SP1', 120, 'R', 'c'), 1);
  eq('120 우 — 중계 0', gain(pit({ position: '중계' }), 'RP1', 120, 'R', 'c'), 0);
  eq('120 우 — 마무리 0', gain(pit({ position: '마무리' }), 'CP', 120, 'R', 's'), 0);

  eq('55 좌 — 고른 연도 타자 주루 +1', gain(bat(), 'DH', 55, 'L:2010', 'run', 8), 1);
  eq('55 좌 — 파워는 그대로', gain(bat(), 'DH', 55, 'L:2010', 'p', 8), 0);
  eq('55 좌 — 연도가 다르면 0', gain(bat({ year: '2015' }), 'DH', 55, 'L:2010', 'def', 8), 0);
  eq('55 우 — 고른 연도 투수 변화 +2', gain(pit(), 'SP1', 55, 'R:2010', 'c'), 2);
  eq('55 우 — 지구력 +2 (기록만)', gain(pit(), 'SP1', 55, 'R:2010', 'sta'), 2);
  eq('55 예전 저장값(연도만) — 우로 읽는다', gain(pit(), 'SP1', 55, '2010', 'c'), 2);
  eq('55 예전 저장값 — sdPick 은 R:연도', sdPick({ s55: '2010' }, 55) === 'R:2010' ? 1 : 0, 1);

  eq('75 좌 — 임팩트는 연도와 상관없이 파워 +3', gain(bat({ cardType: '임팩트', year: '' }), 'DH', 75, 'L:2010', 'p', 8), 3);
  eq('185 우 — 임팩트 타자 정확 +1', gain(bat({ cardType: '임팩트', year: '' }), 'DH', 185, 'R:2010', 'a', 8), 1);
  eq('190 우 — 연도를 안 고르면 임팩트만 (일반 0 · 임팩트 1)',
    gain(pit({ year: '' }), 'SP1', 190, 'R:', 'c') * 10 + gain(pit({ cardType: '임팩트', year: '' }), 'SP1', 190, 'R:', 'c'), 1);

  eq('95 좌 — 내야 수비 +2 (기록만)', gain(bat(), 'SS', 95, 'L', 'def', 0), 2);
  const lu0 = { enhance: '9각성' };
  const bp0 = bat({ power: 80, accuracy: 80, eye: 70, patience: 60 }), pp0 = pit({ change: 80, stuff: 80 });
  eq('기록만 하는 능력치는 타자 점수에 안 들어감',
    calcBat(bp0, lu0, { p: 0, a: 0, e: 0, n: 0, run: 9, def: 9 }).total - calcBat(bp0, lu0, { p: 0, a: 0, e: 0, n: 0 }).total, 0);
  eq('기록만 하는 능력치는 투수 점수에 안 들어감',
    calcPit(pp0, lu0, { c: 0, s: 0, vel: 9, ctl: 9, sta: 9, def: 9 }).total - calcPit(pp0, lu0, { c: 0, s: 0 }).total, 0);

  /* 패널 문구(SD_ROWS)와 효과 표(SD_RULES)가 같은 모양인지 */
  const sameShape = SD_ROWS.every((r) => {
    const rs = SD_RULES.filter((x) => x.sp === r.sp);
    const L = rs.find((x) => x.side === 'L'), R = rs.find((x) => x.side === 'R');
    if (rs.length !== 2 || !L || !R) return false;
    if (r.type === 'yearLR') return !!L.year && !!R.year;
    if (r.type === 'lrYear') return !L.year && !!R.year;
    if (r.type === 'lrRange') return !!L.recent7 && !!R.range3;   /* 205 — 좌 최신 7개년 · 우 고른 3개년 (2026-12-16) */
    return !L.year && !R.year;
  });
  eq('패널 34구간과 효과 표가 같은 모양 (205 더함 · 2026-12-16)', sameShape && SD_ROWS.length === 34 ? 1 : 0, 1);
  eq('33구간 모두 좌/우 택1 (고정 구간 없음)',
    SD_ROWS.every((r) => r.type !== 'auto') && SD_RULES.every((r) => r.side === 'L' || r.side === 'R') ? 1 : 0, 1);
  const keysOk = SD_RULES.every((r) => ['bat', 'pit'].every((role) =>
    !r[role] || r[role][0] === '*' || r[role][0].every((k) => (role === 'bat' ? SD_BAT_ALL : SD_PIT_ALL).includes(k))));
  eq('효과 표의 능력치 키가 모두 그 역할의 것', keysOk ? 1 : 0, 1);

  /* 패널 버튼은 줄임말, 원문은 마우스를 올리면 */
  const shortOk = SD_ROWS.every((r) => r.l && r.r && r.l.length <= 14 && r.r.length <= 14 && r.lDesc && r.rDesc);
  eq('패널 버튼 글씨는 14자 이내, 원문 설명은 따로', shortOk ? 1 : 0, 1);
  eq('버튼 글씨에 "선택 팀" 이 없다', SD_ROWS.every((r) => ![r.s, r.l, r.r].some((t) => t && t.includes('선택 팀'))) ? 1 : 0, 1);

  /* 시너지 — 임팩트 = 타자 +1, 시그니처 = 투수 +1 (능력치 전부) */
  const syn = (pl, slot, key, imp, sig) => (calcSDBonus(pl, slot,
    { s95: '', s125: '', s110: '', teamName: K, synImpact: imp, synSig: sig, synLive: false }, 0, 8)[key] || 0);
  eq('임팩트 시너지 — 타자 인내 +1', syn(bat(), 'DH', 'n', true, false) - syn(bat(), 'DH', 'n', false, false), 1);
  eq('임팩트 시너지 — 타자 주루 +1 (기록만)', syn(bat(), 'DH', 'run', true, false) - syn(bat(), 'DH', 'run', false, false), 1);
  eq('임팩트 시너지 — 투수는 0', syn(pit(), 'SP1', 'c', true, false) - syn(pit(), 'SP1', 'c', false, false), 0);
  eq('시그니처 시너지 — 투수 구위 +1', syn(pit(), 'SP1', 's', false, true) - syn(pit(), 'SP1', 's', false, false), 1);
  eq('시그니처 시너지 — 투수 제구 +1 (기록만)', syn(pit(), 'SP1', 'ctl', false, true) - syn(pit(), 'SP1', 'ctl', false, false), 1);
  eq('시그니처 시너지 — 타자는 0', syn(bat(), 'DH', 'p', false, true) - syn(bat(), 'DH', 'p', false, false), 0);

  /* 예전 "KIA" 는 기아로 */
  eq('KIA 덱의 기아 선수는 선택 팀', isSelTeam(bat({ team: '기아' }), { teamName: 'KIA' }) ? 1 : 0, 1);
  eq('기아 덱의 KIA 선수는 선택 팀', isSelTeam(bat({ team: 'KIA' }), { teamName: '기아' }) ? 1 : 0, 1);
  eq('KIA 덱의 110 기본은 나눔(우)', sdPick({ teamName: 'KIA' }, 110) === 'R' ? 1 : 0, 1);
  eq('KIA 선수는 110 나눔을 받는다', gain(bat({ team: 'KIA' }), 'DH', 110, 'R', 'p', 8), 1);
}

console.log('\n[덱 구단 추천] 구단 선택 창 — 라인업 선수가 가장 많은 구단');
{
  const pls = [{ id: 1, team: '두산' }, { id: 2, team: '두산' }, { id: 3, team: 'LG' }, { id: 4, team: 'LG' }, { id: 5, team: 'LG' }];
  eq('라인업 기준 — 라인업에 두산 2, LG 1 이면 두산', suggestDeckTeam(pls, { C: 1, '1B': 2, '2B': 3 }) === '두산' ? 1 : 0, 1);
  eq('라인업이 비면 보유 선수 기준 — LG', suggestDeckTeam(pls, {}) === 'LG' ? 1 : 0, 1);
  eq('빈 칸 값은 라인업으로 치지 않음', suggestDeckTeam(pls, { C: '', '1B': null }) === 'LG' ? 1 : 0, 1);
  eq('수가 같으면 구단 목록 순서가 앞선 쪽 (키움)', suggestDeckTeam([{ id: 1, team: '기아' }, { id: 2, team: '키움' }], {}) === '키움' ? 1 : 0, 1);
  eq('KIA 는 기아로 센다', suggestDeckTeam([{ id: 1, team: 'KIA' }, { id: 2, team: 'KIA' }, { id: 3, team: 'LG' }], {}) === '기아' ? 1 : 0, 1);
  eq('KBO 구단이 아닌 값은 세지 않음', suggestDeckTeam([{ id: 1, team: '내 덱' }, { id: 2, team: '' }, { id: 3 }], {}) === '' ? 1 : 0, 1);
  eq('선수·라인업이 없어도 오류 없이 빈 값', suggestDeckTeam(null, null) === '' ? 1 : 0, 1);
}

console.log('\n[옛 형식 줄 → 덱별 형식] 덱 목록을 쓸 때 맨 위 데이터를 주인 덱으로 옮긴다');
{
  const data = { players: [{ id: 'p1' }], lineupMap: { C: 'p1' }, sdConfig: { liveSetPo: 3 } };
  const newRow = { decks: { dk_1: data }, deckList: [{ deckId: 'dk_1', teamName: '키움' }], deckCurrent: 'dk_1' };
  eq('이미 덱별 형식이면 그대로 (같은 객체)', toDeckFormat(newRow, [], 'dk_9') === newRow ? 1 : 0, 1);

  const legacyList = [{ deckId: 'dk_legacy_abcd1234', teamName: 'LG' }];
  const oldRow = Object.assign({ deckList: [{ deckId: 'dk_legacy_abcd1234', teamName: '내 덱' }], deckCurrent: 'dk_legacy_abcd1234', extra: 7 }, data);
  const a = toDeckFormat(oldRow, legacyList, 'dk_new');
  eq('옛 형식 — 맨 위 데이터는 내 덱(dk_legacy_)으로', JSON.stringify(a.decks.dk_legacy_abcd1234) === JSON.stringify(data) ? 1 : 0, 1);
  eq('옛 형식 — 새 덱(fallback)에는 옮기지 않음', a.decks.dk_new === undefined ? 1 : 0, 1);
  eq('옛 형식 — 맨 위 선수·라인업·설정은 남기지 않음', a.players === undefined && a.lineupMap === undefined && a.sdConfig === undefined ? 1 : 0, 1);
  eq('옛 형식 — 다른 키는 그대로', a.extra === 7 && a.deckCurrent === 'dk_legacy_abcd1234' ? 1 : 0, 1);
  eq('옛 형식 — 원래 객체는 건드리지 않음', oldRow.players && !oldRow.decks ? 1 : 0, 1);

  const b = toDeckFormat(Object.assign({ deckCurrent: 'dk_5' }, data), [{ deckId: 'dk_5', teamName: '두산' }, { deckId: 'dk_6', teamName: 'NC' }], 'dk_6');
  eq('내 덱이 없으면 줄에 저장된 지금 덱으로', b.decks.dk_5 && !b.decks.dk_6 ? 1 : 0, 1);
  const c = toDeckFormat(Object.assign({}, data), [{ deckId: 'dk_7', teamName: 'KT' }], 'dk_7');
  eq('지금 덱도 없으면 fallbackId 로', c.decks.dk_7 && c.deckCurrent === '' ? 1 : 0, 1);
  const d = toDeckFormat({}, [{ deckId: 'dk_8', teamName: 'KT' }], 'dk_8');
  eq('데이터 없는 줄은 빈 decks', JSON.stringify(d) === JSON.stringify({ decks: {}, deckList: [], deckCurrent: '' }) ? 1 : 0, 1);
  const e = toDeckFormat(null, null, null);
  eq('줄이 없어도 오류 없이 빈 형식', e.decks && e.deckList.length === 0 ? 1 : 0, 1);
  const f = toDeckFormat(Object.assign({ deckList: [{ deckId: 'dk_legacy_zz', teamName: '내 덱' }] }, data), null, 'dk_x');
  eq('목록을 안 주면 줄의 목록에서 내 덱을 찾음', f.decks.dk_legacy_zz && !f.decks.dk_x ? 1 : 0, 1);
}

console.log('\n[세트덱 점수] FA 는 시그니처 -1, 임팩트 -2 — 총 셋포와 화면 표시가 같은 값을 쓴다');
{
  eq('골든글러브 7 (특훈 4레벨 · 2026-12-16)', cardSetScore({ cardType: '골든글러브' }), 7);
  eq('시그니처 8', cardSetScore({ cardType: '시그니처' }), 8);
  eq('시그니처 FA 7 (-1)', cardSetScore({ cardType: '시그니처', isFa: true }), 7);
  eq('임팩트 7', cardSetScore({ cardType: '임팩트' }), 7);
  eq('임팩트 FA 5 (-2)', cardSetScore({ cardType: '임팩트', isFa: true }), 5);
  eq('국가대표 8', cardSetScore({ cardType: '국가대표' }), 8);
  eq('올스타 — 덱 구단 없으면 2', cardSetScore({ cardType: '올스타' }), 2);
  eq('라이브는 카드에 적힌 점수', cardSetScore({ cardType: '라이브', setScore: 9 }), 9);
  eq('FA 가 없는 카드는 FA 표시가 있어도 그대로 (골글 7)', cardSetScore({ cardType: '골든글러브', isFa: true }), 7);
  eq('빈 칸 0', cardSetScore(null), 0);
  eq('감점이 없는 카드는 적힌 점수 그대로 (라이브 -1 에 FA 표시)', cardSetScore({ cardType: '라이브', setScore: -1, isFa: true }), -1);

  /* 총 셋포 — 라인업 칸과 후보 칸 모두 같은 규칙 */
  __setGlobalPotm([]);
  const deck = (x) => ({ C: { cardType: '골든글러브' }, SP1: { cardType: '시그니처', ...(x.sig || {}) },
    CP: { cardType: '임팩트', ...(x.cp || {}) }, BN1: { cardType: '임팩트', ...(x.bn || {}) } });
  const total = (d, sd) => computeLineupSetDeck((s) => d[s] || null, sd || { liveSetPo: 0 });
  const base = total(deck({}));
  eq('기준 총 셋포 (골글 7 + 시그 8 + 임팩트 7 + 후보 임팩트 7)', base, 29);
  eq('라인업 임팩트 FA — 총 셋포 -2', base - total(deck({ cp: { isFa: true } })), 2);
  eq('후보 임팩트 FA — 총 셋포 -2', base - total(deck({ bn: { isFa: true } })), 2);
  eq('시그니처 FA — 총 셋포 -1', base - total(deck({ sig: { isFa: true } })), 1);
  eq('라이브 추가 셋포는 더한다', total(deck({}), { liveSetPo: 5 }) - base, 5);

  /* FA 는 타팀 선수에게만 걸린다 (2026-09-18) — 자팀 선수에게 남은 FA 표시는 감점하지 않는다.
     스페셜 POTM 은 원래 구단 기준이라 FA·와일드카드로 데려온 선수는 받지 않는다 (2026-10-22 사용자 정정, 예전엔 받았다) */
  __setGlobalPotm([{ name: '가', team: '키움' }, { name: '나', team: '두산' }, { name: '다', team: '두산' }]);
  eq('자팀 임팩트의 FA 표시는 무시 — 7 + POTM 1 = 8', total({ CP: { cardType: '임팩트', name: '가', team: '키움', isFa: true } }, { teamName: '키움' }), 8);
  eq('타팀 임팩트 FA — 7 - 2 = 5 (스페셜 POTM 없음)', total({ CP: { cardType: '임팩트', name: '나', team: '두산', isFa: true } }, { teamName: '키움' }), 5);
  eq('타팀 임팩트(FA 아님) — POTM 효과 없이 7', total({ CP: { cardType: '임팩트', name: '다', team: '두산' } }, { teamName: '키움' }), 7);
  __setGlobalPotm([]);

  /* 와일드카드 — 국가대표 8 → 7 */
  eq('국가대표 와일드카드 7 (-1)', cardSetScore({ cardType: '국가대표', isWildcard: true }), 7);
  eq('와일드카드 표시가 있어도 국가대표가 아니면 그대로 (시그 8)', cardSetScore({ cardType: '시그니처', isWildcard: true }), 8);
  eq('감점 크기 — 와일드카드 1', cardSetPenalty({ cardType: '국가대표', isWildcard: true }), 1);
  eq('타팀 국대 와일드카드 — 총 셋포 8 → 7', total({ SP1: { cardType: '국가대표', team: '두산', isWildcard: true } }, { teamName: '키움' }), 7);
  eq('자팀 국대의 와일드카드 표시는 무시 — 8', total({ SP1: { cardType: '국가대표', team: '키움', isWildcard: true } }, { teamName: '키움' }), 8);
  eq('KIA 로 적힌 자팀 국대도 자팀 — 8', total({ SP1: { cardType: '국가대표', team: 'KIA', isWildcard: true } }, { teamName: '기아' }), 8);
}

console.log('\n[FA·와일드카드] 타팀 선수만 — 선택 팀 취급 · 능력치 -3 · 특훈 2회 추가');
{
  const K = '키움';
  const nat = (o) => Object.assign({ role: '타자', cardType: '국가대표', stars: 5, team: '두산', year: '2010', power: 100, accuracy: 100, eye: 100, patience: 100 }, o);
  const natP = (o) => Object.assign({ role: '투수', cardType: '국가대표', stars: 5, team: '두산', position: '선발', change: 100, stuff: 100 }, o);
  eq('타팀 판정 — 두산 선수, 키움 덱', isOtherTeam({ team: '두산' }, K) ? 1 : 0, 1);
  eq('타팀 판정 — 키움 선수, 키움 덱', isOtherTeam({ team: '키움' }, K) ? 1 : 0, 0);
  eq('타팀 판정 — KIA 선수, 기아 덱은 자팀', isOtherTeam({ team: 'KIA' }, '기아') ? 1 : 0, 0);
  eq('타팀 판정 — 덱 구단을 모르면 저장값을 따른다(타팀으로 봄)', isOtherTeam({ team: '키움' }, '') ? 1 : 0, 1);

  const a = applyTeamFlags(nat({ isWildcard: true }), K);
  eq('타팀 국대 와일드카드는 켜진 채', a.isWildcard ? 1 : 0, 1);
  const b = applyTeamFlags(nat({ team: K, isWildcard: true }), K);
  eq('자팀 국대 와일드카드는 끈 것으로', b.isWildcard ? 1 : 0, 0);
  const c = applyTeamFlags(nat({ isFa: true }), K);
  eq('국대에 FA 표시는 끈 것으로', c.isFa ? 1 : 0, 0);
  const d = applyTeamFlags({ cardType: '임팩트', team: '두산', isWildcard: true }, K);
  eq('임팩트에 와일드카드 표시는 끈 것으로', d.isWildcard ? 1 : 0, 0);
  const plain = nat({});
  eq('바꿀 게 없으면 같은 객체', applyTeamFlags(plain, K) === plain ? 1 : 0, 1);
  const orig = nat({ team: K, isWildcard: true });
  applyTeamFlags(orig, K);
  eq('원본은 건드리지 않음', orig.isWildcard ? 1 : 0, 1);

  /* 선택 팀 */
  eq('타팀 국대 와일드카드 = 선택 팀', isSelTeam(nat({ isWildcard: true }), { teamName: K }) ? 1 : 0, 1);
  eq('타팀 국대(와일드카드 끔) = 선택 팀 아님', isSelTeam(nat({}), { teamName: K }) ? 1 : 0, 0);
  eq('라이브에 FA 표시는 선택 팀 아님', isSelTeam({ cardType: '라이브', team: '두산', isFa: true }, { teamName: K }) ? 1 : 0, 0);
  const sd30 = (pl) => calcSDBonus(pl, 'DH', { s95: '', s125: '', s110: '', teamName: K }, 30, 8).p - calcSDBonus(pl, 'DH', { s95: '', s125: '', s110: '', teamName: K }, 29, 8).p;
  eq('30 — 타팀 국대 와일드카드는 +1', sd30(nat({ isWildcard: true })), 1);
  eq('30 — 타팀 국대(와일드카드 끔)는 0', sd30(nat({})), 0);

  /* 능력치 -3 */
  const lu = { enhance: '' };
  const bat0 = calcBat(nat({}), lu, { p: 0, a: 0, e: 0, n: 0 });
  const batW = calcBat(nat({ isWildcard: true }), lu, { p: 0, a: 0, e: 0, n: 0 });
  eq('와일드카드 타자 파워 -3', batW.power - bat0.power, -3);
  eq('와일드카드 타자 정확 -3', batW.accuracy - bat0.accuracy, -3);
  eq('와일드카드 타자 선구 -3', batW.eye - bat0.eye, -3);
  eq('와일드카드 타자 인내 -3', batW.patience - bat0.patience, -3);
  const pit0 = calcPit(natP({}), lu, { c: 0, s: 0 });
  const pitW = calcPit(natP({ isWildcard: true }), lu, { c: 0, s: 0 });
  eq('와일드카드 투수 변화 -3', pitW.change - pit0.change, -3);
  eq('와일드카드 투수 구위 -3', pitW.stuff - pit0.stuff, -3);
  eq('능력치 보정 — 와일드카드 -3 / FA -3 / 없음 0',
    teamFlagStatAdj({ cardType: '국가대표', isWildcard: true }) === -3 && teamFlagStatAdj({ cardType: '시그니처', isFa: true }) === -3
      && teamFlagStatAdj({ cardType: '국가대표' }) === 0 && teamFlagStatAdj({ cardType: '골든글러브', isFa: true }) === 0 ? 1 : 0, 1);

  /* 특훈 횟수 = 기본 보너스 */
  eq('특훈 — 골글 4 (특훈 4레벨 · 2026-12-16)', specTrialsOf({ cardType: '골든글러브' }), 4);
  eq('특훈 — 시그 FA 5', specTrialsOf({ cardType: '시그니처', isFa: true }), 5);
  eq('특훈 — 국대 4', specTrialsOf({ cardType: '국가대표' }), 4);
  eq('특훈 — 국대 와일드카드 6', specTrialsOf({ cardType: '국가대표', isWildcard: true }), 6);
  eq('특훈 — 라이브 없음 0', specTrialsOf({ cardType: '라이브', isFa: true }), 0);
  eq('특훈 분포 키 — 와일드카드', specDistKey({ cardType: '국가대표', isWildcard: true }, true) === 'spec_bat_wc_국가대표' ? 1 : 0, 1);
  eq('특훈 분포 키 — FA', specDistKey({ cardType: '임팩트', isFa: true }, false) === 'spec_pit_fa_임팩트' ? 1 : 0, 1);
  eq('특훈 분포 키 — 일반 국대', specDistKey({ cardType: '국가대표' }, true) === 'spec_bat_국가대표' ? 1 : 0, 1);

  /* 고점판독기 특훈 표 — 와일드카드 키가 있어야 한다 */
  eq('고점 특훈 표 — 와일드카드 타자·투수', Array.isArray(PEAK_SPEC['bat_wc_국가대표']) && Array.isArray(PEAK_SPEC['pit_wc_국가대표']) ? 1 : 0, 1);
  eq('고점 특훈 — 와일드카드 타자 파워는 기본 6 이상', PEAK_SPEC['bat_wc_국가대표'][0] >= 6 ? 1 : 0, 1);
  eq('고점 특훈 — 국대 타자 파워는 기본 4 이상', PEAK_SPEC['bat_국가대표'][0] >= 4 ? 1 : 0, 1);
  const pk = peakPl(nat({ isWildcard: true, specPower: 0, specAccuracy: 0, specEye: 0, specPatience: 0 }), 'DH');
  eq('고점판독 — 와일드카드 선수는 와일드카드 특훈 표', pk.specPower === PEAK_SPEC['bat_wc_국가대표'][0] ? 1 : 0, 1);

  /* 시트 가져오기 — 국대(F)·국대(W) 는 와일드카드 */
  const pc = parseCardCode('국대(W)');
  eq('시트 국대(W) 인식', pc && pc.types[0] === '국가대표' && pc.isFa ? 1 : 0, 1);
  const pf = parseCardCode('시그(F)');
  eq('시트 시그(F) 는 그대로', pf && pf.types[0] === '시그니처' && pf.isFa ? 1 : 0, 1);
}

console.log('\n[덱 저장기] 선수·라인업·세트덱을 늘 최신 한 덩어리로, 부른 순서대로 저장한다');
{
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /* 가짜 DB 한 줄 — 요청마다 걸리는 시간이 다르고, 끝난 순서대로 줄을 통째로 덮어쓴다 */
  const mkDb = () => {
    const db = { row: null, log: [], active: 0, maxActive: 0 };
    db.send = (deck, ms) => async () => {
      db.active++; db.maxActive = Math.max(db.maxActive, db.active);
      await sleep(ms);
      db.row = deck; db.log.push(deck); db.active--;
    };
    return db;
  };
  const P0 = [{ id: 'a', position: '중계', subPosition: 'RP1' }], LM0 = { RP1: 'a' }, SD0 = { bpcIdx: 4 };
  const P1 = [{ id: 'a', position: '선발', subPosition: 'SP1' }], LM1 = { SP1: 'a' }, SD1 = { bpcIdx: 2, batOrder: ['C'] };
  /* 대문자 = 새 값: P 선수, L 라인업, S 세트덱 */
  const tag = (d) => (d.players === P1 ? 'P' : 'p') + (d.lineupMap === LM1 ? 'L' : 'l') + (d.sdConfig === SD1 ? 'S' : 's');

  /* 옛 방식 재현 — 저장마다 나머지 절반을 옛 state 로 채워 동시에 보냈다 */
  let db = mkDb();
  await Promise.all([db.send({ players: P0, lineupMap: LM1, sdConfig: SD0 }, 5)(), db.send({ players: P1, lineupMap: LM0, sdConfig: SD0 }, 20)()]);
  eq('옛 방식 — 순서대로 도착해도 옛 라인업이 남았다', tag(db.row) === 'Pls' ? 1 : 0, 1);
  db = mkDb();
  await Promise.all([db.send({ players: P0, lineupMap: LM1, sdConfig: SD0 }, 20)(), db.send({ players: P1, lineupMap: LM0, sdConfig: SD0 }, 5)()]);
  eq('옛 방식 — 늦게 도착하면 옛 선수가 남았다', tag(db.row) === 'pLs' ? 1 : 0, 1);

  /* 투수 자리 옮기기: 라인업 저장 → 선수 저장. 첫 요청이 더 느려도 */
  let w = makeDeckWriter(1000);
  w.sync({ players: P0, lineupMap: LM0, sdConfig: SD0 });
  db = mkDb();
  await Promise.all([w.queue(db.send(w.take({ lineupMap: LM1 }), 20)), w.queue(db.send(w.take({ players: P1 }), 5))]);
  eq('투수 자리 — 요청은 한 번에 하나씩', db.maxActive, 1);
  eq('투수 자리 — 저장 순서와 내용 (pL → PL)', db.log.map(tag).join(' ') === 'pLs PLs' ? 1 : 0, 1);
  eq('투수 자리 — 마지막 줄에 새 라인업과 새 선수', tag(db.row) === 'PLs' ? 1 : 0, 1);

  /* 다시 그리기 전의 옛 state 가 들어와도 최신 값은 그대로, 새로 불러온 state 는 반영 */
  w.sync({ players: P0, lineupMap: LM0, sdConfig: SD0 });
  eq('옛 state 로 다시 그려도 최신 값 유지', tag(w.take({})) === 'PLs' ? 1 : 0, 1);
  const P2 = [{ id: 'b' }], LM2 = {};
  w.sync({ players: P2, lineupMap: LM2, sdConfig: SD0 });
  const t2 = w.take({});
  eq('새로 불러온 state 는 반영', t2.players === P2 && t2.lineupMap === LM2 ? 1 : 0, 1);

  /* 시트 가져오기·되돌리기: 선수 → 라인업 → 세트덱 */
  w = makeDeckWriter(1000);
  w.sync({ players: P0, lineupMap: LM0, sdConfig: SD0 });
  db = mkDb();
  await Promise.all([
    w.queue(db.send(w.take({ players: P1 }), 15)),
    w.queue(db.send(w.take({ lineupMap: LM1 }), 10)),
    w.queue(db.send(w.take({ sdConfig: SD1 }), 1)),
  ]);
  eq('시트 가져오기 — 요청은 한 번에 하나씩', db.maxActive, 1);
  eq('시트 가져오기 — 저장 순서와 내용 (Pl → PL → PLS)', db.log.map(tag).join(' ') === 'Pls PLs PLS' ? 1 : 0, 1);

  /* 세트덱을 먼저 저장하고 선수를 저장해도 세트덱이 옛 값으로 돌아가지 않는다 */
  w = makeDeckWriter(1000);
  w.sync({ players: P0, lineupMap: LM0, sdConfig: SD0 });
  db = mkDb();
  await Promise.all([w.queue(db.send(w.take({ sdConfig: SD1 }), 10)), w.queue(db.send(w.take({ players: P1 }), 1))]);
  eq('세트덱 → 선수 순서여도 세트덱 유지', tag(db.row) === 'PlS' ? 1 : 0, 1);

  /* 읽기도 같은 줄에 선다 — 가는 중인 저장이 끝난 뒤에 읽는다 */
  w = makeDeckWriter(1000);
  w.sync({ players: P0, lineupMap: LM0, sdConfig: SD0 });
  db = mkDb();
  const saving = w.queue(db.send(w.take({ players: P1 }), 15));
  const read = await w.queue(async () => db.row);
  await saving;
  eq('덱 불러오기는 가는 중인 저장 뒤에', read && read.players === P1 ? 1 : 0, 1);

  /* 실패한 저장이 있어도 다음 저장은 나가고, 실패는 부른 쪽에 그대로 전해진다 */
  w = makeDeckWriter(1000);
  let ran = 0, rejected = 0;
  await Promise.all([
    w.queue(async () => { await sleep(5); throw new Error('network'); }).catch(() => { rejected++; }),
    w.queue(async () => { ran++; }),
  ]);
  eq('실패 뒤에도 다음 저장은 나간다 (실패 1 · 실행 1)', rejected * 10 + ran, 11);

  /* 앞 요청이 멈추면 waitMs 만 기다리고 다음 요청을 보낸다 */
  w = makeDeckWriter(30);
  w.queue(() => new Promise(() => {}));
  const t0 = Date.now();
  await w.queue(async () => {});
  const waited = Date.now() - t0;
  eq('멈춘 요청은 30ms 만 기다린다', waited >= 25 && waited < 1000 ? 1 : 0, 1);
}

console.log('');
console.log('[덱 저장 안전장치] 읽어 오지 못한 덱 위에 저장하지 않는다 — 2026-10 "라인업이 날아갔다" 사고');
{
  const P = (ids) => ids.map((id) => ({ id }));
  const base = { players: P(['a', 'b', 'c']), lineupMap: { C: 'a' }, sdConfig: { liveSetPo: 0 } };
  /* 라인업·세트덱 설정만 바꾸는 저장이 선수 명단을 통째로 갈아치우려 하면 보내지 않는다 (saveAllData) */
  eq('빈 초기값을 보내면 저장된 선수를 전부 잃는다', deckLosesAllPlayers(base, { players: [], lineupMap: {}, sdConfig: { liveSetPo: 0 } }) ? 1 : 0, 1);
  eq('다른 덱 내용을 보내도 전부 잃는다', deckLosesAllPlayers(base, { players: P(['x', 'y']) }) ? 1 : 0, 1);
  eq('저장된 선수가 한 명이라도 남으면 아니다', deckLosesAllPlayers(base, { players: P(['c', 'z']) }) ? 1 : 0, 0);
  eq('그대로 다시 쓰는 저장은 아니다', deckLosesAllPlayers(base, base) ? 1 : 0, 0);
  eq('저장된 덱에 선수가 없으면 잃을 것이 없다', deckLosesAllPlayers({ players: [] }, { players: [] }) ? 1 : 0, 0);
  eq('저장된 덱 칸이 없으면(새 덱) 잃을 것이 없다', deckLosesAllPlayers(undefined, { players: P(['a']) }) ? 1 : 0, 0);
  eq('보낼 내용이 없어도 오류 없이 판정한다', deckLosesAllPlayers(base, null) ? 1 : 0, 1);
  eq('id 없는 옛 선수뿐이면 견줄 수 없어 막지 않는다', deckLosesAllPlayers({ players: [{ name: '옛' }] }, { players: [] }) ? 1 : 0, 0);

  /* 덱을 새로 읽어 오면, 다시 그리기 전이라도 저장기의 최신 값은 그 덱 내용이다 */
  const w = makeDeckWriter(1000);
  const A0 = { players: P(['a']), lineupMap: { C: 'a' }, sdConfig: { s: 'A' } };
  const B0 = { players: P(['b']), lineupMap: { C: 'b' }, sdConfig: { s: 'B' } };
  w.sync(A0);
  w.reset(B0);
  const t = w.take({ sdConfig: B0.sdConfig });
  eq('reset 뒤의 저장에는 앞 덱 내용이 섞이지 않는다', t.players === B0.players && t.lineupMap === B0.lineupMap ? 1 : 0, 1);
  w.sync(A0);   /* 아직 다시 그리기 전 — 화면 state 는 앞 덱 그대로다 */
  eq('다시 그리기 전의 옛 state 가 들어와도 읽어 온 내용 유지', w.take({}).players === B0.players ? 1 : 0, 1);
  w.sync(B0);
  eq('다시 그린 뒤에도 그대로', w.take({}).players === B0.players && w.take({}).sdConfig === B0.sdConfig ? 1 : 0, 1);
}

console.log('');
console.log('[저장 합치기] 서버의 최신 줄에 이 탭이 바꾼 것만 얹는다 — 2026-10-07 옛 사본이 다른 기기의 저장을 되돌리던 문제');
{
  /* DB(jsonb)는 키 순서를 지키지 않는다 — 순서가 달라도 같은 내용이어야 한다 */
  eq('키 순서가 달라도 같은 내용', canonJson({ a: 1, b: { c: 2, d: [1, 2] } }) === canonJson({ b: { d: [1, 2], c: 2 }, a: 1 }) ? 1 : 0, 1);
  eq('배열 순서는 내용이다', canonJson([1, 2]) === canonJson([2, 1]) ? 1 : 0, 0);
  eq('undefined 칸은 JSON 처럼 없는 것으로', canonJson({ a: 1, b: undefined }) === canonJson({ a: 1 }) ? 1 : 0, 1);
  eq('null 칸은 있는 것이다', canonJson({ a: 1, b: null }) === canonJson({ a: 1 }) ? 1 : 0, 0);
  eq('배열 안의 undefined · NaN 은 JSON 처럼 null', canonJson([undefined, NaN, 1]) === canonJson([null, null, 1]) ? 1 : 0, 1);
  eq('1.0 과 1 은 같은 수', canonJson({ n: 1.0 }) === canonJson(JSON.parse('{"n":1}')) ? 1 : 0, 1);
  eq('수와 글자는 다르다', canonJson({ n: 1 }) === canonJson({ n: '1' }) ? 1 : 0, 0);
  eq('따옴표 · 줄바꿈이 든 글자', canonJson({ s: 'a"b\n' }) === canonJson(JSON.parse(JSON.stringify({ s: 'a"b\n' }))) ? 1 : 0, 1);
  const big = { players: [{ id: 'p1', name: '가', skills: ['x', 'y'], pot1: undefined, n: 0.1 + 0.2 }], lineupMap: { C: 'p1' }, sdConfig: { liveSetPo: 0, batOrder: ['C', 'DH'] } };
  eq('JSON 으로 저장했다 읽어도 같다', canonJson(big) === canonJson(JSON.parse(JSON.stringify(big))) ? 1 : 0, 1);

  const P = (ids) => ids.map((id) => ({ id }));
  const deck = (ids, lm, sd) => ({ players: P(ids), lineupMap: lm || {}, sdConfig: sd || { liveSetPo: 0 } });
  eq('덱 칸이 없는 것과 빈 덱은 같다', deckSnap(undefined).str === deckSnap({ players: [], lineupMap: {}, sdConfig: { liveSetPo: 0 } }).str ? 1 : 0, 1);
  eq('설정이 빠진 덱은 기본 설정으로 본다', deckSnap({ players: P(['a']) }).str === deckSnap(deck(['a'])).str ? 1 : 0, 1);
  eq('선수 수 · 라인업 칸 수', deckSnap(deck(['a', 'b'], { C: 'a', DH: '' })).n * 10 + deckSnap(deck(['a', 'b'], { C: 'a', DH: '' })).lu, 21);
  eq('선수가 없어도 설정은 내용이다', deckSnap(deck([], {}, { liveSetPo: 0, s30: 'L' })).str === deckSnap(null).str ? 1 : 0, 0);
  eq('normDeck — 선수 칸이 배열이 아니면 빈 명단', normDeck({ players: 'x' }).players.length, 0);

  const base = deck(['a', 'b', 'c'], { C: 'a' });
  const bs = deckSnap(base);
  const mine = deck(['a', 'b', 'c'], { C: 'a' }, { liveSetPo: 0, s30: 'L' });           /* 설정만 바꿨다 */
  const SD = { sd: true }, PL = { players: true };
  eq('서버가 내가 알던 그대로 → 얹는다', classifyDeckSave(base, bs, mine, SD) === 'apply' ? 1 : 0, 1);
  eq('서버가 이미 같은 내용 → 쓸 것이 없다', classifyDeckSave(mine, bs, mine, SD) === 'same' ? 1 : 0, 1);
  const theirs = deck(['a', 'b', 'c', 'd'], { C: 'a', DH: 'd' });                      /* 다른 기기가 선수를 넣었다 */
  eq('다른 기기가 같은 덱을 바꿨다 → 묻는다', classifyDeckSave(theirs, bs, mine, SD) === 'conflict' ? 1 : 0, 1);
  eq('서버의 덱 칸이 사라졌다 → 내 내용으로 되살린다', classifyDeckSave(undefined, bs, mine, SD) === 'heal' ? 1 : 0, 1);
  eq('서버의 덱이 빈 덱으로 덮였다 → 되살린다', classifyDeckSave(deck([]), bs, mine, SD) === 'heal' ? 1 : 0, 1);
  eq('원래 빈 덱이던 것을 다른 기기가 설정만 바꿨다 → 묻는다 (되살릴 것이 아니다)',
    classifyDeckSave(deck([], {}, { liveSetPo: 0, s30: 'R' }), deckSnap(null), deck(['a']), PL) === 'conflict' ? 1 : 0, 1);
  eq('서버도 나도 선수가 없다 → 묻는다', classifyDeckSave(deck([], {}, { liveSetPo: 0, s30: 'R' }), bs, deck([], {}, { liveSetPo: 0, s30: 'L' }), SD) === 'conflict' ? 1 : 0, 1);
  /* 응답을 못 받았을 뿐 서버에는 반영된 내 저장 */
  const sent1 = deck(['a', 'b', 'c'], { C: 'a', DH: 'b' });
  eq('서버 내용이 내가 전에 보낸 것 → 남이 바꾼 것이 아니다', classifyDeckSave(sent1, bs, mine, SD, [deckSnap(sent1).str]) === 'apply' ? 1 : 0, 1);
  eq('보낸 적 없는 내용이면 여전히 묻는다', classifyDeckSave(theirs, bs, mine, SD, [deckSnap(sent1).str]) === 'conflict' ? 1 : 0, 1);
  /* 메모리에 든 것이 그 덱이 아닐 때의 안전망 */
  eq('설정만 바꿨는데 서버의 선수가 하나도 없다 → 올리지 않는다', classifyDeckSave(base, bs, deck(['x', 'y']), SD) === 'refuse' ? 1 : 0, 1);
  eq('선수를 통째로 갈아 넣은 저장은 올린다 (가져오기 · 복원)', classifyDeckSave(base, bs, deck(['x', 'y']), PL) === 'apply' ? 1 : 0, 1);
  eq('새 덱(서버에 칸 없음 · 아는 것도 없음)의 첫 저장 → 얹는다', classifyDeckSave(undefined, undefined, deck(['a']), PL) === 'apply' ? 1 : 0, 1);
  eq('새 덱인데 바꾼 것이 없다 → 쓸 것이 없다', classifyDeckSave(undefined, undefined, deck([]), SD) === 'same' ? 1 : 0, 1);

  const k = (v) => canonJson(v);
  eq('직접 등록 카드 — 서버가 알던 그대로 → 얹는다', classifyKeySave(k([]), k([]), k([{ id: 'c1' }])) === 'apply' ? 1 : 0, 1);
  eq('직접 등록 카드 — 서버가 이미 같다', classifyKeySave(k([{ id: 'c1' }]), k([]), k([{ id: 'c1' }])) === 'same' ? 1 : 0, 1);
  eq('직접 등록 카드 — 다른 기기가 바꿨다', classifyKeySave(k([{ id: 'c9' }]), k([]), k([{ id: 'c1' }])) === 'conflict' ? 1 : 0, 1);
  eq('직접 등록 카드 — 서버 내용이 내가 전에 보낸 것', classifyKeySave(k([{ id: 'c9' }]), k([]), k([{ id: 'c1' }]), [k([{ id: 'c9' }])]) === 'apply' ? 1 : 0, 1);
}

console.log('');
console.log('[저장 보강 — 2026-10-10 독립 검토에서 나온 것]');
{
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  /* 저장기 줄의 기다림은 작업이 실제로 시작한 때부터 센다 — 줄에 선 때부터 세면 느린 작업들이 겹쳐 돈다 */
  const w = makeDeckWriter(60);
  let active = 0, maxActive = 0; const order = [];
  const slow = (n) => w.queue(async () => { active++; maxActive = Math.max(maxActive, active); await nap(40); order.push(n); active--; });
  await Promise.all([slow(1), slow(2), slow(3), slow(4)]);
  eq('느린 작업 넷을 한꺼번에 줄 세워도 하나씩 돈다', maxActive, 1);
  eq('줄 선 순서대로 끝난다', order.join(''), 1234);
  /* 그래도 멈춘 작업은 시한 뒤에 넘어간다 */
  const w2 = makeDeckWriter(30);
  w2.queue(() => new Promise(() => {}));
  const t0 = Date.now(); await w2.queue(async () => {});
  eq('멈춘 작업은 시작한 뒤 30ms 만 기다린다', Date.now() - t0 >= 25 && Date.now() - t0 < 1000 ? 1 : 0, 1);

  /* 구멍 난 배열 — JSON 은 빈 칸을 null 로 적는다. 지문도 같아야 저장 뒤에 헛 충돌이 안 난다 */
  const holes = []; holes[2] = 'x';
  eq('구멍 난 배열의 지문이 JSON 왕복 뒤와 같다', canonJson({ a: holes }) === canonJson(JSON.parse(JSON.stringify({ a: holes }))) ? 1 : 0, 1);
  eq('빈 칸 수가 다르면 다른 내용', canonJson([undefined, 'x']) === canonJson(holes) ? 1 : 0, 0);

  /* 옛 형식 줄을 바꿀 때 주인 덱을 정할 수 없으면 맨 위 데이터를 버리지 않는다 */
  const root = { players: [{ id: 'p1' }], lineupMap: { C: 'p1' }, sdConfig: { liveSetPo: 2 }, customDex: [{ id: 'c1' }] };
  const kept = toDeckFormat(root, [], '');
  eq('주인을 못 찾으면 맨 위 선수 · 라인업 · 설정이 그대로 남는다', kept.players === root.players && kept.lineupMap === root.lineupMap && kept.sdConfig === root.sdConfig ? 1 : 0, 1);
  eq('그때 덱 칸은 비어 있고 다른 칸은 그대로', Object.keys(kept.decks).length === 0 && kept.customDex === root.customDex ? 1 : 0, 1);
  const moved = toDeckFormat(root, [], 'dk_1');
  eq('주인이 있으면 전처럼 그 덱으로 옮긴다', moved.decks.dk_1.players === root.players && moved.players === undefined ? 1 : 0, 1);
}

console.log('');
console.log('[시트 가져오기 — 라이브 V1/V2 구분] 2026-09-21');
{
  /* 라이브는 같은 선수·팀·연도에 V1 과 V2 두 장이 있다. 관리기 시트에는 V1/V2 칸이 없어서
     적어 온 기본 능력치로 갈라야 한다. 이 갈래가 없던 동안 라이브 카드가 전부 "직접 선택" 으로 떨어졌다 */
  const v1 = { id: 'v1', cardType: '라이브', role: '타자', name: '나성범', team: '기아', year: '2026',
    liveType: 'V1', power: 80, accuracy: 70, eye: 60, patience: 50 };
  const v2 = { id: 'v2', cardType: '라이브', role: '타자', name: '나성범', team: '기아', year: '2026',
    liveType: 'V2', power: 85, accuracy: 75, eye: 65, patience: 55 };
  const ix = buildIndex([v1, v2]);
  const ent = (b) => ({ name: '나성범', role: '타자', year: '2026', types: ['올스타', '라이브'], base: b });
  const mV1 = matchOne(ent({ 파워: 80, 정확: 70, 선구: 60, 인내: 50 }), ix);
  const mV2 = matchOne(ent({ 파워: 85, 정확: 75, 선구: 65, 인내: 55 }), ix);
  eq('V1 능력치를 적으면 V1 이 붙는다', mV1.rec && mV1.rec.id === 'v1' ? 1 : 0, 1);
  eq('V2 능력치를 적으면 V2 가 붙는다', mV2.rec && mV2.rec.id === 'v2' ? 1 : 0, 1);
  eq('자동으로 붙는다 (직접 선택 아님)', (mV1.needsPick || mV2.needsPick) ? 1 : 0, 0);
  /* 올스타가 없으면 라이브로 넘어간다 */
  eq('올스타가 없으면 라이브를 본다', mV2.rec && mV2.rec.cardType === '라이브' ? 1 : 0, 1);
  /* 어느 쪽과도 안 맞으면 예전처럼 직접 고르게 둔다 */
  const mX = matchOne(ent({ 파워: 1, 정확: 2, 선구: 3, 인내: 4 }), ix);
  eq('둘 다 안 맞으면 직접 선택', mX.needsPick && !mX.rec ? 1 : 0, 1);
  eq('직접 선택일 때 후보 둘을 돌려준다', (mX.candidates || []).length, 2);
  /* 한 장뿐이면 예전 그대로 */
  const ix1 = buildIndex([v1]);
  const m1 = matchOne(ent({ 파워: 80, 정확: 70, 선구: 60, 인내: 50 }), ix1);
  eq('카드가 하나뿐이면 이름+연도로 붙는다', m1.rec && m1.rec.id === 'v1' ? 1 : 0, 1);
}

console.log('');
console.log('[도감 오타 이름] 2026-09-23 사용자 확인');
{
  /* 도감의 틀린 이름을 바로잡았다. 옛 이름이 적힌 엑셀 시트도 계속 읽혀야 한다 */
  const pairs = [['홍성훈', '홍성흔'], ['벤헤켄', '밴헤켄'], ['조용천', '조웅천'],
    ['김웅국', '김응국'], ['파손스', '파슨스']];
  pairs.forEach(([bad, good]) => {
    eq('시트에 ' + bad + ' 이라 적어도 ' + good + ' 으로 읽는다', canonPlayerName(bad, '') === good ? 1 : 0, 1);
  });
  eq('바른 이름은 그대로 둔다', ['홍성흔', '밴헤켄', '조웅천', '김응국', '파슨스']
    .every((n) => canonPlayerName(n, '') === n) ? 1 : 0, 1);
  /* 홍성흔은 두산 포수와 롯데 지명타자 둘 다 있다 — 팀이 달라도 같은 이름으로 모인다 */
  eq('팀이 달라도 같은 이름', canonPlayerName('홍성훈', '두산') === canonPlayerName('홍성훈', '롯데') ? 1 : 0, 1);
}

console.log('');
console.log('[직접 등록 카드] 2026-09-23 사용자 확인 — 계정에만 있고 계산은 도감 카드와 같다');
{
  const mine = { id: 'c1', custom: true, cardType: '임팩트', role: '타자', name: '홍길동', team: '키움',
    subPosition: 'DH', power: 90, accuracy: 85, eye: 80, patience: 70, stars: 4 };
  setCustomPlayers([mine]);
  eq('도감 조회에 같이 들어간다', dexAll().some((p) => p.id === 'c1') ? 1 : 0, 1);
  eq('직접 등록 카드로 알아본다', isCustomCard({ dbId: 'c1' }) && isCustomCard(mine) ? 1 : 0, 1);
  eq('도감 카드는 아니라고 본다', isCustomCard({ dbId: '없는id' }) ? 1 : 0, 0);
  /* 내 선수 줄이 dbId 로 가리키면 mergePl 이 능력치를 붙여 준다 — 이게 되면 아래 계산은 저절로 같다 */
  const row = { id: 'p1', dbId: 'c1', name: '홍길동', cardType: '임팩트', role: '타자', subPosition: 'DH' };
  const m = mergePl(row);
  eq('mergePl 이 능력치를 붙인다', [m.power, m.accuracy, m.eye, m.patience].join() === '90,85,80,70' ? 1 : 0, 1);
  eq('내 선수 줄의 id 는 지킨다', m.id === 'p1' && m.dbId === 'c1' ? 1 : 0, 1);
  /* 상한 */
  setCustomPlayers([1,2,3,4,5,6,7].map((n) => ({ id: 'x' + n, name: 'n' + n })));
  eq('최대 ' + CUSTOM_MAX + '장까지만', dexAll().filter((p) => String(p.id).startsWith('x')).length, CUSTOM_MAX);
  setCustomPlayers([]);
  eq('비우면 도감만 남는다', dexAll().some((p) => p.id === 'c1') ? 1 : 0, 0);
}


console.log('\n[라인업 총점] 최상위로 뺀 계산이 예전 라인업 화면과 같아야 한다');
{
  const mk = (n, o) => Object.assign({ name: n, role: '타자', cardType: '골든글러브', team: '기아', year: '2024',
    hand: '우', stars: 5, power: 150, accuracy: 140, eye: 130, patience: 120, enhance: '9각성' }, o || {});
  const mkP = (n, o) => Object.assign({ name: n, role: '투수', position: '선발', cardType: '골든글러브', team: '기아',
    year: '2024', hand: '우', stars: 5, change: 150, stuff: 145, enhance: '9각성' }, o || {});
  const sd = { teamName: '기아', bpcIdx: 4 };
  const o = lineupOpts(sd, 0);
  eq('기본 타순은 도감 자리 순서', o.batOrder.join() === BAT_SLOTS.join() ? 1 : 0, 1);
  eq('기본 불펜 편성은 4번', o.bpcIdx, 4);
  eq('전술은 sdState 에서', o.tactic === rpTactic(sd) ? 1 : 0, 1);
  /* 타자 한 명 · 1번타자 — 타순 x 강함 배율이 걸린다 */
  const one = { C: mk('가') };
  const t1 = calcLineupTotal((sl) => one[sl] || null, sd, o);
  const solo = lineupBat(one.C, 'C', sd, o).total;
  eq('한 명이면 타순1 x 강함1위', t1, Math.round(solo * batMult(0) * strMult(0) * 100) / 100, 0.011);
  /* 선발 하나 — 기본 전술 7.00 예산의 1선발 배율 */
  const sp = { SP1: mkP('나') };
  const t2 = calcLineupTotal((sl) => sp[sl] || null, sd, o);
  eq('SP1 은 선발 배율', t2, Math.round(lineupPit(sp.SP1, 'SP1', sd, o).total * spMult(o.tactic, 0) * 100) / 100, 0.011);
  /* 선발 배율은 자리가 아니라 강함 순위를 따른다 — SP1 이 가장 약하면 1.3 을 받는다 */
  var five = {};
  ['SP1', 'SP2', 'SP3', 'SP4', 'SP5'].forEach(function (sl, i2) {
    five[sl] = mkP('선' + i2, { change: 100 + i2 * 20, stuff: 100 + i2 * 20 });
  });
  var pk5 = function (sl) { return five[sl] || null; };
  var sc5 = SP_SLOTS.map(function (sl) { return lineupPit(five[sl], sl, sd, o).total; });
  eq('일부러 SP1 을 가장 약하게 만들었다', sc5[0] < sc5[4] ? 1 : 0, 1);
  var want5 = 0;
  /* SP5 가 가장 세니 1.5, SP1 이 가장 약하니 1.3, 나머지는 1.4 */
  [4, 3, 2, 1, 0].forEach(function (slotIdx, rank) { want5 += sc5[slotIdx] * spMult(o.tactic, rank); });
  eq('센 선발이 1.5, 약한 선발이 1.3 을 받는다',
    calcLineupTotal(pk5, sd, o), Math.round(want5 * 100) / 100, 0.011);
  /* 예전처럼 자리 번호로 배율을 주면 값이 달라진다 — 그게 고친 점이다.
     (자리를 맞바꿔도 총점이 똑같지는 않다. 포지션 특훈 만렙 값이 SP 자리마다 달라서다) */
  var bySlot = 0;
  sc5.forEach(function (v, i2) { bySlot += v * spMult(o.tactic, i2); });
  eq('자리 번호로 주던 예전 셈과는 다르다',
    Math.abs(calcLineupTotal(pk5, sd, o) - Math.round(bySlot * 100) / 100) > 1 ? 1 : 0, 1);
  eq('예전 셈이 더 낮게 나온다 (센 선발이 1.3 을 받았으므로)',
    bySlot < calcLineupTotal(pk5, sd, o) ? 1 : 0, 1);
  /* 빈 자리는 순위에서 빠진다 — 셋만 넣으면 1.5 · 1.4 · 1.4 */
  var three = { SP1: five.SP1, SP3: five.SP3, SP5: five.SP5 };
  var want3 = lineupPit(five.SP5, 'SP5', sd, o).total * spMult(o.tactic, 0)
    + lineupPit(five.SP3, 'SP3', sd, o).total * spMult(o.tactic, 1)
    + lineupPit(five.SP1, 'SP1', sd, o).total * spMult(o.tactic, 2);
  eq('셋만 넣으면 앞 세 배율만 쓴다',
    calcLineupTotal(function (sl) { return three[sl] || null; }, sd, o), Math.round(want3 * 100) / 100, 0.011);
  /* 마무리는 늘 0.8 */
  const cp = { CP: mkP('다', { position: '마무리' }) };
  eq('마무리는 0.8', calcLineupTotal((sl) => cp[sl] || null, sd, o),
    Math.round(lineupPit(cp.CP, 'CP', sd, o).total * CP_MULT * 100) / 100, 0.011);
  eq('빈 라인업은 0', calcLineupTotal(() => null, sd, o), 0);
  /* 타순을 바꾸면 점수가 달라진다 — 자리의 값이 곧 배율이다 */
  const two = { C: mk('가'), '1B': mk('나', { power: 100, accuracy: 100, eye: 100, patience: 100 }) };
  /* 3번(1.15) 과 5번(1.00) — 센 타자를 앞 배율 자리에 두면 점수가 오른다 */
  const oA = lineupOpts({ teamName: '기아', batOrder: ['2B', '3B', 'C', 'SS', '1B', 'LF', 'CF', 'RF', 'DH'] }, 0);
  const oB = lineupOpts({ teamName: '기아', batOrder: ['2B', '3B', '1B', 'SS', 'C', 'LF', 'CF', 'RF', 'DH'] }, 0);
  const pk2 = (sl) => two[sl] || null;
  eq('센 타자를 3번에 두면 5번보다 점수가 높다',
    calcLineupTotal(pk2, sd, oA) > calcLineupTotal(pk2, sd, oB) ? 1 : 0, 1);
  eq('1번과 2번은 배율이 같다', batMult(0), batMult(1));
  eq('3번·4번이 가장 높다', batMult(2) > batMult(0) && batMult(3) > batMult(0) ? 1 : 0, 1);
}

console.log('\n[덱 연구소] 능력치 가정 티어 — 2026-09-23 사용자 확정 기획');
{
  eq('티어는 0.1 · 5 · 20 세 가지', LAB_TIERS.join() === '0.1,5,20' ? 1 : 0, 1);
  /* 분위수 배열에서 상위 % 뽑기 */
  const arr = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  eq('상위 0% 는 맨 위', distValueAt(arr, 0), 100);
  eq('상위 100% 는 맨 아래', distValueAt(arr, 100), 0);
  eq('상위 50% 는 한가운데', distValueAt(arr, 50), 50);
  eq('상위 20% 지점', distValueAt(arr, 20), 80);
  eq('빈 배열은 null', distValueAt([], 5) === null ? 1 : 0, 1);
  /* 목표 점수에 맞춰 벡터 줄이기 — 줄인 뒤 점수가 목표와 같아야 한다 */
  const v = labScale([20, 18, 12, 10], [1.0, 0.85, 0.4, 0.15], 20.8);
  const got = v[0] * 1.0 + v[1] * 0.85 + v[2] * 0.4 + v[3] * 0.15;
  eq('벡터를 목표 점수에 맞춘다', Math.round(got * 10) / 10, 20.8, 0.05);
  eq('비율이 같게 줄어든다', Math.round(v[0] / 20 * 100) / 100, Math.round(v[1] / 18 * 100) / 100, 0.02);
  eq('0 벡터는 손대지 않는다', labScale([0, 0], [1, 1], 5) === null ? 1 : 0, 1);
  /* 분포가 PEAK 표와 맞물린다 — 훈련 0.1% 지점이 고점 배분의 점수와 같다. 1000 분위 표는 i 칸이 i/1000 분위라 상위 0.1% 는 마지막 칸(999) (2026-10-25) */
  const w2 = getW();
  const pkT = PEAK_TRAIN['bat_골든글러브'];
  const pkScore = pkT[0] * w2.p + pkT[1] * w2.a + pkT[2] * w2.e + pkT[3] * w2.n;
  eq('훈련 고점표가 분포의 0.1% 지점', PREBUILT_DIST['train_bat_골든글러브'][999],
    Math.round(pkScore * 100) / 100, 0.15);
  /* 카드 하나를 세 티어로 — 위 티어가 늘 더 높아야 한다 */
  const card = { name: '실험', role: '타자', cardType: '골든글러브', team: '기아', year: '2024', hand: '우',
    stars: 5, power: 150, accuracy: 140, eye: 130, patience: 120, launchAngle: 0 };
  const tot = LAB_TIERS.map((t) => { const p = labPl(card, '3B', t); return calcBat(p, lineupLu(p), null).total; });
  eq('0.1% 가 5% 보다 높다', tot[0] > tot[1] ? 1 : 0, 1);
  eq('5% 가 20% 보다 높다', tot[1] > tot[2] ? 1 : 0, 1);
  eq('0.1% 는 고점판독기 그대로', tot[0], (function () { const p = peakPl(card, '-'); return calcBat(p, lineupLu(p), null).total; })());
  /* 5%·20% 는 스킬 점수를 직접 받는다 */
  const p5 = labPl(card, '3B', 5);
  eq('5% 스킬 점수는 분포의 5% 지점', p5.labSkillScore,
    Math.round(distValueAt(PREBUILT_SKILL_DIST[skillDistKey('타자', '골든글러브', '우', false)], 5) * 100) / 100, 0.011);
  eq('lineupLu 가 그 점수를 넘긴다', lineupLu(p5).ssOverride, p5.labSkillScore);
  eq('calcBat 이 그 점수를 그대로 쓴다', calcBat(p5, lineupLu(p5), null).skillScore, p5.labSkillScore, 0.011);
  /* 임팩트 · 올스타 — 분포는 2 · 3옵션 합이라 1옵션 점수를 더한다 (2026-10-25 바로잡음 — 빠져 있어 5% · 20% 가 카드마다 20~30점 낮았다) */
  const icard = Object.assign({}, card, { cardType: '임팩트' });
  const ip5 = labPl(icard, '3B', 5);
  eq('임팩트 5% 스킬 점수 = 2 · 3옵션 분포 5% 지점 + 1옵션(우타해결사 Lv6)', ip5.labSkillScore,
    Math.round((distValueAt(PREBUILT_SKILL_DIST[skillDistKey('타자', '임팩트', '우', false)], 5) + getSkillScore(PEAK_SKILLS['타자|임팩트|우|-'][0], 6, '타자', true)) * 100) / 100, 0.011);
  const itot = LAB_TIERS.map((t) => { const p = labPl(icard, '3B', t); return calcBat(p, lineupLu(p), null).total; });
  eq('임팩트도 0.1% > 5% > 20%', itot[0] > itot[1] && itot[1] > itot[2] ? 1 : 0, 1);
  eq('임팩트 0.1% 와 5% 차이가 골글과 비슷 (예전엔 1옵션이 빠져 40점 넘게)', Math.abs((itot[0] - itot[1]) - (tot[0] - tot[1])) < 8 ? 1 : 0, 1);
  const ocard = Object.assign({}, card, { cardType: '올스타' });
  const otot = LAB_TIERS.map((t) => { const p = labPl(ocard, '3B', t); return calcBat(p, lineupLu(p), null).total; });
  eq('올스타도 0.1% > 5% > 20%, 차이는 골글과 비슷', otot[0] > otot[1] && otot[1] > otot[2] && Math.abs((otot[0] - otot[1]) - (tot[0] - tot[1])) < 8 ? 1 : 0, 1);
  /* 포수도 다른 타자와 같은 표로 본다 — 포수리드 6렙은 어차피 늘 받는다 */
  const cat = Object.assign({}, card, { subPosition: 'C' });
  eq('포수 0.1% 도 포수 아닌 표', calcBat(labPl(cat, 'C', 0.1), lineupLu(labPl(cat, 'C', 0.1)), null).total,
    calcBat(labPl(cat, 'DH', 0.1), lineupLu(labPl(cat, 'DH', 0.1)), null).total);
  eq('포수 5% 도 역전되지 않는다',
    calcBat(labPl(cat, 'C', 0.1), lineupLu(labPl(cat, 'C', 0.1)), null).total
      > calcBat(labPl(cat, 'C', 5), lineupLu(labPl(cat, 'C', 5)), null).total ? 1 : 0, 1);
  /* 평소 카드에는 아무 영향이 없어야 한다 */
  eq('티어를 안 쓰면 ssOverride 없음', lineupLu(card).ssOverride === undefined ? 1 : 0, 1);
  /* 투수도 같은 모양 */
  const pit = { name: '실험투', role: '투수', position: '선발', cardType: '시그니처', team: '삼성', year: '2024',
    hand: '우', stars: 5, change: 150, stuff: 145 };
  const pt = LAB_TIERS.map((t) => { const p = labPl(pit, 'SP1', t); return calcPit(p, lineupLu(p), null).total; });
  eq('투수도 티어가 뒤집히지 않는다', pt[0] > pt[1] && pt[1] > pt[2] ? 1 : 0, 1);
  eq('선발 분류', labCat(pit) === '선발' ? 1 : 0, 1);
  eq('타자 분류', labCat({ role: '타자' }) === '타자' ? 1 : 0, 1);
  eq('중계 분류', labCat({ role: '투수', position: '중계' }) === '중계' ? 1 : 0, 1);
  eq('마무리 분류', labCat({ role: '투수', position: '마무리' }) === '마무리' ? 1 : 0, 1);
}


console.log('\n[덱 연구소] 라인업 규칙 — 2026-09-18 사용자 확정 기획');
{
  var mkB = function (n, o) { return Object.assign({ id: 'd_' + n, name: n, role: '타자', cardType: '임팩트',
    team: '기아', year: '2024', hand: '우', stars: 5, subPosition: 'DH',
    power: 150, accuracy: 140, eye: 130, patience: 120 }, o || {}); };
  /* 도감 줄 -> 연구소 카드 */
  var c1 = labCard(mkB('가'), '기아');
  eq('강화는 최대로 둔다', c1.enhance === '9각성' ? 1 : 0, 1);
  eq('스킬·훈련·특훈은 비워 둔다 (티어가 채운다)',
    (c1.skill1 === '' && c1.trainP === 0 && c1.specPower === 0) ? 1 : 0, 1);
  eq('자팀 카드는 FA 가 아니다', (!c1.isFa && !c1.isWildcard) ? 1 : 0, 1);
  eq('타팀 임팩트는 FA 로 붙는다', labCard(mkB('나', { team: 'LG' }), '기아').isFa ? 1 : 0, 1);
  eq('타팀 국대는 와일드카드로 붙는다',
    labCard(mkB('다', { team: 'LG', cardType: '국가대표' }), '기아').isWildcard ? 1 : 0, 1);
  eq('타팀 골글은 그냥 쓴다',
    (function () { var c = labCard(mkB('라', { team: 'LG', cardType: '골든글러브' }), '기아'); return (!c.isFa && !c.isWildcard) ? 1 : 0; })(), 1);
  /* 골든글러브 장수 — 자팀 골글을 쓰면 한 장 더 */
  var mkPk = function (list) { var m = {}; list.forEach(function (c, i2) { m[LAB_SLOTS[i2]] = c; }); return function (sl) { return m[sl] || null; }; };
  var gg = function (team) { return labCard(mkB('골' + Math.random(), { team: team, cardType: '골든글러브' }), '기아'); };
  eq('타팀 골글만이면 5장까지', labLimits(mkPk([gg('LG'), gg('LG')]), '기아').ggMax, LAB_GG_BASE);
  eq('자팀 골글을 쓰면 6장까지', labLimits(mkPk([gg('기아'), gg('LG')]), '기아').ggMax, LAB_GG_BASE + LAB_GG_OWN_BONUS);
  eq('자팀1 + 타팀5 는 된다', labLimits(mkPk([gg('기아'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').ok ? 1 : 0, 1);
  /* 한도를 넘겨도 쓸 수 있다 — 대신 한 장마다 모든 능력치가 깎인다 */
  eq('자팀1 + 타팀6 은 역시너지 -2', labLimits(mkPk([gg('기아'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_STEP);
  eq('자팀2 + 타팀4 는 된다', labLimits(mkPk([gg('기아'), gg('기아'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').ok ? 1 : 0, 1);
  eq('자팀2 + 타팀5 도 도합 일곱 장 취급 -2', labLimits(mkPk([gg('기아'), gg('기아'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_STEP);
  eq('자팀2 + 타팀6 은 여덟 장 취급 -4', labLimits(mkPk([gg('기아'), gg('기아'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_STEP * 2);
  eq('자팀0 + 타팀6 은 -2', labLimits(mkPk([gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_STEP);
  eq('자팀0 + 타팀8 은 -6', labLimits(mkPk([gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_STEP * 3);
  /* 더 쌓이지 않는다 — 막 써도 -6 에서 멈춘다 */
  eq('골글 아홉 장도 -6', labLimits(mkPk([gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_ANTI_MAX);
  eq('골글 열두 장도 -6', labLimits(mkPk([gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, LAB_GG_ANTI_MAX);
  eq('한도 안이면 역시너지 없음', labLimits(mkPk([gg('기아'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG')]), '기아').anti, 0);
  /* FA·와일드카드는 합쳐 2장 */
  var fa = function () { return labCard(mkB('f' + Math.random(), { team: 'LG' }), '기아'); };
  var wc = function () { return labCard(mkB('w' + Math.random(), { team: 'LG', cardType: '국가대표' }), '기아'); };
  eq('FA 2장은 된다', labLimits(mkPk([fa(), fa()]), '기아').ok ? 1 : 0, 1);
  eq('FA 3장은 넘친다', labLimits(mkPk([fa(), fa(), fa()]), '기아').ok ? 1 : 0, 0);
  eq('FA 1 + 와일드카드 1 은 된다', labLimits(mkPk([fa(), wc()]), '기아').fa, 2);
  eq('FA 1 + 와일드카드 2 는 넘친다', labLimits(mkPk([fa(), wc(), wc()]), '기아').ok ? 1 : 0, 0);
  /* 자팀도 골글도 아니고 FA·와일드카드도 못 되는 카드 */
  var live = labCard(mkB('라이브', { team: 'LG', cardType: '라이브' }), '기아');
  eq('타팀 라이브는 쓸 수 없다고 짚는다', labLimits(mkPk([live]), '기아').bad.length, 1);
  eq('자팀 라이브는 괜찮다', labLimits(mkPk([labCard(mkB('라이브2', { cardType: '라이브' }), '기아')]), '기아').bad.length, 0);
  /* 올스타는 골글처럼 타팀에서도 그냥 쓴다 — FA 한도에 안 들어간다 (in100 100덱으로 확인) */
  var os = function (team) { return labCard(mkB('올' + Math.random(), { team: team, cardType: '올스타' }), '기아'); };
  eq('타팀 올스타는 쓸 수 있다', labLimits(mkPk([os('LG')]), '기아').bad.length, 0);
  eq('타팀 올스타는 FA 로 세지 않는다', labLimits(mkPk([os('LG'), fa(), fa()]), '기아').fa, 2);
  eq('타팀 올스타를 따로 센다', labLimits(mkPk([os('LG'), os('NC')]), '기아').os, 2);
  eq('타팀 올스타 둘에 FA 둘도 괜찮다', labLimits(mkPk([os('LG'), os('NC'), fa(), fa()]), '기아').ok ? 1 : 0, 1);
  eq('자팀 올스타도 장수에 센다', labLimits(mkPk([os('기아')]), '기아').os, 1);
  eq('올스타 셋까지는 그냥', labLimits(mkPk([os('LG'), os('NC'), os('두산')]), '기아').anti, 0);
  eq('올스타 넷이면 -3', labLimits(mkPk([os('LG'), os('NC'), os('두산'), os('KT')]), '기아').anti, LAB_OS_STEP);
  eq('올스타 다섯이면 -6', labLimits(mkPk([os('LG'), os('NC'), os('두산'), os('KT'), os('SSG')]), '기아').anti, LAB_OS_STEP * 2);
  eq('올스타 여섯도 -6', labLimits(mkPk([os('LG'), os('NC'), os('두산'), os('KT'), os('SSG'), os('롯데')]), '기아').anti, LAB_OS_ANTI_MAX);
  eq('골글도 올스타도 막 써도 합쳐 -12 가 끝', labLimits(mkPk([gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), os('LG'), os('NC'), os('두산'), os('KT'), os('SSG'), os('롯데')]), '기아').anti,
    LAB_GG_ANTI_MAX + LAB_OS_ANTI_MAX);
  eq('자팀 올스타 한 장은 덤 — 넷이어도 그냥', labLimits(mkPk([os('기아'), os('NC'), os('두산'), os('KT')]), '기아').anti, 0);
  eq('자팀 올스타 둘이어도 덤은 한 장', labLimits(mkPk([os('기아'), os('기아'), os('NC'), os('두산'), os('KT')]), '기아').anti, LAB_OS_STEP);
  /* 골글과 올스타 역시너지는 더해진다 */
  eq('골글 여섯 + 올스타 넷이면 -5',
    labLimits(mkPk([gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'), gg('LG'),
      os('LG'), os('NC'), os('두산'), os('KT')]), '기아').anti, LAB_GG_STEP + LAB_OS_STEP);
  /* 세트덱 상태 — 불펜 3/3/0 분업, 버프·시너지 최대 */
  var sd = labSdState('기아');
  eq('불펜은 1/1/4', sd.bpcIdx, LAB_BPC_IDX);
  eq('전술은 기본 (분업·적극을 켜지 않는다)', rpTactic(sd) === '기본' ? 1 : 0, 1);
  eq('세트덱 점수는 205 고정 (2026-12-22 사용자, 그 전 200)', LAB_SET_POINT, 205);
  eq('포수리드 6렙', sd.catchLead === '6렙' ? 1 : 0, 1);
  eq('국대에이스 6렙', (sd.natBat === '6렙' && sd.natPit === '6렙') ? 1 : 0, 1);
  eq('시너지는 모두 받는다', (sd.synLive && sd.synImpact && sd.synSig) ? 1 : 0, 1);
  eq('연도덱을 켜 둔다', (sd.yearBat && sd.yearPit) ? 1 : 0, 1);
  /* 자리 순서 — 1위를 3번, 2위를 4번, 3위를 1번, 4위를 2번 */
  var seats = labSeatOrder();
  eq('1위는 3번 자리', seats[0], 2);
  eq('2위는 4번 자리', seats[1], 3);
  eq('3위·4위는 1번·2번 자리', (seats[2] < 2 && seats[3] < 2) ? 1 : 0, 1);
  eq('5위부터는 순서대로', seats.slice(4).join() === '4,5,6,7,8' ? 1 : 0, 1);
  eq('자리는 아홉 개', seats.length, 9);
  /* 자동 타순 — 센 타자가 배율 높은 자리로 간다 */
  var strong = labCard(mkB('센', { subPosition: 'C', power: 200, accuracy: 190, eye: 180, patience: 170 }), '기아');
  var weak = labCard(mkB('약', { subPosition: '1B', power: 80, accuracy: 70, eye: 60, patience: 50 }), '기아');
  var pk3 = function (sl) { return sl === 'C' ? labPl(strong, sl, 0.1) : sl === '1B' ? labPl(weak, sl, 0.1) : null; };
  var od = labBestOrder(pk3, sd, 0);
  eq('센 타자가 3번', od[2] === 'C' ? 1 : 0, 1);
  eq('약한 타자가 4번', od[3] === '1B' ? 1 : 0, 1);
  /* 연도 모으기 */
  var yk = function (sl) { return sl === 'C' ? mkB('가', { year: '2024' }) : sl === '1B' ? mkB('나', { year: '2019' }) : sl === 'SP1' ? mkB('투', { role: '투수', position: '선발', year: '2011' }) : null; };
  eq('타자 연도만 모은다', labYears(yk, true).sort().join() === '2019,2024' ? 1 : 0, 1);
  eq('투수 연도만 모은다', labYears(yk, false).join(), '2011');
  eq('없으면 빈 연도 하나', labYears(function () { return null; }, true).join(), '');
  /* 한 판 돌려 보기 */
  var cards = {};
  ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'].forEach(function (sl, i2) {
    cards[sl] = labCard(mkB('타' + i2, { subPosition: sl, power: 150 + i2 * 3 }), '기아');
  });
  ['SP1', 'SP2', 'SP3', 'SP4', 'SP5'].forEach(function (sl, i2) {
    cards[sl] = labCard({ id: 'p' + sl, name: '선' + i2, role: '투수', position: '선발', cardType: '임팩트',
      team: '기아', year: '2024', hand: '우', stars: 5, change: 150, stuff: 145 }, '기아');
  });
  cards.CP = labCard({ id: 'pCP', name: '마', role: '투수', position: '마무리', cardType: '임팩트',
    team: '기아', year: '2024', hand: '우', stars: 5, change: 150, stuff: 145 }, '기아');
  var r = labRun(cards, '기아');
  eq('세 티어가 나온다', r.tiers.length, 3);
  eq('티어 순서는 0.1 · 5 · 20', r.tiers.map(function (x) { return x.tier; }).join() === '0.1,5,20' ? 1 : 0, 1);
  eq('0.1% 가 5% 보다 높다', r.tiers[0].total > r.tiers[1].total ? 1 : 0, 1);
  eq('5% 가 20% 보다 높다', r.tiers[1].total > r.tiers[2].total ? 1 : 0, 1);
  eq('세트덱 점수는 라인업과 무관하게 205', r.sp, LAB_SET_POINT);
  /* 역시너지는 labLimits 가 세는 데서 끝나면 안 된다 — 실제 점수까지 내려가야 한다 */
  var many = Object.assign({}, cards);
  ['LF', 'CF', 'RF', 'SS', '3B', '1B'].forEach(function (sl, i2) {
    many[sl] = labCard({ id: 'G' + i2, name: '골' + i2, role: '타자', cardType: '골든글러브',
      team: 'LG', year: '2018', hand: '우', stars: 5, subPosition: sl,
      power: 150, accuracy: 140, eye: 130, patience: 120 }, '기아');
  });
  var rg = labRun(many, '기아');
  eq('타팀 골글 여섯이면 역시너지 -2', rg.limits.anti, LAB_GG_STEP);
  eq('역시너지가 모든 능력치에 걸린다', rg.tiers[0].sd.uniP, -LAB_GG_STEP);
  eq('투수 능력치에도 같이 걸린다', rg.tiers[0].sd.uniC, -LAB_GG_STEP);
  eq('역시너지가 걸리면 점수가 내려간다',
    rg.tiers[0].total < labRun(many, '기아', { uniP: 0 }).tiers[0].total + 1e-9 ? 1 : 0, 1);
  eq('타순은 아홉 자리 전부', r.tiers[0].order.slice().sort().join() === BAT_SLOTS.slice().sort().join() ? 1 : 0, 1);
  eq('빈 라인업도 터지지 않는다', labRun({}, '기아').tiers[0].total, 0);
}


console.log('\n[덱 연구소] 팀별 추천덱 — 상위 유저 기준 0.1% 판 (2026-10-24 사용자 결정)');
{
  var TEAMS10 = ['기아', '삼성', 'LG', '두산', 'KT', 'SSG', '롯데', '한화', 'NC', '키움'];
  eq('열 구단 모두 있다', TEAMS10.filter(function (t) { return LAB_PRESET[t]; }).length, 10);
  eq('덱 매니저가 아는 구단 이름만 쓴다',
    Object.keys(LAB_PRESET).every(function (t) { return KBO_TEAMS.indexOf(t) >= 0; }) ? 1 : 0, 1);
  /* 자리 이름은 연구소가 쓰는 것과 같아야 한다 */
  var badSlot = [];
  Object.keys(LAB_PRESET).forEach(function (t) {
    Object.keys(LAB_PRESET[t].slots).forEach(function (s) { if (LAB_SLOTS.indexOf(s) < 0) badSlot.push(t + '/' + s); });
  });
  eq('모르는 자리 이름이 없다', badSlot.length, 0);
  /* 한 덱에 같은 카드를 두 번 넣지 않는다 */
  var dupTeam = [];
  Object.keys(LAB_PRESET).forEach(function (t) {
    var ids = Object.keys(LAB_PRESET[t].slots).map(function (s) { return LAB_PRESET[t].slots[s]; });
    if (ids.length !== ids.filter(function (v, i2) { return ids.indexOf(v) === i2; }).length) dupTeam.push(t);
  });
  eq('겹치는 카드가 없다', dupTeam.length, 0);
  /* 카드 id 는 도감 uuid 꼴 */
  var badId = [];
  Object.keys(LAB_PRESET).forEach(function (t) {
    Object.keys(LAB_PRESET[t].slots).forEach(function (s) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(LAB_PRESET[t].slots[s])) badId.push(t + '/' + s);
    });
  });
  eq('카드 id 가 모두 도감 uuid 꼴', badId.length, 0);
  /* 셋포 — '라이브 자동배정' 후보까지 넣었을 때 200 이상이 되게 짰다 (10-26 추천덱 — 205 에 맞추기는 사용자가 따로 본다, 2026-12-22) */
  eq('라이브 후보까지 셋포 200 이상',
    Object.keys(LAB_PRESET).every(function (t) { return LAB_PRESET[t].sp >= 200; }) ? 1 : 0, 1);
  eq('열 구단 모두 스물한 자리', Object.keys(LAB_PRESET).filter(function (t) {
    return Object.keys(LAB_PRESET[t].slots).length === LAB_SLOTS.length; }).length, 10);
  /* 그날 세 티어 점수(참고 값) — 0.1% ≥ 5% ≥ 20% 이고 9,000 언저리 */
  eq('세 티어 점수가 0.1% ≥ 5% ≥ 20%', Object.keys(LAB_PRESET).every(function (t) {
    var x = LAB_PRESET[t].tiers; return x && x.length === 3 && x[0] >= x[1] && x[1] >= x[2]; }) ? 1 : 0, 1);
  eq('0.1% 점수는 8,900 ~ 9,200', Object.keys(LAB_PRESET).every(function (t) {
    var v = LAB_PRESET[t].tiers[0]; return v >= 8900 && v <= 9200; }) ? 1 : 0, 1);
  eq('순위(rank) 칸은 없다 — in100 덱이 아니다', Object.keys(LAB_PRESET).some(function (t) { return LAB_PRESET[t].rank !== undefined; }) ? 1 : 0, 0);
  /* 후보 6장 — 국대 타자 · 시너지 · 셋포용 (도감 uuid) */
  eq('열 구단 모두 후보 6장', Object.keys(LAB_PRESET).filter(function (t) {
    var b = LAB_PRESET[t].bench; return Array.isArray(b) && b.length === 6 && b.every(function (id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id); }); }).length, 10);
  eq('후보와 라인업에 같은 카드가 없다', Object.keys(LAB_PRESET).some(function (t) {
    var ids = Object.keys(LAB_PRESET[t].slots).map(function (s) { return LAB_PRESET[t].slots[s]; });
    return LAB_PRESET[t].bench.some(function (id) { return ids.indexOf(id) >= 0; }); }) ? 1 : 0, 0);
}


console.log('\n[덱 연구소] 내 덱 불러오기 — 내 선수의 도감 id(dbId)로 연구소 자리값을 만든다 (2026-10-26)');
{
  setCustomPlayers([{ id: 'lab1', name: '가', cardType: '시그니처', role: '타자', subPosition: 'C' },
    { id: 'lab2', name: '나', cardType: '골든글러브', role: '타자', subPosition: '1B' },
    { id: 'lab3', name: '다', cardType: '임팩트', role: '투수', position: '선발' }]);
  const players = [{ id: 'p1', dbId: 'lab1' }, { id: 'p2', dbId: 'lab2' }, { id: 'p3', dbId: '도감에없는id' }, { id: 'p4', dbId: 'lab3' }, { id: 'p5' }, { id: 'p6', dbId: 'lab1' }];
  const r = labDeckSlots(players, { C: 'p1', '1B': 'p2', '2B': 'p3', SP1: 'p4', BN1: 'p5', BN2: 'p6', SS: '없는선수' });
  eq('후보(BN)는 bench 로 따로 — 도감 id 없는 선수 · 라인업과 같은 카드는 빠진다', JSON.stringify(r.bench) === '[]' ? 1 : 0, 1);
  eq('후보에 다른 카드면 들어간다', JSON.stringify(labDeckSlots(players, { C: 'p1', BN3: 'p2' }).bench) === JSON.stringify(['lab2']) ? 1 : 0, 1);
  eq('라인업 자리만 센다 — 후보(BN) 칸 · 없는 선수는 안 센다', r.any, 4);
  eq('도감 카드 id 로 올린다', r.slots.C === 'lab1' && r.slots['1B'] === 'lab2' && r.slots.SP1 === 'lab3' ? 1 : 0, 1);
  eq('도감에 없는 카드는 빠지고 센다', r.miss === 1 && r.slots['2B'] === undefined ? 1 : 0, 1);
  eq('빈 덱이면 0', labDeckSlots([], {}).any, 0);
  eq('잘못된 값에도 안 멈춘다', labDeckSlots(null, null).any, 0);
  setCustomPlayers([]);
}


console.log('\n[데이터센터] 스킬 상위 0.1% 표시 — 분포 꼬리(상위 0.4~0.01% 정확한 점수)로 읽는다 (2026-10-26)');
{
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../src/deck-manager.jsx', import.meta.url), 'utf8');
  const ia = src.indexOf('var PREBUILT_SKILL_DIST = ');
  const SKD = JSON.parse(src.slice(src.indexOf('{', ia), src.indexOf('};', ia) + 1));
  const keys = Object.keys(SKD);
  eq('꼬리 표 105가지 (분포 표와 같은 키 — 2025 올스타 12가지 · 지명(전업 DH) 21가지 포함)', keys.filter((k) => Array.isArray(PREBUILT_SKILL_TAIL[k]) && PREBUILT_SKILL_TAIL[k].length === SKILL_TAIL_TOPS.length).length, 105);
  eq('꼬리는 상위 0.5% 칸보다 높고 갈수록 커진다', keys.every((k) => { const a = SKD[k]; let p0 = a[a.length - 2]; return PREBUILT_SKILL_TAIL[k].every((x) => { const ok = x >= p0; p0 = x; return ok; }); }) ? 1 : 0, 1);
  const k = '타자|골든글러브|우|-', a = SKD[k], t = PREBUILT_SKILL_TAIL[k];
  eq('상위 0.1% 점수는 0.1%', pctFromDist(a, t[4], t), 0.1);
  eq('상위 0.2% 점수는 0.2%', pctFromDist(a, t[2], t), 0.2);
  eq('상위 0.3% 점수는 0.3%', pctFromDist(a, t[1], t), 0.3);
  eq('상위 0.5% 칸은 0.5%', pctFromDist(a, a[a.length - 2], t), 0.5);
  eq('그 아래는 꼬리와 상관없다', pctFromDist(a, a[150], t), pctFromDist(a, a[150]));
  eq('꼬리 없이 부르면 예전 그대로 — 0.1% 점수가 0.3% 대로', pctFromDist(a, t[4]) >= 0.3 ? 1 : 0, 1);
  eq('표본 최댓값보다 높아도 0.1%', pctFromDist(a, 999, t), 0.1);
  /* 고점판독기 조합(정확한 상위 0.07~0.15%)은 이제 0.1~0.2% 로 보인다 — 예전에는 0.3~0.4% */
  const LV = { '골든글러브': [6, 6, 6], '라이브': [7, 7, 7], '올스타': [8, 7, 7], '올스타25': [7, 6, 6], '시그니처': [6, 5, 5], '국가대표': [6, 5, 5], '임팩트': [6, 5, 5] };
  const bad = [];
  for (const [key, names] of Object.entries(PEAK_SKILLS)) {
    const [cat, ct] = key.split('|'); const fixed = ct === '임팩트' || ct === '올스타' || ct === '올스타25';
    const sc = Math.round(names.reduce((s2, n, i) => s2 + ((fixed && i === 0) ? 0 : getSkillScore(n, LV[ct][i], cat, true)), 0) * 100) / 100;
    const pc = pctFromDist(SKD[key], sc, PREBUILT_SKILL_TAIL[key]);
    if (!(pc <= 0.2)) bad.push(key + ' ' + pc);
  }
  eq('고점 조합 84가지 모두 상위 0.2% 안으로 보인다 (' + (bad.slice(0, 3).join(' / ') || '문제 없음') + ')', bad.length, 0);
}


console.log('\n[덱 연구소 야구장 화면] 많이 씀 · 다음 빈자리 · 넣기 전 알림 · 실제 덱 조건 (2026-10-26 구성안 2차)');
{
  const TEAMS10 = ['기아', '삼성', 'LG', '두산', 'KT', 'SSG', '롯데', '한화', 'NC', '키움'];
  const GROUPS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH', 'SP', 'RP', 'CP'];
  eq('많이 씀 자료 — 열 구단 · 상위 덱 20개', TEAMS10.filter((t) => LAB_USAGE[t] && LAB_USAGE[t].n === 20).length, 10);
  eq('묶음은 자리 9 + 선발 · 불펜 · 마무리', TEAMS10.every((t) => Object.keys(LAB_USAGE[t].use).every((g) => GROUPS.includes(g))) ? 1 : 0, 1);
  eq('덱 수는 상위 덱 수를 넘지 않는다', TEAMS10.every((t) => Object.values(LAB_USAGE[t].use).every((m) => Object.values(m).every((n) => n >= 1 && n <= LAB_USAGE[t].n))) ? 1 : 0, 1);
  eq('계정 정보는 없다 — 카드 id 와 숫자만', /user|email|nick/i.test(JSON.stringify(LAB_USAGE)) ? 1 : 0, 0);
  eq('기준일이 적혀 있다', typeof LAB_USAGE_AT === 'string' && LAB_USAGE_AT.length > 0 ? 1 : 0, 1);
  eq('묶음 — 선발 · 불펜은 한 묶음', [labUseGroup('SP3'), labUseGroup('RP6'), labUseGroup('CP'), labUseGroup('DH')].join() === 'SP,RP,CP,DH' ? 1 : 0, 1);
  const ul = labUsageList('기아', 'SP2');
  eq('많이 쓴 순 · 비율은 덱 수 / 20', ul.length > 0 && ul.every((u, i) => (i === 0 || ul[i - 1].n >= u.n) && Math.abs(u.share - u.n / 20) < 1e-9) ? 1 : 0, 1);
  eq('없는 구단은 빈 목록', labUsageList('없는팀', 'C').length, 0);
  eq('다음 빈자리 — 포수 다음은 1루', labNextEmpty({}, 'C') === '1B' ? 1 : 0, 1);
  eq('지명 다음은 1선발', labNextEmpty({}, 'DH') === 'SP1' ? 1 : 0, 1);
  eq('찬 자리는 건너뛴다', labNextEmpty({ SP1: 'a', SP2: 'b' }, 'DH') === 'SP3' ? 1 : 0, 1);
  eq('끝에서 앞으로 돈다', labNextEmpty({ CP: 'z' }, 'CP') === 'C' ? 1 : 0, 1);
  const full = {}; ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH', 'SP1', 'SP2', 'SP3', 'SP4', 'SP5', 'RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6', 'CP'].forEach((k) => { full[k] = 'x'; });
  eq('다 찼으면 없음', labNextEmpty(full, 'C') === null ? 1 : 0, 1);
  eq('후보는 6칸', LAB_BENCH_N, 6);
  /* 넣기 전 알림 — 기아 덱 기준, 타팀 시그(FA) 두 장이 이미 있으면 세 번째는 못 넣는다 */
  setCustomPlayers([
    { id: 'w1', name: '타팀가', cardType: '시그니처', role: '타자', subPosition: '1B', team: 'LG', year: '2018' },
    { id: 'w2', name: '타팀나', cardType: '시그니처', role: '타자', subPosition: '2B', team: 'LG', year: '2018' },
    { id: 'w3', name: '타팀다', cardType: '시그니처', role: '타자', subPosition: '3B', team: 'LG', year: '2018' },
    { id: 'w4', name: '타팀가', cardType: '국가대표', role: '타자', subPosition: 'DH', team: '기아', year: '2017' },
    { id: 'w5', name: '타팀라', cardType: '라이브', role: '타자', subPosition: 'SS', team: 'LG', year: '2026', liveType: 'V2' }]);
  const two = { '1B': 'w1', '2B': 'w2' };
  const w3 = labPickWarn('기아', two, '3B', findCard('w3'));
  eq('FA · WC 3장째는 못 넣는다', w3 && w3.block ? 1 : 0, 1);
  const mv = labPickWarn('기아', two, '3B', findCard('w1'));
  eq('다른 자리에 있던 카드는 옮기기로 알린다', mv && mv.move === '1B' && !mv.block ? 1 : 0, 1);
  const sm = labPickWarn('기아', { '1B': 'w1' }, 'DH', findCard('w4'));
  eq('같은 선수 다른 카드는 알린다 (막지는 않는다)', sm && sm.same === '1B' && !sm.block ? 1 : 0, 1);
  const bad = labPickWarn('기아', {}, 'SS', findCard('w5'));
  eq('타팀 라이브는 이 구단 덱에 못 쓴다', bad && bad.block ? 1 : 0, 1);
  eq('문제없으면 알림 없음', labPickWarn('기아', {}, '1B', findCard('w1')) === null ? 1 : 0, 1);
  /* 실제 덱 조건 — 라인업 + 후보 */
  const rc = labRealCounts('기아', { '1B': 'w1', DH: 'w4' }, ['w5']);
  eq('시그 · 라이브류(국대 + 라이브)를 센다 — 라인업의 국대 타자는 국대에이스에 안 센다(후보만)', [rc.sig, rc.lt, rc.natBat, rc.natPit, rc.n].join() === '1,2,0,0,3' ? 1 : 0, 1);
  eq('후보의 국대 타자는 국대에이스(타)로 센다', labRealCounts('기아', { '1B': 'w1' }, ['w4']).natBat, 1);
  eq('셋포는 카드마다 연구소 기준으로 더한다', rc.sp, labSetOf('기아', findCard('w1')) + labSetOf('기아', findCard('w4')) + labSetOf('기아', findCard('w5')));
  eq('빈 덱은 0', labRealCounts('기아', {}, []).n, 0);
  setCustomPlayers([]);
}


console.log('\n[연구소 고르기] 연도 반영 표준 점수 — 타자 180 · 185, 투수 55 · 75 · 190 (2026-10-26 사용자)');
{
  const sdY = labStdSdYear('2018', '2022');
  eq('타자 연도는 180 · 185 우에', sdY.s180 === 'R:2018' && sdY.s185 === 'R:2018' ? 1 : 0, 1);
  eq('투수 연도는 55 · 75 · 190 우에', sdY.s55 === 'R:2022' && sdY.s75 === 'R:2022' && sdY.s190 === 'R:2022' ? 1 : 0, 1);
  eq('다른 구간은 표준 그대로', Object.keys(LAB_STD_SD).every((k) => ['s55', 's75', 's180', 's185', 's190', 's205'].includes(k) || sdY[k] === LAB_STD_SD[k]) ? 1 : 0, 1);
  eq('205 — 타자 해를 품은 3개년 · 둘이 2년 안이면 둘 다 · 모두 최신 7년이면 좌', [['2018', '2022'], ['2018', '2019'], ['2022', '2025'], ['', '2012'], ['1983', ''], ['2019', '2021']].map((v) => labStdSdYear(v[0], v[1]).s205).join() === 'R:2016,R:2017,L,R:2010,R:1982,R:2019' ? 1 : 0, 1);
  const sd0 = labStdSdYear('', '');
  eq('연도가 비면 표준과 같다', Object.keys(LAB_STD_SD).every((k) => sd0[k] === LAB_STD_SD[k]) ? 1 : 0, 1);
  const bat = (o) => Object.assign({ id: 'yb', name: '연도타자', role: '타자', position: '타자', subPosition: 'LF', hand: '우', stars: 5,
    cardType: '시그니처', team: '기아', year: '2018', power: 100, accuracy: 95, eye: 80, patience: 60 }, o);
  const pit = (o) => Object.assign({ id: 'yp', name: '연도투수', role: '투수', position: '선발', hand: '우', stars: 5,
    cardType: '시그니처', team: '기아', year: '2022', change: 100, stuff: 100 }, o);
  const ctx = labStdCtx('기아'), ctxY = labStdCtxYear('기아', '2018', '2022');
  const g = (c, sl) => labStdYearGet(ctx, ctxY, c, sl, '2018', '2022');
  const b18 = bat(), b15 = bat({ id: 'yb2', year: '2015' }), p22 = pit(), p19 = pit({ id: 'yp2', year: '2019' });
  eq('해가 맞는 타자는 오른다', g(b18, 'LF') > labStdGet(ctx, b18, 'LF') ? 1 : 0, 1);
  eq('해가 다른 타자는 표준 그대로', g(b15, 'LF') === labStdGet(ctx, b15, 'LF') ? 1 : 0, 1);
  eq('해가 맞는 투수도 오른다', g(p22, 'SP1') > labStdGet(ctx, p22, 'SP1') ? 1 : 0, 1);
  eq('해가 다른 투수는 그대로', g(p19, 'SP1') === labStdGet(ctx, p19, 'SP1') ? 1 : 0, 1);
  const imp = bat({ id: 'yi', cardType: '임팩트', stars: 4, year: '2018', impactType: '빅게임헌터' });
  eq('임팩트는 이미 연도를 받으므로 그대로', g(imp, 'LF') === labStdGet(ctx, imp, 'LF') ? 1 : 0, 1);
  eq('연도 판이 없으면 표준', labStdYearGet(ctx, null, b18, 'LF', '2018', '2022') === labStdGet(ctx, b18, 'LF') ? 1 : 0, 1);
  const pk = labStdPl(b18, '기아');
  eq('해가 맞는 타자는 180 · 185 우 · 205(3개년)에서 파워 +3', calcSDBonus(pk, 'LF', labSdState('기아', sdY), LAB_SET_POINT, -1).p - calcSDBonus(pk, 'LF', labSdState('기아', LAB_STD_SD), LAB_SET_POINT, -1).p, 3);
  const pkP = labStdPl(p22, '기아');
  eq('해가 맞는 투수는 75 우 구위 +3 · 190 우 +1', calcSDBonus(pkP, 'SP1', labSdState('기아', sdY), LAB_SET_POINT, -1).s - calcSDBonus(pkP, 'SP1', labSdState('기아', LAB_STD_SD), LAB_SET_POINT, -1).s, 4);
  eq('변화구는 55 우 +2 · 190 우 +1', calcSDBonus(pkP, 'SP1', labSdState('기아', sdY), LAB_SET_POINT, -1).c - calcSDBonus(pkP, 'SP1', labSdState('기아', LAB_STD_SD), LAB_SET_POINT, -1).c, 3);
  /* 자동 연도 — ⚡ 점수 판이 있으면 그 해, 없으면 라인업에 가장 많은 해 */
  const r1 = labAutoYears({}, { tiers: [{ sd: { s185: 'R:2018', s180: 'R:2018', s190: 'R:2022', s55: 'R:2022', s75: 'L:2018' } }] });
  eq('점수 판의 해 — 타자 185 · 투수 190', r1.bat === '2018' && r1.pit === '2022' ? 1 : 0, 1);
  const r2 = labAutoYears({}, { tiers: [{ sd: { s185: 'L', s180: 'L', s75: 'L:2010', s190: 'R:2021', s55: 'R:2021' } }] });
  eq('180 · 185 가 연도 쪽이 아니면 75 좌의 해', r2.bat === '2010' && r2.pit === '2021' ? 1 : 0, 1);
  const cards = { C: { role: '타자', year: '2018', cardType: '시그니처' }, '1B': { role: '타자', year: '2018', cardType: '골든글러브' },
    '2B': { role: '타자', year: '2015', cardType: '시그니처' }, SS: { role: '타자', year: '2015', cardType: '임팩트' }, LF: { role: '타자', year: '2015', cardType: '임팩트' },
    SP1: { role: '투수', year: '2022', cardType: '시그니처' }, SP2: { role: '투수', year: '2021', cardType: '골든글러브' }, SP3: { role: '투수', year: '2021', cardType: '국가대표' } };
  const r3 = labAutoYears(cards, null);
  eq('점수 전엔 라인업에 가장 많은 해 (임팩트는 안 센다)', r3.bat === '2018' && r3.pit === '2021' ? 1 : 0, 1);
  eq('같으면 최근 해', labAutoYears({ C: { role: '타자', year: '2016', cardType: '시그니처' }, '1B': { role: '타자', year: '2018', cardType: '시그니처' } }, null).bat === '2018' ? 1 : 0, 1);
  const r4 = labAutoYears({}, null);
  eq('빈 라인업은 연도 없음', r4.bat === '' && r4.pit === '' ? 1 : 0, 1);
}

console.log('\n[연구소 고르기] 점수순의 타팀 FA · WC 카드 — 자리마다 1장, 선발 2장 (2026-10-26 사용자)');
{
  const C = (id, team, cardType) => ({ sp: { id, team, cardType, role: '타자' } });
  const rows = [C('a', 'LG', '시그니처'), C('b', '기아', '시그니처'), C('c', '한화', '임팩트'), C('d', '삼성', '골든글러브'), C('e', 'KT', '국가대표'), C('f', '기아', '임팩트')];
  const ids = (arr) => arr.map((e) => e.sp.id).join('');
  eq('타팀 시그 · 임팩 · 국대는 가장 높은 1장만 — 자팀 · 골글은 그대로', ids(labFaLimit(rows, '기아', 'RF')) === 'abdf' ? 1 : 0, 1);
  eq('선발 자리는 2장', ids(labFaLimit(rows, '기아', 'SP2')) === 'abcdf' ? 1 : 0, 1);
  eq('지금 그 자리 카드는 늘 남긴다', ids(labFaLimit(rows, '기아', 'CF', 'e')) === 'abdef' ? 1 : 0, 1);
  eq('덱 구단이 바뀌면 자팀이 바뀐다', ids(labFaLimit(rows, 'LG', 'RF')) === 'abd' ? 1 : 0, 1);
}

console.log('\n[연구소 ⚡ 점수] 실제 셋포로 — 200 이 안 되면 그 위 구간 없이 (2026-10-26 사용자)');
{
  const bat = (o) => Object.assign({ name: '셋포타자', role: '타자', position: '타자', hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2016', power: 100, accuracy: 95, eye: 80, patience: 60 }, o);
  const pit = (o) => Object.assign({ name: '셋포투수', role: '투수', position: '선발', hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2016', change: 100, stuff: 100 }, o);
  const cs = { C: labCard(bat({ id: 's1', subPosition: 'C' }), '기아'), '1B': labCard(bat({ id: 's2', subPosition: '1B' }), '기아'), SP1: labCard(pit({ id: 's3' }), '기아') };
  const r200 = labRun(cs, '기아', null, { setPoint: 200 }), r199 = labRun(cs, '기아', null, { setPoint: 199 }), r250 = labRun(cs, '기아', null, { setPoint: 250 });
  eq('안 주면 205', labRun(cs, '기아').sp, 205);
  eq('199 면 199 로 센다', r199.sp, 199);
  eq('205 를 넘으면 205 에서 멈춘다 (⚡ 실제 덱 — 205 구간, 2026-12-16)', r250.sp, 205);
  eq('200 구간이 빠지면 점수가 내려간다', r199.tiers[0].total < r200.tiers[0].total ? 1 : 0, 1);
  const r204 = labRun(cs, '기아', null, { setPoint: 204 }), r205 = labRun(cs, '기아', null, { setPoint: 205 });
  eq('200 ~ 204 는 200 과 같은 점수 (그 사이 구간 없음)', r204.tiers[0].total === r200.tiers[0].total ? 1 : 0, 1);
  eq('205 를 넘는 셋포는 205 와 같은 점수', r250.tiers[0].total === r205.tiers[0].total ? 1 : 0, 1);
  eq('205 구간이 붙으면 점수가 오른다', r205.tiers[0].total > r204.tiers[0].total ? 1 : 0, 1);
}


console.log('\n[연구소 ⚡ 점수] 실제 덱 조건 — 시너지 장수 · 국대에이스(후보 국대 타자 · 중계 국대 투수) (2026-10-26 사용자)');
{
  const bat = (o) => Object.assign({ name: '조건타자', role: '타자', position: '타자', hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2016', power: 100, accuracy: 95, eye: 80, patience: 60 }, o);
  const pit = (o) => Object.assign({ name: '조건투수', role: '투수', position: '중계', hand: '우', stars: 5, cardType: '국가대표', team: '기아', year: '2017', change: 100, stuff: 100 }, o);
  const cs = { C: labCard(bat({ id: 'k1', subPosition: 'C' }), '기아'), '1B': labCard(bat({ id: 'k2', subPosition: '1B', cardType: '임팩트', stars: 4, year: '', impactType: '빅게임헌터' }), '기아'),
    LF: labCard(bat({ id: 'k3', subPosition: 'LF', cardType: '라이브', stars: 5, year: '2026', liveType: 'V2' }), '기아'), RP1: labCard(pit({ id: 'k4' }), '기아') };
  const all = { imp: 5, sig: 5, lt: 7, natBat: 1, natPit: 1 };
  const T = (real) => labRun(cs, '기아', null, real ? { real } : undefined).tiers[0].total;
  const full = T(all);
  eq('조건이 다 맞으면 예전(모두 받는다)과 같다', full === T(null) ? 1 : 0, 1);
  eq('임팩 4장이면 임팩 시너지가 빠져 내려간다', T(Object.assign({}, all, { imp: 4 })) < full ? 1 : 0, 1);
  eq('라이브류 6장이면 라이브 시너지가 빠져 내려간다', T(Object.assign({}, all, { lt: 6 })) < full ? 1 : 0, 1);
  eq('후보에 국대 타자가 없으면 국대에이스(타)가 빠져 내려간다', T(Object.assign({}, all, { natBat: 0 })) < full ? 1 : 0, 1);
  eq('중계에 국대 투수가 없으면 국대에이스(투)가 빠져 내려간다', T(Object.assign({}, all, { natPit: 0 })) < full ? 1 : 0, 1);
  const r = labRun(cs, '기아', null, { real: Object.assign({}, all, { sig: 3, natPit: 0 }) });
  eq('결과에 실제 조건이 남는다', r.cond && r.cond.synSig === false && r.cond.natPit === '없음' && r.cond.natBat === '6렙' && r.cond.synImpact === true ? 1 : 0, 1);
  eq('포수리드는 늘 6렙', labSdState('기아').catchLead === '6렙' ? 1 : 0, 1);
  /* 중계의 국대 투수만 국대에이스(투) — 마무리 국대는 안 센다 */
  setCustomPlayers([{ id: 'n1', name: '국대투가', cardType: '국가대표', role: '투수', position: '중계', team: '기아', year: '2017' },
    { id: 'n2', name: '국대투나', cardType: '국가대표', role: '투수', position: '마무리', team: '기아', year: '2017' }]);
  eq('중계(RP) 국대 투수는 센다', labRealCounts('기아', { RP3: 'n1' }, []).natPit, 1);
  eq('마무리(CP) 국대 투수는 안 센다', labRealCounts('기아', { CP: 'n2' }, []).natPit, 0);
  setCustomPlayers([]);
}

console.log('\n[연구소 고르기] 점수순의 골든글러브 — 자리마다 3장, 선발 5장 (2026-10-26 사용자)');
{
  const G = (id, ct) => ({ sp: { id, cardType: ct || '골든글러브', team: '기아', role: '타자' } });
  const rows = [G('g1'), G('s1', '시그니처'), G('g2'), G('g3'), G('g4'), G('i1', '임팩트'), G('g5'), G('g6')];
  const ids = (arr) => arr.map((e) => e.sp.id).join(',');
  eq('골글은 3장까지 — 나머지 카드는 그대로', ids(labGgLimit(rows, 'LF')) === 'g1,s1,g2,g3,i1' ? 1 : 0, 1);
  eq('선발은 5장까지', ids(labGgLimit(rows, 'SP4')) === 'g1,s1,g2,g3,g4,i1,g5' ? 1 : 0, 1);
  eq('지금 그 자리 골글은 늘 남긴다', ids(labGgLimit(rows, 'CF', 'g6')) === 'g1,s1,g2,g3,i1,g6' ? 1 : 0, 1);
  eq('지금 카드가 위 3장 안이면 3장 안에 센다', ids(labGgLimit(rows, 'LF', 'g2')) === 'g1,s1,g2,g3,i1' ? 1 : 0, 1);
}


console.log('\n[2025 올스타] 셋포 4 · 2 · 0 · 스킬 7/6/6 · POTM 없음 · 훈련 · 각성은 2026 과 같다 (2026-10-26 사용자)');
{
  const as = (year, team, o) => Object.assign({ id: 'as' + year + team, name: '올스타' + year, role: '타자', cardType: '올스타', team, year: String(year), subPosition: 'LF', hand: '우', stars: 5, power: 100, accuracy: 95, eye: 80, patience: 60 }, o || {});
  eq('2025 올스타 판별', isOldOlstar(as(2025, '기아')) && !isOldOlstar(as(2026, '기아')) && !isOldOlstar({ cardType: '시그니처', year: '2025' }) ? 1 : 0, 1);
  eq('스킬 표 종류 — 2025 만 올스타25', [cardLvType(as(2025, '기아')), cardLvType(as(2026, '기아'))].join() === '올스타25,올스타' ? 1 : 0, 1);
  setCustomPlayers([as(2025, '기아', { id: 'old1' })]);
  eq('연도가 없는 저장 선수는 도감(dbId)으로 본다', isOldOlstar({ cardType: '올스타', dbId: 'old1' }) ? 1 : 0, 1);
  setCustomPlayers([]);
  /* 셋포 — 기아(나눔) 덱: 자팀 기아 · 같은 군 LG(나눔) · 다른 군 삼성(드림) */
  eq('2025 올스타 셋포 자팀 4 · 같은 군 2 · 다른 군 0', [cardSetScore(as(2025, '기아'), '기아'), cardSetScore(as(2025, 'LG'), '기아'), cardSetScore(as(2025, '삼성'), '기아')].join() === '4,2,0' ? 1 : 0, 1);
  eq('2026 올스타는 그대로 8 · 4 · 2', [cardSetScore(as(2026, '기아'), '기아'), cardSetScore(as(2026, 'LG'), '기아'), cardSetScore(as(2026, '삼성'), '기아')].join() === '8,4,2' ? 1 : 0, 1);
  eq('2025 셋포 표', [OLSTAR_SET_POINTS_OLD.own, OLSTAR_SET_POINTS_OLD.league, OLSTAR_SET_POINTS_OLD.other].join() === '4,2,0' ? 1 : 0, 1);
  /* 스킬 기본 레벨 */
  const lv3 = (pl) => [1, 2, 3].map((k) => effSkillLv('정밀타격', 0, false, cardLvType(pl), k, '타자', [])).join();
  eq('2025 올스타 자동 레벨 7 · 6 · 6', lv3(as(2025, '기아')) === '7,6,6' ? 1 : 0, 1);
  eq('2026 올스타 자동 레벨 8 · 7 · 7', lv3(as(2026, '기아')) === '8,7,7' ? 1 : 0, 1);
  /* POTM — 2025 올스타는 명단에 있어도 아무것도 안 받는다(스페셜도 없음) */
  const sdP = { teamName: '기아', potmOn: ['올스타2025|기아', '올스타2026|기아'] };
  eq('2025 올스타는 POTM 없음', potmEffect(as(2025, '기아'), sdP).on ? 1 : 0, 0);
  eq('2026 올스타는 올스타 POTM', potmEffect(as(2026, '기아'), sdP).kind === 'olstar' ? 1 : 0, 1);
  /* 훈련 · 각성 — 카드 종류로 정해 2025 도 같다 */
  eq('훈련 최대 90 (2025 · 2026 같음)', TRAIN_POINTS['올스타'], 90);
  eq('올스타는 각성 잠재력이 있다 (2025 도)', NO_AWAKEN_CARDS['올스타'] ? 1 : 0, 0);
  /* 분포 · 꼬리 · 고점 표 — 올스타25 12가지 */
  const ks = []; ['타자', '선발', '중계', '마무리'].forEach((cat) => { (cat === '타자' ? ['우', '좌', '양'] : ['우', '좌']).forEach((h) => { (cat === '타자' ? [false, true] : [false]).forEach((c) => ks.push(skillDistKey(cat, '올스타25', h, c))); }); });
  eq('올스타25 분포 12가지(201칸)', ks.filter((k) => Array.isArray(PREBUILT_SKILL_DIST[k]) && PREBUILT_SKILL_DIST[k].length === 201).length, 12);
  eq('올스타25 꼬리 12가지', ks.filter((k) => Array.isArray(PREBUILT_SKILL_TAIL[k]) && PREBUILT_SKILL_TAIL[k].length === SKILL_TAIL_TOPS.length).length, 12);
  eq('올스타25 고점 12가지 — 1옵션은 손잡이 대표', ks.filter((k) => Array.isArray(PEAK_SKILLS[k]) && PEAK_SKILLS[k].length === 3).length, 12);
  eq('2025 분포는 2026 보다 낮다 (레벨이 1씩 낮다)', PREBUILT_SKILL_DIST['타자|올스타25|우|-'][190] < PREBUILT_SKILL_DIST['타자|올스타|우|-'][190] ? 1 : 0, 1);
  /* 고점 사본 — 2025 는 7/6/6 레벨로 */
  const pk = peakPl(as(2025, '기아'), '-');
  eq('2025 올스타 고점 레벨 7 · 6 · 6', [pk.s1Lv, pk.s2Lv, pk.s3Lv].join() === '7,6,6' ? 1 : 0, 1);
  const pk6 = peakPl(as(2026, '기아'), '-');
  eq('2026 올스타 고점 레벨 8 · 7 · 7', [pk6.s1Lv, pk6.s2Lv, pk6.s3Lv].join() === '8,7,7' ? 1 : 0, 1);
}


console.log('\n[스쿼드 공유] 그림에 쓰는 이름 — 도감 구분용 접미사는 뗀다');
{
  eq('로하스B -> 로하스', sqName('로하스B') === '로하스' ? 1 : 0, 1);
  eq('반즈S -> 반즈', sqName('반즈S') === '반즈' ? 1 : 0, 1);
  eq('김진욱C -> 김진욱', sqName('김진욱C') === '김진욱' ? 1 : 0, 1);
  eq('접미사 없는 이름은 그대로', sqName('박병호') === '박병호' ? 1 : 0, 1);
  eq('한 글자 이름은 건드리지 않는다', sqName('가B') === '가B' ? 1 : 0, 1);
  eq('소문자는 접미사가 아니다', sqName('로하스b') === '로하스b' ? 1 : 0, 1);
  eq('영문 이름은 그대로', sqName('ABC') === 'ABC' ? 1 : 0, 1);
  eq('빈 값도 터지지 않는다', sqName(null) === '' ? 1 : 0, 1);
}


console.log('\n[슬로우 스타트] 새 스킬 — 타자 · 선발 · 불펜 (2026-09-30 사용자 제공)');
{
  const BAT = [10.9, 11.6, 14.85, 16.25, 19.5, 20.9];
  const SP = [9.9, 11.61, 13.32, 15.03, 16.74, 18.45];
  const RP = [9.33, 10.92, 12.52, 14.12, 15.71, 17.31];
  eq('타자 표', JSON.stringify(DEFAULT_SKILLS['타자']['슬로우 스타트']) === JSON.stringify(BAT) ? 1 : 0, 1);
  eq('선발 표', JSON.stringify(DEFAULT_SKILLS['선발']['슬로우스타트(선발)']) === JSON.stringify(SP) ? 1 : 0, 1);
  eq('중계 표', JSON.stringify(DEFAULT_SKILLS['중계']['슬로우스타트(불펜)']) === JSON.stringify(RP) ? 1 : 0, 1);
  eq('마무리도 같은 불펜 값', JSON.stringify(DEFAULT_SKILLS['마무리']['슬로우스타트(불펜)']) === JSON.stringify(RP) ? 1 : 0, 1);
  /* 5~10 레벨이 표 그대로 나오는지 */
  for (let lv = 5; lv <= 10; lv++) {
    eq('타자 ' + lv + '렙', getSkillScore('슬로우 스타트', lv, '타자'), BAT[lv - 5]);
    eq('선발 ' + lv + '렙', getSkillScore('슬로우스타트(선발)', lv, '선발'), SP[lv - 5]);
    eq('중계 ' + lv + '렙', getSkillScore('슬로우스타트(불펜)', lv, '중계'), RP[lv - 5]);
    eq('마무리 ' + lv + '렙', getSkillScore('슬로우스타트(불펜)', lv, '마무리'), RP[lv - 5]);
  }
  eq('4렙 아래는 0', getSkillScore('슬로우 스타트', 4, '타자'), 0);
  /* 이름의 띄어쓰기는 상관없다 (canonSkillName 이 공백을 떼고 찾는다) */
  eq('띄어쓰기 없이 적어도 찾는다', getSkillScore('슬로우스타트', 6, '타자'), 11.6);
  eq('타자 쪽에 (선발)·(불펜) 은 없다',
    DEFAULT_SKILLS['타자']['슬로우스타트(선발)'] === undefined
    && DEFAULT_SKILLS['타자']['슬로우스타트(불펜)'] === undefined ? 1 : 0, 1);
  /* 자리 판정 — (선발) 은 선발에만, (불펜) 은 중계·마무리에만 */
  eq('(선발) 은 선발에만', skillAllowedAt('슬로우스타트(선발)', '선발')
    && !skillAllowedAt('슬로우스타트(선발)', '중계')
    && !skillAllowedAt('슬로우스타트(선발)', '마무리') ? 1 : 0, 1);
  eq('(불펜) 은 중계·마무리에만', skillAllowedAt('슬로우스타트(불펜)', '중계')
    && skillAllowedAt('슬로우스타트(불펜)', '마무리')
    && !skillAllowedAt('슬로우스타트(불펜)', '선발') ? 1 : 0, 1);
  /* 메이저 — 비메이저 최고점이 타자 12.02 · 투수 13.50 인데 이 스킬은 17~21 점대다 */
  eq('네 갈래 모두 메이저',
    DEFAULT_SKILLS._major['타자']['슬로우 스타트']
    && DEFAULT_SKILLS._major['선발']['슬로우스타트(선발)']
    && DEFAULT_SKILLS._major['중계']['슬로우스타트(불펜)']
    && DEFAULT_SKILLS._major['마무리']['슬로우스타트(불펜)'] ? 1 : 0, 1);
  /* 표를 늘렸으면 판도 올려야 한다 — 안 올리면 관리자가 고친 값이 불러올 때마다 덮인다 */
  eq('스킬표 판은 14', DEFAULT_SKILLS._sv, 14);
}

console.log('\n[타순 보정] 컨택트히터 1·2번 / 핵타선 3·4·5번 — 스킬 변형과 발사각 (2026-09-28 사용자 지정)');
{
  const bat = (o) => Object.assign({ role: '타자', cardType: '골든글러브', name: 'ㅇ',
    power: 150, accuracy: 140, eye: 130, patience: 120, launchAngle: 20 }, o);

  /* ── 컨택트히터: 1·2번에서 타순O + 발사각 -3 ── */
  const c5 = bat({ skill1: '컨택트히터(타순O)' });
  const a0 = orderAdjust(c5, 0);
  eq('컨택 1번 — 타순O 그대로, 발사각 20 → 17', a0 && a0.pl.skill1 === '컨택트히터(타순O)' && a0.la === 17 ? 1 : 0, 1);
  eq('컨택 2번도 같다', orderAdjust(c5, 1).la, 17);
  const a4 = orderAdjust(c5, 4);
  eq('컨택 5번 — 타순X 로 바뀐다', a4.pl.skill1 === '컨택트히터(타순X)' ? 1 : 0, 1);
  eq('컨택 5번 — 발사각은 원래대로 20', a4.la, 20);
  const cX = bat({ skill1: '컨택트히터(타순X)' });
  eq('컨택 5번에 타순X 면 바꿀 게 없다', orderAdjust(cX, 4) === null ? 1 : 0, 1);
  const cX0 = orderAdjust(cX, 0);
  eq('컨택 1번에 타순X 면 타순O 로 올라간다', cX0.pl.skill1 === '컨택트히터(타순O)' ? 1 : 0, 1);
  eq('그때 발사각도 같이 내려간다', cX0.la, 17);

  /* ── 옛 이름(타순배치)은 같은 스킬 — 바뀐 것으로 띄우지 않는다 (2026-10-19 사용자 지적 · 2026-10-23 표 이름을 타순O 로 통일) ── */
  eq('옛 이름 컨택트히터(타순배치) 의 표 이름은 타순O', skillTableName('컨택트히터(타순배치)', '타자') === '컨택트히터(타순O)' ? 1 : 0, 1);
  eq('표에 있는 이름은 그대로', skillTableName('핵타선(타순O)', '타자') === '핵타선(타순O)' ? 1 : 0, 1);
  eq('옛 이름도 점수는 같다', getSkillScore('컨택트히터(타순배치)', 6, '타자'), getSkillScore('컨택트히터(타순O)', 6, '타자'));
  const cO = bat({ skill1: '컨택트히터(타순배치)' });
  const o0 = orderAdjust(cO, 0);
  eq('컨택 1번에 옛 이름 — 화면에 이름 바뀜을 띄우지 않는다', o0 && o0.swaps.length === 0 ? 1 : 0, 1);
  eq('계산용 이름은 표 이름(타순O)으로 맞춘다', o0.pl.skill1 === '컨택트히터(타순O)' ? 1 : 0, 1);
  eq('발사각은 그대로 20 → 17', o0.la, 17);
  const o4 = orderAdjust(cO, 4);
  eq('컨택 5번에 옛 이름 — 타순X 로 바뀌는 것은 띄운다', o4.swaps.length === 1 && o4.swaps[0].to === '컨택트히터(타순X)' ? 1 : 0, 1);
  eq('진짜로 바뀌면(타순X → 타순O) 띄운다', orderAdjust(cX, 0).swaps.length, 1);
  const cO0 = bat({ skill1: '컨택트히터(타순배치)', launchAngle: 0 });
  const oz = orderAdjust(cO0, 0);
  eq('발사각 정보가 없어도 계산용 이름은 맞춘다 (띄울 것은 없음)', oz && oz.pl.skill1 === '컨택트히터(타순O)' && oz.swaps.length === 0 && oz.laDelta === 0 ? 1 : 0, 1);

  /* ── 핵타선: 3·4·5번에서 타순O + 발사각 +3 ── */
  const h = bat({ skill2: '핵타선(타순X)' });
  const h2 = orderAdjust(h, 2);
  eq('핵타선 3번 — 타순O 로', h2.pl.skill2 === '핵타선(타순O)' ? 1 : 0, 1);
  eq('핵타선 3번 — 발사각 20 → 23', h2.la, 23);
  eq('핵타선 5번도 같다', orderAdjust(h, 4).la, 23);
  eq('핵타선 6번은 타순X · 발사각 그대로', orderAdjust(h, 5) === null ? 1 : 0, 1);
  eq('핵타선 1번도 타순X · 발사각 그대로', orderAdjust(h, 0) === null ? 1 : 0, 1);

  /* ── 둘 다 달고 있어도 겹치지 않는다 (자리가 안 겹친다) ── */
  const both = bat({ skill1: '컨택트히터(타순X)', skill2: '핵타선(타순X)' });
  const b0 = orderAdjust(both, 0);
  eq('1번 — 컨택만 켜진다', b0.pl.skill1 === '컨택트히터(타순O)' && b0.pl.skill2 === '핵타선(타순X)' && b0.la === 17 ? 1 : 0, 1);
  const b3 = orderAdjust(both, 3);
  eq('4번 — 핵타선만 켜진다', b3.pl.skill1 === '컨택트히터(타순X)' && b3.pl.skill2 === '핵타선(타순O)' && b3.la === 23 ? 1 : 0, 1);
  const b8 = orderAdjust(both, 8);
  eq('9번 — 둘 다 꺼지고 발사각 그대로', b8 === null ? 1 : 0, 1);

  /* ── 손대면 안 되는 경우 ── */
  eq('발사각이 비어 있으면 만들어 내지 않는다', orderAdjust(bat({ skill1: '컨택트히터(타순X)', launchAngle: 0 }), 0).la, 0);
  eq('투수는 대상 아님', orderAdjust({ role: '투수', skill1: '컨택트히터(타순X)', launchAngle: 20 }, 0) === null ? 1 : 0, 1);
  eq('타순을 모르면 손대지 않는다', orderAdjust(c5, undefined) === null ? 1 : 0, 1);
  eq('관계없는 스킬만 있으면 그대로', orderAdjust(bat({ skill1: '정밀타격' }), 0) === null ? 1 : 0, 1);
  eq('발사각은 0 아래로 안 내려간다', orderAdjust(bat({ skill1: '컨택트히터(타순X)', launchAngle: 2 }), 0).la, 0);

  /* ── 원본은 절대 건드리지 않는다 ── */
  const orig = bat({ skill1: '컨택트히터(타순X)' });
  const snap = JSON.stringify(orig);
  orderAdjust(orig, 0); orderPl(orig, 0);
  eq('도감·내 선수 값은 그대로', JSON.stringify(orig) === snap ? 1 : 0, 1);
  eq('orderPl 은 바뀔 게 없으면 같은 객체', orderPl(orig, 5) === orig ? 1 : 0, 1);
  eq('orderPl 은 바뀌면 사본', orderPl(orig, 0) !== orig ? 1 : 0, 1);

  /* ── 규칙 표 ── */
  eq('컨택은 1·2번', ORDER_SKILLS['컨택트히터'].at.join(',') === '0,1' ? 1 : 0, 1);
  eq('핵타선은 3·4·5번', ORDER_SKILLS['핵타선'].at.join(',') === '2,3,4' ? 1 : 0, 1);
  eq('컨택은 발사각 -3', ORDER_SKILLS['컨택트히터'].la, -3);
  eq('핵타선은 발사각 +3', ORDER_SKILLS['핵타선'].la, 3);

  /* ── 나머지 넷 (2026-09-29 사용자 지정) — 발사각은 안 움직이고 변형만 갈린다 ── */
  const RULE = {
    '공포의하위타선': { on: [6, 7, 8, 9], v: '공포의하위타선' },
    '수비안정성':     { on: [1, 2, 6, 7, 8, 9], v: '수비안정성' },
    '리드오프':       { on: [1, 2], v: '리드오프' },
    '빈틈없는타선':   { on: [6, 7, 8, 9], v: '빈틈없는타선' },
  };
  for (const base of Object.keys(RULE)) {
    const r = RULE[base];
    eq(base + ' — 발사각은 안 건드린다', ORDER_SKILLS[base].la, 0);
    eq(base + ' — 켜지는 타순 ' + r.on.join('·'),
      ORDER_SKILLS[base].at.map((x) => x + 1).join(',') === r.on.join(',') ? 1 : 0, 1);
    let good = 1;
    for (let n = 1; n <= 9; n++) {
      const on = r.on.indexOf(n) >= 0;
      const want = r.v + (on ? '(타순O)' : '(타순X)');
      /* 반대쪽 변형을 달고 들어가면 반드시 바뀌어야 한다 */
      const start = r.v + (on ? '(타순X)' : '(타순O)');
      const a = orderAdjust(bat({ skill1: start }), n - 1);
      if (!a || a.pl.skill1 !== want || a.la !== 20) good = 0;
      /* 맞는 변형을 이미 달고 있으면 바꿀 게 없다 */
      if (orderAdjust(bat({ skill1: want }), n - 1) !== null) good = 0;
    }
    eq(base + ' — 1~9번 아홉 자리 모두 맞게 갈린다', good, 1);
    eq(base + ' — 타순O 가 타순X 보다 점수가 높거나 같다',
      getSkillScore(r.v + '(타순O)', 6, '타자') >= getSkillScore(r.v + '(타순X)', 6, '타자') ? 1 : 0, 1);
  }
  /* 다 챙겼는지 — 도감 타자 표에서 (타순O ...) 변형이 있는 스킬은 모두 규칙이 있어야 한다
     v1.1(2026-10-21) 새 표에 클린업 트리오, 2026-10-23 선봉장(타순O,주루…)이 더해져 여덟 개 — 옛 표 · 새 표를 함께 본다 */
  const ordered = [...new Set(Object.keys(DEFAULT_SKILLS['타자']).concat(Object.keys(SKILLS_V11['타자']))
    .filter((k) => /\(타순O[,)]/.test(k)).map(skillBaseName))];
  eq('타순을 타는 스킬은 여덟 개 (클린업 트리오 · 선봉장 포함)', ordered.length, 8);
  eq('여덟 개 모두 규칙이 있다', ordered.every((b) => ORDER_SKILLS[b]) ? 1 : 0, 1);
  eq('규칙에만 있고 표에 없는 것은 없다',
    Object.keys(ORDER_SKILLS).every((b) => ordered.indexOf(b) >= 0) ? 1 : 0, 1);
  /* 수비안정성·리드오프가 한 선수에 같이 붙어도 1·2번에서 둘 다 켜진다 */
  const two = bat({ skill1: '수비안정성(타순X)', skill2: '리드오프(타순X)' });
  const t0 = orderAdjust(two, 0);
  eq('1번 — 수비안정성·리드오프 둘 다 켜진다',
    t0.pl.skill1 === '수비안정성(타순O)' && t0.pl.skill2 === '리드오프(타순O)' ? 1 : 0, 1);
  eq('그래도 발사각은 그대로', t0.la, 20);

  /* ── 선봉장 (2026-10-23 사용자 지정) — 1 · 2번이면 타순O, 아니면 타순X. 주루 구간은 이름 그대로, 발사각은 안 바뀐다 ── */
  eq('선봉장은 1·2번', ORDER_SKILLS['선봉장'].at.join(',') === '0,1' ? 1 : 0, 1);
  eq('선봉장은 발사각을 안 건드린다', ORDER_SKILLS['선봉장'].la, 0);
  {
    let good = 1;
    for (const tier of ['142+', '130~141', '129이하']) for (let n = 1; n <= 9; n++) {
      const on = n <= 2, want = '선봉장(' + (on ? '타순O' : '타순X') + ',주루' + tier + ')';
      const a = orderAdjust(bat({ skill1: '선봉장(' + (on ? '타순X' : '타순O') + ',주루' + tier + ')' }), n - 1);
      if (!a || a.pl.skill1 !== want || a.la !== 20) good = 0;
      if (orderAdjust(bat({ skill1: want }), n - 1) !== null) good = 0;
    }
    eq('선봉장 — 주루 세 구간 × 1~9번 모두 맞게 갈리고 구간은 그대로', good, 1);
    const s0 = orderAdjust(bat({ skill1: '선봉장(타순배치,주루129이하)' }), 0);
    eq('옛 이름 선봉장(타순배치,…) 1번 — 새 이름 타순O 로, 바뀐 것으로 띄우지 않는다', s0 && s0.pl.skill1 === '선봉장(타순O,주루129이하)' && s0.swaps.length === 0 ? 1 : 0, 1);
    const s4 = orderAdjust(bat({ skill1: '선봉장(타순배치,주루129이하)' }), 4);
    eq('옛 이름 선봉장(타순배치,…) 5번 — 타순X 로 바뀌는 것은 띄운다', s4 && s4.pl.skill1 === '선봉장(타순X,주루129이하)' && s4.swaps.length === 1 ? 1 : 0, 1);
    const so = orderAdjust(bat({ skill1: '선봉장(타순O)' }), 0);
    eq('더 옛 이름 선봉장(타순O) — 주루 142+ 로 이어진다', so && so.pl.skill1 === '선봉장(타순O,주루142+)' && so.swaps.length === 0 ? 1 : 0, 1);
    eq('주루 구간을 모르는 이름은 손대지 않는다', orderAdjust(bat({ skill1: '선봉장' }), 4) === null ? 1 : 0, 1);
    const sb = bat({ skill1: '선봉장(타순X,주루142+)', s1Lv: 6, sLvManual: true, power: 160, accuracy: 150 });
    const sdS = { teamName: '기아', liveSetPo: 0 };
    const at = (k) => lineupBat(sb, 'C', sdS, lineupOpts(Object.assign({}, sdS, { batOrder: ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'].map((s, j) => (j === k ? 'C' : (s === 'C' ? 'DH' : s))) }), 0)).total;
    eq('선봉장 1번과 5번 점수 차이 = 타순O 와 타순X 값 차이 (발사각 변화 없음)', Math.round((at(0) - at(4)) * 100) / 100,
      Math.round((getSkillScore('선봉장(타순O,주루142+)', 6, '타자') - getSkillScore('선봉장(타순X,주루142+)', 6, '타자')) * 100) / 100, 0.011);
  }
  /* ── 이름 통일 (2026-10-23) — 표에는 새 이름만, 옛 이름은 같은 값으로 이어진다 ── */
  {
    const OLD = { '선봉장(타순배치,주루142+)': '선봉장(타순O,주루142+)', '선봉장(타순배치,주루130~141)': '선봉장(타순O,주루130~141)', '선봉장(타순배치,주루129이하)': '선봉장(타순O,주루129이하)',
      '선봉장(타순배치X,주루142+)': '선봉장(타순X,주루142+)', '선봉장(타순배치X,주루130~141)': '선봉장(타순X,주루130~141)', '선봉장(타순배치X,주루129이하)': '선봉장(타순X,주루129이하)',
      '컨택트히터(타순배치)': '컨택트히터(타순O)' };
    eq('신 · 구 표에 타순배치 이름이 남지 않는다', Object.keys(SKILLS_V11['타자']).concat(Object.keys(DEFAULT_SKILLS['타자'])).some((k) => k.indexOf('타순배치') >= 0) ? 0 : 1, 1);
    let same = 1;
    for (const o of Object.keys(OLD)) for (const lv of [5, 7, 10]) {
      for (const ver of ['v10', 'v11']) withScoreVer(ver, () => { if (getSkillScore(o, lv, '타자') !== getSkillScore(OLD[o], lv, '타자') || !(getSkillScore(OLD[o], lv, '타자') > 0)) same = 0; });
    }
    eq('옛 이름도 점수가 같다 (신 · 구버전, 레벨 5 · 7 · 10)', same, 1);
    eq('옛 이름도 최대 레벨이 같다', Object.keys(OLD).every((o) => maxSkillLv(o, '타자') === maxSkillLv(OLD[o], '타자') && maxSkillLv(o, '타자') > 0) ? 1 : 0, 1);
    const np = normPlayerSkills({ role: '타자', cardType: '골든글러브', skill1: '선봉장(타순배치,주루142+)', s1Lv: 8, skill2: '컨택트히터(타순배치)', s2Lv: 7, skill3: '리그톱플레이어', s3Lv: 6, sLvManual: true });
    eq('선수 이름 정리 — 옛 이름을 새 이름으로 (다른 옛 이름은 그대로)', np.skill1 === '선봉장(타순O,주루142+)' && np.skill2 === '컨택트히터(타순O)' && np.skill3 === '리그톱플레이어' && np.s1Lv === 8 ? 1 : 0, 1);
    eq('포특 보너스 — 옛 이름으로 넣어 둔 것도 같은 스킬', ptSkillCount(['선봉장(타순배치,주루142+)'], '선봉장(타순O,주루142+)') + ptSkillCount(['컨택트히터(타순배치)'], '컨택트히터(타순O)'), 2);
    eq('포특 보너스 — 다른 옛 이름 맞추기는 그대로 (국대에이스 ≠ 국대에이스(버프X))', ptSkillCount(['국대에이스'], '국대에이스(버프X)'), 0);
    eq('포특 보너스 — 옛 이름 보너스로도 레벨이 오른다', effSkillLv('선봉장(타순O,주루142+)', 6, true, '골든글러브', 1, '타자', ['선봉장(타순배치,주루142+)']), 7);
  }

  /* ── 라인업 점수까지 실제로 타는지 (lineupBat 한 군데만 고쳤으니 여기서 확인한다) ── */
  const sdO = { teamName: '기아', bpcIdx: 4 };
  /* 발사각 20 을 살리려면 파워가 필요파워(=|16-20|*3+160=172) 를 넘어야 한다 */
  const big = (o2) => Object.assign({ name: 'ㅋ', role: '타자', cardType: '골든글러브', team: '기아',
    year: '2024', hand: '우', stars: 5, power: 200, accuracy: 140, eye: 130, patience: 120,
    enhance: '9각성', launchAngle: 20, sLvManual: false }, o2 || {});
  /* 컨택트히터를 단 타자를 1번(C)과 5번(C) 자리에 놓고 견준다 — 자리는 같고 타순만 바꾼다 */
  const cPl = big({ skill1: '컨택트히터(타순X)' });
  const ord1 = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
  const ord5 = ['1B', '2B', '3B', '4B_none', 'C', 'LF', 'CF', 'RF', 'DH'];
  const oAt1 = lineupOpts(Object.assign({}, sdO, { batOrder: ord1 }), 0);
  const oAt5 = lineupOpts(Object.assign({}, sdO, { batOrder: ord5 }), 0);
  const at1 = lineupBat(cPl, 'C', sdO, oAt1);
  const at5 = lineupBat(cPl, 'C', sdO, oAt5);
  eq('컨택 1번 — 발사각 17 로 셈', Math.round(launchAngleReq(17) * 100) / 100, at1.laReq);
  eq('컨택 5번 — 발사각 20 으로 셈', Math.round(launchAngleReq(20) * 100) / 100, at5.laReq);
  eq('타순만 바꿔도 총점이 달라진다', at1.total !== at5.total ? 1 : 0, 1);
  /* 스킬 점수도 같이 바뀐다 — 1번은 타순O(높은 값), 5번은 타순X */
  eq('1번 쪽 스킬 점수가 더 높다', at1.skillScore > at5.skillScore ? 1 : 0, 1);
  eq('그 차이는 표의 차이와 같다', Math.round((at1.skillScore - at5.skillScore) * 100) / 100,
    Math.round((getSkillScore('컨택트히터(타순O)', 6, '타자') - getSkillScore('컨택트히터(타순X)', 6, '타자')) * 100) / 100, 0.011);
  /* 되돌아오는지 — 5번에 뒀다가 다시 1번에 두면 처음 값과 같다 */
  eq('다시 1번에 두면 처음 값으로 돌아온다', lineupBat(cPl, 'C', sdO, oAt1).total, at1.total);
  eq('원본 선수는 그대로', cPl.skill1 === '컨택트히터(타순X)' && cPl.launchAngle === 20 ? 1 : 0, 1);
}

console.log('\n[원투펀치] 배치O 는 1·2선발, 배치X 는 3~5선발·중계·마무리 (2026-09-28 사용자 지정)');
{
  const X = [8.1, 10.8, 13.5, 16.2, 18.9, 21.6];
  const O = [13.6, 17.4, 21.2, 25, 28.8, 32.6];
  eq('선발은 두 벌 다 있다',
    JSON.stringify(DEFAULT_SKILLS['선발']['원투펀치(배치O)']) === JSON.stringify(O)
    && JSON.stringify(DEFAULT_SKILLS['선발']['원투펀치(배치X)']) === JSON.stringify(X) ? 1 : 0, 1);
  for (const cat of ['중계', '마무리']) {
    eq(cat + ' 는 배치X 만, 값은 선발과 같다',
      JSON.stringify(DEFAULT_SKILLS[cat]['원투펀치(배치X)']) === JSON.stringify(X)
      && DEFAULT_SKILLS[cat]['원투펀치(배치O)'] === undefined ? 1 : 0, 1);
    eq(cat + ' 맨이름은 배치X 로 간다', SKILL_ALIAS[cat]['원투펀치'] === '원투펀치(배치X)' ? 1 : 0, 1);
    eq(cat + ' 변형은 배치X 하나로 고정', SKILL_FIXED_BY_POS[cat]['원투펀치'] === '원투펀치(배치X)' ? 1 : 0, 1);
    eq(cat + ' 에 배치X 는 붙는다', skillAllowedAt('원투펀치(배치X)', cat) ? 1 : 0, 1);
    eq(cat + ' 에 배치O 는 안 붙는다', skillAllowedAt('원투펀치(배치O)', cat) ? 1 : 0, 0);
    eq(cat + ' 점수 6렙 = 10.8', getSkillScore('원투펀치(배치X)', 6, cat, true), 10.8);
    eq(cat + ' 10렙 = 21.6', getSkillScore('원투펀치(배치X)', 10, cat, true), 21.6);
  }
  eq('선발에는 배치O 도 배치X 도 붙는다',
    skillAllowedAt('원투펀치(배치O)', '선발') && skillAllowedAt('원투펀치(배치X)', '선발') ? 1 : 0, 1);
  eq('자리 제한 = 선발·중계·마무리',
    SKILL_POS_LIMIT['원투펀치'].join(',') === '선발,중계,마무리' ? 1 : 0, 1);
  eq('배치X 의 역할은 세 자리 모두', (skillRoleOf('원투펀치(배치X)') || []).join(',') === '선발,중계,마무리' ? 1 : 0, 1);
  eq('배치O 의 역할은 선발뿐', (skillRoleOf('원투펀치(배치O)') || []).join(',') === '선발' ? 1 : 0, 1);
  /* 뽑기 풀에 들어갈 때 중계는 배치X 한 벌만 보여야 한다 */
  eq('중계 뽑기 풀 — 배치X 만',
    variantAllowed('원투펀치(배치X)', { cat: '중계', hand: '우', cardType: '시그니처' })
    && !variantAllowed('원투펀치(배치O)', { cat: '중계', hand: '우', cardType: '시그니처' }) ? 1 : 0, 1);
  eq('중계 배치X 는 메이저', DEFAULT_SKILLS._major['중계']['원투펀치(배치X)'] ? 1 : 0, 1);
  eq('마무리 배치X 는 메이저', DEFAULT_SKILLS._major['마무리']['원투펀치(배치X)'] ? 1 : 0, 1);
}

console.log('\n[각성 잠재력] 올스타도 가질 수 있다 (2026-09-27 사용자 확인)');
{
  eq('각성이 없는 카드는 라이브뿐', Object.keys(NO_AWAKEN_CARDS).join(',') === '라이브' ? 1 : 0, 1);
  const mk = (ct) => ({ cardType: ct, role: '타자', pot3: 'S', potType3: '뜬공형' });
  eq('올스타 각성 S 는 점수가 붙는다', awakenScore(mk('올스타')) > 0 ? 1 : 0, 1);
  eq('올스타 각성 점수는 다른 카드와 같다', awakenScore(mk('올스타')), awakenScore(mk('골든글러브')));
  eq('라이브는 여전히 0', awakenScore(mk('라이브')), 0);
  eq('각성 등급은 S 가 끝', POT_GRADES_AWK[POT_GRADES_AWK.length - 1] === 'S' && POT_GRADES_AWK.indexOf('SS') < 0 ? 1 : 0, 1);
  /* 전력공유 잠재 칸 — 일반 등급 뒤에 각성 등급이 붙는다 */
  eq('전력공유 — 올스타도 각성 등급을 같이 낸다',
    sharePot({ cardType: '올스타', pot1: 'A', pot3: 'S', potType3: '뜬공형' }) === 'A S' ? 1 : 0, 1);
  eq('전력공유 — 라이브는 일반 등급만',
    sharePot({ cardType: '라이브', pot1: 'A', pot3: 'S', potType3: '뜬공형' }) === 'A' ? 1 : 0, 1);
}

console.log('\n[전력공유] 이름 앞 강화·각성 딱지');
{
  eq('9각성 → ◆9', shareEnh({ enhance: '9각성' }).txt === '◆9' ? 1 : 0, 1);
  eq('9각성 은 각성', shareEnh({ enhance: '9각성' }).gak ? 1 : 0, 1);
  eq('10강 → +10', shareEnh({ enhance: '10강' }).txt === '+10' ? 1 : 0, 1);
  eq('10강 은 각성 아님', shareEnh({ enhance: '10강' }).gak ? 1 : 0, 0);
  eq('5강 → +5', shareEnh({ enhance: '5강' }).txt === '+5' ? 1 : 0, 1);
  eq('1각성 → ◆1', shareEnh({ enhance: '1각성' }).txt === '◆1' ? 1 : 0, 1);
  eq('값이 없으면 딱지 없음', shareEnh({ enhance: '' }) === null ? 1 : 0, 1);
  eq('빈 선수도 터지지 않는다', shareEnh(null) === null ? 1 : 0, 1);
}

console.log('\n[전력공유] 스킬·훈재 음영 — 상위 1% / 5% / 15% 를 경계로');
{
  eq('상위 1% 는 가장 밝게', shareGrade('skill', 0.4) === SHARE_GRADE.skill[0] ? 1 : 0, 1);
  eq('딱 1% 도 가장 밝게', shareGrade('skill', 1) === SHARE_GRADE.skill[0] ? 1 : 0, 1);
  eq('1% 를 넘으면 한 단계 어둡게', shareGrade('skill', 1.1) === SHARE_GRADE.skill[1] ? 1 : 0, 1);
  eq('5% 까지는 둘째 단계', shareGrade('skill', 5) === SHARE_GRADE.skill[1] ? 1 : 0, 1);
  eq('15% 까지는 셋째 단계', shareGrade('skill', 15) === SHARE_GRADE.skill[2] ? 1 : 0, 1);
  eq('그 아래는 가장 어둡게', shareGrade('skill', 15.1) === SHARE_GRADE.skill[3] ? 1 : 0, 1);
  eq('값이 없으면 가장 어둡게', shareGrade('skill', null) === SHARE_GRADE.skill[3] ? 1 : 0, 1);
  eq('훈재는 다른 색 줄기', SHARE_GRADE.train[0] !== SHARE_GRADE.skill[0] ? 1 : 0, 1);
  eq('네 단계씩', SHARE_GRADE.skill.length === 4 && SHARE_GRADE.train.length === 4 ? 1 : 0, 1);
  /* 훈재분 점수 — 계산에 들어가는 값과 같은 가중치 */
  var w3 = getW();
  var b = { role: '타자', cardType: '골든글러브', trainP: 20, trainA: 18, trainE: 12, trainN: 10 };
  eq('타자 훈재 = 파1 정0.85 선0.4 인0.15', Math.round(shareTrainScore(b) * 100) / 100,
    Math.round((20 * w3.p + 18 * w3.a + 12 * w3.e + 10 * w3.n) * 100) / 100);
  var p2 = { role: '투수', cardType: '골든글러브', trainC: 16, trainS: 22 };
  eq('투수 훈재 = 변1.05 구1.35', Math.round(shareTrainScore(p2) * 100) / 100,
    Math.round((16 * w3.c + 22 * w3.s) * 100) / 100);
  eq('훈련이 없으면 0', shareTrainScore({ role: '타자', cardType: '임팩트' }), 0);
  /* 고점 배분은 그 카드 분포의 꼭대기라 상위 0.1% 로 나와야 한다 */
  eq('골글 타자 고점 배분은 맨 위 등급', shareTrainPct(b) <= 1 ? 1 : 0, 1);
  eq('훈련 0 이면 꼴찌 쪽', shareTrainPct({ role: '타자', cardType: '골든글러브' }) > 90 ? 1 : 0, 1);
  eq('모르는 카드 종류는 null', shareTrainPct({ role: '타자', cardType: '없는카드' }) === null ? 1 : 0, 1);
}

console.log('\n[연구소 표준 점수] 카드 고르기 — 라인업과 상관없는 같은 잣대 (2026-10-02 사용자 지정)');
{
  const bat = (o) => Object.assign({ id: 'x', name: '시험타자', role: '타자', position: '타자', subPosition: 'LF', hand: '우', stars: 5,
    cardType: '골든글러브', team: '기아', year: '2016', power: 100, accuracy: 95, eye: 80, patience: 60 }, o);
  const pit = (o) => Object.assign({ id: 'y', name: '시험투수', role: '투수', position: '선발', hand: '우', stars: 5,
    cardType: '골든글러브', team: '기아', year: '2016', change: 100, stuff: 100 }, o);
  const r1 = (v) => Math.round(v * 10) / 10;
  /* 골든글러브는 늘 선택 팀이고 110(드림/나눔)도 양쪽 다 받는다 — 어느 덱에서든 같은 점수 */
  const gg = bat({ team: '삼성' });
  eq('골글은 덱 구단이 달라도 같다', labStdScore(gg, 'LF', '기아') === labStdScore(gg, 'LF', '삼성') ? 1 : 0, 1);
  /* 같은 임팩트 카드 — 타팀이면 FA 로 본다(10-26 사용자): 선택 팀 효과는 받고 능력치 −3 · 특훈 +2회.
     FA 는 선택 팀이라 같은 군 · 다른 군 차이(110)도 없다 */
  const imp = (team, o) => bat(Object.assign({ cardType: '임팩트', stars: 4, year: '', team: team, impactType: '빅게임헌터' }, o || {}));
  const own = labStdScore(imp('기아'), 'LF', '기아');
  eq('타팀(같은 군) 임팩트 타자(FA)는 능력치 −3 만큼 낮고 특훈 +2회만큼 오른다', r1(own - labStdScore(imp('한화'), 'LF', '기아')), 3.1);
  eq('타팀(다른 군)도 FA 라 같은 군과 같다', r1(labStdScore(imp('한화'), 'LF', '기아') - labStdScore(imp('삼성'), 'LF', '기아')), 0);
  const impP = (team) => pit({ cardType: '임팩트', stars: 4, year: '', team: team, impactType: '여름사나이' });
  eq('타팀 임팩트 투수(FA)도 −3 · 특훈 +2회', r1(labStdScore(impP('기아'), 'SP1', '기아') - labStdScore(impP('LG'), 'SP1', '기아')), 2.1);
  /* 타팀 시그 · 임팩은 FA, 국대는 와일드카드 — 덱에 넣을 때와 같다 */
  eq('표준 카드도 타팀 임팩은 FA', labStdPl(imp('LG'), '기아').isFa ? 1 : 0, 1);
  eq('타팀 국가대표는 와일드카드', labStdPl(bat({ cardType: '국가대표', team: 'LG' }), '기아').isWildcard ? 1 : 0, 1);
  eq('자팀 카드는 FA 가 아니다', labStdPl(imp('기아'), '기아').isFa ? 1 : 0, 0);
  eq('골든글러브는 늘 선택 팀 — FA 아님', labStdPl(bat({ team: '삼성' }), '기아').isFa ? 1 : 0, 0);
  eq('noFa 판(후보 자동배정용)은 예전처럼 FA 가 아니다', labStdPl(imp('LG'), '기아', labStdCtx('기아', { noFa: true })).isFa ? 1 : 0, 0);
  /* 발사각 보너스는 뺀다 */
  eq('발사각이 있어도 점수는 같다', labStdScore(bat({ power: 200, launchAngle: 16 }), 'LF', '기아') === labStdScore(bat({ power: 200 }), 'LF', '기아') ? 1 : 0, 1);
  /* 연도 구간은 임팩트만 받는다 — 시그니처는 연도가 달라도 같고, 임팩트는 180·185 우에서 +1 씩 받는다 */
  const sig = (year) => bat({ cardType: '시그니처', year: year });
  eq('시그니처는 연도 보너스가 없다', labStdScore(sig('2015'), 'LF', '기아') === labStdScore(sig('2001'), 'LF', '기아') ? 1 : 0, 1);
  const noYear = labSdState('기아', Object.assign({}, LAB_STD_SD, { s180: '', s185: '' }));
  const pk = labStdPl(imp('기아'), '기아');
  eq('임팩트 타자는 연도 구간 180·185 에서 파워 +2', calcSDBonus(pk, 'LF', labSdState('기아', LAB_STD_SD), LAB_SET_POINT, -1).p - calcSDBonus(pk, 'LF', noYear, LAB_SET_POINT, -1).p, 2);
  const pkSig = labStdPl(sig('2015'), '기아');
  eq('시그니처 타자는 그 두 구간에서 받는 것이 없다', calcSDBonus(pkSig, 'LF', labSdState('기아', LAB_STD_SD), LAB_SET_POINT, -1).p - calcSDBonus(pkSig, 'LF', noYear, LAB_SET_POINT, -1).p, 0);
  /* 표준 세트덱 — 연도 구간은 연도를 비운 우(75 는 투수 쪽), 110 은 덱 구단이 정한다 */
  eq('연도 구간은 연도를 비운다', ['s55', 's75', 's180', 's185', 's190'].every((k) => LAB_STD_SD[k] === 'R:') ? 1 : 0, 1);
  eq('110 은 고정하지 않는다', LAB_STD_SD.s110 === undefined ? 1 : 0, 1);
  eq('선택 팀 구간 30·90·150·170 은 좌', ['s30', 's90', 's150', 's170'].every((k) => LAB_STD_SD[k] === 'L') ? 1 : 0, 1);
  eq('110 을 뺀 33구간을 모두 정했다 (205 포함)', Object.keys(LAB_STD_SD).length, 33);
  eq('205 는 우 · 연도 비움 — 임팩트만 +1', LAB_STD_SD.s205 === 'R:' ? 1 : 0, 1);
  /* 캐시를 거친 빠른 길(labStdGet) — 묶음 덧칠 + 기준 자리 점수 + 자리 차이. 바로 센 값과 같아야 한다
     (2026-10-02 도감 전체 76,468건 대조에서 어긋남 0 — 합을 0.01 에서 맞추기 전에는 .x5 경계에서 0.1 씩 갈렸다) */
  const ctx = labStdCtx('기아');
  const cards = [imp('기아'), imp('LG', { id: 'z1', power: 120 }), bat({ id: 'z2', subPosition: 'C' }), bat({ id: 'z3', cardType: '라이브', team: '두산', hand: '좌' }),
    pit({ id: 'z4' }), pit({ id: 'z5', position: '중계', cardType: '국가대표', team: '한화' }), pit({ id: 'z6', position: '마무리', cardType: '올스타', team: 'NC', year: '2025' })];
  let same = 0, total = 0;
  for (const c of cards) {
    const slots = c.role === '타자' ? ['DH', 'LF', 'C', '1B'] : c.position === '선발' ? ['SP1', 'SP3', 'SP5'] : c.position === '마무리' ? ['CP'] : ['RP1', 'RP4', 'RP6'];
    for (const sl of slots) { total++; if (labStdGet(ctx, c, sl) === labStdScore(c, sl, '기아')) same++; }
  }
  eq('캐시 길 = 바로 센 값 (' + total + '건)', same, total);
  eq('기준 자리 점수는 카드마다 한 번', Object.keys(ctx.base).length, cards.length);
  eq('고점 덧칠은 (역할·카드 종류·손) 묶음마다', Object.keys(ctx.ov).length <= cards.length ? 1 : 0, 1);
  eq('역할마다 기준 자리', LAB_STD_HOME['타자'] + LAB_STD_HOME['선발'] + LAB_STD_HOME['중계'] + LAB_STD_HOME['마무리'] === 'DHSP1RP1CP' ? 1 : 0, 1);
  const D2 = [bat({ id: 'g1', name: '가', team: '삼성' }), imp('기아', { id: 'i1', name: '나' }), imp('LG', { id: 'i2', name: '다', power: 110 })];
  const IX2 = buildDexIndex(D2, getW());
  const vals = {}; D2.forEach((sp) => { vals[sp.id] = labStdScore(sp, 'LF', '기아'); });
  const want = D2.slice().sort((a, b) => vals[b.id] - vals[a.id]).map((sp) => sp.id).join('');
  const got = dexSearch(IX2, '타자', '', '', '', { scoreOf: (e) => vals[e.sp.id] }).map((e) => e.sp.id).join('');
  eq('표준 점수 순서로 줄 세운다', got === want ? 1 : 0, 1);
  eq('타팀 임팩트(FA)는 −3 · 특훈 +2 라 파워가 10 높으면 자팀 임팩트보다 위', vals.i2 > vals.i1 ? 1 : 0, 1);
  eq('keep 으로 더 거른다', dexSearch(IX2, '타자', '', '', '', { keep: (e) => e.sp.team === '기아' }).map((e) => e.sp.id).join('') === 'i1' ? 1 : 0, 1);
  eq('옵션이 없으면 예전처럼 9각성 점수순', dexSearch(IX2, '타자', '', '', '').map((e) => e.sp.id).join('') ===
    D2.slice().sort((a, b) => dexScore(b, getW()) - dexScore(a, getW())).map((sp) => sp.id).join('') ? 1 : 0, 1);
}

console.log('');
console.log('[저장 기록 — 선수가 빠지는 저장만 적는다 (2026-10-12)]');
{
  const P = (ids) => ids.map((id) => ({ id, name: 'n' + id }));
  const deck = (ids, extra) => Object.assign({ players: P(ids), lineupMap: {}, sdConfig: { liveSetPo: 0 } }, extra || {});
  /* 빠진 선수가 없으면 적지 않는다 — 평범한 수정 · 추가 */
  eq('선수 수정(같은 명단)은 적지 않는다', deckShrinkNote(deck(['a', 'b']), deck(['a', 'b']), 'dk_1', { players: true }, '', false, 1000) === null ? 1 : 0, 1);
  eq('선수 추가는 적지 않는다', deckShrinkNote(deck(['a', 'b']), deck(['a', 'b', 'c']), 'dk_1', { players: true }, '', false, 1000) === null ? 1 : 0, 1);
  eq('설정만 바꾼 저장은 적지 않는다', deckShrinkNote(deck(['a', 'b']), deck(['a', 'b'], { sdConfig: { liveSetPo: 3 } }), 'dk_1', { sd: true }, '', false, 1000) === null ? 1 : 0, 1);
  eq('서버에 덱 칸이 없던 경우(새 덱 · 되살리기)는 적지 않는다', deckShrinkNote(undefined, deck(['a']), 'dk_1', { players: true }, '', false, 1000) === null ? 1 : 0, 1);
  /* 한 명 삭제 */
  const one = deckShrinkNote(deck(['a', 'b', 'c']), deck(['a', 'c']), 'dk_1', { players: true }, 'delete', false, 1234);
  eq('한 명 삭제 — 3명 → 2명 · 빠진 1 · 들어온 0', [one.n0, one.n1, one.rm, one.ad].join(',') === '3,2,1,0' ? 1 : 0, 1);
  eq('한 명 삭제 — 시각 · 덱 · 바꾼 것 · 동작', [one.t, one.d, one.k, one.w].join('|') === '1234|dk_1|p|delete' ? 1 : 0, 1);
  eq('묻고 덮은 것이 아니면 c 가 없다', one.c === undefined ? 1 : 0, 1);
  /* 통째로 바뀜 — 수는 늘어도 원래 선수가 빠졌으면 적는다 */
  const swap = deckShrinkNote(deck(['a', 'b']), deck(['x', 'y', 'z']), 'dk_2', { players: true, lineup: true, sd: true }, 'import', false, 5);
  eq('가져오기로 명단이 통째로 바뀜 — 2명 → 3명 · 빠진 2 · 들어온 3', [swap.n0, swap.n1, swap.rm, swap.ad, swap.k, swap.w].join(',') === '2,3,2,3,pls,import' ? 1 : 0, 1);
  /* 전부 비움 */
  const wipe = deckShrinkNote(deck(['a', 'b', 'c']), deck([]), 'dk_3', { players: true }, 'restore', false, 5);
  eq('전부 비움 — 3명 → 0명 · 빠진 3', [wipe.n0, wipe.n1, wipe.rm, wipe.ad, wipe.w].join(',') === '3,0,3,0,restore' ? 1 : 0, 1);
  /* 다른 곳에서 바뀐 덱을 묻고 이 탭의 내용으로 덮음 */
  const over = deckShrinkNote(deck(['a', 'b', 'phone']), deck(['a', 'b']), 'dk_1', { sd: true }, '', true, 5);
  eq('묻고 덮어쓴 경우 c=1 · 동작 이름 없음', [over.rm, over.c, over.w === undefined ? 'x' : over.w, over.k].join(',') === '1,1,x,s' ? 1 : 0, 1);
  eq('시각을 안 주면 지금 시각', Math.abs(deckShrinkNote(deck(['a']), deck([]), 'd', null, '', false).t - Date.now()) < 5000 ? 1 : 0, 1);
  /* 줄에 넣기 — 최근 20건 */
  const row = {};
  pushAudit(row, null);
  eq('적을 것이 없으면 칸을 만들지 않는다', row.audit === undefined ? 1 : 0, 1);
  pushAudit(row, one);
  eq('첫 기록', row.audit.length === 1 && row.audit[0] === one ? 1 : 0, 1);
  for (let i = 0; i < 30; i++) pushAudit(row, { t: i, d: 'dk_1', n0: 9, n1: 8, rm: 1, ad: 0, k: 'p' });
  eq('최근 20건만 남는다', row.audit.length, 20);
  eq('가장 옛 것부터 밀려난다', (row.audit[0].t === 10 && row.audit[19].t === 29) ? 1 : 0, 1);
  const before = [{ t: 1 }]; const row2 = { audit: before };
  pushAudit(row2, { t: 2 });
  eq('읽어 온 배열을 직접 고치지 않는다', before.length === 1 && row2.audit.length === 2 ? 1 : 0, 1);
  eq('다 차도 2KB 를 넘지 않는다', JSON.stringify(Array.from({ length: 20 }, () => deckShrinkNote(deck(['a', 'b', 'c']), deck([]), 'dk_1700000000001', { players: true, lineup: true, sd: true }, 'restore', true, Date.now()))).length < 2048 ? 1 : 0, 1);
}

console.log('');
console.log('[중계 등판 순서 — 배율은 자리가 아니라 조 안의 등판 차례에 (2026-10-15)]');
{
  const S = (a) => a.join(',');
  /* 표의 k 번째 등판 칸 — 값이 아니라 '몇 번째 칸을 받는가'를 본다 (가중치를 바꿔도 이 묶음은 그대로) */
  const T = (bi, key, k) => RP_WEIGHTS[bi][key][k];
  /* 순서를 안 주면 전과 같다 — 자리 순서가 곧 등판 순서 */
  eq('순서를 안 주면 자리 순서', S(rpAppearance(8, null).seq) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('순서를 안 주면 배율도 자리 순서대로 (3/3/0 기본 RP3 = 3번째 칸)', getRPWeight(8, 'RP3', '기본'), T(8, '기본/기본', 2));
  for (let bi = 0; bi < 11; bi++) for (const tac of ['기본', '적극', '분업']) for (const s of ['RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6'])
    if (getRPWeight(bi, s, tac, null) !== getRPWeight(bi, s, tac, ['RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6'])) eq('자리 순서를 그대로 적은 순서 = 순서 없음 (' + bi + ' ' + tac + ' ' + s + ')', 0, 1);
  /* 3/3/0 — 승리조 RP3 → RP1 → RP2 · 추격조 RP5 → RP4 → RP6 */
  const ord = ['RP3', 'RP1', 'RP2', 'RP5', 'RP4', 'RP6'];
  const ap = rpAppearance(8, ord);
  eq('3/3/0 — 등판 차례', S(ap.seq) === 'RP3,RP1,RP2,RP5,RP4,RP6' ? 1 : 0, 1);
  eq('RP3 이 승리조 첫 배율 자리', ap.pos.RP3, 0);
  eq('기본 3/3/0 — RP3 이 1번째로 나오면 승리조 1번째 칸', getRPWeight(8, 'RP3', '기본', ord), T(8, '기본/기본', 0));
  eq('… RP1 은 2번째 칸', getRPWeight(8, 'RP1', '기본', ord), T(8, '기본/기본', 1));
  eq('… RP2 는 3번째 칸', getRPWeight(8, 'RP2', '기본', ord), T(8, '기본/기본', 2));
  eq('… 추격조 RP5 가 추격조 1번째 칸', getRPWeight(8, 'RP5', '기본', ord), T(8, '기본/기본', 3));
  eq('분업 3/3/0 — 1번째(RP3) 승1 칸 · 3번째(RP2) 셋업2 칸', getRPWeight(8, 'RP3', '분업', ord) === T(8, '분업/기본', 0) && getRPWeight(8, 'RP2', '분업', ord) === T(8, '분업/기본', 2) ? 1 : 0, 1);
  /* 조를 넘지 않는다 */
  eq('다른 조 자리를 앞에 적어도 조를 넘지 않는다', S(rpAppearance(8, ['RP4', 'RP1', 'RP2', 'RP3']).seq) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('순서에 없는 자리는 그 조 끝에', S(rpAppearance(8, ['RP2']).seq) === 'RP2,RP1,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('이상한 값 · 겹친 값은 버린다', S(rpAppearance(8, ['X', 3, null, 'RP2', 'RP2']).seq) === 'RP2,RP1,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  /* 편성을 바꾸면 조 구성이 바뀐다 — 같은 조에 남은 자리끼리의 앞뒤만 따른다 */
  eq('3/3/0 순서를 2/2/2 로 — 같은 조에 남은 자리끼리의 앞뒤만 따른다', S(rpAppearance(4, ['RP2', 'RP1', 'RP3', 'RP6', 'RP5', 'RP4']).seq) === 'RP2,RP1,RP3,RP4,RP6,RP5' ? 1 : 0, 1);
  eq('1/1/4 — 롱릴리프 넷의 차례를 바꿀 수 있다', S(rpAppearance(0, ['RP6', 'RP5', 'RP4', 'RP3']).seq) === 'RP1,RP2,RP6,RP5,RP4,RP3' ? 1 : 0, 1);
  eq('1/1/4 — 롱릴리프 1번째(RP6) 가 롱릴리프 1번째 칸', getRPWeight(0, 'RP6', '기본', ['RP6', 'RP5', 'RP4', 'RP3']), T(0, '기본/기본', 2));
  /* 한 칸 옮기기 */
  eq('◀ — 같은 조 안에서 한 칸 앞으로', S(rpOrderMove(8, null, 'RP2', -1)) === 'RP2,RP1,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('조 첫 자리는 더 앞으로 못 간다', S(rpOrderMove(8, null, 'RP1', -1)) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('승리조 끝에서 ▶ 해도 추격조로 못 넘어간다', S(rpOrderMove(8, null, 'RP3', 1)) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('추격조 첫 자리에서 ◀ 해도 승리조로 못 넘어간다', S(rpOrderMove(8, null, 'RP4', -1)) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('▶ — 추격조 안에서 한 칸 뒤로', S(rpOrderMove(8, null, 'RP4', 1)) === 'RP1,RP2,RP3,RP5,RP4,RP6' ? 1 : 0, 1);
  eq('옮긴 순서를 다시 옮길 수 있다', S(rpOrderMove(8, rpOrderMove(8, null, 'RP3', -1), 'RP3', -1)) === 'RP3,RP1,RP2,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('없는 자리는 그대로', S(rpOrderMove(8, null, 'SP1', 1)) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  /* 총점 — 같은 선수 · 같은 자리(포특 그대로)에서 등판 차례만 바꾸면 배율만 바뀐다 */
  const relA = { id: 'ra', role: '투수', position: '중계', cardType: '골든글러브', hand: '우', change: 90, stuff: 92, enhance: '9각성', sLvManual: true };
  const relB = { id: 'rb', role: '투수', position: '중계', cardType: '시그니처', hand: '우', change: 70, stuff: 72, enhance: '9각성', sLvManual: true };
  const pk = (s) => (s === 'RP1' ? relA : s === 'RP2' ? relB : null);
  const sd0 = { bpcIdx: 8 }, sd1 = { bpcIdx: 8, rpOrder: ['RP2', 'RP1', 'RP3'] };
  const tA = lineupPit(relA, 'RP1', sd0, lineupOpts(sd0, 0)).total, tB = lineupPit(relB, 'RP2', sd0, lineupOpts(sd0, 0)).total;
  eq('등판 차례를 바꿔도 선수 점수(포특 포함)는 그대로', lineupPit(relA, 'RP1', sd1, lineupOpts(sd1, 0)).total === tA ? 1 : 0, 1);
  const w0 = T(8, '기본/기본', 0), w1 = T(8, '기본/기본', 1);
  eq('순서 없음 — RP1 이 1번째 칸 · RP2 가 2번째 칸', calcLineupTotal(pk, sd0, lineupOpts(sd0, 0)), Math.round((tA * w0 + tB * w1) * 100) / 100);
  eq('RP2 를 먼저 내보내면 — RP2 가 1번째 칸 · RP1 이 2번째 칸', calcLineupTotal(pk, sd1, lineupOpts(sd1, 0)), Math.round((tA * w1 + tB * w0) * 100) / 100);
  eq('lineupOpts 가 순서를 실어 나른다', JSON.stringify(lineupOpts(sd1, 0).rpOrder) === JSON.stringify(['RP2', 'RP1', 'RP3']) ? 1 : 0, 1);
  eq('순서 칸이 배열이 아니면 없는 것으로', lineupOpts({ rpOrder: 'RP2' }, 0).rpOrder === null ? 1 : 0, 1);
}

console.log('');
console.log('[중계 6 ~ 8명 — 편성 40가지 · 후보 + 중계 = 12 · 전술 조건(승리조 적극 1명 · 분업 3명 · 추격조 적극 2명부터, 11-02 정정) · 4명 분업 셋업 (2026-10-29 사용자 지정)]');
{
  const S = (a) => (a || []).join(',');
  const byN = (n) => BPC.filter((c) => bpcN(c) === n).length;
  eq('편성 56가지 — 4명 6 · 5명 10 · 6명 13 · 7명 14 · 8명 13 (11-10 4 · 5명 더함)', [BPC.length, byN(4), byN(5), byN(6), byN(7), byN(8)].join(' ') === '56 6 10 13 14 13' ? 1 : 0, 1);
  eq('편성 이름이 겹치지 않는다', new Set(BPC.map((c) => c.label)).size, 56);
  eq('모든 편성이 규칙 안 (승 · 추 1 ~ 4, 롱 0 ~ 4)', BPC.every((c) => c.w >= 1 && c.w <= 4 && c.l >= 1 && c.l <= 4 && c.r >= 0 && c.r <= 4) ? 1 : 0, 1);
  eq('예전 11편성은 번호 그대로 (저장된 bpcIdx)', (S(BPC.slice(0, 11).map((c) => c.label))) === '1/1/4,1/2/3,1/3/2,2/1/3,2/2/2,2/3/1,3/1/2,3/2/1,3/3/0,2/4/0,1/4/1' ? 1 : 0, 1);
  eq('새 6명 편성 11 · 12 = 4/1/1 · 4/2/0', (BPC[11].label + ' ' + BPC[12].label) === '4/1/1 4/2/0' ? 1 : 0, 1);
  eq('중계 자리 = 인원 · 후보 칸 = 12 − 인원', BPC.every((c, i) => rpSlotsOf(i).length === bpcN(c) && bnSlotsOf(i).length === 12 - bpcN(c) && rpSlotsOf(i).length + bnSlotsOf(i).length === 12) ? 1 : 0, 1);
  eq('8명 편성 자리 RP1 ~ RP8 · 후보 BN1 ~ BN4', (S(rpSlotsOf(27)) + ' | ' + S(bnSlotsOf(27))) === 'RP1,RP2,RP3,RP4,RP5,RP6,RP7,RP8 | BN1,BN2,BN3,BN4' ? 1 : 0, 1);
  eq('모르는 번호는 2/2/2 (6명)', (bpcAt(99).label + ' ' + rpSlotsOf(undefined).length) === '2/2/2 6' ? 1 : 0, 1);
  eq('목록 순서 — 인원마다 승리조 · 추격조 적은 순', (S(bpcListOf(6).map((i) => BPC[i].label))) === '1/1/4,1/2/3,1/3/2,1/4/1,2/1/3,2/2/2,2/3/1,2/4/0,3/1/2,3/2/1,3/3/0,4/1/1,4/2/0' ? 1 : 0, 1);
  eq('8명 목록 끝은 4/4/0', (BPC[bpcListOf(8).slice(-1)[0]].label) === '4/4/0' ? 1 : 0, 1);
  /* 전술 조건 */
  const tk = (w, l) => ({ w: w, l: l, r: 0 });
  eq('승리조 적극은 1명부터 (11-02 정정)', ([1, 2, 3, 4].map((w) => winTacOk(tk(w, 2), '적극') ? 1 : 0).join('')) === '1111' ? 1 : 0, 1);
  eq('분업은 3명부터', ([1, 2, 3, 4].map((w) => winTacOk(tk(w, 2), '분업') ? 1 : 0).join('')) === '0011' ? 1 : 0, 1);
  eq('추격조 적극은 2명부터', ([1, 2, 3, 4].map((l) => chaseTacOk(tk(2, l), '적극') ? 1 : 0).join('')) === '0111' ? 1 : 0, 1);
  eq('기본은 늘 된다', winTacOk(tk(1, 1), '기본') && chaseTacOk(tk(1, 1), '기본') ? 1 : 0, 1);
  eq('1/1/4 + 승리조 적극 → 적극, 추격조 적극 → 기본 (추격조 1명 · 저장 값은 그대로)', (rpTactic({ bpcIdx: 0, rpWinActive: true }) + '/' + rpChaseTactic({ bpcIdx: 0, rpChaseActive: true })) === '적극/기본' ? 1 : 0, 1);
  eq('2/1/3 + 둘 다 적극 → 적극/기본', (rpTacKey({ bpcIdx: 3, rpWinActive: true, rpChaseActive: true })) === '적극/기본' ? 1 : 0, 1);
  eq('4/1/1 + 분업 → 분업 (승리조 4명)', (rpTactic({ bpcIdx: 11, isWinSplit: true })) === '분업' ? 1 : 0, 1);
  eq('2/2/2 + 분업 → 기본 (2명)', (rpTactic({ bpcIdx: 4, isWinSplit: true })) === '기본' ? 1 : 0, 1);
  eq('옛 rpActive 덱 1/1/4 → 적극/기본', (rpTacKey({ bpcIdx: 0, rpActive: true })) === '적극/기본' ? 1 : 0, 1);
  /* 4명 분업 — 승1 · 승2 · 셋1 · 셋2 (마지막 두 차례가 셋업) */
  const i420 = BPC.findIndex((c) => c.label === '4/2/0');
  eq('4/2/0 분업: RP1 · RP2 승리조, RP3 셋업1, RP4 셋업2', (['RP1', 'RP2', 'RP3', 'RP4'].map((s) => slotGroupOf(s, i420, true, null)).join(',')) === '승리조,승리조,셋업1,셋업2' ? 1 : 0, 1);
  eq('… 차례를 RP2 · RP1 · RP4 · RP3 로 바꾸면 RP4 가 셋업1 · RP3 이 셋업2', (['RP4', 'RP3'].map((s) => slotGroupOf(s, i420, true, ['RP2', 'RP1', 'RP4', 'RP3'])).join(',')) === '셋업1,셋업2' ? 1 : 0, 1);
  eq('4/2/0 분업이 아니면 넷 다 승리조', (['RP1', 'RP2', 'RP3', 'RP4'].map((s) => slotGroupOf(s, i420, false, null)).join(',')) === '승리조,승리조,승리조,승리조' ? 1 : 0, 1);
  eq('3명 분업은 예전처럼 승1 · 셋1 · 셋2', (['RP1', 'RP2', 'RP3'].map((s) => slotGroupOf(s, 8, true, null)).join(',')) === '승리조,셋업1,셋업2' ? 1 : 0, 1);
  /* 조 판정 · 등판 차례 (7 · 8명) */
  const i223 = BPC.findIndex((c) => c.label === '2/2/3'), i224 = BPC.findIndex((c) => c.label === '2/2/4'), i440 = BPC.findIndex((c) => c.label === '4/4/0');
  eq('2/2/3 의 RP7 은 롱릴리프 · 6명 편성의 RP7 은 없는 자리', (rpGroupOf('RP7', i223) + '|' + rpGroupOf('RP7', 4) + '|' + slotGroupOf('RP7', 4, false, null)) === '롱릴리프||' ? 1 : 0, 1);
  eq('4/4/0 의 RP8 은 추격조', (rpGroupOf('RP8', i440)) === '패전조' ? 1 : 0, 1);
  eq('8명 등판 차례 — 순서가 없으면 자리 순서', (S(rpAppearance(i224, null).seq)) === 'RP1,RP2,RP3,RP4,RP5,RP6,RP7,RP8' ? 1 : 0, 1);
  eq('8명 — 롱릴리프 안 순서만 따른다', (S(rpAppearance(i224, ['RP8', 'RP5', 'RP2', 'RP1']).seq)) === 'RP2,RP1,RP3,RP4,RP8,RP5,RP6,RP7' ? 1 : 0, 1);
  eq('6명 편성은 순서에 RP7 이 있어도 6자리만', (S(rpAppearance(4, ['RP7', 'RP2', 'RP1']).seq)) === 'RP2,RP1,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('2/2/2 → 2/2/3: 승리조 · 추격조는 정해 둔 차례, 롱릴리프(RP5 ~ 7)는 RP 번호 순',
    S(rpOrderOf({ bpcIdx: i223, rpOrder: ['RP2', 'RP1', 'RP4', 'RP3', 'RP6', 'RP5'], rpOrderBpc: '2/2/2' })) === 'RP2,RP1,RP4,RP3,RP5,RP6,RP7' ? 1 : 0, 1);
  eq('2/2/3 → 2/2/2 로 돌아오면 그 편성에서 정한 차례', (S(rpOrderOf({ bpcIdx: 4, rpOrder: ['RP2', 'RP1', 'RP4', 'RP3', 'RP6', 'RP5'], rpOrderBpc: '2/2/2' }))) === 'RP2,RP1,RP4,RP3,RP6,RP5' ? 1 : 0, 1);
  /* 7 · 8명 점수 — 시험용 가중치를 잠깐 꽂아서 (실제 표는 scripts/bullpen-weights.mjs 가 넣는다) */
  const keep = {};
  const put = (i, tab) => { keep[i] = RP_WEIGHTS[i]; RP_WEIGHTS[i] = tab; };
  const n8 = (v) => [v, v, v, v, v, v, v, v];
  put(i224, { '기본/기본': [0.5, 0.4, 0.3, 0.25, 0.2, 0.15, 0.1, 0.2], '적극/기본': n8(0.3), '기본/적극': n8(0.25), '적극/적극': n8(0.3) });
  put(i223, { '기본/기본': [0.5, 0.4, 0.3, 0.25, 0.25, 0.2, 0.2], '적극/기본': [0.4, 0.4, 0.3, 0.3, 0.3, 0.2, 0.2], '기본/적극': [0.5, 0.4, 0.3, 0.25, 0.25, 0.2, 0.2], '적극/적극': [0.4, 0.4, 0.3, 0.3, 0.3, 0.2, 0.2] });
  eq('가중치를 넣으면 그 편성이 준비됨 · 8명 고를 수 있음', (bpcReady(i224) ? 1 : 0) + (rpNReady(8) ? 10 : 0), 11);
  eq('인원 바꿀 때 갈 편성 — 2/2/2 → 8명 2/2/4 · 7명 2/2/3', (BPC[bpcFor(8, BPC[4])].label + ' ' + BPC[bpcFor(7, BPC[4])].label) === '2/2/4 2/2/3' ? 1 : 0, 1);
  /* 가중치가 있는 편성으로만 간다 — 8명 편성을 2/2/4 하나만 남기고 잠깐 비워 본다 */
  const others8 = bpcListOf(8).filter((i) => i !== i224);
  others8.forEach((i) => put(i, null));
  eq('가중치가 있는 편성으로만 간다 — 8명이 2/2/4 하나뿐이면 1/1/4 → 8명은 2/2/4', (BPC[bpcFor(8, BPC[0])].label) === '2/2/4' ? 1 : 0, 1);
  others8.forEach((i) => { RP_WEIGHTS[i] = keep[i]; delete keep[i]; });
  eq('… 다 있으면 인원이 가장 덜 바뀌는 편성 — 1/1/4 → 7명 1/2/4 · 8명 1/3/4', (BPC[bpcFor(7, BPC[0])].label + ' ' + BPC[bpcFor(8, BPC[0])].label) === '1/2/4 1/3/4' ? 1 : 0, 1);
  const relX = (id) => ({ id: id, role: '투수', position: '중계', cardType: '골든글러브', hand: '우', change: 90, stuff: 92, enhance: '9각성', sLvManual: true });
  const R8 = {}; RP_ALL.forEach((s, k) => { R8[s] = relX('r' + k); });
  const pk8 = (s) => R8[s] || null;
  const sd8 = { bpcIdx: i224, s95: '', s125: '' };
  const o8 = lineupOpts(sd8, 0);
  const one = lineupPit(R8.RP1, 'RP1', sd8, o8).total;
  let want8 = 0; RP_ALL.forEach((s) => { want8 += lineupPit(R8[s], s, sd8, o8).total * getRPWeight(i224, s, '기본/기본', null); });
  eq('8명 총점 — RP7 · RP8 도 가중치만큼 들어간다', calcLineupTotal(pk8, sd8, o8), Math.round(want8 * 100) / 100);
  const pk6 = (s) => (s === 'RP7' || s === 'RP8' ? null : pk8(s));
  eq('… 같은 선수를 6명 편성(2/2/2)에 두면 RP7 · RP8 은 안 센다 (빼고 센 것과 같다)', calcLineupTotal(pk8, { bpcIdx: 4, s95: '', s125: '' }, lineupOpts({ bpcIdx: 4 }, 0)), calcLineupTotal(pk6, { bpcIdx: 4, s95: '', s125: '' }, lineupOpts({ bpcIdx: 4 }, 0)));
  eq('중계 한 명 점수는 RP 번호 포특으로 (RP7 · RP8 은 RP5 · RP6 표와 같다)', POS_TRAIN.RP7 && JSON.stringify(POS_TRAIN.RP7) === JSON.stringify(POS_TRAIN.RP5) && JSON.stringify(POS_TRAIN.RP8) === JSON.stringify(POS_TRAIN.RP6) ? 1 : 0, 1);
  /* 세트덱 · 시너지 — 중계 8명이면 RP7 · RP8 은 세고 후보 BN5 · BN6 은 안 센다 */
  const bat = (id, ct) => ({ id: id, role: '타자', position: 'C', subPosition: 'C', cardType: ct, team: '기아', stars: 5, power: 80, accuracy: 80, eye: 80, patience: 80 });
  const imp = (id) => Object.assign(relX(id), { cardType: '임팩트', impactType: '구종마스터', team: '기아' });
  const pkS = (s) => ({ RP7: imp('i7'), RP8: imp('i8'), BN1: bat('b1', '임팩트'), BN5: bat('b5', '임팩트'), BN6: bat('b6', '임팩트') })[s] || null;
  const sdA = { bpcIdx: i224, teamName: '기아' }, sdB = { bpcIdx: 4, teamName: '기아' };
  computeLineupSetDeck(pkS, sdA); computeLineupSetDeck(pkS, sdB);
  eq('시너지 장수 — 8명: RP7 · RP8 + 후보 BN1 = 임팩트 3장 (BN5 · BN6 은 없는 칸)', sdA._synCounts['임팩트'], 3);
  eq('… 6명: 후보 BN1 · BN5 · BN6 = 3장 (RP7 · RP8 은 없는 자리)', sdB._synCounts['임팩트'], 3);
  eq('셋포 — 8명은 RP7 · RP8 카드 셋포가 들어간다', computeLineupSetDeck((s) => ({ RP7: imp('i7') })[s] || null, { bpcIdx: i224, teamName: '기아' }) > 0 ? 1 : 0, 1);
  eq('… 6명이면 RP7 카드는 셋포에 안 들어간다', computeLineupSetDeck((s) => ({ RP7: imp('i7') })[s] || null, { bpcIdx: 4, teamName: '기아' }), 0);
  const tried = { 224: RP_WEIGHTS[i224], 223: RP_WEIGHTS[i223] };
  Object.keys(keep).forEach((i) => { RP_WEIGHTS[i] = keep[i]; });
  eq('시험용 가중치를 되돌림 (실제 표로)', RP_WEIGHTS[i224] === keep[i224] && RP_WEIGHTS[i223] === keep[i223] && RP_WEIGHTS[i224] !== tried[224] && RP_WEIGHTS[i223] !== tried[223] ? 1 : 0, 1);
  eq('실제 표 — 중계 4 ~ 8명 편성 56가지 모두 가중치가 있다', BPC.filter((c, i) => bpcReady(i)).length, 56);
  /* 가중치가 없는 인원 — 7 · 8명 표를 잠깐 다 비워 본다 */
  const keep78 = {};
  [7, 8].forEach((n) => bpcListOf(n).forEach((i) => { keep78[i] = RP_WEIGHTS[i]; RP_WEIGHTS[i] = null; }));
  eq('가중치가 없는 인원으로는 못 간다 (-1)', bpcFor(7, BPC[4]) + bpcFor(8, BPC[4]), -2);
  eq('… 그 인원은 고를 수 없다', (rpNReady(7) ? 1 : 0) + (rpNReady(8) ? 1 : 0), 0);
  Object.keys(keep78).forEach((i) => { RP_WEIGHTS[i] = keep78[i]; });
  eq('… 되돌리면 다시 고를 수 있다', (rpNReady(7) ? 1 : 0) + (rpNReady(8) ? 1 : 0), 2);
}

console.log('[중계 4 · 5명 — 편성 16가지(40 ~ 55번) · 후보 7 · 8칸 · 11-10 보충 산정 가중치(지금 표 그대로) (2026-11-10 사용자 지정)]');
{
  const S = (a) => (a || []).join(',');
  const eqs = (n, g, w) => eq(n + (g === w ? '' : '  (got ' + g + ' · want ' + w + ')'), g === w ? 1 : 0, 1);   /* 글자 비교 */
  const ix = (lb) => BPC.findIndex((c) => c.label === lb);
  eq('예전 40편성은 번호 그대로 (저장된 bpcIdx) — 새 편성은 40 ~ 55', S(BPC.slice(0, 40).map((c) => bpcN(c))) === '6,6,6,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,7,7,7,7,7,7,8,8,8,8,8,8,8,8,8,8,8,8,8' && S(BPC.slice(40).map((c) => c.label)) === '1/1/2,1/2/1,1/3/0,2/1/1,2/2/0,3/1/0,1/1/3,1/2/2,1/3/1,1/4/0,2/1/2,2/2/1,2/3/0,3/1/1,3/2/0,4/1/0' ? 1 : 0, 1);
  eqs('후보 칸 BN1 ~ BN8 (후보 + 중계 = 12)', S(BN_ALL), 'BN1,BN2,BN3,BN4,BN5,BN6,BN7,BN8');
  eqs('4명 편성 자리 RP1 ~ RP4 · 후보 BN1 ~ BN8', S(rpSlotsOf(ix('2/2/0'))) + ' | ' + S(bnSlotsOf(ix('2/2/0'))), 'RP1,RP2,RP3,RP4 | BN1,BN2,BN3,BN4,BN5,BN6,BN7,BN8');
  eqs('5명 편성 자리 RP1 ~ RP5 · 후보 BN1 ~ BN7', S(rpSlotsOf(ix('3/2/0'))) + ' | ' + S(bnSlotsOf(ix('3/2/0'))), 'RP1,RP2,RP3,RP4,RP5 | BN1,BN2,BN3,BN4,BN5,BN6,BN7');
  eqs('4명 목록 순서', S(bpcListOf(4).map((i) => BPC[i].label)), '1/1/2,1/2/1,1/3/0,2/1/1,2/2/0,3/1/0');
  eqs('5명 목록 순서', S(bpcListOf(5).map((i) => BPC[i].label)), '1/1/3,1/2/2,1/3/1,1/4/0,2/1/2,2/2/1,2/3/0,3/1/1,3/2/0,4/1/0');
  eq('4 · 5명을 고를 수 있다', (rpNReady(4) ? 1 : 0) + (rpNReady(5) ? 1 : 0), 2);
  eqs('인원 바꿀 때 갈 편성 — 2/2/2 → 4명 2/2/0 · 5명 2/2/1', BPC[bpcFor(4, BPC[4])].label + ' ' + BPC[bpcFor(5, BPC[4])].label, '2/2/0 2/2/1');
  eqs('… 3/3/0 → 4명 3/1/0 · 5명 3/2/0, 1/1/4 → 4명 1/1/2 · 5명 1/1/3', [bpcFor(4, BPC[8]), bpcFor(5, BPC[8]), bpcFor(4, BPC[0]), bpcFor(5, BPC[0])].map((i) => BPC[i].label).join(' '), '3/1/0 3/2/0 1/1/2 1/1/3');
  /* 전술 조건 그대로 — 표에 고를 수 있는 조합만 */
  const keysOf = (lb) => Object.keys(RP_WEIGHTS[ix(lb)]).sort().join(',');
  eqs('1/1/2 — 기본/기본 · 적극/기본만 (추격조 1명 · 승리조 1명)', keysOf('1/1/2'), '기본/기본,적극/기본');
  eqs('3/2/0 — 여섯 조합 다', keysOf('3/2/0'), '기본/기본,기본/적극,분업/기본,분업/적극,적극/기본,적극/적극');
  eqs('2/2/0 — 분업 없음 (승리조 2명)', keysOf('2/2/0'), '기본/기본,기본/적극,적극/기본,적극/적극');
  eqs('4/1/0 분업: RP1 · RP2 승리조, RP3 셋업1, RP4 셋업2, RP5 추격조', ['RP1', 'RP2', 'RP3', 'RP4', 'RP5'].map((s) => slotGroupOf(s, ix('4/1/0'), true, null)).join(','), '승리조,승리조,셋업1,셋업2,패전조');
  /* 칸 수 · 합 — 조합마다 중계 인원만큼, 합은 10 − 선발 합 − 마무리 */
  let badN = 0, badSum = 0, combos = 0;
  BPC.forEach((c, i) => { if (i < 40) return; Object.entries(RP_WEIGHTS[i]).forEach(([k, v]) => { combos++; if (v.length !== bpcN(c)) badN++;
    const w = k.split('/')[0], pool = 10 - SP_MULT[w].reduce((a, b) => a + b, 0) - CP_MULT;
    if (Math.abs(v.reduce((a, b) => a + b, 0) - pool) > 0.006) badSum++; }); });
  eqs('새 조합 55개 · 칸 수 · 중계 합(1.85 · 1.90 · 2.05) 모두 맞음', [combos, badN, badSum].join(' '), '55 0 0');
  /* 보고서 값 몇 칸 (투수가중치_산정보고서_중계4·5명_20261110) */
  eqs('1/1/2 기본/기본 = 기준 1/1/4 앞 네 칸 (1.00 · 0.60 · 0.23 · 0.02)', S(RP_WEIGHTS[ix('1/1/2')]['기본/기본']), S(RP_WEIGHTS[0]['기본/기본'].slice(0, 4)));
  eq('2/2/0 기본/기본 추격조 1번째(RP3) 0.51', getRPWeight(ix('2/2/0'), 'RP3', '기본/기본'), 0.51);
  eqs('3/2/0 분업/기본 셋업2(RP3) 0.68 · 추격조 1번째(RP4) 0.57', getRPWeight(ix('3/2/0'), 'RP3', '분업/기본') + ' ' + getRPWeight(ix('3/2/0'), 'RP4', '분업/기본'), '0.68 0.57');
  eqs('1/3/0 적극/기본 — 추격조 1번째 0.94 > 승리조 1번째 0.81 (보고서 4-1, 계산 그대로)', getRPWeight(ix('1/3/0'), 'RP2', '적극/기본') + ' ' + getRPWeight(ix('1/3/0'), 'RP1', '적극/기본'), '0.94 0.81');
  eq('4명 편성에 RP5 는 없는 자리 (가중치 0)', getRPWeight(ix('2/2/0'), 'RP5', '기본/기본'), 0);
  /* 점수 — 4명 편성은 RP1 ~ RP4 만, RP5 · RP6 선수는 안 센다 */
  const relX = (id) => ({ id: id, role: '투수', position: '중계', cardType: '골든글러브', hand: '우', change: 90, stuff: 92, enhance: '9각성', sLvManual: true });
  const R = {}; RP_ALL.forEach((s, k) => { R[s] = relX('q' + k); });
  const pk = (s) => R[s] || null, i4 = ix('2/2/0');
  const sd4 = { bpcIdx: i4, s95: '', s125: '' }, o4 = lineupOpts(sd4, 0);
  let want = 0; rpSlotsOf(i4).forEach((s) => { want += lineupPit(R[s], s, sd4, o4).total * getRPWeight(i4, s, '기본/기본', null); });
  eq('4명 총점 — RP1 ~ RP4 만 가중치만큼', calcLineupTotal(pk, sd4, o4), Math.round(want * 100) / 100);
  const pk4 = (s) => (/^RP[5-8]$/.test(s) ? null : pk(s));
  eq('… RP5 ~ RP8 에 선수가 있어도 안 센다 (빼고 센 것과 같다)', calcLineupTotal(pk, sd4, o4), calcLineupTotal(pk4, sd4, o4));
  /* 세트덱 · 시너지 — 4명이면 후보 BN7 · BN8 도 센다, 6명이면 안 센다 */
  const bat = (id, ct) => ({ id: id, role: '타자', position: 'C', subPosition: 'C', cardType: ct, team: '기아', stars: 5, power: 80, accuracy: 80, eye: 80, patience: 80 });
  const pkS = (s) => ({ BN1: bat('b1', '임팩트'), BN7: bat('b7', '임팩트'), BN8: bat('b8', '임팩트'), RP5: Object.assign(relX('i5'), { cardType: '임팩트', impactType: '구종마스터', team: '기아' }) })[s] || null;
  const sdA = { bpcIdx: i4, teamName: '기아' }, sdB = { bpcIdx: 4, teamName: '기아' };
  const spA = computeLineupSetDeck(pkS, sdA), spB = computeLineupSetDeck(pkS, sdB);
  eq('시너지 장수 — 4명: 후보 BN1 · BN7 · BN8 = 임팩트 3장 (RP5 는 없는 자리)', sdA._synCounts['임팩트'], 3);
  eq('… 6명: 후보 BN1 + RP5 = 2장 (BN7 · BN8 은 없는 칸)', sdB._synCounts['임팩트'], 2);
  eq('셋포 — 4명은 후보 7 · 8번째 카드 셋포도 들어간다 (임팩트 7 × 3)', spA, 21);
  /* 연구소로 불러오기 — 후보는 6칸까지, 넘치면 알린다 (bcut) */
  const dex8 = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({ id: 'p' + k, dbId: null }));
  eq('연구소 불러오기 — 후보가 비면 bcut 0', labDeckSlots(dex8, {}).bcut, 0);
}

console.log('[편성을 바꿀 때 등판 차례 — RP 번호 구간이 같은 조만 정해 둔 차례, 바뀐 조는 RP 번호 순, 돌아오면 그대로 (2026-10-28 사용자 승인)]');
{
  const S = (a) => (a || []).join(',');
  const chase = ['RP1', 'RP2', 'RP3', 'RP6', 'RP5', 'RP4'];   /* 3/3/0 에서 추격조를 RP6 → RP5 → RP4 로 */
  const win = ['RP3', 'RP1', 'RP2', 'RP4', 'RP5', 'RP6'];     /* 3/3/0 에서 승리조를 RP3 → RP1 → RP2 로 */
  eq('정한 편성이 적혀 있지 않으면(이 규칙 전 덱) 그대로 — 저장된 덱 점수 그대로', rpOrderOf({ bpcIdx: 0, rpOrder: chase }) === chase ? 1 : 0, 1);
  eq('정한 편성 그대로면 그대로', rpOrderOf({ bpcIdx: 8, rpOrder: chase, rpOrderBpc: '3/3/0' }) === chase ? 1 : 0, 1);
  eq('순서가 없으면 null', rpOrderOf({ bpcIdx: 8, rpOrderBpc: '3/3/0' }) === null ? 1 : 0, 1);
  eq('모르는 편성 이름이면 그대로', rpOrderOf({ bpcIdx: 0, rpOrder: chase, rpOrderBpc: '9/9/9' }) === chase ? 1 : 0, 1);
  eq('3/3/0 → 1/1/4 — 롱릴리프(RP3~6)는 3/3/0 에 없던 구간이라 RP 번호 순', S(rpOrderOf({ bpcIdx: 0, rpOrder: chase, rpOrderBpc: '3/3/0' })) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('… 예전에는 옛 추격조 앞뒤가 롱릴리프에 섞였다', S(rpAppearance(0, chase).seq) === 'RP1,RP2,RP3,RP6,RP5,RP4' ? 1 : 0, 1);
  eq('3/3/0 → 3/2/1 — 승리조(RP1~3)는 구간이 같아 그대로, 나머지는 RP 번호 순', S(rpOrderOf({ bpcIdx: 7, rpOrder: win, rpOrderBpc: '3/3/0' })) === 'RP3,RP1,RP2,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('3/3/0 → 2/1/3 — 롱릴리프(RP4~6)가 옛 추격조와 같은 구간이라 그 앞뒤를 쓴다', S(rpOrderOf({ bpcIdx: 3, rpOrder: chase, rpOrderBpc: '3/3/0' })) === 'RP1,RP2,RP3,RP6,RP5,RP4' ? 1 : 0, 1);
  eq('3/3/0 으로 돌아오면 정해 둔 차례 그대로', rpOrderOf({ bpcIdx: 8, rpOrder: win, rpOrderBpc: '3/3/0' }) === win ? 1 : 0, 1);
  /* 배율 · 총점 — 바뀐 조는 순서 없는 것과 같은 배율 */
  const sdW = { bpcIdx: 4, rpOrder: win, rpOrderBpc: '3/3/0' };
  let same = 1;
  for (const s of ['RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6']) for (const tac of ['기본', '적극'])
    if (getRPWeight(4, s, tac, rpOrderOf(sdW)) !== getRPWeight(4, s, tac, null)) same = 0;
  eq('3/3/0 → 2/2/2 — 세 조 모두 구간이 바뀌어 배율이 순서 없는 것과 같다', same, 1);
  eq('lineupOpts 도 편성에 맞춘 차례를 싣는다', S(lineupOpts({ bpcIdx: 0, rpOrder: chase, rpOrderBpc: '3/3/0' }, 0).rpOrder) === 'RP1,RP2,RP3,RP4,RP5,RP6' ? 1 : 0, 1);
  eq('lineupOpts — 정한 편성 그대로면 저장된 차례', S(lineupOpts({ bpcIdx: 8, rpOrder: win, rpOrderBpc: '3/3/0' }, 0).rpOrder) === S(win) ? 1 : 0, 1);
  const relA = { id: 'ra', role: '투수', position: '중계', cardType: '골든글러브', hand: '우', change: 90, stuff: 92, enhance: '9각성', sLvManual: true };
  const pk = (s) => (s === 'RP4' ? relA : null);
  const sdL = { bpcIdx: 0, rpOrder: chase, rpOrderBpc: '3/3/0' };
  const tA = lineupPit(relA, 'RP4', sdL, lineupOpts(sdL, 0)).total;
  const long2 = RP_WEIGHTS[0]['기본/기본'][3], long4 = RP_WEIGHTS[0]['기본/기본'][5];   /* 1/1/4 롱릴리프 2번째 · 4번째 칸 */
  eq('1/1/4 — RP4 는 RP 번호 순대로 롱릴리프 2번째 칸', getRPWeight(0, 'RP4', '기본', rpOrderOf(sdL)), long2);
  eq('… 예전에는 옛 추격조 앞뒤 때문에 4번째 칸이었다', getRPWeight(0, 'RP4', '기본', chase), long4);
  eq('… 두 칸은 값이 달라 차이가 보인다', long2 !== long4 ? 1 : 0, 1);
  eq('1/1/4 — 총점도 RP4 를 롱릴리프 2번째 칸으로 센다', calcLineupTotal(pk, sdL, lineupOpts(sdL, 0)), Math.round(tA * long2 * 100) / 100);
}

console.log('');
console.log('[셋업1 · 셋업2 — 승리조 3명 + 분업일 때 그 조에서 2 · 3번째로 나오는 투수 (2026-10-15 사용자 확인)]');
{
  const ord = ['RP3', 'RP1', 'RP2'];
  const R = (s, bi, split, o) => slotGroupOf(s, bi, split, o);
  eq('분업 3/3/0 · 순서를 RP3 → RP1 → RP2 로 — RP3 승리조 · RP1 셋업1 · RP2 셋업2', R('RP3', 8, true, ord) === '승리조' && R('RP1', 8, true, ord) === '셋업1' && R('RP2', 8, true, ord) === '셋업2' ? 1 : 0, 1);
  eq('분업이 아니면 승리조 셋 다 승리조 (인게임 감독실에 셋업맨이라 떠도 스킬에선 승리조)', ['RP1', 'RP2', 'RP3'].every((s) => R(s, 8, false, ord) === '승리조') ? 1 : 0, 1);
  eq('승리조가 3명이 아니면 분업이 켜져 있어도 셋업이 없다 (2/2/2)', ['RP1', 'RP2'].every((s) => R(s, 4, true, ['RP2', 'RP1']) === '승리조') ? 1 : 0, 1);
  eq('1/4/1 도 마찬가지', R('RP1', 10, true, null) === '승리조' ? 1 : 0, 1);
  eq('3/1/2 · 3/2/1 도 같은 규칙', R('RP2', 6, true, null) === '셋업1' && R('RP3', 7, true, null) === '셋업2' && R('RP1', 7, true, null) === '승리조' ? 1 : 0, 1);
  eq('추격조 · 롱릴리프 · 마무리 · 선발은 순서와 상관없다', R('RP4', 8, true, ord) === '패전조' && R('RP6', 6, true, null) === '롱릴리프' && R('CP', 8, true, ord) === '마무리' && R('SP1', 8, true, ord) === '선발' ? 1 : 0, 1);
  eq('추격조 순서를 바꿔도 승리조 역할은 그대로', R('RP2', 8, true, ['RP6', 'RP5', 'RP4']) === '셋업1' ? 1 : 0, 1);
  /* 스킬 변형 안내 — 순서를 따라간다 */
  const H = (nm, s, o) => skillSlotHint(nm, slotGroupOf(s, 8, true, o), '중계');
  eq('셋업1(RP1)에 수호신(셋업2) → 셋업1 변형을 안내', H('수호신(셋업2)', 'RP1', ord) === '수호신(셋업1)' ? 1 : 0, 1);
  eq('셋업2(RP2)에 수호신(셋업2) → 맞음', H('수호신(셋업2)', 'RP2', ord) === '' ? 1 : 0, 1);
  eq('분업 1번째(RP3)에 수호신(셋업1) → 승리조 변형을 안내', H('수호신(셋업1)', 'RP3', ord) === '수호신(승리조)' ? 1 : 0, 1);
  eq('분업 1번째(RP3)에 기선제압(셋업/마무리) → 셋업제외 변형을 안내', H('기선제압(셋업/마무리)', 'RP3', ord) === '기선제압(셋업제외불펜)' ? 1 : 0, 1);
  eq('셋업1 에 기선제압(셋업/마무리) → 맞음', H('기선제압(셋업/마무리)', 'RP1', ord) === '' ? 1 : 0, 1);
  eq('셋업2 에 기선제압(셋업제외불펜) → 셋업 변형을 안내', H('기선제압(셋업제외불펜)', 'RP2', ord) === '기선제압(셋업/마무리)' ? 1 : 0, 1);
  eq('긴급투입(필승조/마무리) 는 승리조 · 셋업 어디서나 맞음', ['RP1', 'RP2', 'RP3'].every((s) => H('긴급투입(필승조/마무리)', s, ord) === '') ? 1 : 0, 1);
  eq('순서를 바꾸면 안내도 따라간다 — RP1 을 1번째로 올리면 수호신(셋업1) 은 승리조 변형을 안내', H('수호신(셋업1)', 'RP1', ['RP1', 'RP3', 'RP2']) === '수호신(승리조)' ? 1 : 0, 1);
  eq('분업이 아니면 수호신(셋업1) → 승리조 변형을 안내', skillSlotHint('수호신(셋업1)', slotGroupOf('RP2', 8, false, null), '중계') === '수호신(승리조)' ? 1 : 0, 1);
  eq('분업을 켜도 배율 · 전술 판정의 조(rpGroupOf)는 승리조 그대로', ['RP1', 'RP2', 'RP3'].every((s) => rpGroupOf(s, 8) === '승리조') ? 1 : 0, 1);
}

console.log('\n[중계 전술 나누기] 승리조(기본 · 적극 · 분업) · 추격조(기본 · 적극)를 따로 — 2026-10-19');
{
  const K = (sd) => rpTactic(sd) + '/' + rpChaseTactic(sd);
  /* 옛 덱(rpActive 하나가 두 조에 함께)은 전과 같은 조합으로 읽는다 — 그래서 옛 덱 점수는 그대로다 */
  eq('옛 덱: 아무것도 없으면 기본/기본', K({}) === '기본/기본' ? 1 : 0, 1);
  eq('옛 덱: rpActive → 적극/적극', K({ rpActive: true }) === '적극/적극' ? 1 : 0, 1);
  eq('옛 덱: 분업 → 분업/기본', K({ isWinSplit: true, bpcIdx: 6 }) === '분업/기본' ? 1 : 0, 1);
  eq('옛 덱: 분업 + rpActive → 분업/기본 (전에도 추격조는 안 받았다)', K({ isWinSplit: true, rpActive: true, bpcIdx: 6 }) === '분업/기본' ? 1 : 0, 1);
  eq('옛 덱: 2/4/0 + 분업 + rpActive → 적극/적극', K({ isWinSplit: true, rpActive: true, bpcIdx: 9 }) === '적극/적극' ? 1 : 0, 1);
  /* 새 칸이 있으면 새 칸이 이긴다 */
  eq('새 칸: 승리조 적극 + 추격조 기본', K({ rpWinActive: true, rpChaseActive: false }) === '적극/기본' ? 1 : 0, 1);
  eq('새 칸: 옛 rpActive 가 남아 있어도 새 칸대로', K({ rpActive: true, rpWinActive: false, rpChaseActive: true }) === '기본/적극' ? 1 : 0, 1);
  eq('새 칸: 분업 + 추격조 적극', K({ isWinSplit: true, bpcIdx: 7, rpChaseActive: true }) === '분업/적극' ? 1 : 0, 1);
  eq('새 칸: 승리조 2명 편성에서는 분업이 안 걸린다', K({ isWinSplit: true, bpcIdx: 4, rpWinActive: false, rpChaseActive: true }) === '기본/적극' ? 1 : 0, 1);
  eq('rpTacKey 는 두 조를 / 로', rpTacKey({ rpWinActive: true, rpChaseActive: false }) === '적극/기본' ? 1 : 0, 1);
  eq('옛 이름 → 표 열쇠', [rpTacNorm('기본'), rpTacNorm('적극'), rpTacNorm('분업'), rpTacNorm('기본/적극'), rpTacNorm('')].join(',') === '기본/기본,적극/적극,분업/기본,기본/적극,기본/기본' ? 1 : 0, 1);
  eq('화면 이름: 두 조가 같으면 한 단어', rpTacLabel({ rpActive: true }) === '적극' && rpTacLabel({}) === '기본' ? 1 : 0, 1);
  eq('화면 이름: 다르면 두 조를 다', rpTacLabel({ rpWinActive: true, rpChaseActive: false }) === '승리조 적극 · 추격조 기본' ? 1 : 0, 1);
  eq('화면 이름: 분업', rpTacLabel({ isWinSplit: true, bpcIdx: 6 }) === '분업' && rpTacLabel({ isWinSplit: true, bpcIdx: 7, rpChaseActive: true }) === '분업 · 추격조 적극' ? 1 : 0, 1);
  eq('화면 이름: 추격조 1명(3/1/2)이면 추격조 적극이 안 걸린다', rpTacLabel({ isWinSplit: true, bpcIdx: 6, rpChaseActive: true }) === '분업' ? 1 : 0, 1);

  /* 가중치 — 옛 이름은 같은 조합의 값과 같고, 모든 조합에서 중계 합 · 투수 합이 맞는다 */
  const RPS6 = ['RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6'];
  const sumK = (bi, k) => Math.round(RPS6.reduce((t, sl) => t + getRPWeight(bi, sl, k), 0) * 1000) / 1000;
  let sameOld = 0, sums = 0, tot10 = 0, nonneg = 0, cnt = 0;
  for (let bi = 0; bi < 11; bi++) {
    const w3 = [6, 7, 8].indexOf(bi) >= 0;
    if (RPS6.every((x) => getRPWeight(bi, x, '기본') === getRPWeight(bi, x, '기본/기본') && getRPWeight(bi, x, '적극') === getRPWeight(bi, x, '적극/적극')
      && getRPWeight(bi, x, '분업') === getRPWeight(bi, x, w3 ? '분업/기본' : '기본/기본'))) sameOld++;
    /* 게임에서 고를 수 있는 조합만 (승리조 적극 1명 · 분업 3명 · 추격조 적극 2명부터, 11-02 정정) */
    const combos = ['기본/기본', '적극/기본', '기본/적극', '적극/적극', '분업/기본', '분업/적극'].filter((k) => winTacOk(BPC[bi], k.split('/')[0]) && chaseTacOk(BPC[bi], k.split('/')[1]));
    combos.forEach((k) => {
      cnt++;
      const win = k.split('/')[0], want = Math.round((10 - sumSP(win) - CP_MULT) * 1000) / 1000;
      if (sumK(bi, k) === want) sums++;
      const t = Math.round((sumSP(win) + sumK(bi, k) + CP_MULT) * 1000) / 1000;
      if (t === 10) tot10++;
      if (RPS6.every((x) => getRPWeight(bi, x, k) >= 0)) nonneg++;
    });
  }
  eq('옛 이름(기본 · 적극 · 분업) = 같은 조합 값 (편성 11종)', sameOld, 11);
  eq('중계 합 = 10 − 선발 합 − 마무리 (조합 ' + cnt + '개)', sums, cnt);
  eq('투수 합 10', tot10, cnt);
  eq('음수 가중치 없음', nonneg, cnt);
  /* 보고서 값 몇 칸 — 표를 보고서(투수 가중치 11-05 틀 · 선발 7.30)에서 그대로 뽑았는지 */
  eq('2/2/2 적극/기본 추격조 1번째(RP3) 0.41', getRPWeight(4, 'RP3', '적극/기본'), 0.41);
  eq('2/2/2 기본/적극 추격조 1번째(RP3) 0.25', getRPWeight(4, 'RP3', '기본/적극'), 0.25);
  /* 1/1/4 는 추격조 1명이라 추격조 적극을 못 고른다 — 표에서 뺐고, 물으면 기본/기본 값 (2026-10-29). 승리조 적극(적극/기본)은 11-02 정정으로 있다 */
  eq('1/1/4 기본/적극은 표에 없고 적극/기본은 있다', RP_WEIGHTS[0]['기본/적극'] === undefined && Array.isArray(RP_WEIGHTS[0]['적극/기본']) ? 1 : 0, 1);
  eq('1/1/4 기본/적극을 물으면 기본/기본 (RP3 = 롱릴리프 1번째 칸)', getRPWeight(0, 'RP3', '기본/적극'), RP_WEIGHTS[0]['기본/기본'][2]);
  eq('2/1/3 적극/적극을 물으면 적극/기본 (추격조만 기본으로)', getRPWeight(3, 'RP3', '적극/적극'), getRPWeight(3, 'RP3', '적극/기본'));
  eq('3/3/0 분업/적극 추격조 3번째(RP6) 0.06', getRPWeight(8, 'RP6', '분업/적극'), 0.06);
  eq('3/3/0 적극/기본 추격조 2번째(RP5) 0.04', getRPWeight(8, 'RP5', '적극/기본'), 0.04);
  eq('분업/적극 도 승리조는 분업/기본과 0.02 안 (3/2/1)', ['RP1', 'RP2', 'RP3'].every((x) => Math.abs(getRPWeight(7, x, '분업/적극') - getRPWeight(7, x, '분업/기본')) <= 0.02 + 1e-9) ? 1 : 0, 1);
  eq('분업이 없는 편성의 분업/적극 → 기본/적극', getRPWeight(4, 'RP3', '분업/적극'), getRPWeight(4, 'RP3', '기본/적극'));
  /* 추격조 적극: 승리조 칸은 거의 그대로(반올림 차이 0.02 까지), 추격조 1번째 몫이 뒤로 넘어간다 */
  let chaseMoveMax = 0;
  let chaseMoveMax45 = 0;
  BPC.forEach((c, bi) => { const t = RP_WEIGHTS[bi]; if (!t) return; ['기본', '적극', '분업'].forEach((w) => { const a = t[w + '/기본'], b = t[w + '/적극']; if (a && b) for (let k = 0; k < c.w; k++) { const d = Math.abs(a[k] - b[k]); if (bpcN(c) >= 6) chaseMoveMax = Math.max(chaseMoveMax, d); else chaseMoveMax45 = Math.max(chaseMoveMax45, d); } }); });
  eq('추격조 적극은 승리조 칸을 거의 안 바꾼다 (중계 6 ~ 8명 편성, 차이 0.04 이하 — 11-05 틀은 중계 합 안에서 다시 나눠 승1 이 0.03 ~ 0.04 오르는 편성이 있다)', chaseMoveMax <= 0.04 + 1e-9 ? 1 : 0, 1);
  eq('… 중계 4 · 5명 편성은 0.05 이하 (롱릴리프 0명 2/2/0 · 2/3/0 은 추격조 몫이 커서 승1 이 0.05 까지 오른다 — 11-10 보충 산정)', chaseMoveMax45 <= 0.05 + 1e-9 ? 1 : 0, 1);
  eq('추격조 적극은 추격조 1번째 몫을 줄인다 (2/2/2)', getRPWeight(4, 'RP3', '기본/적극') < getRPWeight(4, 'RP3', '기본/기본') ? 1 : 0, 1);
  /* 등판 순서를 바꾸면 새 조합 배율도 차례를 따라간다 — 2/2/2 에서 추격조 RP4 를 1번째로 */
  eq('순서를 따른다: 2/2/2 기본/적극에서 RP4 가 추격조 1번째면 추격조 1번째 칸', getRPWeight(4, 'RP4', '기본/적극', ['RP1', 'RP2', 'RP4', 'RP3']), RP_WEIGHTS[4]['기본/적극'][2]);

  /* 능력치 보너스 — 승리조 적극 +1 · 분업 +2 · 추격조 적극 +1. 롱릴리프 · 마무리 · 선발은 없음 */
  const rp2 = { role: "투수", position: "중계", cardType: "시즌", stars: 5 };
  const wOnly = { bpcIdx: 4, s95: "", s125: "", rpWinActive: true, rpChaseActive: false };
  const cOnly = { bpcIdx: 4, s95: "", s125: "", rpWinActive: false, rpChaseActive: true };
  eq('승리조 적극: 승리조 RP1 +1', calcSDBonus(rp2, "RP1", wOnly, 0).tac, 1);
  eq('승리조 적극: 추격조 RP3 은 0', calcSDBonus(rp2, "RP3", wOnly, 0).tac, 0);
  eq('추격조 적극: 승리조 RP1 은 0', calcSDBonus(rp2, "RP1", cOnly, 0).tac, 0);
  eq('추격조 적극: 추격조 RP3 · RP4 +1', calcSDBonus(rp2, "RP3", cOnly, 0).tac + calcSDBonus(rp2, "RP4", cOnly, 0).tac, 2);
  eq('추격조 적극: 롱릴리프 RP5 는 0', calcSDBonus(rp2, "RP5", cOnly, 0).tac, 0);
  const splitChase = { bpcIdx: 7, s95: "", s125: "", isWinSplit: true, rpChaseActive: true };   /* 3/2/1 — 추격조 2명이라 추격조 적극을 고를 수 있다 */
  eq('분업 + 추격조 적극: 승리조 +2', calcSDBonus(rp2, "RP2", splitChase, 0).tac, 2);
  eq('분업 + 추격조 적극: 추격조(RP4) +1', calcSDBonus(rp2, "RP4", splitChase, 0).tac, 1);
  eq('분업 + 추격조 적극: 롱릴리프(RP6) 0', calcSDBonus(rp2, "RP6", splitChase, 0).tac, 0);

  /* 라인업 총점 — 새 칸으로 옛 전술을 똑같이 적으면 점수도 같다. 선발 배율은 승리조 전술만 따른다 */
  const mkR = (n, o) => Object.assign({ name: n, role: '투수', position: '중계', cardType: '골든글러브', team: '기아',
    year: '2024', hand: '우', stars: 5, change: 140 + n.length, stuff: 135, enhance: '9각성' }, o || {});
  const mkS = (n) => Object.assign(mkR(n), { position: '선발', change: 150, stuff: 148 });
  const pen = { SP1: mkS('선1'), SP2: mkS('선22'), RP1: mkR('가'), RP2: mkR('나나'), RP3: mkR('다다다'), RP4: mkR('라'), RP5: mkR('마마'), RP6: mkR('바바바') };
  const pk = (sl) => pen[sl] || null;
  const T = (sd) => calcLineupTotal(pk, sd, lineupOpts(sd, 0));
  const base = { teamName: '기아', bpcIdx: 4 };
  eq('총점: 옛 적극 = 새 칸 적극/적극', T(Object.assign({}, base, { rpActive: true })), T(Object.assign({}, base, { rpWinActive: true, rpChaseActive: true })), 1e-9);
  eq('총점: 옛 분업 = 새 칸 분업/기본 (3/3/0)', T({ teamName: '기아', bpcIdx: 8, isWinSplit: true }), T({ teamName: '기아', bpcIdx: 8, isWinSplit: true, rpWinActive: false, rpChaseActive: false }), 1e-9);
  eq('총점: 추격조 전술이 바뀌면 점수도 바뀐다', T(Object.assign({}, base, { rpChaseActive: true, rpWinActive: false })) !== T(base) ? 1 : 0, 1);
  const o3 = lineupOpts({ bpcIdx: 4, rpWinActive: false, rpChaseActive: true }, 0);
  eq('lineupOpts: 추격조만 적극이면 선발 배율은 기본', (o3.tactic === '기본' && o3.chase === '적극') ? 1 : 0, 1);
}

/* ═══ v1.1 제구 반영 — 새 점수 (2026-10-21) ═══
   위 시험들은 구버전(v10)으로 돌았다. 여기서는 새 기준(v11)을 보고, 같은 경우를 구버전으로 돌리면 예전 값이 나오는지도 함께 본다 */
console.log('\n[v1.1 제구 반영 — 새 점수]');
__setScoreVer('v11');
{
  /* 가중치 — 합 2.40 그대로, 제구 0.25 */
  const ws = getPW('선발'), wr = getPW('중계'), wc = getPW('마무리');
  eq('선발 가중치 합 2.40', ws.c + ws.s + ws.ctl, 2.4, 1e-9);
  eq('불펜 가중치 합 2.40', wr.c + wr.s + wr.ctl, 2.4, 1e-9);
  eq('선발 변화 1.00', ws.c, 1.0); eq('선발 구위 1.15', ws.s, 1.15); eq('선발 제구 0.25', ws.ctl, 0.25);
  eq('중계 변화 0.90', wr.c, 0.9); eq('중계 구위 1.25', wr.s, 1.25);
  eq('마무리 = 중계 가중치', (wc.c === wr.c && wc.s === wr.s && wc.ctl === wr.ctl) ? 1 : 0, 1);
  eq('구버전 가중치는 그대로 (변화 1.05 · 구위 1.35 · 제구 0)', withScoreVer('v10', () => { const w = getPW('선발'); return w.c * 100 + w.s * 10 + w.ctl; }), 105 + 13.5, 1e-9);
  eq('withScoreVer 뒤에는 새 기준으로 돌아온다', getPW('선발').ctl, 0.25);

  /* 스킬표 */
  eq('마무리 소방수 Lv6 23.31', getSkillScore('소방수', 6, '마무리'), 23.31);
  eq('구버전 마무리 소방수 Lv6 25.31 (그대로)', withScoreVer('v10', () => getSkillScore('소방수', 6, '마무리')), 25.31);
  eq('중계 마당쇠(불펜) Lv6 28.08', getSkillScore('마당쇠(불펜)', 6, '중계'), 28.08);
  eq('전천후 Lv6 선발 15.05', getSkillScore('전천후', 6, '선발'), 15.05);
  eq('전천후 Lv6 중계 17.05', getSkillScore('전천후', 6, '중계'), 17.05);
  eq('전천후 Lv6 마무리 15.05', getSkillScore('전천후', 6, '마무리'), 15.05);
  eq('타자 빅게임헌터 Lv8 25.6 (표 오타 27.60 바로잡음)', getSkillScore('빅게임헌터', 8, '타자'), 25.6);
  /* 투수 빅게임헌터: 구위 · 제구 +레벨, 모든 능력치 +5/5/6/6/7/7 — 표의 Lv9 · 10 은 1점씩 낮아 공식대로 (2026-10-22) */
  [[5, 19], [8, 25.6], [9, 29.4], [10, 30.8]].forEach(([lv, v]) => eq('선발 빅게임헌터 Lv' + lv, getSkillScore('빅게임헌터', lv, '선발'), v));
  [[5, 19.5], [8, 26.4], [9, 30.3], [10, 31.8]].forEach(([lv, v]) => { eq('중계 빅게임헌터 Lv' + lv, getSkillScore('빅게임헌터', lv, '중계'), v); eq('마무리 빅게임헌터 Lv' + lv, getSkillScore('빅게임헌터', lv, '마무리'), v); });
  eq('타자 패기(임팩) Lv6 9.6 (발동 50%)', getSkillScore('패기(임팩)', 6, '타자'), 9.6);
  eq('타자 패기(임팩) Lv9 는 없음', getSkillScore('패기(임팩)', 9, '타자'), 0);
  eq('새 스킬 우타해결사(우타) Lv6 24.9', getSkillScore('우타해결사(우타)', 6, '타자'), 24.9);
  eq('새 스킬 클린업 트리오(타순O) Lv6 22.34', getSkillScore('클린업 트리오(타순O)', 6, '타자'), 22.34);
  eq('띄어쓰기 없이 써도 찾는다 (클린업트리오(타순O))', getSkillScore('클린업트리오(타순O)', 6, '타자'), 22.34);
  eq('중계 원투펀치(배치X) = 새 선발 값', getSkillScore('원투펀치(배치X)', 6, '중계'), getSkillScore('원투펀치(배치X)', 6, '선발'));
  eq('불펜 좌승사자(좌투) Lv6 14.06 (계승)', getSkillScore('좌승사자(좌투)', 6, '중계'), 14.06);
  eq('선발 좌승사자(좌투) Lv6 27.92', getSkillScore('좌승사자(좌투)', 6, '선발'), 27.92);
  eq('포수리드 개인 점수 Lv6 6', getSkillScore('포수리드', 6, '타자'), 6);
  eq('새 표가 구버전 표의 스킬 이름을 다 갖고 있다', ['타자', '선발', '중계', '마무리'].every((c) => Object.keys(DEFAULT_SKILLS[c])
    .filter((k) => Array.isArray(DEFAULT_SKILLS[c][k])).every((k) => Array.isArray(SKILLS_V11[c][k]))) ? 1 : 0, 1);
  eq('국대 전용 스킬 레벨 상한은 v11 에서도 6', maxSkillLv('황금세대', '타자'), 6);
  eq('새 스킬 레벨 상한 10', maxSkillLv('우타해결사(우타)', '타자'), 10);
  /* 백투백 홈런 — 2026-11-14 사용자 지정 점수로 먼저 넣음. 처음 이름 '백투백히터'는 잘못 넣은 것 — 2026-11-18 인게임 이름으로 바로잡음 */
  [[5, 5.83], [6, 8.23], [7, 8.23], [8, 10.8], [9, 10.8], [10, 13.2]].forEach(([lv, v]) => eq('타자 백투백 홈런 Lv' + lv, getSkillScore('백투백 홈런', lv, '타자'), v));
  eq('백투백 홈런 레벨 상한 10', maxSkillLv('백투백 홈런', '타자'), 10);
  eq('백투백 홈런은 메이저 (2026-11-15 사용자 확인)', MAJOR_V11['타자']['백투백 홈런'] ? 1 : 0, 1);
  eq('구버전 백투백 홈런 Lv6 = 새 표 값 8.23 (옛 표에 없는 스킬)', withScoreVer('v10', () => getSkillScore('백투백 홈런', 6, '타자')), 8.23);
  eq('백투백 홈런은 타자 표에만', ['선발', '중계', '마무리'].some((c) => SKILLS_V11[c]['백투백 홈런']) ? 0 : 1, 1);
  /* 옛 이름(백투백히터)으로 저장된 덱도 그대로 — 점수는 별칭으로 잇고, 선수 줄은 새 이름으로 정리한다 */
  eq('표에 옛 이름 줄은 없다', SKILLS_V11['타자']['백투백히터'] ? 0 : 1, 1);
  [[5, 5.83], [6, 8.23], [7, 8.23], [8, 10.8], [9, 10.8], [10, 13.2]].forEach(([lv, v]) => eq('옛 이름 백투백히터 Lv' + lv + ' 도 같은 점수', getSkillScore('백투백히터', lv, '타자'), v));
  eq('옛 이름 구버전 점수도 같음', withScoreVer('v10', () => getSkillScore('백투백히터', 6, '타자')), 8.23);
  eq('옛 이름 레벨 상한도 10', maxSkillLv('백투백히터', '타자'), 10);
  eq('띄어쓰기 없는 이름도 같은 스킬', canonSkillName('백투백홈런', '타자') === '백투백 홈런' ? 1 : 0, 1);
  eq('띄어쓰기 없는 이름 점수', getSkillScore(canonSkillName('백투백홈런', '타자'), 8, '타자'), 10.8);
  eq('저장된 옛 이름은 새 이름으로 정리 (직접 넣은 레벨은 그대로)', (() => { const o = normPlayerSkills({ role: '타자', cardType: '시그니처', sLvManual: true, skill2: '백투백히터', s2Lv: 6 }); return o.skill2 === '백투백 홈런' && o.s2Lv === 6 ? 1 : 0; })(), 1);
  eq('새 이름은 손대지 않는다', (() => { const p = { role: '타자', cardType: '시그니처', sLvManual: true, skill2: '백투백 홈런', s2Lv: 6 }; return normPlayerSkills(p) === p ? 1 : 0; })(), 1);
  eq('타자 표는 Lv6 점수 내림차순 그대로 (포수리드(버프포함) 뒤 0점 줄 빼고)', (() => { const t = SKILLS_V11['타자']; const ks = Object.keys(t); const end = ks.indexOf('포수리드(버프포함)'); for (let i = 1; i < end; i++) if (t[ks[i]][1] > t[ks[i - 1]][1] + 1e-9) return 0; return 1; })(), 1);

  /* 강화 · 각성 제구 */
  eq('제구 강화 = 정확 강화 (골글 10강)', getEnhVal('골든글러브', '제구', '10강'), getEnhVal('골든글러브', '정확', '10강'));
  eq('골글 제구 1각성 25 (정확은 27)', getEnhVal('골든글러브', '제구', '1각성'), 25);
  eq('골글 제구 2각성 27', getEnhVal('골든글러브', '제구', '2각성'), 27);
  eq('골글 제구 9각성 31', getEnhVal('골든글러브', '제구', '9각성'), 31);
  eq('시그 제구 5각성 27', getEnhVal('시그니처', '제구', '5각성'), 27);
  eq('국대 제구 8각성 28', getEnhVal('국가대표', '제구', '8각성'), 28);
  eq('임팩트 제구 9각성 17', getEnhVal('임팩트', '제구', '9각성'), 17);
  eq('라이브 제구 9각성 = 10강 24 (각성 없음)', getEnhVal('라이브', '제구', '9각성'), 24);

  /* 투수 점수 */
  const sp = { role: '투수', position: '선발', cardType: '시즌', change: 100, stuff: 110, control: 90, hand: '우' };
  const rp = Object.assign({}, sp, { position: '중계' });
  eq('선발 = 변화 1.00 + 구위 1.15 + 제구 0.25', calcPit(sp, {}, null).total, 100 + 126.5 + 22.5, 1e-9);
  eq('중계 = 변화 0.90 + 구위 1.25 + 제구 0.25', calcPit(rp, {}, null).total, 90 + 137.5 + 22.5, 1e-9);
  eq('구버전 선발 = 변화 1.05 + 구위 1.35 (제구 없음)', withScoreVer('v10', () => calcPit(sp, {}, null).total), 105 + 148.5, 1e-9);
  eq('제구 값을 돌려준다', calcPit(sp, {}, null).control, 90);
  const lefty = Object.assign({}, sp, { hand: '좌' });
  eq('좌완 가산 없음', calcPit(lefty, {}, null).total, calcPit(sp, {}, null).total, 1e-9);
  eq('구버전은 좌완 +1 그대로', withScoreVer('v10', () => calcPit(lefty, {}, null).total - calcPit(sp, {}, null).total), 1, 1e-9);
  const more = Object.assign({}, sp, { specControl: 4 });
  eq('제구 훈련 6 · 특훈 4 → +2.5', calcPit(more, { trainCtl: 6 }, null).total - calcPit(sp, {}, null).total, 2.5, 1e-9);
  eq('구버전은 제구 훈련 · 특훈을 안 센다', withScoreVer('v10', () => calcPit(more, { trainCtl: 6 }, null).total - calcPit(sp, {}, null).total), 0, 1e-9);
  /* 전술 · 팀버프 */
  const tac = (pl) => calcPit(pl, {}, { c: 0, s: 0, ctl: 0, tac: 2 }).total - calcPit(pl, {}, null).total;
  eq('분업 +2 = 2 x 2.40 (제구 포함)', tac(rp), 4.8, 1e-9);
  eq('구버전 분업 +2 도 4.80', withScoreVer('v10', () => tac(rp)), 4.8, 1e-9);
  const buff = (pl, lv) => calcPit(pl, {}, { c: 0, s: 0, ctl: 0, _sdState: { catchLead: lv } }).total - calcPit(pl, {}, null).total;
  /* 포수리드 팀버프는 v1.1 산정근거의 '아군 강화 0.9배' (2026-10-22) */
  eq('포수리드 9렙(선발) = (변2 · 제2 · 구1) x 0.9', buff(sp, '9렙'), (2 * 1.0 + 2 * 0.25 + 1.15) * 0.9, 0.006); /* 투수 점수는 소수 둘째 자리로 반올림 */
  eq('포수리드 5렙(중계) = (변1 · 제1) x 0.9', buff(rp, '5렙'), (0.9 + 0.25) * 0.9, 0.006); /* 투수 점수는 소수 둘째 자리로 반올림 */
  eq('포수리드 10렙(중계) = 모두 2 x 0.9', buff(rp, '10렙'), 2 * 2.4 * 0.9, 0.006); /* 투수 점수는 소수 둘째 자리로 반올림 */
  eq('구버전 포수리드 9렙 = 변2 · 구1 (예전 그대로)', withScoreVer('v10', () => buff(sp, '9렙')), 2 * 1.05 + 1.35, 1e-9);
  const nat = (pl, lv) => calcPit(pl, {}, { c: 0, s: 0, ctl: 0, _sdState: { natPit: lv } }).total - calcPit(pl, {}, null).total;
  eq('국대에이스 6렙(선발) = 변2 · 구2 (제구 없음, 0.9배 제외)', nat(sp, '6렙'), 2 * 1.0 + 2 * 1.15, 1e-9);

  /* 보너스 — 유니폼 · 주장 · 투수 주장 · 포지션 특훈(+재설정)의 제구 */
  const pz = { id: 'pz', role: '투수', position: '선발', cardType: '시즌', change: 100, stuff: 100, control: 100, stars: 5 };
  const ctlOf = (sd, slot) => calcSDBonus(pz, slot || 'SP3', Object.assign({ teamName: '기아' }, sd), 0).ctl;
  eq('포지션 특훈 SP3 20레벨 제구 +7', ctlOf({ pt_SP3: { level: 20 } }), 7);
  eq('레벨을 안 정하면 만렙(20)', ctlOf({}), 7);
  eq('포지션 특훈 SP3 12레벨 제구 +3', ctlOf({ pt_SP3: { level: 12 } }), 3);
  eq('재설정 제구(r2) +2', ctlOf({ pt_SP3: { level: 0, r2: 2 } }), 2);
  eq('유니폼 제구 +1', ctlOf({ pt_SP3: { level: 0 }, uniCtl: 1 }), 1);
  eq('투수 주장 제구 +3', ctlOf({ pt_SP3: { level: 0 }, capPitId: 'pz', capPitCtl: 3 }), 3);
  eq('주장(투수일 때) 제구 +2', ctlOf({ pt_SP3: { level: 0 }, capBatId: 'pz', capBatCtl: 2 }), 2);
  eq('다른 선수가 주장이면 안 오른다', ctlOf({ pt_SP3: { level: 0 }, capPitId: 'other', capPitCtl: 3 }), 0);
  /* 11-25 — 리더는 자팀 선수만: 타팀 카드가 주장 · 투수 주장으로 남아 있으면 개인 보너스 없음 (덱 구단을 모르거나 선수 구단이 비면 셈) */
  const ctlOfP = (p, sd) => calcSDBonus(p, 'SP3', Object.assign({ teamName: '기아', pt_SP3: { level: 0 } }, sd), 0).ctl;
  eq('타팀 투수 주장 → 제구 보너스 없음', ctlOfP(Object.assign({}, pz, { team: '두산' }), { capPitId: 'pz', capPitCtl: 3 }), 0);
  eq('타팀 주장(투수) → 보너스 없음', ctlOfP(Object.assign({}, pz, { team: '두산' }), { capBatId: 'pz', capBatCtl: 2 }), 0);
  eq('자팀 투수 주장 → 제구 +3', ctlOfP(Object.assign({}, pz, { team: '기아' }), { capPitId: 'pz', capPitCtl: 3 }), 3);
  eq('KIA 표기도 기아로', ctlOfP(Object.assign({}, pz, { team: 'KIA' }), { capPitId: 'pz', capPitCtl: 3 }), 3);
  eq('덱 구단을 모르면 막지 않음', calcSDBonus(Object.assign({}, pz, { team: '두산' }), 'SP3', { teamName: '', pt_SP3: { level: 0 }, capPitId: 'pz', capPitCtl: 3 }, 0).ctl, 3);
  eq('CP 20레벨 제구 +6', ctlOf({}, 'CP'), 6);
  eq('타자에게는 제구 칸이 없다', calcSDBonus({ id: 'bz', role: '타자', cardType: '시즌', power: 100 }, 'C', { teamName: '기아', uniCtl: 5 }, 0).ctl === undefined ? 1 : 0, 1);
  eq('보너스 제구 7 → 선발 점수 +1.75', calcPit(pz, {}, { c: 0, s: 0, ctl: 7 }).total - calcPit(pz, {}, { c: 0, s: 0, ctl: 0 }).total, 1.75, 1e-9);
  eq('포지션 특훈 0 → 20레벨이면 점수가 제구만큼(7 x 0.25)만 더 오른다 (변화 · 구위분 빼고)',
    (calcPit(pz, {}, calcSDBonus(pz, 'SP3', { teamName: '기아', pt_SP3: { level: 20 } }, 0)).total
      - calcPit(pz, {}, calcSDBonus(pz, 'SP3', { teamName: '기아', pt_SP3: { level: 0 } }, 0)).total)
    - (6 * 1.0 + 7 * 1.15), 7 * 0.25, 1e-9);

  /* 타순 — 클린업 트리오는 3 · 4 · 5번 */
  const bt = (sk) => ({ role: '타자', skill1: sk, launchAngle: 20 });
  let ok3 = 1;
  for (let n = 1; n <= 9; n++) {
    const on = n >= 3 && n <= 5;
    const want = on ? '클린업 트리오(타순O)' : '클린업 트리오(타순X)';
    const a = orderAdjust(bt(on ? '클린업 트리오(타순X)' : '클린업 트리오(타순O)'), n - 1);
    if (!a || a.pl.skill1 !== want) ok3 = 0;
  }
  eq('클린업 트리오 — 3 · 4 · 5번만 타순O', ok3, 1);
  eq('클린업 트리오 타순O 가 더 높다', getSkillScore('클린업 트리오(타순O)', 6, '타자') > getSkillScore('클린업 트리오(타순X)', 6, '타자') ? 1 : 0, 1);
}
{
  /* 포수리드(버프포함) — 데이터센터 분포 · 스킬 계산기 · 공유 그림 색에만 쓰는 값 (TOTAL 은 팀버프를 투수에게 따로 얹는다).
     2026-10-21 사용자 지정: 스킬 점수 + 레벨별 투수 점수 증가. 버프는 투수 열두 명 모두에게 붙으므로
     이닝 비율 선발 7 : 불펜 3 (사용자 지정 고정값)을 곱해 더한다. TOTAL 의 투수 배율(아래, 선발 7.30 · 불펜 2.70)과는 따로다 */
  let spSum = 0; for (let i = 0; i < 5; i++) spSum += spMult('기본', i);
  let bpSum = CP_MULT; for (const s of RP_SLOTS) bpSum += getRPWeight(4, s, '기본/기본');
  eq('기본 전술 선발 배율 합 7.30', spSum, 7.3, 1e-9);
  eq('기본 전술 불펜 배율 합 2.70 (중계 1.85 + 마무리 0.85)', bpSum, 2.7, 1e-9);
  const inc = (b, w) => b.c * w.c + b.s * w.s + b.ctl * w.ctl;
  /* 2026-10-22 사용자 지정: 증가 점수 × 8.1 (= 9이닝 × 팀버프 0.9, 이닝은 선발 7 : 불펜 3) */
  const want = [5, 6, 7, 8, 9, 10].map((lv) => { const b = CATCH_LEAD_PIT[lv + '렙']; return Math.round((lv + 9 * 0.9 * (0.7 * inc(b, PIT_W_V11['선발']) + 0.3 * inc(b, PIT_W_V11['중계']))) * 100) / 100; });
  eq('포수리드(버프포함) Lv5~10 = 스킬 + 증가 × 8.1', JSON.stringify([5, 6, 7, 8, 9, 10].map((lv) => getSkillScore('포수리드', lv, '타자', true))) === JSON.stringify(want) ? 1 : 0, 1);
  eq('그 값이 14.88 · 25.44 · 26.44 · 35.3 · 38.32 · 48.88', JSON.stringify(want) === JSON.stringify([14.88, 25.44, 26.44, 35.3, 38.32, 48.88]) ? 1 : 0, 1);
  eq('라인업(버프 뺀) 포수리드 Lv7 = 7 — 팀버프는 투수 쪽에서 따로 센다', getSkillScore('포수리드', 7, '타자'), 7);
  eq('구버전 버프포함 Lv7 26.44 그대로', withScoreVer('v10', () => getSkillScore('포수리드', 7, '타자', true)), 26.44);
  /* 옛 값도 같은 식이었다 — 옛 가중치(변 1.05 · 구 1.35) · 배율 합 8.1 로 Lv5~9 가 맞는다 */
  const OLD_BUF = { 5: [1, 0], 6: [1, 1], 7: [1, 1], 8: [2, 1], 9: [2, 1] };
  let oldOk = 1;
  for (const lv of [5, 6, 7, 8, 9]) { const v = lv + (OLD_BUF[lv][0] * 1.05 + OLD_BUF[lv][1] * 1.35) * 8.1; if (Math.abs(v - withScoreVer('v10', () => getSkillScore('포수리드', lv, '타자', true))) > 0.02) oldOk = 0; }
  eq('옛 버프포함 Lv5~9 = 스킬 + 옛 증가 × 8.1', oldOk, 1);

  /* 클린업 트리오 — 메이저 (사용자 확인) */
  eq('클린업 트리오(타순O) 메이저', MAJOR_V11['타자']['클린업 트리오(타순O)'] ? 1 : 0, 1);
  eq('클린업 트리오(타순X) 메이저', MAJOR_V11['타자']['클린업 트리오(타순X)'] ? 1 : 0, 1);
}
{
  /* 제구 미입력 표시 — 변화 · 구위 훈련은 있는데 제구 훈련이 0 인 투수만 (특훈은 0 이 흔해서 안 본다) */
  const P = (o) => Object.assign({ role: '투수', trainC: 12, trainS: 20, trainCtl: 0, specControl: 0 }, o);
  eq('제구 미입력 — 변 · 구만 넣은 투수', ctlMissing(P({})) ? 1 : 0, 1);
  eq('제구 넣었으면 아님', ctlMissing(P({ trainCtl: 8 })) ? 1 : 0, 0);
  eq('훈련을 하나도 안 넣었으면 아님 (제구만의 문제가 아니다)', ctlMissing(P({ trainC: 0, trainS: 0 })) ? 1 : 0, 0);
  eq('특훈 제구 0 은 따지지 않는다', ctlMissing(P({ trainCtl: 5, specControl: 0 })) ? 1 : 0, 0);
  eq('타자는 아님', ctlMissing({ role: '타자', trainC: 3, trainS: 3 }) ? 1 : 0, 0);
  eq('빈 자리는 아님', ctlMissing(null) ? 1 : 0, 0);
}
{
  /* 스킬 관리 › 신버전 저장본 (2026-10-22) — DB data.v11 이 있으면 그 표 · 투수 가중치를 쓰고, 없으면 코드 표 */
  const base = v11EditCopy({});
  eq('저장본 없음 → 편집 사본은 코드 표에서 (소방수 Lv6 23.31)', base['마무리']['소방수'][1], 23.31);
  eq('편집 사본에 판(_v) · 선발 · 불펜 가중치', base._v === V11_TABLE_VERSION && base.weights['선발'].ctl === 0.25 && base.weights['불펜'].s === 1.25 ? 1 : 0, 1);
  base['마무리']['소방수'][1] = 30;
  eq('편집 사본을 고쳐도 코드 표는 그대로', SKILLS_V11_CODE['마무리']['소방수'][1], 23.31);
  applyV11({ v11: base });
  eq('저장본 → 새 점수가 그 표를 쓴다', getSkillScore('소방수', 6, '마무리'), 30);
  eq('구버전은 저장본과 상관없다', withScoreVer('v10', () => getSkillScore('소방수', 6, '마무리')), 25.31);
  base.weights['선발'] = { c: 1.0, s: 1.1, ctl: 0.3 }; applyV11({ v11: base });
  eq('저장본 투수 가중치 — 선발 제구 0.3', getPW('선발').ctl, 0.3);
  eq('불펜 가중치는 중계 · 마무리에 같이', getPW('마무리').s === base.weights['불펜'].s && getPW('중계').c === base.weights['불펜'].c ? 1 : 0, 1);
  eq('구버전 가중치는 저장본과 상관없다', withScoreVer('v10', () => getPW('선발').s), 1.35);
  applyV11({ v11: Object.assign({}, base, { _v: 0 }) });
  eq('판이 낮은 저장본은 무시 → 코드 표', getSkillScore('소방수', 6, '마무리'), 23.31);
  eq('… 가중치도 코드 값', getPW('선발').ctl, 0.25);
  applyV11({ v11: Object.assign({}, base, { weights: { '선발': { c: 'x' } } }) });
  eq('가중치가 망가진 저장본 → 표는 쓰고 가중치는 코드 값', getSkillScore('소방수', 6, '마무리') === 30 && getPW('선발').ctl === 0.25 ? 1 : 0, 1);
  applyV11({});
  eq('저장본을 지우면(기본값 복원) 코드 표로', getSkillScore('소방수', 6, '마무리'), 23.31);
  eq('… 가중치도 코드 값', getPW('선발').s, 1.15);
}
{
  /* 구버전(v10) — 그 보직의 옛 표에 없는 스킬은 새 표(v1.1)의 같은 보직 값으로 센다 (2026-10-22 사용자 결정) */
  const v10 = (n, lv, r) => withScoreVer('v10', () => getSkillScore(n, lv, r));
  eq('구버전 우타해결사(우타) Lv7 = 새 값 29.72 (예전엔 0)', v10('우타해결사(우타)', 7, '타자'), 29.72);
  eq('구버전 클린업 트리오(타순O) Lv6 = 22.34', v10('클린업 트리오(타순O)', 6, '타자'), 22.34);
  eq('구버전 불펜 좌승사자(좌투) Lv7 = 새 불펜 값 16.46 (예전엔 선발 값 35.27)', v10('좌승사자(좌투)', 7, '중계'), 16.46);
  eq('구버전 선발 좌승사자(좌투) Lv7 = 옛 선발 값 35.27 그대로', v10('좌승사자(좌투)', 7, '선발'), 35.27);
  eq('구버전 불펜 집념 Lv7 = 예전처럼 선발 값 13.87 (기존 덱이 쓰던 빌림 조합)', v10('집념', 7, '중계'), 13.87);
  eq('구버전 불펜 라이징스타(옛 이름) Lv6 = 예전처럼 선발 값 7.35', v10('라이징스타(셋업맨X/3,4,5중계)', 6, '중계'), 7.35);
  eq('구버전 마무리 라이징스타 Lv5 = 예전처럼 6.3', v10('라이징스타', 5, '마무리'), 6.3);
  eq('새 점수의 불펜 라이징스타(옛 이름) Lv6 = 새 불펜 값 6.3', getSkillScore('라이징스타(셋업맨X/3,4,5중계)', 6, '중계'), 6.3);
  eq('구버전 선발 국민계투 Lv6 = 14.3', v10('국민계투', 6, '선발'), 14.3);
  eq('옛 표에 있던 스킬은 구버전 그대로 (소방수 Lv6 25.31)', v10('소방수', 6, '마무리'), 25.31);
  eq('구버전 레벨 상한도 같은 규칙 (클린업 트리오(타순O) 최고 Lv10)', withScoreVer('v10', () => maxSkillLv('클린업 트리오(타순O)', '타자')), 10);
  eq('새 점수는 그대로 (우타해결사(우타) Lv7 29.72)', getSkillScore('우타해결사(우타)', 7, '타자'), 29.72);
}
{
  /* 랭챌 예상 구간 (2026-10-22) — 구버전 기준 커뮤니티 표를 신버전 점수로 옮긴 표와 판정 */
  /* 글자 비교 — eq 는 숫자만 견준다 */
  const eqs = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}  = ${got}`); } else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); } };
  const R = RANK_TIERS_CODE;
  eqs('코드 표는 검사를 통과한다', rankTierCheck(R), '');
  eq('OPS 표의 구간은 모두 구간표에 있다', RANK_OPS.every((o) => R.some((r) => r.n === o.n)) ? 1 : 0, 1);
  eqs('구간 13개 (12-21 in70 · in1500 더함)', R.map((r) => r.n).join(' '), 'in10 in30 in50 in70 in100 in200 in300 in500 in700 in1000 in1500 in2000 in3000');
  /* 10-22 3차: 사용자 지정 — 신버전 기준 in200 커트 8900, 모든 구간 +100 (처음 옮긴 값에서) · 11-05: 모든 구간 +16
     11-08 (사용자 지정): 실제 등수 자료로 다시 맞춘 표 — in100 · 실측 · '내 실제 등수', 시즌 239 정지 30명 보정, 커트 60% · 안정권 80% 선, 10점 단위
     11-21: 타자 타순 가중치 v2 로 같은 덱 TOTAL 이 내려간 만큼 — in10 −130 · in30 −120 · in50 ~ in700 −110 · in1000 ~ in3000 −100 (안정권도 같은 폭) */
  /* 12-21 (사용자 지정): in100 시즌 243 ~ 246 + '내 실제 등수' 풀갱 기록, 시즌 246 눈금 · 경쟁권 40% / 안정권 70% (data/rank_cut_1221) */
  eqs('커트 (in10 ~ in3000)', R.map((r) => r.cut).join(' '), '9360 9230 9150 9090 9020 8890 8800 8680 8600 8510 8400 8310 8200');
  eqs('안정권 (in10 도 생김)', R.map((r) => r.safe).join(' '), '9400 9260 9180 9120 9060 8930 8850 8740 8670 8580 8470 8380 8260');
  eqs('11-25 표에서 올린 폭 (원래 있던 11구간)', ['in10', 'in30', 'in50', 'in100', 'in200', 'in300', 'in500', 'in700', 'in1000', 'in2000', 'in3000'].map((n, i) => R.find((r) => r.n === n).cut - [9180, 9080, 9030, 8920, 8810, 8730, 8620, 8540, 8450, 8270, 8150][i]).join(' '), '180 150 120 100 80 70 60 60 60 40 50');
  eqs('안정권 − 커트 간격', R.map((r) => r.safe - r.cut).join(' '), '40 30 30 30 40 40 50 60 70 70 70 70 60');
  eqs('in100 커트 = 9020', String(R.find((r) => r.n === 'in100').cut), '9020');
  eq('안정권은 한 칸 위 커트보다 낮다 (안정권 덱이 위 구간으로 안 넘어감)', R.every((r, i) => i === 0 || !r.safe || r.safe < R[i - 1].cut) ? 1 : 0, 1);
  let x = rankTierOf(8890, R);
  eqs('8890 → in200 경쟁권 (커트와 같은 점수)', x.row.n + '/' + x.safe, 'in200/false');
  eqs('… in300 안정권 · 다음 in200 안정권 +40', R[x.safeAt].n + '/' + x.next.label + ' ' + x.next.gap, 'in300/in200 안정권 40');
  eqs('8889.9 → in300 안정권', (() => { const y = rankTierOf(8889.9, R); return y.row.n + '/' + y.safe; })(), 'in300/true');
  x = rankTierOf(8785.5, R);
  eqs('8785.5 → in500 안정권 · 다음 in300 커트', x.row.n + '/' + x.safe + '/' + x.next.label, 'in500/true/in300 커트');
  eq('… 14.5점 남음', x.next.gap, 14.5, 0.01);
  x = rankTierOf(8960, R);
  eqs('8960 → in200 안정권 · 다음 in100 커트 +60', x.row.n + '/' + x.safe + '/' + x.next.label + ' ' + x.next.gap, 'in200/true/in100 커트 60');
  x = rankTierOf(8330, R);
  eqs('8330 → in2000 경쟁권 (8310 ~ 8380) · in3000 안정권', x.row.n + '/' + x.safe + '/' + R[x.safeAt].n, 'in2000/false/in3000');
  eqs('… 다음 목표 in2000 안정권 +50', x.next.label + ' ' + x.next.gap, 'in2000 안정권 50');
  x = rankTierOf(8620, R);
  eqs('8620 → in700 경쟁권 · in1000 안정권 · 다음 in700 안정권 +50', x.row.n + '/' + x.safe + '/' + R[x.safeAt].n + '/' + x.next.label + ' ' + x.next.gap, 'in700/false/in1000/in700 안정권 50');
  eqs('8700 → in500 경쟁권 · in700 안정권', (() => { const y = rankTierOf(8700, R); return y.row.n + '/' + y.safe + '/' + R[y.safeAt].n; })(), 'in500/false/in700');
  eqs('새 구간 — 9100 → in70 경쟁권 · 8450 → in1500 경쟁권', [9100, 8450].map((v) => { const y = rankTierOf(v, R); return y.row.n + '/' + y.safe; }).join(' '), 'in70/false in1500/false');
  x = rankTierOf(9360, R);
  eqs('9360 → in10 경쟁권 · 다음 in10 안정권 +40', x.row.n + '/' + x.safe + '/' + x.next.label + ' ' + x.next.gap, 'in10/false/in10 안정권 40');
  x = rankTierOf(9400, R);
  eqs('9400 → in10 안정권', x.row.n + '/' + x.safe, 'in10/true');
  eq('… 맨 위라 다음 목표 없음', x.next, null);
  x = rankTierOf(7960, R);
  eq('7960 → 맨 아래 커트도 못 넘음', x.i, -1);
  eqs('… in3000 커트까지 240', x.next.label + ' ' + x.next.gap, 'in3000 커트 240');
  eq('… 안정권도 없음', x.safeAt, -1);
  /* 훈련이 다 들어갔는지 — 훈련은 0일 수 없다. 포특 · 라커룸 · 특훈 0 은 막지 않는다 (2026-10-22 사용자 지정) */
  const bat = { role: '타자', trainP: 22, trainA: 20, trainE: 18, trainN: 15, specPower: 0, specAccuracy: 0, specEye: 0, specPatience: 0, posTrain: 0, locker: 0 };
  const pit = { role: '투수', trainC: 12, trainS: 20, trainCtl: 8, specChange: 0, specStuff: 0, specControl: 0 };
  eqs('타자 훈련이 다 있으면 빈 칸 없음 (특훈 · 포특 · 라커룸 0 이어도)', rankTrainMissing(bat).join(','), '');
  eqs('타자 인내 0 → 인내', rankTrainMissing(Object.assign({}, bat, { trainN: 0 })).join(','), '인내');
  eqs('타자 인내 칸이 아예 없으면(옛 저장본) → 인내', rankTrainMissing(Object.assign({}, bat, { trainN: undefined })).join(','), '인내');
  eqs('타자 훈련 전부 0 → 넷 다', rankTrainMissing({ role: '타자' }).join(','), '파워,정확,선구,인내');
  eqs('투수 훈련이 다 있으면 빈 칸 없음 (특훈 0 이어도)', rankTrainMissing(pit).join(','), '');
  eqs('투수 제구 0 → 제구', rankTrainMissing(Object.assign({}, pit, { trainCtl: 0 })).join(','), '제구');
  eqs('투수 변화 · 구위 0 → 변화 · 구위', rankTrainMissing(Object.assign({}, pit, { trainC: 0, trainS: 0 })).join(','), '변화,구위');
  eqs('글자로 든 값도 숫자로 본다 ("7")', rankTrainMissing(Object.assign({}, pit, { trainCtl: '7' })).join(','), '');
  eqs('선수가 없으면 빈 목록', rankTrainMissing(null).join(','), '');
  /* 불펜 국가대표 — 훈련 셋이 모두 0 이면 '안 찍음'으로 통과 (2026-10-23 사용자 지정) */
  const nat0 = { role: '투수', cardType: '국가대표', trainC: 0, trainS: 0, trainCtl: 0 };
  eqs('불펜 국대 훈련 전부 0 — 롱릴 RP6 은 통과', rankTrainMissing(nat0, 'RP6').join(','), '');
  eqs('… 승리조 RP1 도 통과', rankTrainMissing(nat0, 'RP1').join(','), '');
  eqs('… 마무리 CP 도 통과', rankTrainMissing(nat0, 'CP').join(','), '');
  eqs('… 훈련 칸이 아예 없어도(옛 저장본) 통과', rankTrainMissing({ role: '투수', cardType: '국가대표' }, 'RP5').join(','), '');
  eqs('불펜 국대라도 제구만 비면 제구 (새 칸을 안 넣은 것)', rankTrainMissing(Object.assign({}, nat0, { trainC: 10, trainS: 12 }), 'RP5').join(','), '제구');
  eqs('선발 자리 국대 훈련 전부 0 은 막는다', rankTrainMissing(nat0, 'SP1').join(','), '변화,구위,제구');
  eqs('불펜이라도 시그니처 훈련 전부 0 은 막는다', rankTrainMissing(Object.assign({}, nat0, { cardType: '시그니처' }), 'RP6').join(','), '변화,구위,제구');
  /* 셋포 셔틀 라이브 · 올스타도 같다 (2026-11-04 고객센터 건의 · 사용자 승인) */
  const live0 = Object.assign({}, nat0, { cardType: '라이브' }), olst0 = Object.assign({}, nat0, { cardType: '올스타' });
  eqs('불펜 라이브 훈련 전부 0 — 롱릴 RP6 통과', rankTrainMissing(live0, 'RP6').join(','), '');
  eqs('불펜 올스타 훈련 전부 0 — 승리조 RP1 통과', rankTrainMissing(olst0, 'RP1').join(','), '');
  eqs('… 중계 8명 덱의 RP8 도 통과 (라이브)', rankTrainMissing(live0, 'RP8').join(','), '');
  eqs('… 마무리 CP 도 통과 (올스타)', rankTrainMissing(olst0, 'CP').join(','), '');
  eqs('불펜 라이브라도 제구만 비면 제구', rankTrainMissing(Object.assign({}, live0, { trainC: 9, trainS: 11 }), 'RP4').join(','), '제구');
  eqs('선발 자리 라이브 훈련 전부 0 은 막는다', rankTrainMissing(live0, 'SP3').join(','), '변화,구위,제구');
  eqs('불펜이라도 시즌 · 임팩트 · 골든글러브 훈련 전부 0 은 막는다', ['시즌', '임팩트', '골든글러브'].map((ct) => rankTrainMissing(Object.assign({}, nat0, { cardType: ct }), 'RP6').length).join(','), '3,3,3');
  eqs('타자 라이브는 예외 없음', rankTrainMissing({ role: '타자', cardType: '라이브' }, 'RP6').join(','), '파워,정확,선구,인내');
  eqs('자리를 안 넘기면 예외 없음', rankTrainMissing(nat0).join(','), '변화,구위,제구');
  eqs('타자 국대는 예외 없음', rankTrainMissing({ role: '타자', cardType: '국가대표' }, 'RP6').join(','), '파워,정확,선구,인내');
  /* 관리자가 고친 표 */
  const mine = R.map((r) => Object.assign({}, r, { cut: r.cut + 10, safe: r.safe ? r.safe + 10 : 0 }));
  eq('저장본 없음 → 코드 표', rankTiersOf({}) === R ? 1 : 0, 1);
  eq('스킬 데이터가 없어도 코드 표', rankTiersOf(null) === R ? 1 : 0, 1);
  eq('온전한 저장본 → 그 표', rankTiersOf({ rankTiers: { _v: RANK_TIER_VERSION, rows: mine } }) === mine ? 1 : 0, 1);
  eq('판이 낮은 저장본 → 코드 표', rankTiersOf({ rankTiers: { _v: 0, rows: mine } }) === R ? 1 : 0, 1);
  /* 11-25 — 판 2: 타순 가중치 v2 전(판 1)에 저장한 표는 옛 눈금이라 안 씀 */
  eq('구간표 판 3 (12-21 시즌 246 눈금)', RANK_TIER_VERSION, 3);
  eq('판 2 저장본(12-21 전 눈금) → 코드 표', rankTiersOf({ rankTiers: { _v: 2, rows: mine } }) === R ? 1 : 0, 1);
  eq('판 1 저장본(타순 가중치 v2 전 눈금) → 코드 표', rankTiersOf({ rankTiers: { _v: 1, rows: mine } }) === R ? 1 : 0, 1);
  const bad = mine.map((r) => Object.assign({}, r)); bad[3].cut = 9999;
  eq('커트 순서가 꼬인 저장본 → 코드 표', rankTiersOf({ rankTiers: { _v: RANK_TIER_VERSION, rows: bad } }) === R ? 1 : 0, 1);
  eqs('검사: 안정권이 커트보다 낮으면', rankTierCheck([{ n: 'a', cut: 100, safe: 90 }, { n: 'b', cut: 50, safe: 0 }]), 'a 안정권(90)이 커트(100)보다 낮아요');
  eqs('검사: 아래 구간 커트가 더 높으면', rankTierCheck([{ n: 'a', cut: 100, safe: 0 }, { n: 'b', cut: 150, safe: 0 }]), 'b 커트(150)는 위 구간 a 커트(100)보다 낮아야 해요');
  eqs('검사: 커트가 비면', rankTierCheck([{ n: 'a', cut: 0, safe: 0 }, { n: 'b', cut: 50, safe: 0 }]), 'a 커트 점수가 비었거나 0 이하예요');
  eqs('검사: 이름이 비면', rankTierCheck([{ n: ' ', cut: 100, safe: 0 }, { n: 'b', cut: 50, safe: 0 }]), '1번째 구간 이름이 비었어요');
  eqs('검사: 구간이 하나뿐이면', rankTierCheck([{ n: 'a', cut: 100, safe: 0 }]), '구간은 2 ~ 20개여야 해요');
  eqs('검사: 안정권이 숫자가 아니면', rankTierCheck([{ n: 'a', cut: 100, safe: 'x' }, { n: 'b', cut: 50, safe: 0 }]), 'a 안정권 점수가 이상해요');
  eqs('색: in30 금색 · in100 분홍 · in200 · in500 파랑 · in1000 초록 · in2000 · in3000 회색',
    ['in30', 'in100', 'in200', 'in500', 'in1000', 'in2000', 'in3000'].map((n) => rankTierColor({ n })).join(' '), '#D97706 #EC4899 #3B82F6 #3B82F6 #16A34A #64748B #64748B');
  eqs('새 구간 색 — in70 분홍 · in1500 회색', ['in70', 'in1500'].map((n) => rankTierColor({ n })).join(' '), '#EC4899 #64748B');
  /* 내 실제 등수 (2026-11-02) — 등수 글자 · 드는 구간 · 예상과 견줌 · 기록 만들기 · 목록에 넣기 */
  eq('등수 "312" → 312', rankRecNum('312'), 312);
  eq('앞뒤 빈칸은 괜찮다 " 45 "', rankRecNum(' 45 '), 45);
  eq('0위는 없다', rankRecNum('0'), 0);
  eq('빈 글자 → 0', rankRecNum(''), 0);
  eq('숫자가 아니면 0 ("3백")', rankRecNum('3백'), 0);
  eq('소수 → 0', rankRecNum('12.5'), 0);
  eq('음수 → 0', rankRecNum('-3'), 0);
  eq('99999 까지', rankRecNum('99999'), 99999);
  eq('100000 은 넘침 → 0', rankRecNum('100000'), 0);
  eq('null → 0', rankRecNum(null), 0);
  eqs('312위 → in500 안 (300 < 312 ≤ 500)', R[rankRecIdx(312, R)].n, 'in500');
  eqs('300위 → in300 (경계는 안)', R[rankRecIdx(300, R)].n, 'in300');
  eqs('1위 → in10', R[rankRecIdx(1, R)].n, 'in10');
  eq('3001위 → 밖 (구간 수)', rankRecIdx(3001, R), R.length);
  const at = '2026-11-02T03:00:00.000Z';
  const rr = rankRecMake(312, true, 8749.84, R, at);   /* 12-21 표: in500 안정권 8740 ~ 8800 */
  eqs('기록 — 그때 TOTAL 은 0.1 단위 · 예상 구간 함께', JSON.stringify(rr), JSON.stringify({ r: 312, full: true, at, t: 8749.8, tier: 'in500', safe: true }));
  eq('예상 in500 안정권 · 실제 312위(in500 안) → 예상대로', rankRecCmp(rr, R), 0);
  eq('… 실제 280위(in300 안) → 예상보다 높음', rankRecCmp(Object.assign({}, rr, { r: 280 }), R), -1);
  eq('… 실제 820위(in1000 안) → 예상보다 낮음', rankRecCmp(Object.assign({}, rr, { r: 820 }), R), 1);
  const low = rankRecMake(4200, false, 8000, R, at);
  eqs('맨 아래 커트도 못 넘은 덱 — 예상 구간 빈 글자 · 덜 함', low.tier + '/' + low.full + '/' + low.safe, '/false/false');
  eq('… 실제도 3000 밖 → 예상대로', rankRecCmp(low, R), 0);
  eq('… 실제 2500위면 → 예상보다 높음', rankRecCmp(Object.assign({}, low, { r: 2500 }), R), -1);
  eq('같은 점수 (0.1 단위로 반올림해 견줌)', rankRecSame(rr, 8749.83) ? 1 : 0, 1);
  eq('점수가 바뀌면 다름', rankRecSame(rr, 8786.4) ? 1 : 0, 0);
  eq('기록이 없으면 다름', rankRecSame(null, 8749.8) ? 1 : 0, 0);
  /* 목록에 넣기 — 같은 점수면 맨 위를 바꾸고(고치기), 점수가 바뀐 뒤면 위에 쌓는다 */
  let L = rankRecPut([], rr);
  eq('빈 목록 + 기록 → 1개', L.length, 1);
  L = rankRecPut(L, rankRecMake(298, true, 8749.8, R, at));
  eqs('같은 점수로 다시 적기 → 바꿈 (여전히 1개 · 298위)', L.length + '/' + L[0].r, '1/298');
  L = rankRecPut(L, rankRecMake(250, true, 8786.4, R, at));
  eqs('점수가 바뀐 뒤 새로 적기 → 위에 쌓임 (2개 · 250 · 298)', L.length + '/' + L.map((x) => x.r).join(','), '2/250,298');
  let M = [];
  for (let k = 0; k < 13; k++) M = rankRecPut(M, rankRecMake(500 - k, true, 8700 + k, R, at));
  eqs('최근 ' + RANK_REC_MAX + '개까지만 (맨 위가 가장 최근)', M.length + '/' + M[0].r + '/' + M[M.length - 1].r, RANK_REC_MAX + '/488/497');
  eqs('목록에 섞인 빈 칸은 버린다', rankRecPut([null, 5, rr], rankRecMake(100, true, 9000, R, at)).map((x) => x.r).join(','), '100,312');
  eq('온전한 기록', rankRecOk(rr) ? 1 : 0, 1);
  eq('망가진 기록 — 등수 없음', rankRecOk({ t: 8700 }) ? 1 : 0, 0);
  eq('망가진 기록 — 점수 없음', rankRecOk({ r: 5 }) ? 1 : 0, 0);
  eq('망가진 기록 — 등수 0', rankRecOk({ r: 0, t: 8700 }) ? 1 : 0, 0);
  eqs('망가진 기록은 넣을 때 빠진다', rankRecPut([{ t: 1 }, rr], rankRecMake(100, true, 9000, R, at)).map((x) => x.r).join(','), '100,312');
  eq('목록이 배열이 아니어도 된다', rankRecPut(undefined, rr).length, 1);
  /* 승 · 무 · 패 (선택, 2026-12-22 고객센터 dba2703b) */
  eqs('승무패를 적으면 함께 남는다', JSON.stringify(rankRecMake(100, true, 9000, R, at, [420, 6, 104])), JSON.stringify({ r: 100, full: true, at, t: 9000, tier: 'in200', safe: true, w: 420, d: 6, l: 104 }));
  eqs('안 적으면 예전 모양 그대로', JSON.stringify(rankRecMake(100, true, 9000, R, at, null)), JSON.stringify(rankRecMake(100, true, 9000, R, at)));
  eq('판 수 = 승 + 무 + 패', rankRecGames({ w: 420, d: 6, l: 104 }), 530);
  eq('안 적은 기록의 판 수는 0', rankRecGames(rr), 0);
  eqs('모두 비면 없음(null)', JSON.stringify(rankRecWdl('', '', '')), 'null');
  eqs('무는 비워도 0', JSON.stringify(rankRecWdl('420', '', '110')), '[420,0,110]');
  eqs('승이나 패만 비면 잘못(false)', JSON.stringify([rankRecWdl('', '3', '110'), rankRecWdl('420', '6', '')]), '[false,false]');
  eqs('합이 999 를 넘으면 잘못 · 글자도 잘못', JSON.stringify([rankRecWdl('900', '0', '200'), rankRecWdl('a', '0', '1')]), '[false,false]');
}
{
  /* 중계 전술 능력치 — 2026년 10월 업데이트 (2026-10-22 사용자 지정): 승리조 분업 +3 · 승리조 적극 +1 · 추격조 적극 +2.
     점수에만 들어가고 화면 능력치는 그대로. 구버전 점수는 예전 값(분업 +2 · 적극 +1 · 추격조 적극 +1) */
  const base = { bpcIdx: 4, s95: '', s125: '' };
  const win = Object.assign({}, base, { rpWinActive: true, rpChaseActive: false });
  const chase = Object.assign({}, base, { rpWinActive: false, rpChaseActive: true });
  const both = Object.assign({}, base, { rpWinActive: true, rpChaseActive: true });
  const split = { bpcIdx: 7, s95: '', s125: '', isWinSplit: true, rpChaseActive: true };   // 3/2/1 · 분업 + 추격조 적극 (3/1/2 는 추격조 1명이라 추격조 적극 없음)
  eq('신버전 승리조 적극 +1', calcSDBonus(rp, 'RP1', win, 0).tac, 1);
  eq('신버전 추격조 적극 +2', calcSDBonus(rp, 'RP3', chase, 0).tac, 2);
  eq('승리조만 적극이면 추격조는 0', calcSDBonus(rp, 'RP3', win, 0).tac, 0);
  eq('둘 다 적극: 승리조 +1 · 추격조 +2', calcSDBonus(rp, 'RP1', both, 0).tac * 10 + calcSDBonus(rp, 'RP3', both, 0).tac, 12);
  eq('분업: 승리조 3명 모두 +3', ['RP1', 'RP2', 'RP3'].every((s) => calcSDBonus(rp, s, split, 0).tac === 3) ? 1 : 0, 1);
  eq('분업 + 추격조 적극: 추격조 RP4 +2', calcSDBonus(rp, 'RP4', split, 0).tac, 2);
  eq('롱릴리프 · 마무리 · 선발은 0', calcSDBonus(rp, 'RP5', both, 0).tac + calcSDBonus(cp, 'CP', both, 0).tac + calcSDBonus(sp, 'SP1', both, 0).tac, 0);
  eq('화면 구위는 그대로 (점수에만)', calcSDBonus(rp, 'RP3', chase, 0).s - calcSDBonus(rp, 'RP3', base, 0).s, 0);
  eq('화면 변화도 그대로', calcSDBonus(rp, 'RP1', split, 0).c - calcSDBonus(rp, 'RP1', { bpcIdx: 7, s95: '', s125: '' }, 0).c, 0);
  eq('구버전은 예전 값 — 분업 +2', withScoreVer('v10', () => calcSDBonus(rp, 'RP1', split, 0).tac), 2);
  eq('구버전은 예전 값 — 추격조 적극 +1', withScoreVer('v10', () => calcSDBonus(rp, 'RP3', chase, 0).tac), 1);
  eq('구버전 승리조 적극 +1 그대로', withScoreVer('v10', () => calcSDBonus(rp, 'RP1', win, 0).tac), 1);
  /* 종합점수: 모든 능력치 +N 과 같은 점수 — 불펜 가중치 합 2.40 (변 0.90 · 구 1.25 · 제 0.25) */
  const pp = { role: '투수', position: '중계', cardType: '시즌', stars: 5, change: 100, stuff: 100, control: 100 };
  eq('점수: 추격조 적극 +2 = 2 × 2.40 = 4.8', calcPit(pp, {}, { c: 0, s: 0, tac: 2 }).total - calcPit(pp, {}, { c: 0, s: 0, tac: 0 }).total, 4.8, 0.01);
  eq('점수: 분업 +3 = 3 × 2.40 = 7.2', calcPit(pp, {}, { c: 0, s: 0, tac: 3 }).total - calcPit(pp, {}, { c: 0, s: 0, tac: 0 }).total, 7.2, 0.01);
  eq('화면 변화 수치는 전술과 무관', calcPit(pp, {}, { c: 0, s: 0, tac: 3 }).change - calcPit(pp, {}, { c: 0, s: 0, tac: 0 }).change, 0);
}
{
  /* 최고 점수 타순 (2026-10-22 사용자 요청) — 타순만 바꿔 TOTAL 이 가장 높은 배치. 9! 를 다 본다 */
  const mk = (n, o) => Object.assign({ name: n, role: '타자', cardType: '골든글러브', team: '기아', year: '2024',
    hand: '우', stars: 5, power: 150, accuracy: 140, eye: 130, patience: 120, enhance: '9각성' }, o || {});
  const sd = { teamName: '기아', bpcIdx: 4 };
  const SL = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
  const mkDeck = (extra) => { const P = {}; SL.forEach((s, i) => { P[s] = mk('abcdefghi'[i], Object.assign({ power: 100 + 10 * i }, (extra || {})[s] || {})); }); return P; };
  const run = (P, order) => {
    const pk = (s) => P[s] || null;
    const o = lineupOpts(Object.assign({}, sd, order ? { batOrder: order } : {}), 0);
    const tot = (ord) => calcLineupTotal(pk, sd, lineupOpts(Object.assign({}, sd, { batOrder: ord }), 0));
    return { pk, o, tot };
  };
  const P1 = mkDeck();
  const R1 = run(P1);
  const t0 = Date.now(); const r1 = bestBatOrder(R1.pk, sd, R1.o); const ms = Date.now() - t0;
  const best1 = R1.tot(r1.order);
  eq('최고 타순은 지금보다 낮지 않다', best1 >= R1.tot(R1.o.batOrder) ? 1 : 0, 1);
  eq('새 타순은 아홉 자리를 한 번씩', r1.order.slice().sort().join() === SL.slice().sort().join() ? 1 : 0, 1);
  /* 무작위 3,000 가지 타순 중 더 높은 것이 없다 (씨앗 고정) */
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shuffled = () => { const a = SL.slice(); for (let j = a.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); const x = a[j]; a[j] = a[k]; a[k] = x; } return a; };
  let beat = 0; for (let i = 0; i < 3000; i++) if (R1.tot(shuffled()) > best1 + 1e-6) beat++;
  eq('무작위 3,000 가지 중 더 높은 타순 없음', beat, 0);
  /* 두 자리를 맞바꾼 36 가지 모두보다 높거나 같다 */
  const swapBeats = (R, order, bestT) => { let b = 0; for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) { const a = order.slice(); const x = a[i]; a[i] = a[j]; a[j] = x; if (R.tot(a) > bestT + 1e-6) b++; } return b; };
  eq('두 자리 맞바꾸기 36 가지보다 높거나 같다', swapBeats(R1, r1.order, best1), 0);
  /* 스킬 · 타순 구간이 없으면 센 타자를 큰 가중치에 — 파워만 다른 덱이라 파워 가중치가 큰 3 · 4번이 가장 센 둘(i · h), 8 · 9번이 가장 약한 둘(a · b) */
  eq('가장 센 둘이 3 · 4번', ['h', 'i'].indexOf(P1[r1.order[2]].name) >= 0 && ['h', 'i'].indexOf(P1[r1.order[3]].name) >= 0 ? 1 : 0, 1);
  eq('가장 약한 둘이 8 · 9번', ['a', 'b'].indexOf(P1[r1.order[7]].name) >= 0 && ['a', 'b'].indexOf(P1[r1.order[8]].name) >= 0 ? 1 : 0, 1);
  eq('이미 최고 타순이면 그대로 (바뀐 곳 0)', bestBatOrder(R1.pk, sd, lineupOpts(Object.assign({}, sd, { batOrder: r1.order }), 0)).moved, 0);
  eq('계산 시간 0.5초 안', ms < 500 ? 1 : 0, 1);
  /* 타순을 타는 스킬 — 가장 약한 a 에게 핵타선(3 · 4 · 5번에서만 타순O 값)을 주면, 그 값까지 넣어 센 배치가 최고여야 한다 */
  const P2 = mkDeck({ C: { skill1: '핵타선(타순X)', s1Lv: 10, sLvManual: true } });
  const R2 = run(P2);
  const r2 = bestBatOrder(R2.pk, sd, R2.o); const best2 = R2.tot(r2.order);
  eq('타순 스킬 덱도 맞바꾸기 36 가지보다 높거나 같다', swapBeats(R2, r2.order, best2), 0);
  let beat2 = 0; for (let i = 0; i < 2000; i++) if (R2.tot(shuffled()) > best2 + 1e-6) beat2++;
  eq('타순 스킬 덱 — 무작위 2,000 가지 중 더 높은 것 없음', beat2, 0);
  const at = r2.order.indexOf('C');
  const hot = lineupBat(P2.C, 'C', sd, lineupOpts(Object.assign({}, sd, { batOrder: r2.order }), 0)).total;
  const cold = lineupBat(P2.C, 'C', sd, lineupOpts(Object.assign({}, sd, { batOrder: SL }), 0)).total;
  eq('핵타선 타자는 3 ~ 5번에서 점수가 다르다 (타순O 값)', at >= 2 && at <= 4 ? (hot !== cold ? 1 : 0) : 1, 1);
  /* 9! 전수와 맞대기 — 점수표(81칸)로 362,880 가지를 다 세어 최고 TOTAL 이 같은지 (타순 스킬 · 세트덱 타순 구간이 섞인 덱 셋) */
  /* 2026-11-21 타순 가중치 v2 — 몫은 선수 × 타순마다 따로(batShareRef), 강함 순위 배율은 없다 */
  const brute = (pk, sdx, o) => {
    const slots = o.batOrder.slice(), n = 9;
    const S = slots.map((s) => { const pl = pk(s); return slots.map((_, k) => pl ? batShareRef(lineupBat(pl, s, sdx, Object.assign({}, o, { batOrder: slots.map((x, j) => (j === k ? s : '_' + j)) })), k) : 0); });
    const used = []; let best = -Infinity;
    const rec = (k, t) => { if (k === n) { if (t > best) best = t; return; }
      for (let i = 0; i < n; i++) { if (used[i]) continue; used[i] = 1; rec(k + 1, t + S[i][k]); used[i] = 0; } };
    rec(0, 0); return best;
  };
  const batPart = (pk, sdx, order, sp) => { const o2 = lineupOpts(Object.assign({}, sdx, { batOrder: order }), sp || 0); let t = 0; order.forEach((s, i) => { if (pk(s)) t += batShareRef(lineupBat(pk(s), s, sdx, o2), i); }); return t; };
  const sdOrd = Object.assign({}, sd, { s120: 'L', s140: 'L', s145: 'L', s115: 'L', liveSetPo: 0 });   /* 타순 구간이 있는 세트덱 */
  [[P1, sd], [P2, sd], [mkDeck({ C: { skill1: '컨택트히터(타순X)', s1Lv: 8, sLvManual: true }, '1B': { skill1: '공포의하위타선(타순X)', s1Lv: 9, sLvManual: true }, DH: { skill2: '클린업 트리오(타순X)', s2Lv: 9, sLvManual: true } }), sdOrd]].forEach(([P, sdx], idx) => {
    const pk = (s) => P[s] || null; const o = lineupOpts(sdx, 160);
    const r = bestBatOrder(pk, sdx, o);
    eq('9! 전수와 같은 최고점 (덱 ' + (idx + 1) + ', 셋포 160)', batPart(pk, sdx, r.order, 160), brute(pk, sdx, o), 0.001);
  });
  /* 빈 자리가 있어도 돈다 — 빈 자리는 0 점 */
  const P3 = mkDeck(); delete P3.SS; delete P3.DH;
  const R3 = run(P3);
  const r3 = bestBatOrder(R3.pk, sd, R3.o);
  eq('빈 자리 둘 — 최고 타순도 지금보다 낮지 않다', R3.tot(r3.order) >= R3.tot(R3.o.batOrder) ? 1 : 0, 1);
}
{
  /* 베스트 라인업 (2026-10-23 사용자 요청 · 범위 사용자 지정) — 지금 주전과 '내 선수' 타자 중에서 수비 · 지명타자 · 타순.
     후보 6칸 · 투수 그대로, 셋포 · 시너지는 지금 값으로. 골든글러브는 5장(자팀 있으면 6장)까지, 시너지는 후보로 못 되살릴 때만 알림 */
  const eqs = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}  = ${got}`); } else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); } };
  /* ① 타순 알맹이 — 같은 점수면 지금 타순을 지킨다 */
  const flat = []; for (let i = 0; i < 9; i++) flat.push([100, 100, 100, 100, 100, 100, 100, 100, 100]);
  const keepCur = [3, 1, 4, 0, 8, 2, 7, 5, 6];
  eqs('점수가 모두 같으면 지금 타순 그대로', bestOrderCore(flat, keepCur).pos.join(), keepCur.join());
  /* ② 덱 — 주전 9 · 후보 3 · 투수 12 + '내 선수'에만 있는 타자 (모두 자팀 골글이라 골글 한도는 지금 장수까지) */
  const bat = (id, sub, o) => Object.assign({ id, name: id, role: '타자', cardType: '골든글러브', team: '기아', year: '2024', hand: '우', stars: 5,
    power: 140, accuracy: 130, eye: 120, patience: 110, enhance: '9각성', subPosition: sub, trainP: 20, trainA: 20, trainE: 20, trainN: 15 }, o || {});
  const pit = (id, pos, o) => Object.assign({ id, name: id, role: '투수', cardType: '골든글러브', team: '기아', year: '2024', hand: '우', stars: 5,
    change: 120, stuff: 120, control: 110, enhance: '9각성', position: pos, subPosition: '', trainC: 20, trainS: 20, trainCtl: 15 }, o || {});
  const SL = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'], BATS = SL.concat(['DH']);
  const PITS = ['SP1', 'SP2', 'SP3', 'SP4', 'SP5', 'RP1', 'RP2', 'RP3', 'RP4', 'RP5', 'RP6', 'CP'], BN = ['BN1', 'BN2', 'BN3', 'BN4', 'BN5', 'BN6'];
  const L21 = BATS.concat(PITS);
  const deck = (o) => {
    o = o || {};
    const P = [], lm = {};
    SL.forEach((s, i) => { const x = bat('b' + s, s, Object.assign({ power: 120 + 6 * i, accuracy: 125 + 3 * i }, (o.bat || {})[s] || {})); P.push(x); lm[s] = x.id; });
    { const x = bat('bDH', 'LF', Object.assign({ power: 118, accuracy: 120 }, (o.bat || {}).DH || {})); P.push(x); lm.DH = x.id; }
    { const x = bat('bnLF', 'LF', { power: 190, accuracy: 175 }); P.push(x); lm.BN1 = x.id; }   /* 후보 칸의 센 타자 — 고려하지 않는다 */
    { const x = bat('bnC', 'C', { power: 110, accuracy: 112 }); P.push(x); lm.BN2 = x.id; }
    { const x = bat('bnSS', 'SS', { power: 100, accuracy: 100 }); P.push(x); lm.BN3 = x.id; }
    PITS.forEach((s, i) => { const x = pit('p' + s, s === 'CP' ? '마무리' : s[0] === 'S' ? '선발' : '중계', Object.assign({ change: 115 + 2 * i, stuff: 118 + i }, o.pit || {})); P.push(x); lm[s] = x.id; });
    P.push(bat('mLF', 'LF', { power: 175, accuracy: 160, skill1: '클린업 트리오(타순X)', s1Lv: 10, sLvManual: true }));   /* '내 선수' — 주전으로 와야 할 타자 */
    P.push(bat('m2B', '2B', { power: 100, accuracy: 100 }));                                                              /* '내 선수' — 약한 타자 */
    return { P, lm };
  };
  const sdB = { teamName: '기아', bpcIdx: 4, liveSetPo: 0 };
  /* mode — 'keep': 셋포 · 시너지 모두 지금 값(keepFrom 라인업), 'sp': 실제 셋포 + 지금 시너지, 없으면 모두 실제 */
  const exact = (P, lm, sdx, keepFrom, mode) => {
    const byId = {}; P.forEach((x) => { byId[x.id] = x; });
    const M = {}; const pk = (s) => { const id = lm[s]; if (!id || !byId[id]) return null; if (!(id in M)) M[id] = deckPl(mergePl(byId[id]), sdx); return M[id]; };
    const s2 = Object.assign({}, sdx); const sp = computeLineupSetDeck(pk, s2);
    let spUse = sp;
    if (keepFrom && mode) { const k = Object.assign({}, sdx); const pk0 = (s) => { const id = keepFrom[s]; return id && byId[id] ? deckPl(mergePl(byId[id]), sdx) : null; }; const sp0 = computeLineupSetDeck(pk0, k); s2._synCounts = k._synCounts; if (mode === 'keep') spUse = sp0; }
    return { tot: calcLineupTotal(pk, s2, lineupOpts(s2, spUse)), sp };
  };
  const applyPlan = (lm, sd0, r) => { const lm2 = Object.assign({}, lm); BATS.forEach((s) => { lm2[s] = r.lm[s] || null; }); return { lm: lm2, sd: Object.assign({}, sd0, r.sd) }; };
  const D = deck();
  const t0 = Date.now(); const r = bestLineup(D.P, D.lm, sdB); const ms = Date.now() - t0;
  eq('베스트 라인업 — 계획이 나온다', r.ok ? 1 : 0, 1);
  const A = applyPlan(D.lm, sdB, r);
  eq('적용한 모습을 다시 세면 계획 점수와 같다 (셋포 · 시너지 지금 값)', exact(D.P, A.lm, A.sd, D.lm, 'keep').tot, r.after, 0.001);
  eq('실제 셋포(시너지는 지금 값)로 세면 afterSP 와 같다', exact(D.P, A.lm, A.sd, D.lm, 'sp').tot, r.afterSP, 0.001);
  eq('지금 점수(before)는 지금 덱 그대로', r.before, exact(D.P, D.lm, sdB, null, null).tot, 0.001);
  eq('지금보다 낮지 않다', r.after >= r.before - 1e-9 ? 1 : 0, 1);
  eq("'내 선수'의 센 타자가 주전으로", BATS.some((s) => A.lm[s] === 'mLF') ? 1 : 0, 1);
  eq('후보 칸 선수는 고려하지 않는다 (후보의 센 타자는 그대로 후보)', BATS.some((s) => A.lm[s] === 'bnLF') ? 0 : 1, 1);
  eq('후보 6칸 · 투수 칸은 그대로', BN.concat(PITS).every((s) => (r.lm[s] || null) === (D.lm[s] || null)) ? 1 : 0, 1);
  eqs("주전으로 올라온 선수 목록", r.ins.join(), 'mLF');
  eq('빠지는 선수는 한 명', r.outs.length, 1);
  eqs('덱 설정은 타순만 바꾼다', Object.keys(r.sd).join(), 'batOrder');
  eq('같은 카드 종류끼리 바꾸면 셋포 그대로', r.sp.after, r.sp.now);
  eq('시너지는 고려하지 않는다 — 되살릴 걱정이 없으면 알림 없음', r.syn === null ? 1 : 0, 1);
  eq('계산 시간 2초 안', ms < 2000 ? 1 : 0, 1);
  /* ③ 가지치기 없이 모든 배정(수비 자리 규칙 · 지명 아무나)을 다 세어 — 배정마다 타순은 bestBatOrder — 최고점이 같다 */
  {
    const byId = {}; D.P.forEach((x) => { byId[x.id] = x; });
    const free = D.P.filter((x) => x.role === '타자' && !Object.values(D.lm).includes(x.id)).map((x) => x.id);
    const pool = BATS.map((s) => D.lm[s]).concat(free);
    let best = -Infinity, nA = 0;
    const rec = (k, used, at) => {
      if (k === BATS.length) {
        nA++;
        const lm2 = Object.assign({}, D.lm, at);
        const M = {}; const pk = (s) => { const id = lm2[s]; return id && byId[id] ? (M[id] = M[id] || deckPl(mergePl(byId[id]), sdB)) : null; };
        const s2 = Object.assign({}, sdB); computeLineupSetDeck(pk, s2);
        const k0 = Object.assign({}, sdB); const sp0 = computeLineupSetDeck((s) => (D.lm[s] && byId[D.lm[s]] ? deckPl(mergePl(byId[D.lm[s]]), sdB) : null), k0); s2._synCounts = k0._synCounts;
        const ord = bestBatOrder(pk, s2, lineupOpts(s2, sp0)).order;
        const tot = calcLineupTotal(pk, s2, lineupOpts(Object.assign({}, s2, { batOrder: ord }), sp0)); if (tot > best) best = tot; return;
      }
      const s = BATS[k];
      pool.forEach((id) => { if (used.has(id)) return; if (s !== 'DH' && byId[id].subPosition !== s && D.lm[s] !== id) return; used.add(id); at[s] = id; rec(k + 1, used, at); used.delete(id); delete at[s]; });
    };
    rec(0, new Set(), {});
    eq('전수(배정 ' + nA + '가지 × 타순)와 같은 최고점', best, r.after, 0.001);
  }
  /* ④ 이미 최고면 같다고 알려 준다 · 되돌리기 서명 */
  const r2 = bestLineup(D.P, A.lm, A.sd);
  eq('적용한 뒤 다시 누르면 이미 최고', r2.same ? 1 : 0, 1);
  const sig1 = bestLineupSig(A.lm, A.sd);
  eqs('서명 — 같은 상태면 같다', bestLineupSig(Object.assign({}, A.lm), Object.assign({}, A.sd)), sig1);
  eq('서명 — 타순을 바꾸면 달라진다', bestLineupSig(A.lm, Object.assign({}, A.sd, { batOrder: A.sd.batOrder.slice().reverse() })) !== sig1 ? 1 : 0, 1);
  eq('서명 — 주전을 바꾸면 달라진다', bestLineupSig(Object.assign({}, A.lm, { DH: 'm2B' }), A.sd) !== sig1 ? 1 : 0, 1);
  eq('서명 — 후보 칸을 바꿔도 그대로 (셋포 맞추기)', bestLineupSig(Object.assign({}, A.lm, { BN3: null, BN4: 'bDH' }), A.sd) === sig1 ? 1 : 0, 1);
  eqs('되돌릴 덱 설정 칸', BL_SD_KEYS.join(), 'batOrder');
  eq('오른 점수는 보이는 두 TOTAL 의 차이 (8514.75 − 8241.24 → 8514.8 − 8241.2 = 273.6)', blGain(8514.75, 8241.24), 273.6, 1e-9);
  /* ⑤ 포수리드 — 투수 팀버프가 커서 조금 약한 타자라도 포수리드 포수('내 선수')가 선다 */
  {
    const E = deck(); E.P.push(bat('mC', 'C', { power: 128, accuracy: 125, skill1: '포수리드', s1Lv: 10, sLvManual: true }));
    const rr = bestLineup(E.P, E.lm, sdB);
    eqs("포수리드 10렙 '내 선수' 포수가 포수로", rr.lm.C, 'mC');
    const A2 = applyPlan(E.lm, sdB, rr);
    eq('포수리드 덱 — 다시 세어도 같은 점수', exact(E.P, A2.lm, A2.sd, E.lm, 'keep').tot, rr.after, 0.001);
  }
  /* ⑥ 국대에이스(타자) — 주전 국대에이스 타자를 빼면 팀버프가 사라지는 것까지 센다 / '내 선수'의 국대에이스 타자를 넣어 버프를 얻는다 */
  {
    const E = deck();
    Object.assign(E.P.find((x) => x.id === 'b1B'), { cardType: '국가대표', skill2: '국대에이스', s2Lv: 6, sLvManual: true });   /* 주전 1루 — 6렙 버프 */
    E.P.push(bat('m1B', '1B', { power: 134, accuracy: 133 }));   /* 조금 더 센 1루 — 버프가 없다 */
    const rr = bestLineup(E.P, E.lm, sdB);
    eqs('버프 주는 1루수를 지킨다 (조금 센 1루수보다 팀버프가 크다)', BATS.some((s) => rr.lm[s] === 'b1B') ? 'b1B' : 'gone', 'b1B');
    const A3 = applyPlan(E.lm, sdB, rr);
    eq('국대에이스 덱 — 다시 세어도 같은 점수', exact(E.P, A3.lm, A3.sd, E.lm, 'keep').tot, rr.after, 0.001);
    const F = deck(); F.P.push(bat('mNat', '3B', { cardType: '국가대표', power: 128, accuracy: 128, skill2: '국대에이스', s2Lv: 6, sLvManual: true }));
    const rf = bestLineup(F.P, F.lm, sdB);
    eq("'내 선수' 국대에이스 타자를 넣어 버프를 얻는다", BATS.some((s) => rf.lm[s] === 'mNat') ? 1 : 0, 1);
    const A4 = applyPlan(F.lm, sdB, rf);
    eq('국대에이스 넣은 덱 — 다시 세어도 같은 점수', exact(F.P, A4.lm, A4.sd, F.lm, 'keep').tot, rf.after, 0.001);
  }
  /* ⑦ 같은 선수(다른 카드)는 주전에 같이 서지 않는다 · 카드 종류가 바뀌면 실제 셋포가 달라진다 */
  {
    const E = deck();
    E.P.push(Object.assign({}, E.P.find((x) => x.id === 'mLF'), { id: 'mLF2', name: 'mLF', subPosition: 'CF', power: 170, accuracy: 158 }));
    const rr = bestLineup(E.P, E.lm, sdB);
    eq('같은 선수 두 카드는 함께 주전이 아니다', BATS.map((s) => rr.lm[s]).filter((id) => id === 'mLF' || id === 'mLF2').length <= 1 ? 1 : 0, 1);
    const G = deck(); Object.assign(G.P.find((x) => x.id === 'mLF'), { cardType: '시즌' });
    const rg = bestLineup(G.P, G.lm, sdB);
    eq('시즌 카드가 골글 자리에 들어오면 실제 셋포가 달라진다', BATS.some((s) => rg.lm[s] === 'mLF') ? (rg.sp.after !== rg.sp.now ? 1 : 0) : 1, 1);
    eq('셋포가 달라져도 계획 점수는 지금 셋포로 센 값', exact(G.P, applyPlan(G.lm, sdB, rg).lm, Object.assign({}, sdB, rg.sd), G.lm, 'keep').tot, rg.after, 0.001);
  }
  /* ⑧ 골든글러브 — 라인업 21칸에서 다섯 장, 자팀 골글이 있으면 여섯 장까지 (넘으면 역시너지) */
  {
    const ggCount = (P, lm) => { const byId = {}; P.forEach((x) => { byId[x.id] = x; }); let n = 0, own = 0;
      L21.forEach((s) => { const x = byId[lm[s]]; if (x && x.cardType === '골든글러브') { n++; if (x.team === '기아') own++; } }); return { n, own }; };
    /* 주전은 시그니처, 투수는 임팩트 · 골글 타팀 넷이 주전 — '내 선수'에 센 타팀 골글 둘 → 다섯 장까지만 */
    const mk = (ownGG) => {
      const E = deck({ pit: { cardType: '임팩트' } });
      E.P.forEach((x) => { if (x.role === '타자' && x.id[0] === 'b') x.cardType = '시그니처'; });
      ['b1B', 'b2B', 'b3B', 'bSS'].forEach((id) => { Object.assign(E.P.find((x) => x.id === id), { cardType: '골든글러브', team: '삼성' }); });
      if (ownGG) Object.assign(E.P.find((x) => x.id === 'bC'), { cardType: '골든글러브', team: '기아' });
      E.P.find((x) => x.id === 'mLF').team = '삼성';
      E.P.find((x) => x.id === 'm2B').cardType = '시그니처';   /* '내 선수'에 자팀 골글이 없게 (있으면 그 선수를 넣어 여섯 장을 여는 게 맞는 답이다) */
      E.P.push(bat('mCF', 'CF', { team: '삼성', power: 178, accuracy: 166 }), bat('mRF', 'RF', { team: '삼성', power: 176, accuracy: 168 }));
      return E;
    };
    const E = mk(false);
    const rr = bestLineup(E.P, E.lm, sdB);
    const c1 = ggCount(E.P, rr.lm);
    eq('자팀 골글이 없으면 골글은 다섯 장까지 (타팀 골글 넷 + 하나만 더)', c1.n, 5);
    eq('골글 장수를 계획이 알려 준다 (유효 다섯 장 · 한도 다섯 장)', rr.gg.after * 10 + rr.gg.max, 55);
    const E2 = mk(true);
    const r6 = bestLineup(E2.P, E2.lm, sdB);
    const c2 = ggCount(E2.P, r6.lm);
    eq('자팀 골글이 있으면 여섯 장까지 (자팀 포함 일곱 장은 안 된다)', c2.n, 6);
    eq('여섯 장 — 자팀 골글은 그대로 주전', c2.own >= 1 ? 1 : 0, 1);
    eq('골글 한도 덱 — 다시 세어도 같은 점수', exact(E2.P, applyPlan(E2.lm, sdB, r6).lm, Object.assign({}, sdB, r6.sd), E2.lm, 'keep').tot, r6.after, 0.001);
    /* 지금 이미 한도를 넘긴 덱은 그 장수까지만 (늘리지 않는다) */
    const r7 = bestLineup(D.P, D.lm, sdB);
    eq('이미 넘긴 덱(모두 자팀 골글)은 지금 장수를 넘지 않는다', r7.gg.after <= r7.gg.now ? 1 : 0, 1);
  }
  /* ⑨ 시너지 — 후보 여섯 칸으로도 되살릴 수 없을 만큼 임팩트 · 시그니처가 줄면 알린다 */
  {
    /* 주전 시그니처 다섯 · 임팩트 넷 + 임팩트 투수 하나 → 두 시너지 켜짐. '내 선수'에 아주 센 국가대표 타자 아홉 */
    const E = deck({ pit: { cardType: '골든글러브' } });
    const order = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
    order.forEach((s, i) => { const x = E.P.find((y) => y.id === E.lm[s]); x.cardType = i < 5 ? '시그니처' : '임팩트'; });
    E.P.find((x) => x.id === 'pSP1').cardType = '임팩트';
    order.forEach((s) => { E.P.push(bat('n' + s, s === 'DH' ? 'LF' : s, { cardType: '국가대표', team: '기아', power: 200, accuracy: 190 })); });
    const rr = bestLineup(E.P, E.lm, sdB);
    eq('주전 아홉이 모두 국가대표로 바뀐다', BATS.every((s) => String(rr.lm[s]).charAt(0) === 'n') ? 1 : 0, 1);
    eq('시그 다섯 + 임팩트 넷을 후보 여섯 칸으로 다 되살릴 수 없다 — 알림', rr.syn ? 1 : 0, 1);
    eq('알림 — 하나씩은 되살릴 수 있고 함께는 안 된다 (후보 칸이 모자람)', rr.syn && rr.syn.joint ? 1 : 0, 1);
    eq('되살릴 수 있는 만큼 되살린 TOTAL 은 계획 점수보다 높지 않다', rr.syn && rr.syn.after <= rr.after + 1e-9 ? 1 : 0, 1);
  }
}
/* ── 잠재력 — 장타억제 · 침착은 선발 / 불펜(중계 · 마무리) 표가 따로 (2026-11-08 사용자 지정, 신버전만) ──
   사용자 표: S · SR · SR+ 칸은 앞 등급에서 더 받는 몫, '계'가 SR+ 점수
     장타억제 선발 5 · +2 · +9 = 16 / 불펜 6 · +2 · +11 = 19 · 침착 선발 3 · +1 · +5 = 9 / 불펜 2 · +1 · +3 = 6 (풀스윙 · 클러치는 그대로) */
console.log('\n[잠재력 선발 / 불펜] 장타억제 · 침착은 중계 · 마무리가 불펜 표 (신버전만)');
{
  const P = (g, t, sk, role) => getPotScoreByType(g, t, sk === undefined ? null : sk, role);
  eq('불펜 장타억제 S', P('S', '장타억제(불펜)'), 6);
  eq('불펜 장타억제 SR = S + 2', P('SR', '장타억제(불펜)'), 8);
  eq('불펜 장타억제 SR+ = SR + 11 (계 19)', P('SR+', '장타억제(불펜)'), 19);
  eq('불펜 장타억제 S+ · SS · SS+ 는 S ~ SR 을 고르게 (6.5 · 7 · 7.5)', P('S+', '장타억제(불펜)') * 100 + P('SS', '장타억제(불펜)') * 10 + P('SS+', '장타억제(불펜)'), 650 + 70 + 7.5);
  eq('불펜 침착 S', P('S', '침착(불펜)'), 2);
  eq('불펜 침착 SR = S + 1', P('SR', '침착(불펜)'), 3);
  eq('불펜 침착 SR+ = SR + 3 (계 6)', P('SR+', '침착(불펜)'), 6);
  eq('불펜 침착 S+ · SS · SS+ (2.25 · 2.5 · 2.75)', P('S+', '침착(불펜)') * 100 + P('SS', '침착(불펜)') * 10 + P('SS+', '침착(불펜)'), 225 + 25 + 2.75);
  eq('선발 표는 그대로 — 장타억제 S 5 · SR 7 · SR+ 16', P('S', '장타억제') * 100 + P('SR', '장타억제') * 10 + P('SR+', '장타억제'), 500 + 70 + 16);
  eq('선발 표는 그대로 — 침착 S 3 · SR 4 · SR+ 9', P('S', '침착') * 100 + P('SR', '침착') * 10 + P('SR+', '침착'), 300 + 40 + 9);
  eq('C ~ A+ 는 선발과 같다 (장타억제 C · A+)', P('C', '장타억제(불펜)') * 10 + P('A+', '장타억제(불펜)'), P('C', '장타억제') * 10 + P('A+', '장타억제'));
  eq('C ~ A+ 는 선발과 같다 (침착 C · B)', P('C', '침착(불펜)') * 10 + P('B', '침착(불펜)'), P('C', '침착') * 10 + P('B', '침착'));
  eq('풀스윙 · 클러치는 그대로 (SR+ 14 · 10)', P('SR+', '풀스윙') * 100 + P('SR+', '클러치'), 1400 + 10);
  /* 보직을 넘기면 중계 · 마무리는 불펜 표 */
  eq('중계 장타억제 SR+ = 19', P('SR+', '장타억제', null, '중계'), 19);
  eq('마무리 장타억제 SR+ = 19', P('SR+', '장타억제', null, '마무리'), 19);
  eq('선발 장타억제 SR+ = 16', P('SR+', '장타억제', null, '선발'), 16);
  eq('보직 없이 부르면 예전 그대로 16', P('SR+', '장타억제'), 16);
  eq('중계 침착 S = 2 · 선발 침착 S = 3', P('S', '침착', null, '중계') * 10 + P('S', '침착', null, '선발'), 23);
  eq('풀스윙은 불펜 줄이 없어 보직과 상관없다', P('SR+', '풀스윙', null, '중계'), 14);
  eq('각성 잠재력도 보직과 상관없다', P('S', '땅볼형', null, '중계'), 10);
  eq('구버전은 불펜도 선발 줄 (장타억제 SR+ 16 · 침착 SR+ 9)', withScoreVer('v10', () => P('SR+', '장타억제', null, '중계') * 10 + P('SR+', '침착', null, '마무리')), 169);
  /* 관리자가 저장한 표에 불펜 줄이 없으면 코드 표로, 있으면 그 값으로 */
  eq('저장 표에 불펜 줄이 없으면 코드 불펜 표', P('SR+', '장타억제', { potScoresByType: { '장타억제': { 'SR+': 16 } } }, '중계'), 19);
  eq('저장 표의 불펜 줄은 그대로 쓴다', P('SR+', '장타억제', { potScoresByType: { '장타억제(불펜)': { 'SR+': 20 } } }, '중계'), 20);
  eq('저장 표에 종류가 없으면 코드의 그 종류 표 (침착 S 3)', P('S', '침착', { potScoresByType: {} }, '선발'), 3);
  /* 투수 점수 — 같은 카드라도 보직에 따라 잠재 몫이 다르다 */
  const pit = (pos, pots) => calcPit(Object.assign({ role: '투수', position: pos, hand: '우', change: 120, stuff: 130, control: 110, cardType: '시즌', sLvManual: true }, pots), {}, null).total;
  const potPart = (pos, pots) => Math.round((pit(pos, pots) - pit(pos, {})) * 100) / 100;
  eq('중계 장타억제 SR+ 몫 19', potPart('중계', { pot1: 'SR+', potType1: '장타억제' }), 19);
  eq('마무리 장타억제 SR+ 몫 19', potPart('마무리', { pot1: 'SR+', potType1: '장타억제' }), 19);
  eq('선발 장타억제 SR+ 몫 16', potPart('선발', { pot1: 'SR+', potType1: '장타억제' }), 16);
  eq('중계 침착 SR 몫 3 · 선발 4', potPart('중계', { pot2: 'SR', potType2: '침착' }) * 10 + potPart('선발', { pot2: 'SR', potType2: '침착' }), 34);
  eq('종류를 안 적어도 투수는 장타억제 · 침착 (중계 SR+ · S → 19 + 2)', potPart('중계', { pot1: 'SR+', pot2: 'S' }), 21);
  eq('구버전 중계 장타억제 SR+ 몫은 예전 16', withScoreVer('v10', () => potPart('중계', { pot1: 'SR+', potType1: '장타억제' })), 16);
  eq('타자 풀스윙 SR+ 는 그대로 14', Math.round((calcBat({ hand: '우', power: 150, accuracy: 120, eye: 100, cardType: '시즌', role: '타자', pot1: 'SR+', potType1: '풀스윙' }, {}, null).total - calcBat({ hand: '우', power: 150, accuracy: 120, eye: 100, cardType: '시즌', role: '타자' }, {}, null).total) * 100) / 100, 14);
}
{
  /* '내 선수' 순서 (2026-11-13 사용자 지정) — 탭 선수끼리만 · 끼워 넣기 · 정렬(저장) · 정렬 전. 새 선수 맨 위 · 끌기는 화면 시험 */
  const eqs = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}  = ${got}`); } else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); } };
  const P = [{ id: 'b1', name: '가', role: '타자' }, { id: 'p1', name: '투1', role: '투수', position: '선발' }, { id: 'b2', name: '나', role: '타자' },
    { id: 'b3', name: '다', role: '타자' }, { id: 'p2', name: '투2', role: '투수', position: '중계' }, { id: 'b4', name: '라', role: '타자' }];
  const ids = (a) => a.map((x) => x.id).join(',');
  const put = myOrderPut(P, ['b4', 'b1', 'b2', 'b3']);
  eqs('타자만 새 순서로 · 투수가 있던 자리(2 · 5번째)는 그대로', ids(put), 'b4,p1,b1,b2,p2,b3');
  eq('선수 수 그대로', put.length, 6);
  eqs('선수 값은 그대로 옮긴다 (같은 객체)', put[0] === P[5] && put[2] === P[0] ? '같음' : '다름', '같음');
  eqs('원래 목록은 안 바뀜', ids(P), 'b1,p1,b2,b3,p2,b4');
  const part = myOrderPut(P, ['b4', 'b1', 'b2']);
  eqs('일부만 주면 그 선수들끼리만 자리를 바꾼다 (b3 · 투수는 그대로)', ids(part), 'b4,p1,b1,b3,p2,b2');
  eqs('… 빠지거나 겹치는 선수 없음', part.map((x) => x.id).sort().join(','), P.map((x) => x.id).sort().join(','));
  eqs('모르는 id 가 섞이면 그대로', ids(myOrderPut(P, ['b4', 'b1', 'b2', 'zz'])), ids(P));
  eqs('같은 id 가 두 번이면 그대로', ids(myOrderPut(P, ['b1', 'b1', 'b2', 'b3'])), ids(P));
  const T = ['a', 'b', 'c', 'd', 'e'];
  eqs('아래로 끌기 — a 를 c 에 놓으면 c 뒤(3번째)', myOrderMove(T, 'a', 'c').join(''), 'bcade');
  eqs('위로 끌기 — e 를 b 에 놓으면 b 앞(2번째)', myOrderMove(T, 'e', 'b').join(''), 'aebcd');
  eqs('▲ 한 칸 — c 를 b 자리로', myOrderMove(T, 'c', 'b').join(''), 'acbde');
  eqs('▼ 한 칸 — c 를 d 자리로', myOrderMove(T, 'c', 'd').join(''), 'abdce');
  eqs('제자리 · 모르는 id 는 그대로', myOrderMove(T, 'c', 'c').join('') + '/' + myOrderMove(T, 'x', 'a').join(''), 'abcde/abcde');
  eqs('끌기 전 배열은 안 바뀜', T.join(''), 'abcde');
  eqs('정렬 전으로 — 그 순서대로', myOrderRestore(['c', 'a', 'b'], ['a', 'b', 'c']).join(''), 'abc');
  eqs('… 그사이 새로 넣은 선수는 맨 위', myOrderRestore(['n', 'c', 'a', 'b'], ['a', 'b', 'c']).join(''), 'nabc');
  eqs('… 그사이 지운 선수는 빠짐', myOrderRestore(['c', 'a'], ['a', 'b', 'c']).join(''), 'ac');
  const BO = ['3B', 'DH', 'C', '1B', '2B', 'SS', 'LF', 'CF', 'RF'];
  eq('라인업 자리 — 타순 1번 0 · 9번 8', myLineupRank('3B', BO) * 10 + myLineupRank('RF', BO), 8);
  eq('… 후보 BN1 10 · BN6 15 (타순 뒤)', myLineupRank('BN1', BO) * 100 + myLineupRank('BN6', BO), 1015);
  eq('… SP2 2 · RP3 13 · RP8 18 · CP 30', myLineupRank('SP2', BO) * 1000000 + myLineupRank('RP3', BO) * 10000 + myLineupRank('RP8', BO) * 100 + myLineupRank('CP', BO), 2131830);
  eqs('… 라인업 밖은 null', String(myLineupRank(null, BO)), 'null');
  const L = [{ id: 'x1', name: '최형우', cardType: '시그니처' }, { id: 'x2', name: '김도영', cardType: '임팩트' }, { id: 'x3', name: '오스틴', cardType: '올스타' },
    { id: 'x4', name: '양의지', cardType: '골든글러브' }, { id: 'x5', name: '나성범', cardType: '라이브' }];
  const slot = { x1: 'DH', x2: '3B', x3: null, x4: 'C', x5: 'BN2' }, sc = { x1: 443.3, x2: 469.6, x3: 370.2, x4: 453.7, x5: 299.3 };
  const run = (k) => myOrderSort(k, L, (pl) => myLineupRank(slot[pl.id], BO), (pl) => sc[pl.id]).join(',');
  eqs('정렬 종류 4가지', MY_SORTS.map((o) => o.k).join(','), 'lineup,score,name,type');
  eqs('라인업 순 — 타순(김도영 · 최형우 · 양의지) → 후보 → 라인업 밖', run('lineup'), 'x2,x1,x4,x5,x3');
  eqs('점수순 — 높은 선수부터', run('score'), 'x2,x4,x1,x3,x5');
  eqs('이름순 — 가나다', run('name'), 'x2,x5,x4,x3,x1');
  eqs('카드 종류순 — ' + CARD_TYPES.join(' · '), run('type'), 'x4,x1,x2,x5,x3');
  const L2 = [{ id: 't1', name: '가', cardType: '임팩트' }, { id: 't2', name: '나', cardType: '임팩트' }, { id: 't3', name: '다', cardType: '임팩트' }];
  eqs('같은 값이면 지금 순서 그대로 (라인업 밖끼리)', myOrderSort('lineup', L2, () => null, () => 1).join(','), 't1,t2,t3');
  eqs('같은 종류는 점수순', myOrderSort('type', L2, () => null, (pl) => ({ t1: 1, t2: 3, t3: 2 })[pl.id]).join(','), 't2,t3,t1');
  eqs('모르는 정렬이면 지금 순서', myOrderSort('?', L2, () => null, () => 0).join(','), 't1,t2,t3');
  eqs('정렬은 다른 탭 선수 자리를 안 건드림 (정렬 → 넣기)', ids(myOrderPut(P, myOrderSort('name', P.filter((x) => x.role === '타자').reverse(), () => null, () => 0))), 'b1,p1,b2,b3,p2,b4');
}
/* ═══ 구속 반영 (2026-11-20) — 칸 · 계산은 다 넣고 가중치는 0 ═══
   가중치 0 이면 점수가 예전과 같고(운영 저장 덱 6,123벌 · 투수 51,517명 대조), 관리자가 구속 가중치를 넣으면 그때부터 점수에 들어간다 */
console.log('\n[구속 반영 — 가중치 0 준비 · 넣으면 바로]');
__setScoreVer('v11');
{
  const eqs = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}  = ${got}`); } else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); } };
  eq('선발 · 중계 · 마무리 구속 가중치 0', ['선발', '중계', '마무리'].reduce((a, k) => a + V_getPW(k).vel, 0), 0);
  eq('구버전도 구속 0', withScoreVer('v10', () => V_getPW('선발').vel), 0);
  eq('가중치 0 이면 velWeighted 꺼짐', V_velWeighted() ? 1 : 0, 0);

  /* 강화 · 각성 구속 — 게임 강화 능력치 표(구속 = 파워 칸) · 골글 각성 표(구속 = 인내 칸) · in100 3,643장 */
  const ev = (ct, lv) => V_getEnhVal(ct, '구속', lv);
  eq('골글 10강 구속 = 파워 25', ev('골든글러브', '10강'), V_getEnhVal('골든글러브', '파워', '10강'));
  eq('골글 5강 10 · 9강 20', ev('골든글러브', '5강') * 100 + ev('골든글러브', '9강'), 1020);
  eq('골글 2각성 25 · 3각성 27', ev('골든글러브', '2각성') * 100 + ev('골든글러브', '3각성'), 2527);
  eq('골글 4각성 29 (파워는 27 — 각성은 인내 칸을 따른다)', ev('골든글러브', '4각성'), 29);
  eq('골글 8각성 31 · 9각성 31', ev('골든글러브', '8각성') * 100 + ev('골든글러브', '9각성'), 3131);
  eq('시그 6각성 26 (in100)', ev('시그니처', '6각성'), 26);
  eq('시그 9각성 28 (파워 29)', ev('시그니처', '9각성'), 28);
  eq('국대 9강 20 (in100 — 제구 22 와 다름)', ev('국가대표', '9강'), 20);
  eq('국대 1각성 24 · 3각성 25 · 7각성 26 · 9각성 28', [1, 3, 7, 9].map((k) => ev('국가대표', k + '각성')).join('') === '24252628' ? 1 : 0, 1);
  eq('임팩 10강 14 · 3각성 14 · 4각성 15 · 9각성 16', [ev('임팩트', '10강'), ev('임팩트', '3각성'), ev('임팩트', '4각성'), ev('임팩트', '9각성')].join('') === '14141516' ? 1 : 0, 1);
  eq('올스타 10강 24', ev('올스타', '10강'), 24);
  eq('라이브 9각성 = 10강 24 (각성 없음)', ev('라이브', '9각성'), 24);
  eq('시즌 10강 18', ev('시즌', '10강'), 18);

  /* 포지션 특훈 구속 — 10-21 사진 14장. 재설정 없음 */
  const pz2 = { id: 'pz2', role: '투수', position: '선발', cardType: '시즌', change: 100, stuff: 100, control: 100, speed: 60, stars: 5 };
  const velOf = (sd, slot) => V_calcSDBonus(pz2, slot, Object.assign({ teamName: '기아' }, sd), 0).vel;
  const LV20 = { SP1: 6, SP2: 7, SP3: 6, SP4: 6, SP5: 6, RP1: 7, RP2: 7, RP3: 6, RP4: 6, RP5: 5, RP6: 5, RP7: 5, RP8: 5, CP: 7 };
  const bad = Object.keys(LV20).filter((s) => velOf({}, s) !== LV20[s]);
  eqs('포지션 특훈 Lv20 구속 14자리 (in100 과 같음)', bad.join(',') || '모두 맞음', '모두 맞음');
  eq('SP2 12레벨 구속 3', velOf({ pt_SP2: { level: 12 } }, 'SP2'), 3);
  eq('CP 14레벨 구속 4', velOf({ pt_CP: { level: 14 } }, 'CP'), 4);
  eq('레벨 0 이면 0', velOf({ pt_SP1: { level: 0 } }, 'SP1'), 0);
  eq('구속은 재설정이 없다 (r0 ~ r3 를 넣어도 Lv20 6)', velOf({ pt_SP1: { level: 20, r0: 3, r1: 3, r2: 3, r3: 3 } }, 'SP1'), 6);
  eq('유니폼 구속 +2', velOf({ pt_SP3: { level: 0 }, uniVel: 2 }, 'SP3'), 2);
  eq('투수 주장 구속 +3', velOf({ pt_SP3: { level: 0 }, capPitId: 'pz2', capPitVel: 3 }, 'SP3'), 3);
  eq('주장(투수일 때) 구속 +2', velOf({ pt_SP3: { level: 0 }, capBatId: 'pz2', capBatVel: 2 }, 'SP3'), 2);
  eq('다른 선수가 주장이면 안 오른다', velOf({ pt_SP3: { level: 0 }, capPitId: 'x', capPitVel: 3 }, 'SP3'), 0);

  /* calcPit — 화면 값(speed) · 점수 */
  const pv = { role: '투수', position: '선발', cardType: '골든글러브', change: 100, stuff: 110, control: 90, speed: 70, hand: '우' };
  const pvs = Object.assign({}, pv, { specVel: 2 });
  const lu = { enhance: '9각성', trainVel: 9 };
  const bon = { c: 0, s: 0, ctl: 0, vel: 6 };
  eq('구속 = 기본 70 + 9각성 31 + 훈련 9 + 특훈 2 + 보너스 6', V_calcPit(pvs, lu, bon).speed, 70 + 31 + 9 + 2 + 6);
  eq('FA 시그면 구속도 -3 (9각성 28)', V_calcPit(Object.assign({}, pvs, { cardType: '시그니처', isFa: true }), lu, null).speed, 70 + 28 + 9 + 2 - 3);
  eq('가중치 0 — 구속이 달라도 점수 같다', V_calcPit(pvs, lu, bon).total - V_calcPit(pv, { enhance: '9각성' }, { c: 0, s: 0, ctl: 0, vel: 0 }).total, 0, 1e-12);
  eq('묶음 점수 — 가중치 0 이면 구속을 넣어도 같다', V_pitStatScore('선발', 10, 10, 10, 50) - V_pitStatScore('선발', 10, 10, 10), 0, 1e-12);
  eq('포수리드 5렙 구속 1 · 7렙 2 · 10렙 2', V_CATCH['5렙'].vel * 100 + V_CATCH['7렙'].vel * 10 + V_CATCH['10렙'].vel, 122);

  /* 가중치를 넣으면 — 관리자 저장본(applyV11) 길 */
  const cp = V_v11EditCopy({});
  eq('관리자 사본에 구속 칸(0)', cp.weights['선발'].vel + cp.weights['불펜'].vel, 0);
  cp.weights['선발'].vel = 0.2; cp.weights['불펜'].vel = 0.3;
  V_applyV11({ v11: cp });
  eq('저장본 선발 구속 0.2', V_getPW('선발').vel, 0.2);
  eq('저장본 불펜 0.3 → 마무리도 0.3', V_getPW('마무리').vel, 0.3);
  eq('velWeighted 켜짐', V_velWeighted() ? 1 : 0, 1);
  eq('점수 = (훈련 9 + 특훈 2 + 보너스 6) x 0.2 만큼 오른다', V_calcPit(pvs, lu, bon).total - V_calcPit(pv, { enhance: '9각성' }, { c: 0, s: 0, ctl: 0, vel: 0 }).total, 17 * 0.2, 0.006);
  eq('전술 +2 = 2 x (2.40 + 0.2)', V_calcPit(pv, {}, { c: 0, s: 0, ctl: 0, tac: 2 }).total - V_calcPit(pv, {}, null).total, 2 * 2.6, 0.006);
  eq('포수리드 10렙(선발) = (2 x 2.40 + 2 x 0.2) x 0.9', V_calcPit(pv, {}, { c: 0, s: 0, ctl: 0, _sdState: { catchLead: '10렙' } }).total - V_calcPit(pv, {}, null).total, (4.8 + 0.4) * 0.9, 0.006);
  eq('구버전 점수는 그대로 (구속 0)', withScoreVer('v10', () => V_getPW('선발').vel), 0);
  const noVel = { role: '투수', trainC: 20, trainS: 20, trainCtl: 10 };
  eq('구속 미입력 — 가중치가 있을 때만', V_velMissing(noVel) ? 1 : 0, 1);
  eqs('랭챌 구간 — 구속 훈련도 본다', V_rankTrainMissing(noVel, 'SP1').join(','), '구속');
  eqs('랭챌 구간 — 구속 넣으면 통과', V_rankTrainMissing(Object.assign({}, noVel, { trainVel: 8 }), 'SP1').join(','), '');
  /* 구속 칸이 없는 옛 저장본 → 0 (NaN 이 섞이면 TOTAL 이 사라진다) */
  const old = JSON.parse(JSON.stringify(cp)); delete old.weights['선발'].vel; delete old.weights['불펜'].vel;
  V_applyV11({ v11: old });
  eq('구속 칸 없는 옛 저장본 → 구속 0', V_getPW('선발').vel, 0);
  eq('그때 점수도 숫자', Number.isFinite(V_calcPit(pvs, lu, bon).total) ? 1 : 0, 1);
  eq('구속 가중치가 숫자가 아니면 저장본을 안 쓴다', V_v11WeightsOk({ '선발': { c: 1, s: 1, ctl: 0, vel: 'x' }, '불펜': { c: 1, s: 1, ctl: 0 } }) ? 1 : 0, 0);
  V_applyV11({});
  eq('가중치 0 으로 돌아가면 미입력도 꺼짐', V_velMissing(noVel) ? 1 : 0, 0);
  eqs('랭챌 구간 — 가중치 0 이면 구속은 안 본다', V_rankTrainMissing(noVel, 'SP1').join(','), '');

  /* 선수 칸이 저장 · 라인업 · 고점 · 연구소를 따라간다 */
  eq('라인업 입력에 구속 훈련', V_lineupLu({ trainVel: 5 }).trainVel, 5);
  V_setSeed([{ id: 'tv1', role: '투수', position: '선발', cardType: '골든글러브', name: '구속시험', speed: 70, change: 1, stuff: 1, control: 1 }]);
  const mp = V_mergePl({ id: 'u1', dbId: 'tv1', trainVel: 7, specVel: 3 });
  eq('저장된 구속 훈련 · 특훈이 도감 카드와 합쳐져도 남는다', mp.trainVel * 10 + mp.specVel, 73);
  eq('… 도감 기본 구속 70', mp.speed, 70);
  const pk = V_peakPl({ role: '투수', position: '선발', cardType: '골든글러브', trainC: 1, trainS: 1, trainCtl: 1, trainVel: 9, hand: '우' }, 'SP1');
  eq('고점판독 — 표에 구속 칸이 아직 없으면 내 구속 훈련 그대로', pk.trainVel, 9);
  eq('연구소 표준 칸에 구속 훈련 · 특훈', (V_LAB_STD_FIELDS.indexOf('trainVel') >= 0 && V_LAB_STD_FIELDS.indexOf('specVel') >= 0) ? 1 : 0, 1);
}
/* ═══ 라커룸 리더 영향력 (2026-11-21) ═══
   규칙: 리더 레벨 5 · 10 · 15 · 20 마다 한 줄, 받는 선수가 리더보다 6 · 11 · 16 · 21 이상 낮으면 차례로 +1. 리더끼리는 안 받는다 */
console.log('\n[라커룸 리더 영향력]');
__setScoreVer('v11');
{
  const eqs = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}  = ${got}`); } else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); } };
  const gs = (g) => Object.keys(g || {}).sort().map((k) => k + g[k]).join(' ');
  eq('문턱 6 · 11 · 16 · 21', L_STEPS.join('') === '6111621' ? 1 : 0, 1);
  eqs('투수 Lv5 줄 — 구속 비교 → 구속 · 지구력 · 구속 · 변화', L_TABLE['투수'][0].cmp + ':' + L_TABLE['투수'][0].gain.join(','), 'vel:vel,sta,vel,c');
  eqs('투수 Lv20 줄 — 구위 비교 → 제구 · 구위 · 변화 · 제구', L_TABLE['투수'][3].cmp + ':' + L_TABLE['투수'][3].gain.join(','), 's:ctl,s,c,ctl');
  eqs('타자 Lv5 줄 — 인내 비교 → 인내 · 주루 · 인내 · 정확', L_TABLE['타자'][0].cmp + ':' + L_TABLE['타자'][0].gain.join(','), 'n:n,run,n,a');
  eqs('타자 Lv20 줄 — 파워 비교 → 선구 · 파워 · 정확 · 선구', L_TABLE['타자'][3].cmp + ':' + L_TABLE['타자'][3].gain.join(','), 'p:e,p,a,e');
  const src = (lv, v) => ({ lv, v });
  eqs('차이 5 면 없음', gs(L_gains(false, { vel: 100 }, [src(5, { vel: 105 })])), '');
  eqs('차이 6 이면 구속 +1', gs(L_gains(false, { vel: 100 }, [src(5, { vel: 106 })])), 'vel1');
  eqs('차이 21 이면 구속 +2 · 지구력 +1 · 변화 +1', gs(L_gains(false, { vel: 100 }, [src(5, { vel: 121 })])), 'c1 sta1 vel2');
  eqs('레벨 9 는 Lv5 줄만 (제구 차이는 안 봄)', gs(L_gains(false, { vel: 100, ctl: 100 }, [src(9, { vel: 106, ctl: 130 })])), 'vel1');
  eqs('리더보다 높으면 없음', gs(L_gains(false, { vel: 150 }, [src(20, { vel: 120 })])), '');
  eq('레벨 0 ~ 27 로 자름 · 숫자 아니면 0', L_lv(28) * 100 + L_lv('x') + L_lv(-3), 2700);

  /* Y 덱(11-19 LD플레이어, 한화) — 주장 폰세 · 투수조장 류현진 Lv10, 유니폼 변 2 · 구 2. 게임 종합 · 라커룸 줄 그대로.
     받는 선수 값 = 종합 − 라커룸 + 유니폼(리더 버프만 뺀 값). 라커룸 − 유니폼 = 리더 몫 이어야 한다. 순서 [구속, 변화, 구위, 제구, 지구력, 수비] */
  const KEY = ['vel', 'c', 's', 'ctl', 'sta', 'def'], UNI = [0, 2, 2, 0, 0, 0];
  const Y = { '안우진': [[137, 147, 155, 141, 139, 128], [1, 2, 3, 1, 1, 1]], '폰세': [[143, 159, 163, 164, 143, 132], [3, 4, 4, 2, 2, 2]],
    '정민철': [[128, 136, 157, 144, 137, 135], [2, 2, 3, 1, 2, 1]], '류현진': [[121, 140, 158, 143, 131, 110], [2, 4, 4, 2, 2, 2]],
    '송진우': [[118, 136, 153, 133, 129, 112], [2, 3, 3, 2, 3, 1]], '문동주': [[132, 139, 152, 132, 129, 111], [1, 2, 3, 2, 3, 1]],
    '박상원': [[124, 134, 155, 132, 126, 108], [2, 3, 3, 2, 3, 1]], '한용덕': [[122, 131, 151, 132, 134, 115], [2, 3, 3, 2, 3, 1]],
    '이태양': [[135, 133, 151, 138, 132, 129], [1, 2, 3, 1, 2, 1]], '정우주': [[141, 152, 144, 138, 137, 130], [0, 2, 3, 1, 2, 1]],
    '김서현': [[128, 122, 130, 123, 128, 120], [2, 2, 4, 2, 3, 2]], '구대성': [[120, 138, 157, 136, 128, 114], [2, 3, 3, 1, 3, 1]] };
  const obj = (a) => { const o = {}; KEY.forEach((k, i) => { o[k] = a[i]; }); return o; };
  const leaders = [src(10, obj(Y['폰세'][0])), src(10, obj(Y['류현진'][0]))];
  const bad = [];
  Object.keys(Y).filter((n) => n !== '폰세' && n !== '류현진').forEach((n) => {
    const [fin, lr] = Y[n];
    const mine = obj(fin.map((v, i) => v - lr[i] + UNI[i]));
    const g = L_gains(false, mine, leaders);
    const got = KEY.map((k) => g[k] || 0).join(','), want = lr.map((v, i) => v - UNI[i]).join(',');
    if (got !== want) bad.push(n + ' ' + got + ' / 게임 ' + want);
  });
  eqs('Y 덱 투수 10명 라커룸(리더 몫) 6칸 모두 게임과 같다', bad.join(' | ') || '10명 모두 같음', '10명 모두 같음');

  /* 아래 시험은 개인 보너스를 직접 넣은 값으로 본다 — 실제 레벨 표(LEADER_SELF_BONUS)는 잠시 비우고 끝에 되돌린다 */
  const SELF_KEEP = JSON.parse(JSON.stringify(L_SELF)); Object.keys(L_SELF).forEach((k) => { L_SELF[k] = {}; });
  /* 라인업 계산 — computeLineupSetDeck 이 리더 값을 구하고 calcSDBonus 가 받는 선수에게 더한다 */
  const mk = (id, extra) => Object.assign({ id, role: '투수', position: '선발', cardType: '시그니처', team: '한화', year: 2020, hand: '우',
    change: 100, stuff: 100, control: 100, speed: 100, stars: 5, enhance: '10강' }, extra || {});
  const P = { SP1: mk('L', { speed: 130, control: 120 }), SP2: mk('R'), SP3: mk('L2', { speed: 128, change: 140 }), RP1: mk('Q', { position: '중계', subPosition: 'RP1' }),
    C: mk('B', { role: '타자', position: '포수', power: 100, accuracy: 100, eye: 100, patience: 130 }),
    '1B': mk('T', { role: '타자', position: '1루수', power: 100, accuracy: 100, eye: 100, patience: 100 }),
    BN1: mk('Z', { speed: 90 }) };
  const pick = (s) => P[s] || null;
  const pt0 = { pt_SP1: { level: 0 }, pt_SP2: { level: 0 }, pt_SP3: { level: 0 }, pt_RP1: { level: 0 }, pt_C: { level: 0 }, pt_1B: { level: 0 } };
  const run = (extra) => { const sd = Object.assign({ teamName: '한화' }, pt0, extra); const tsp = L_csd(pick, sd); return { sd, b: (pl, s) => L_sdb(pl, s, sd, tsp, s === 'C' ? 0 : s === '1B' ? 1 : undefined) }; };
  let r = run({ capPitId: 'L', capPitLv: 0 });
  eq('리더 레벨 0 이면 영향력 없음 (예전 점수 그대로)', r.sd._lead === null ? 1 : 0, 1);
  r = run({ capPitId: 'L', capPitLv: 10 });
  /* R: 구속 30 · 제구 20 낮음 → Lv5 구속 +2 · 지구력 +1 · 변화 +1 / Lv10 지구력 +1 · 제구 +1 · 수비 +1 */
  eqs('투수 주장 Lv10 — 받는 투수', gs(r.b(P.SP2, 'SP2').lead), 'c1 ctl1 def1 sta2 vel2');
  eq('… 화면 구속에 +2 가 들어간다', r.b(P.SP2, 'SP2').vel - run({ capPitId: 'L', capPitLv: 0 }).b(P.SP2, 'SP2').vel, 2);
  eqs('… 중계(RP1)도 받는다', gs(r.b(P.RP1, 'RP1').lead), 'c1 ctl1 def1 sta2 vel2');
  eq('… 리더 본인은 안 받는다', r.b(P.SP1, 'SP1').lead === null ? 1 : 0, 1);
  eq('… 후보는 안 받는다', r.b(P.BN1, 'BN1').lead === null ? 1 : 0, 1);
  eq('… 타자는 투수 리더 몫을 안 받는다', r.b(P['1B'], '1B').lead === null ? 1 : 0, 1);
  eq('… 점수: 변화 +1 · 제구 +1 만큼 (구속 가중치 0)', L_pit(P.SP2, L_lu(P.SP2), r.b(P.SP2, 'SP2')).total - L_pit(P.SP2, L_lu(P.SP2), run({ capPitId: 'L', capPitLv: 0 }).b(P.SP2, 'SP2')).total, 1.0 + 0.25, 0.006);
  /* 두 리더 — 주장 L2(투수) Lv5 + 투수 주장 L Lv10. 리더끼리는 안 받는다 */
  r = run({ capBatId: 'L2', capLv: 5, capPitId: 'L', capPitLv: 10 });
  eqs('두 리더 몫을 다 받는다 (L2 구속 28 차 → 구속 +2 · 지구력 +1 · 변화 +1 더)', gs(r.b(P.SP2, 'SP2').lead), 'c2 ctl1 def1 sta3 vel4');
  eq('… 주장 L2 는 투수 주장 L 의 몫을 안 받는다', r.b(P.SP3, 'SP3').lead === null ? 1 : 0, 1);
  eq('… 구속 줄이 열리면 구속이 점수에 영향 (velCounts)', L_vc(r.sd) ? 1 : 0, 1);
  const R2 = Object.assign({}, P.SP2, { trainC: 10, trainS: 10, trainCtl: 5 });
  eqs('… 랭챌 구간 · 훈련 미입력이 구속 훈련도 본다', L_rtm(R2, 'SP2', r.sd).join(','), '구속');
  eqs('… 리더 레벨 0 이면 구속 훈련은 안 본다', L_rtm(R2, 'SP2', run({ capPitId: 'L', capPitLv: 0 }).sd).join(','), '');
  /* 11-25 — 리더는 자팀 선수만: 타팀 리더는 영향력도 없고, 그 선수는 다른(자팀) 리더의 영향력을 받는다 */
  r = run({ teamName: '두산', capPitId: 'L', capPitLv: 10 });
  eq('타팀 투수 주장(덱 두산 · L 한화) → 영향력 없음', r.sd._lead === null ? 1 : 0, 1);
  { const keep = P.SP1; P.SP1 = Object.assign({}, keep, { team: '두산' });
    r = run({ capPitId: 'L', capPitLv: 10, capBatId: 'L2', capLv: 5 });
    eq('… 타팀 투수 주장 L 은 리더가 아님 — 자팀 주장 L2 만 리더', r.sd._lead && r.sd._lead.pit.length === 1 && r.sd._lead.pit[0].id === 'L2' && !r.sd._lead.ids.L ? 1 : 0, 1);
    eq('… 다른 투수는 L2 의 영향력만 받는다', r.b(P.SP2, 'SP2').lead !== null ? 1 : 0, 1);
    P.SP1 = keep; }
  /* 11-25 — _noLead: 한 리더의 영향력만 빼고 센다 (라커룸 '영향력 +x점') */
  r = run({ capPitId: 'L', capPitLv: 10, _noLead: { L: 1 } });
  eq('_noLead — 그 리더뿐이면 영향력 없음', r.sd._lead === null ? 1 : 0, 1);
  r = run({ capBatId: 'L2', capLv: 5, capPitId: 'L', capPitLv: 10, _noLead: { L: 1 } });
  eq('_noLead — 다른 리더(L2) 영향력은 남음 · 리더끼리 안 받기는 그대로', r.sd._lead && r.sd._lead.pit.length === 1 && r.sd._lead.pit[0].id === 'L2' && r.sd._lead.ids.L === 1 ? 1 : 0, 1);
  /* 타자 주장 — 타자 표 */
  r = run({ capBatId: 'B', capLv: 5 });
  eqs('타자 주장 Lv5 — 인내 30 차 → 인내 +2 · 주루 +1 · 정확 +1', gs(r.b(P['1B'], '1B').lead), 'a1 n2 run1');
  eq('… 투수는 타자 주장 몫을 안 받는다', r.b(P.SP2, 'SP2').lead === null ? 1 : 0, 1);
  /* 레벨별 개인 보너스 표 — 그 레벨 값이 있으면 직접 넣은 값 대신 */
  r = run({ capPitId: 'L', capPitLv: 10, capPitC: 7, capPitVel: 7 });
  const manualVel = r.b(P.SP1, 'SP1').vel;
  L_SELF['투수조장'][10] = { c: 2, s: 2, ctl: 2, vel: 2, sta: 2, def: 2 };
  r = run({ capPitId: 'L', capPitLv: 10, capPitC: 7, capPitVel: 7 });
  eq('표에 레벨 10 값이 있으면 그 값 (직접 넣은 7 대신 2)', manualVel - r.b(P.SP1, 'SP1').vel, 5);
  const vTab = r.sd._lead.pit[0].v.vel;
  delete L_SELF['투수조장'][10];
  const vNone = run({ capPitId: 'L', capPitLv: 10 }).sd._lead.pit[0].v.vel;
  L_SELF['투수조장'][10] = { c: 2, s: 2, ctl: 2, vel: 2, sta: 2, def: 2 };
  eq('… 표 값도 개인 보너스라 리더 구속이 2 오른다 (받는 선수와 차이도 2 커짐)', vTab - vNone, 2);
  delete L_SELF['투수조장'][10];
  eq('표에 없는 레벨은 직접 넣은 값', run({ capPitId: 'L', capPitLv: 10, capPitVel: 7 }).b(P.SP1, 'SP1').vel, manualVel);
  Object.keys(SELF_KEEP).forEach((k) => { L_SELF[k] = SELF_KEEP[k]; });
  /* 실제 레벨 표 — 레벨이 오르는데 줄어드는 칸이 없어야 한다 (자료 옮길 때 실수 막기) */
  const down = []; Object.keys(L_SELF).forEach((k) => { const ls = Object.keys(L_SELF[k]).map(Number).sort((x, y) => x - y);
    ls.slice(1).forEach((lv, i) => { const a0 = L_SELF[k][ls[i]], b0 = L_SELF[k][lv]; Object.keys(a0).forEach((st) => { if ((b0[st] || 0) < a0[st]) down.push(k + ' ' + ls[i] + '→' + lv + ' ' + st); }); }); });
  eqs('레벨 표 — 레벨이 오르면 줄지 않는다', down.join(', ') || '없음', '없음');
  /* 12-29 사용자: 세 표 모두 27렙까지 — 1 ~ 27렙 빈틈 없이, 27 위는 사이트에 안 옮김 (12-21 은 26렙 · 12-03 은 24렙 · 11-24 는 21렙까지였음) */
  eq('사이트 최대 리더 레벨 27', L_MAX, 27);
  const holes = []; Object.keys(L_SELF).forEach((k) => { for (let lv = 1; lv <= L_MAX; lv++) if (!L_SELF[k][lv]) holes.push(k + ' ' + lv);
    Object.keys(L_SELF[k]).forEach((lv) => { if (+lv > L_MAX) holes.push(k + ' ' + lv + '(최대 넘음)'); }); });
  eqs('세 표 모두 1 ~ 27렙 빈칸 없음', holes.join(', ') || '없음', '없음');
  const sumBad = []; for (let lv = 1; lv <= L_MAX; lv++) { const ss = Object.keys(L_SELF).map((k) => Object.values(L_SELF[k][lv] || {}).reduce((x, y) => x + y, 0));
    if (new Set(ss).size !== 1) sumBad.push(lv + ':' + ss.join('/')); }
  eqs('레벨마다 세 표 합계가 같다 (10:12 · 15:20 · 20:36 · 21:38 · 24:44 · 26:48 · 27:50)', sumBad.join(' ') || '같음', '같음');
  eq('21렙 합계 38', Object.values(L_SELF['주장(타자)'][21]).reduce((x, y) => x + y, 0), 38);
  eq('레벨 21 은 그대로 21', L_lv(21), 21);
  /* 12-03 — 22 ~ 24렙. 주장(타자)는 시즌 242 · 243 게임 숫자(22 = 8덱 · 23 = 6덱 + 사진 · 24 = 1덱 + 사진, 12-03 최신화 롯데 덱 이대호 22렙도 라인업 63/63) */
  eq('24렙 합계 44 · 레벨 24 는 그대로 24', Object.values(L_SELF['주장(타자)'][24]).reduce((x, y) => x + y, 0) * 100 + L_lv(24), 4424);
  eqs('주장(타자) 22 · 23 · 24렙 = 게임 숫자', [22, 23, 24].map((lv) => ['p', 'a', 'e', 'n', 'run', 'def'].map((k) => L_SELF['주장(타자)'][lv][k]).join(' ')).join(' / '), '7 8 8 5 6 6 / 8 8 8 5 7 6 / 8 8 9 5 7 7');
  /* 12-21 — 25 · 26렙. 주장(타자)는 in100 게임 숫자(25 = 시즌 244 6번째 · 246 12번째, 26 = 시즌 245 8번째 · 246 5번째 — 네 덱 모두 라인업 21장 라커룸 줄이 이 값으로 맞음, 받는 선수 몫은 20렙 줄까지 그대로) · 투수 두 표 25 · 26 은 같은 꼴 추정(바탕 오름 정 · 주 → 제 · 지 / 파 · 인 → 구 · 속) */
  eqs('주장(타자) 25 · 26렙 = 게임 숫자', [25, 26].map((lv) => ['p', 'a', 'e', 'n', 'run', 'def'].map((k) => L_SELF['주장(타자)'][lv][k]).join(' ')).join(' / '), '8 9 9 5 8 7 / 9 9 9 6 8 7');
  eqs('투수 바탕 26렙 = 모두 8 (주장(투수) 26 · 투수조장 26 − 덧셈)', ['c', 's', 'ctl', 'vel', 'sta', 'def'].map((k) => L_SELF['주장(투수)'][26][k]).join('') + ' / ' + ['c', 's', 'ctl', 'vel', 'sta', 'def'].map((k) => L_SELF['투수조장'][26][k] - L_SELF['투수조장'][20][k] + 6).join(''), '888888 / 888888');
  eq('26렙 합계 48 · 레벨 26 은 그대로 26', Object.values(L_SELF['주장(타자)'][26]).reduce((x, y) => x + y, 0) * 100 + L_lv(26), 4826);
  /* 12-29 — 27렙. 주장(타자)는 in100 시즌 247 7번째 덱(최형우'16) 게임 숫자(한 덱 — 26렙에서 정 · 인 +1, 21렙 때와 같은 칸) · 투수 두 표 27 은 21렙에 오른 칸(제구 · 구속)이 다시 오르는 꼴 추정 */
  eqs('주장(타자) 27렙 = 게임 숫자', ['p', 'a', 'e', 'n', 'run', 'def'].map((k) => L_SELF['주장(타자)'][27][k]).join(' '), '9 10 9 7 8 7');
  eqs('투수 두 표 27렙 − 26렙 = 21렙 − 20렙 (제구 · 구속)', ['주장(투수)', '투수조장'].map((t) => ['c', 's', 'ctl', 'vel', 'sta', 'def'].map((k) => (L_SELF[t][27][k] - L_SELF[t][26][k]) + '' + (L_SELF[t][21][k] - L_SELF[t][20][k])).join(' ')).join(' / '), '00 00 11 11 00 00 / 00 00 11 11 00 00');
  eq('27렙 합계 50 · 28 은 27 로', Object.values(L_SELF['주장(타자)'][27]).reduce((x, y) => x + y, 0) * 100 + L_lv(28), 5027);
  /* 20렙부터 세 표 모두 '고른 바탕(칸 차이 1 이하) + 고정 덧셈(20렙 값 − 모두 6)' — 타자는 21 ~ 24 게임 숫자로 확인, 투수 두 표 22 ~ 24 는 이 꼴로 맞춘 추정 */
  const shapeBad = []; Object.keys(L_SELF).forEach((k) => { const ks = Object.keys(L_SELF[k][20]), off = {}; ks.forEach((st) => { off[st] = L_SELF[k][20][st] - 6; });
    for (let lv = 20; lv <= L_MAX; lv++) { const b = ks.map((st) => L_SELF[k][lv][st] - off[st]); if (Math.max(...b) - Math.min(...b) > 1) shapeBad.push(k + ' ' + lv); } });
  eqs('20렙부터 고른 바탕 + 고정 덧셈 (세 표)', shapeBad.join(', ') || '맞음', '맞음');
  eqs('투수 바탕 23렙 = 모두 7 (주장(투수) 23 · 투수조장 23 − 덧셈)', ['c', 's', 'ctl', 'vel', 'sta', 'def'].map((k) => L_SELF['주장(투수)'][23][k]).join('') + ' / ' + ['c', 's', 'ctl', 'vel', 'sta', 'def'].map((k) => L_SELF['투수조장'][23][k] - L_SELF['투수조장'][20][k] + 6).join(''), '777777 / 777777');
  eqs('27렙 영향력 = 20렙 줄까지 (타자 25 · 26렙 덱 4개 · 27렙 1개로 확인 · 30 줄은 모름)', gs(L_gains(true, { p: 100, a: 100, e: 100, n: 100 }, [src(27, { p: 130, a: 130, e: 130, n: 130 })])),
    gs(L_gains(true, { p: 100, a: 100, e: 100, n: 100 }, [src(20, { p: 130, a: 130, e: 130, n: 130 })])));
  eqs('21렙 영향력 = 20렙 줄까지 (25 · 30 줄은 모름)', gs(L_gains(false, { vel: 100, ctl: 100, c: 100, s: 100 }, [src(21, { vel: 130, ctl: 130, c: 130, s: 130 })])),
    gs(L_gains(false, { vel: 100, ctl: 100, c: 100, s: 100 }, [src(20, { vel: 130, ctl: 130, c: 130, s: 130 })])));
  /* 21렙 투수 주장(게임의 투수조장) — 직접 넣은 값(구속 1) 대신 표 값이 리더 본인에게 */
  const r21 = run({ capPitId: 'L', capPitLv: 21, capPitVel: 1, capPitC: 1 }), r0 = run({ capPitId: 'L', capPitLv: 0 });
  eq('투수 주장 21렙 — 리더 구속에 표 값(조장 21렙 구속 6)', r21.b(P.SP1, 'SP1').vel - r0.b(P.SP1, 'SP1').vel, L_SELF['투수조장'][21].vel);
}
{
  /* 타순 가중치 v2 (2026-11-21 사용자 확정) — 신버전 타자 몫 = Σ 능력치 점수 × 그 능력치의 타순 가중치 + 그 밖의 점수 × 타순 가중치.
     화면의 한 숫자(×1.19)는 대표 가중치 = 몫 ÷ 선수 점수. 구버전(v10) 점수는 예전 타순 × 강함 순위 배율 그대로 */
  console.log('\n[타순 가중치 v2] 능력치별 타순 가중치 — 줄마다 합 10 · 강함 순위 배율 없음 (2026-11-21 사용자 확정)');
  const eqs = (label, got, want) => { if (got === want) { pass++; console.log(`  ok   ${label}  = ${got}`); } else { fail++; console.log(`  FAIL ${label}  got ${got}, want ${want}`); } };
  eqs('가중치 줄 다섯 (파 · 정 · 선 · 인 · 그 밖)', BAT_ORDER_KEYS.join(), 'p,a,e,n,etc');
  for (const k of BAT_ORDER_KEYS) {
    eqs(k + ' 줄이 확정본과 같다', BAT_ORDER_W[k].join(), BATW2[k].join());
    eq(k + ' 줄 합 10.00', BAT_ORDER_W[k].reduce((a, b) => a + b, 0), 10, 1e-9);
  }
  eq('그 밖: 2 ~ 4번이 1번보다 높거나 같다', [1, 2, 3].every((k) => batOrderW('etc', k) >= batOrderW('etc', 0)) ? 1 : 0, 1);
  eq('그 밖: 1 ~ 4번 차이는 0.02 안 (타석 수와 타석당 가치가 거의 상쇄)', Math.max(...BATW2.etc.slice(0, 4)) - Math.min(...BATW2.etc.slice(0, 4)), 0.02, 1e-9);
  eq('파워는 4번이 가장 높다', BATW2.p.indexOf(Math.max(...BATW2.p)), 3);
  eq('선구는 1번이 가장 높다', BATW2.e.indexOf(Math.max(...BATW2.e)), 0);
  eq('타순 밖(없는 번호)은 마지막 값', batOrderW('p', 12), 0.97);
  eq('타순을 모르면(undefined) 마지막 값', batOrderW('etc', undefined), 0.99);
  /* 몫 나누기 — 손으로 센 예: 능력치 점수 166 · 131.75 · 60.4 · 21.3, 선수 점수 450, 1번 타순 */
  const ex = batShare({ total: 450, ab: [166, 131.75, 60.4, 21.3] }, 0);
  eq('그 밖의 점수 = 450 − 379.45', ex.etc, 70.55, 1e-9);
  eq('파워 몫 166 × 1.14', ex.parts[0], 189.24, 1e-9);
  eq('정확 몫 131.75 × 1.20', ex.parts[1], 158.1, 1e-9);
  eq('선구 몫 60.4 × 1.27', ex.parts[2], 76.708, 1e-9);
  eq('인내 몫 21.3 × 1.22', ex.parts[3], 25.986, 1e-9);
  eq('그 밖 몫 70.55 × 1.18', ex.parts[4], 83.249, 1e-9);
  eq('몫 합 533.283', ex.share, 533.283, 1e-9);
  eq('대표 가중치 = 몫 ÷ 점수', ex.w, 533.283 / 450, 1e-12);
  eq('batShareOf 는 같은 합', batShareOf({ total: 450, ab: [166, 131.75, 60.4, 21.3] }, 0), 533.283, 1e-9);
  eq('4번 타순이면 파워 몫이 가장 크게 (166 × 1.21)', batShare({ total: 450, ab: [166, 131.75, 60.4, 21.3] }, 3).parts[0], 200.86, 1e-9);
  eq('빈 값은 0', batShareOf(null, 0), 0);
  eq('점수 0 이면 대표 가중치는 그 밖 줄 값', batShare({ total: 0 }, 2).w, 1.20);
  /* calcBat 이 능력치 점수(ab)를 돌려준다 — 화면 능력치 × 능력치 가중치, 국대에이스는 파워 · 정확에 */
  const wv = getW();
  const mk = (n, o) => Object.assign({ name: n, role: '타자', cardType: '골든글러브', team: '기아', year: '2024', hand: '우', stars: 5, power: 150, accuracy: 140, eye: 130, patience: 120, enhance: '9각성' }, o || {});
  const c0 = calcBat(mk('x'), {}, null);
  eq('ab 파워 = 화면 파워 × 능력치 가중치', c0.ab[0], c0.power * wv.p, 1e-9);
  eq('ab 정확', c0.ab[1], c0.accuracy * wv.a, 1e-9);
  eq('ab 선구', c0.ab[2], c0.eye * wv.e, 1e-9);
  eq('ab 인내', c0.ab[3], c0.patience * wv.n, 1e-9);
  const cN = calcBat(mk('x'), {}, { p: 0, a: 0, e: 0, n: 0, _sdState: { natBat: '6렙' } });
  eq('국대에이스 6렙 — 점수 +2 × (파워 + 정확 가중치)', cN.total - c0.total, 2 * (wv.p + wv.a), 1e-9);
  eq('국대에이스 6렙 — ab 파워 +2', cN.ab[0] - c0.ab[0], 2 * wv.p, 1e-9);
  eq('국대에이스 6렙 — ab 정확 +2', cN.ab[1] - c0.ab[1], 2 * wv.a, 1e-9);
  eq('국대에이스는 그 밖의 점수에 안 섞인다', (cN.total - cN.ab.reduce((a, b) => a + b, 0)) - (c0.total - c0.ab.reduce((a, b) => a + b, 0)), 0, 1e-9);
  /* 라인업 TOTAL 의 타자 몫 — 유형이 다른 아홉 명 */
  const sd = { teamName: '기아', bpcIdx: 4 };
  const SL = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
  const P = {};
  SL.forEach((sl, i) => { P[sl] = mk('abcdefghi'[i], { power: 110 + 9 * ((i * 4) % 9), accuracy: 150 - 4 * i, eye: 105 + 7 * ((i * 5) % 9), patience: 95 + 6 * ((i * 2) % 9),
    skill1: i % 3 === 0 ? '정밀타격' : '', s1Lv: 7, sLvManual: true, hand: i % 4 === 0 ? '좌' : '우' }); });
  const pk = (sl) => P[sl] || null;
  const o = lineupOpts(sd, 0);
  let ref = 0; o.batOrder.forEach((sl, i) => { ref += batShareRef(lineupBat(P[sl], sl, sd, o), i); });
  eq('신버전 TOTAL(타자만) = Σ 능력치 점수 × 타순 가중치 + 그 밖 × 타순 가중치', calcLineupTotal(pk, sd, o), Math.round(ref * 100) / 100, 1e-9);
  const scOld = o.batOrder.map((sl) => withScoreVer('v10', () => lineupBat(P[sl], sl, sd, o).total)), rkOld = strRanks(scOld);
  let refOld = 0; scOld.forEach((x, i) => { refOld += x * batMult(i) * strMult(rkOld[i]); });
  eq('구버전 TOTAL(타자만)은 예전 타순 × 강함 순위 배율 그대로', withScoreVer('v10', () => calcLineupTotal(pk, sd, o)), Math.round(refOld * 100) / 100, 1e-9);
  /* 점수 하락 안내가 쓰는 '예전 방식 TOTAL' (o.batOld) — 신버전 선수 점수에 예전 타순 × 강함 순위 배율 */
  const scNew = o.batOrder.map((sl) => lineupBat(P[sl], sl, sd, o).total), rkNew = strRanks(scNew);
  let refPrev = 0; scNew.forEach((x, i) => { refPrev += x * batMult(i) * strMult(rkNew[i]); });
  eq('예전 방식 TOTAL(batOld) = 신버전 점수 × 예전 타순 × 강함 순위 배율', calcLineupTotal(pk, sd, Object.assign({}, o, { batOld: true })), Math.round(refPrev * 100) / 100, 1e-9);
  eq('batOld 를 안 주면 새 방식 (둘은 다르다)', Math.abs(calcLineupTotal(pk, sd, o) - calcLineupTotal(pk, sd, Object.assign({}, o, { batOld: true }))) > 1 ? 1 : 0, 1);
  eq('batOld 는 준 옵션을 바꾸지 않는다', o.batOld === undefined ? 1 : 0, 1);
  const sumScore = o.batOrder.reduce((t, sl) => t + lineupBat(P[sl], sl, sd, o).total, 0);
  const avgW = calcLineupTotal(pk, sd, o) / sumScore;
  eq('타자 몫 ÷ 점수 합 은 0.97 ~ 1.27 사이 (가중치 범위 안)', avgW > 0.97 && avgW < 1.27 ? 1 : 0, 1);
  /* 타순 줄(batOrderRow) — 신버전은 몫, 구버전은 점수 */
  const row = batOrderRow2(P.C, 'C', sd, o);
  eq('신버전 타순 줄 = 그 타순에 설 때의 몫', row.every((v, k) => Math.abs(v - batShareRef(lineupBat(P.C, 'C', sd, Object.assign({}, o, { batOrder: SL.map((x, j) => (j === k ? 'C' : '_' + j)) })), k)) < 1e-9) ? 1 : 0, 1);
  eq('구버전 타순 줄 = 선수 점수', withScoreVer('v10', () => batOrderRow2(P.C, 'C', sd, o)[3]), withScoreVer('v10', () => lineupBat(P.C, 'C', sd, o).total), 1e-9);
  /* 배정 DP — 9! 전수와 같은 합 (무작위 표 20개, 씨앗 고정) */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bruteMax = (S) => { const n = S.length, used = []; let best = -Infinity; const rec = (i, t) => { if (i === n) { if (t > best) best = t; return; } for (let k = 0; k < n; k++) { if (used[k]) continue; used[k] = 1; rec(i + 1, t + S[i][k]); used[k] = 0; } }; rec(0, 0); return best; };
  let dpOk = 1, permOk = 1;
  for (let tcase = 0; tcase < 20; tcase++) {
    const S = []; for (let i = 0; i < 9; i++) { const base = 400 + 100 * rnd(), row2 = []; for (let k = 0; k < 9; k++) row2.push(base * (0.95 + 0.3 * rnd())); S.push(row2); }
    const r = bestOrderAssign(S, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    if (Math.abs(r.total - bruteMax(S)) > 1e-9) dpOk = 0;
    if (r.pos.slice().sort().join() !== '0,1,2,3,4,5,6,7,8') permOk = 0;
  }
  eq('배정 DP = 9! 전수 최고 합 (무작위 표 20개)', dpOk, 1);
  eq('배정 결과는 아홉 타순을 한 번씩', permOk, 1);
  const flat = []; for (let i = 0; i < 9; i++) flat.push([100, 100, 100, 100, 100, 100, 100, 100, 100]);
  eqs('몫이 모두 같으면 지금 타순 그대로', bestOrderAssign(flat, [3, 1, 4, 0, 8, 2, 7, 5, 6]).pos.join(), '3,1,4,0,8,2,7,5,6');
  const two = flat.map((r2) => r2.slice()); two[0][5] = 101;   /* 0번 타자만 6번 타순이 1점 높다 */
  const rTwo = bestOrderAssign(two, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  eq('한 명만 옮기면 되는 판 — 그 선수는 6번으로', rTwo.pos[0], 5);
  eq('나머지는 최대한 제자리 (7명)', rTwo.pos.filter((x, i) => x === i).length, 7);
  eq('빈 표는 0', bestOrderAssign([], []).total, 0);
  /* 최고 점수 타순 · 덱 연구소 타순 — 전수와 같은 점수 */
  const best = bestBatOrder(pk, sd, o);
  const tot = (ord) => calcLineupTotal(pk, sd, lineupOpts(Object.assign({}, sd, { batOrder: ord }), 0));
  const Sall = SL.map((sl) => batOrderRow2(P[sl], sl, sd, o));
  eq('최고 점수 타순 = 9! 전수 최고 (유형이 다른 덱)', tot(best.order), Math.round(bruteMax(Sall) * 100) / 100, 0.011);
  eqs('덱 연구소 타순(labBestOrder)도 같은 타순', labBestOrder2(pk, sd, 0).join(), bestBatOrder(pk, sd, lineupOpts(Object.assign({}, sd, { batOrder: SL.slice() }), 0)).order.join());
  eq('덱 연구소 타순의 점수 = 전수 최고', tot(labBestOrder2(pk, sd, 0)), Math.round(bruteMax(Sall) * 100) / 100, 0.011);
  /* 센 순서대로 1번부터 세우는 것과 견줌 — 최고 타순이 낮을 수 없다 */
  const desc = SL.slice().sort((x, y) => lineupBat(P[y], y, sd, o).total - lineupBat(P[x], x, sd, o).total);
  eq('최고 타순 ≥ 센 순서대로 1번부터', tot(best.order) >= tot(desc) - 1e-9 ? 1 : 0, 1);
  /* 선구가 높은 타자와 파워가 높은 타자 — 점수가 같아도 선구형은 1번, 파워형은 4번에서 몫이 크다 */
  const eyeGuy = { total: 400, ab: [120, 110, 80, 20] }, powGuy = { total: 400, ab: [190, 100, 40, 15] };
  eq('선구형은 1번 몫 > 4번 몫', batShareOf(eyeGuy, 0) > batShareOf(eyeGuy, 3) ? 1 : 0, 1);
  eq('파워형은 4번 몫 > 1번 몫', batShareOf(powGuy, 3) > batShareOf(powGuy, 0) ? 1 : 0, 1);
}
console.log('\n[철완 지구력 150 ~ 166] 2026-11-29 고객센터 240100de · 11-30 검토 — 지구력의 6%(Lv5 는 5%) 소수점 버림 + 1 만큼 변화 · 구위 · 제구');
['v11', 'v10'].forEach(function (ver) {
  __setScoreVer(ver);
  ['선발', '중계', '마무리'].forEach(function (pt) {
    eq(ver + ' ' + pt + ' 철완(150159) Lv5 = 19.2 (7.5 → 7 + 1)', getSkillScore('철완(150159)', 5, pt), 19.2);
    eq(ver + ' ' + pt + ' 철완(160166) Lv5 = 21.6 (8.0 → 8 + 1)', getSkillScore('철완(160166)', 5, pt), 21.6);
    eq(ver + ' ' + pt + ' 철완(150159) Lv6 = 24', getSkillScore('철완(150159)', 6, pt), 24);
    eq(ver + ' ' + pt + ' 철완(160166) Lv10 = 24', getSkillScore('철완(160166)', 10, pt), 24);
    eq(ver + ' ' + pt + ' 140 ~ 149 는 그대로 19.2 · 21.6', getSkillScore('철완(140149)', 5, pt) * 100 + getSkillScore('철완(140149)', 6, pt), 1941.6);
  });
});
__setScoreVer('v11');
eq('뽑기 확률 표는 여전히 철완(134139) 하나만', ['철완(150159)', '철완(160166)'].some(function (n) { return variantAllowed(n, { cat: '선발', hand: '우', cardType: '골든글러브' }); }) ? 1 : 0, 0);
eq('철완 150 ~ 159 · 160 ~ 166 은 메이저', (DEFAULT_SKILLS._major['선발']['철완(150159)'] && DEFAULT_SKILLS._major['선발']['철완(160166)']) ? 1 : 0, 1);

__setScoreVer('v10');

console.log('\n[선수 연구소] 잠재력 1칸 규칙 — 골글 · 국대 투수 0.1% 만 SR+ · 시그 · 국대 타자 1% 까지 · 올스타 A · 라이브 최저 C · POTM 고정 (2026-11-30 사용자)');
{
  __setScoreVer('v11');
  const bat = (o) => Object.assign({ id: 'plb', name: '연구타자', role: '타자', position: '타자', subPosition: 'SS', hand: '우', stars: 5,
    cardType: '골든글러브', team: '기아', year: '2018', power: 100, accuracy: 95, eye: 80, patience: 60 }, o);
  const pit = (o) => Object.assign({ id: 'plp', name: '연구투수', role: '투수', position: '중계', hand: '우', stars: 5,
    cardType: '골든글러브', team: '기아', year: '2022', change: 100, stuff: 100, control: 80 }, o);
  const S = (row, top, team) => plabScore(row, top, plabCtx(team || '', '', row.role === '타자'));
  eq('키운 정도 네 단계 0.1 · 1 · 10 · 30', PLAB_TOPS.join(',') === '0.1,1,10,30' ? 1 : 0, 1);
  eq('규칙 — 골글 타자 0.1% 만', plabPotRule(bat()).srp, 0.1);
  eq('규칙 — 골글 투수 0.1% 만', plabPotRule(pit()).srp, 0.1);
  eq('규칙 — 시그 타자 · 투수 1% 까지', plabPotRule(bat({ cardType: '시그니처' })).srp + plabPotRule(pit({ cardType: '시그니처' })).srp, 2);
  eq('규칙 — 국대 타자 1% 까지', plabPotRule(bat({ cardType: '국가대표' })).srp, 1);
  eq('규칙 — 국대 투수 0.1% 만', plabPotRule(pit({ cardType: '국가대표' })).srp, 0.1);
  eq('규칙 — 올스타 A · 라이브 C', (plabPotRule(bat({ cardType: '올스타' })).cap + plabPotRule(pit({ cardType: '라이브' })).cap) === 'AC' ? 1 : 0, 1);
  eq('규칙 — 임팩트는 없음(늘 SR+)', Object.keys(plabPotRule(bat({ cardType: '임팩트', impactType: '빅게임헌터' }))).length, 0);
  const grades = (row) => PLAB_TOPS.map((t) => S(row, t).potG).join('/');
  const want = [
    ['골글 타자', bat(), 'SR+/SR/SR/SR'], ['시그 타자', bat({ cardType: '시그니처' }), 'SR+/SR+/SR/SR'],
    ['국대 타자', bat({ cardType: '국가대표', year: '2014' }), 'SR+/SR+/SR/SR'], ['국대 투수', pit({ cardType: '국가대표', year: '2023' }), 'SR+/SR/SR/SR'],
    ['시그 투수', pit({ cardType: '시그니처' }), 'SR+/SR+/SR/SR'], ['임팩트 타자', bat({ cardType: '임팩트', impactType: '빅게임헌터', stars: 4 }), 'SR+/SR+/SR+/SR+'],
    ['올스타 타자(POTM 아님)', bat({ cardType: '올스타', year: '2026' }), 'A/A/A/A'], ['라이브 투수(POTM 아님)', pit({ cardType: '라이브', year: '2026' }), 'C/C/C/C'],
  ];
  want.forEach(([n, row, w]) => { const g = grades(row); eq(n + ' 잠재력 1칸 0.1/1/10/30 = ' + w, g === w ? 1 : 0, 1); if (g !== w) console.log('       받음 ' + g); });
  /* 점수 몫 — 풀스윙 SR 7 · SR+ 14, 클러치 A 1.75, 각성 고점 A 7.1(골글) · 올스타 S 10, 라이브는 각성 없음 · 장타억제(불펜) C −5 · 침착(불펜) A 1.75 */
  eq('골글 타자 10% 잠재력 몫 = 7 + 1.75 + 7.1', S(bat(), 10).pot, 15.85, 1e-9);
  eq('골글 타자 0.1% 잠재력 몫 = 14 + 1.75 + 7.1', S(bat(), 0.1).pot, 22.85, 1e-9);
  eq('올스타 타자 잠재력 몫 = 1.75 + 1.75 + 10', S(bat({ cardType: '올스타', year: '2026' }), 10).pot, 13.5, 1e-9);
  eq('라이브 중계 잠재력 몫 = −5 + 1.75 (각성 없음)', S(pit({ cardType: '라이브', year: '2026' }), 10).pot, -3.25, 1e-9);
  const s10 = S(bat(), 10);
  eq('점수 구성 합 = total', Math.round((s10.stat + s10.skill + s10.pot + s10.la) * 100) / 100, s10.total, 0.011);
  eq('같은 카드는 키운 정도가 높을수록 점수가 높다(골글 타자)', PLAB_TOPS.map((t) => S(bat(), t).total).every((v, i, a) => !i || v < a[i - 1]) ? 1 : 0, 1);
  /* POTM — 고정 등급 그대로(라이브 모두 A · 올스타 A + 클러치 SR+), 규칙은 손대지 않는다 */
  __setGlobalPotm([{ name: '연구투수', team: '기아' }, { name: '연구타자', team: '기아' }]);
  const lv = S(pit({ cardType: '라이브', year: '2026' }), 10), os = S(bat({ cardType: '올스타', year: '2026' }), 10);
  eq('POTM 라이브 — 1칸 A · potm live', lv.potG + '|' + lv.potm === 'A|live' ? 1 : 0, 1);
  eq('POTM 올스타 — 1칸 A · potm olstar', os.potG + '|' + os.potm === 'A|olstar' ? 1 : 0, 1);
  eq('POTM 올스타 잠재력 몫 = 1.75 + 클러치 SR+ 10 + 각성 S 10', os.pot, 21.75, 1e-9);
  eq('POTM 아닌 카드는 potm 빈칸', S(bat(), 10).potm === '' ? 1 : 0, 1);
  __setGlobalPotm([]);
  /* 팀 덱 — 타팀 라이브는 못 넣고, 국대는 WC · 시그 · 임팩은 FA · 골글 · 올스타는 그대로 */
  eq('팀 무관이면 다 넣는다', plabUsable(pit({ cardType: '라이브' }), '') ? 1 : 0, 1);
  eq('타팀 라이브는 못 넣는다', plabUsable(pit({ cardType: '라이브' }), '삼성') ? 1 : 0, 0);
  eq('자팀 라이브는 넣는다', plabUsable(pit({ cardType: '라이브' }), '기아') ? 1 : 0, 1);
  eq('타팀 국대 · 시그 · 임팩 · 골글 · 올스타는 넣는다', ['국가대표', '시그니처', '임팩트', '골든글러브', '올스타'].every((ct) => plabUsable(bat({ cardType: ct }), '삼성')) ? 1 : 0, 1);
  eq('자리 — 유격 SS · 지명 DH · 선발 SP1 · 중계 RP1 · 마무리 CP', [plabSlotOf(bat()), plabSlotOf(bat({ subPosition: 'DH' })), plabSlotOf(pit({ position: '선발' })), plabSlotOf(pit()), plabSlotOf(pit({ position: '마무리' }))].join(',') === 'SS,DH,SP1,RP1,CP' ? 1 : 0, 1);
  const fa = S(bat({ cardType: '시그니처' }), 10, '삼성'), own = S(bat({ cardType: '시그니처' }), 10);
  eq('타팀 덱(FA)이면 점수가 달라진다(시그)', fa.total !== own.total ? 1 : 0, 1);
  eq('잠재력 규칙은 팀과 상관없다(시그 10% SR)', fa.potG === 'SR' && own.potG === 'SR' ? 1 : 0, 1);
  /* 펼침 점수 나눔(plabParts, 2026-11-30 사용자 "스킬 · 훈재분 · 잠재력이 몇 점인지 한눈에") —
     total = 기본 + 훈재분 + 특훈 + 스킬 + 잠재력 + 발사각 · 훈재분 = 포인트 × 가중치 · 스킬 조합은 0.1% 만 */
  const P = (row, top, team) => plabParts(row, top, plabCtx(team || '', '', row.role === '타자'));
  const wB = getW(), wR = PL_getPW('중계');
  [[bat(), '골글 타자'], [bat({ cardType: '시그니처' }), '시그 타자'], [pit(), '골글 중계'], [pit({ position: '선발', cardType: '시그니처' }), '시그 선발'],
   [bat({ cardType: '올스타', year: '2026' }), '올스타 타자'], [pit({ cardType: '라이브', year: '2026' }), '라이브 중계']].forEach(([row, n]) => {
    PLAB_TOPS.forEach((tp) => {
      const q = P(row, tp), s0 = S(row, tp);
      eq(n + ' ' + tp + '% — 나눔 합 = total(목록 점수와 같음)', Math.abs((q.base + q.train + q.spec + q.skill + q.pot + q.la) - q.total) < 0.02 && q.total === s0.total ? 1 : 0, 1);
      eq(n + ' ' + tp + '% — 스킬 · 잠재력 몫은 목록 점수와 같다', q.skill === s0.skill && Math.abs(q.pot - s0.pot) < 0.02 && q.pots[0].grade === s0.potG ? 1 : 0, 1);
    });
  });
  const g01 = P(bat(), 0.1), g10 = P(bat(), 10), tB = PL_PEAK_TRAIN['bat_골든글러브'];
  eq('골글 타자 0.1% 훈재분 = 고점판독기 배분 ' + tB.join('/'), g01.tr.join('/') === tB.join('/') ? 1 : 0, 1);
  eq('훈재분 몫 = 포인트 × 가중치(파 · 정 · 선 · 인)', g01.train, Math.round((tB[0] * wB.p + tB[1] * wB.a + tB[2] * wB.e + tB[3] * (wB.n || 0)) * 100) / 100, 1e-9);
  eq('0.1% 는 스킬 세 칸 조합(이름 · 레벨 · 점수)', g01.skills.length === 3 && g01.skills.every((k) => k.name && k.lv > 0) ? 1 : 0, 1);
  eq('0.1% 스킬 세 칸 점수 합 = 스킬 몫', g01.skills.reduce((a, k) => a + k.pts, 0), g01.skill, 0.02);
  eq('10% 는 조합 없이 점수만', g10.skills.length === 0 && g10.skill > 0 && g10.skill < g01.skill ? 1 : 0, 1);
  eq('10% 훈재분은 0.1% 배분을 같은 비율로 줄인 값', g10.tr.every((v, i) => !tB[i] || Math.abs(v / tB[i] - g10.tr[0] / tB[0]) < 0.01) && g10.tr[0] < tB[0] ? 1 : 0, 1);
  eq('10% 훈재분 몫 < 0.1%', g10.train < g01.train ? 1 : 0, 1);
  eq('키운 정도가 달라도 기본 능력치는 같다(골글 타자)', Math.abs(g01.base - g10.base) < 0.05 ? 1 : 0, 1);
  const rp = P(pit(), 0.1), tR = PL_PEAK_TRAIN['rp_골든글러브'];
  eq('골글 중계 0.1% 훈재분 = 고점판독기 배분 [변 · 구 · 제]', rp.tr.slice(0, 3).join('/') === tR.slice(0, 3).join('/') ? 1 : 0, 1);
  eq('투수 훈재분 몫 = 포인트 × 중계 가중치', rp.train, Math.round((tR[0] * wR.c + tR[1] * wR.s + tR[2] * wR.ctl + (rp.tr[3] || 0) * (wR.vel || 0)) * 100) / 100, 1e-9);
  eq('투수는 발사각 몫 0', rp.la, 0);
  const lvP = P(pit({ cardType: '라이브', year: '2026' }), 10);
  eq('라이브는 각성 칸 없음 · 1칸 C −5', lvP.pots.length === 2 && lvP.pots[0].grade === 'C' && lvP.pots[0].pts === -5 ? 1 : 0, 1);
  eq('골글 타자는 각성 칸까지 세 칸(각성 A 7.1)', g10.pots.length === 3 && g10.pots[2].awk && g10.pots[2].pts === 7.1 ? 1 : 0, 1);
  __setScoreVer('v10');
}

console.log('\n[선수 연구소] 1 · 10 · 30% 대표 설정(src/player-lab-sets.js) — 실제로 달 수 있는 스킬 · 타순 스킬 없음 · 목표 점수에 가까움 · 훈련 총 포인트 (2026-11-30 사용자)');
{
  __setScoreVer('v11');
  const LV = { '골든글러브': [6, 6, 6], '라이브': [7, 7, 7], '올스타': [8, 7, 7], '올스타25': [7, 6, 6], '시그니처': [6, 5, 5], '국가대표': [6, 5, 5], '임팩트': [6, 5, 5] };
  const FIX = { '임팩트': 1, '올스타': 1, '올스타25': 1 }, T3 = [1, 10, 30], bn = skillBaseName, mj = SKILLS_V11._major;
  const ORD = new Set([...Object.keys(ORDER_SKILLS).map(bn), '테이블세터']);
  const c = { groups: 0, cant: [], dup: [], first: [], order: [], far: [], sig: [], desc: [] }; let worst = 0;
  for (const cat of ['타자', '선발', '중계', '마무리']) for (const ct of Object.keys(LV)) for (const hand of cat === '타자' ? ['우', '좌', '양'] : ['우', '좌']) {
    const key = [cat, ct, hand].join('|'), dk = skillDistKey(cat, ct, hand, false), rows = PLAB_SETS.skills[key]; if (!rows || rows.length !== 3) continue;
    c.groups++;
    const pts = (names) => names.map((n, k) => getSkillScore(n, LV[ct][k], cat, true)), sum = (v) => v.reduce((x, y) => x + y, 0);
    const tot = [sum(pts(PS_PEAK[dk])), ...rows.map((r) => sum(pts(r)))];
    if (!tot.every((v, i) => !i || v < tot[i - 1])) c.desc.push(key);
    rows.forEach((names, i) => {
      const w = key + ' ' + T3[i] + '%';
      if (names.length !== 3 || !names.every((n) => Array.isArray(SKILLS_V11[cat][n]) && PS_pick(n, cat) && (ct === '국가대표' || !PS_nat(n, cat)) && PS_at(n, cat, false) && PS_var(n, { hand, cardType: ct, cat }))) c.cant.push(w + ' ' + names);
      if (new Set(names.map(bn)).size !== 3) c.dup.push(w);
      if (!mj[cat][names[0]]) c.first.push(w);
      if (names.some((n) => ORD.has(bn(n)))) c.order.push(w);
      if ((FIX[ct] || T3[i] === 1) && names[0] !== PS_PEAK[dk][0]) c.sig.push(w);
      const p = pts(names), gap = (FIX[ct] ? p[1] + p[2] : sum(p)) - distValueAt(PREBUILT_SKILL_DIST[dk], T3[i]);
      worst = Math.max(worst, Math.abs(gap)); if (Math.abs(gap) > 0.4) c.far.push(w + ' ' + gap.toFixed(2));
    });
  }
  const none = (label, arr) => { eq(label, arr.length, 0); if (arr.length) console.log('       ' + arr.slice(0, 5).join(' / ')); };
  eq('스킬 조합 63묶음(보직 · 카드 종류 · 손) × 3단계', c.groups, 63);
  none('모두 그 카드가 실제로 달 수 있는 스킬(보직 · 손 · 카드 종류 변형)', c.cant);
  none('한 카드에 같은 스킬이 두 번 없음', c.dup);
  none('1옵션은 늘 메이저', c.first);
  none('타순에 따라 달라지는 스킬(타순 스킬 8종 · 테이블세터) 없음', c.order);
  none('1% 와 임팩트 · 올스타는 1옵션이 0.1% 와 같은 손 · 보직 대표 스킬', c.sig);
  none('점수가 스킬 분포의 그 분위와 0.4점 안', c.far);
  none('스킬 점수는 0.1% > 1% > 10% > 30%', c.desc);
  console.log('       스킬 목표와 가장 큰 차이 ' + worst.toFixed(2));
  /* 훈재분 · 특훈 — 정수, 총 포인트 안, 그 분위 점수와 가까움 */
  const wts = { bat: [getW().p, getW().a, getW().e, getW().n || 0], pit: ['c', 's', 'ctl'].map((k) => PL_getPW('선발')[k]), rp: ['c', 's', 'ctl'].map((k) => PL_getPW('중계')[k]) };
  const dot = (v, w) => v.reduce((s, x, i) => s + x * w[i], 0), tr = { bad: [], far: [], desc: [], n: 0 }, sp = { bad: [], far: [], n: 0 }; let wt = 0, ws = 0;
  for (const role of ['bat', 'pit', 'rp']) for (const ct of Object.keys(PS_TP)) {
    const k = role + '_' + ct, rows = PLAB_SETS.train[k]; if (!rows) continue; tr.n++;
    const len = role === 'bat' ? 4 : 3, sc = [dot(PL_PEAK_TRAIN[k].slice(0, len), wts[role]), ...rows.map((v) => dot(v, wts[role]))];
    if (!sc.every((v, i) => !i || v < sc[i - 1])) tr.desc.push(k);
    rows.forEach((v, i) => { const g = sc[i + 1] - distValueAt(PREBUILT_DIST['train_' + k], T3[i]); wt = Math.max(wt, Math.abs(g));
      if (v.length !== len || !v.every((x) => Number.isInteger(x) && x >= 0) || v.reduce((x, y) => x + y, 0) > PS_TP[ct]) tr.bad.push(k + ' ' + T3[i]); if (Math.abs(g) > 0.2) tr.far.push(k + ' ' + T3[i] + ' ' + g.toFixed(2)); });
  }
  for (const k of Object.keys(PS_SPEC)) { const rows = PLAB_SETS.spec[k], role = k.split('_')[0]; if (!rows) continue; sp.n++;
    rows.forEach((v, i) => { const g = dot(v, wts[role]) - distValueAt(PREBUILT_DIST['spec_' + k], T3[i]); ws = Math.max(ws, Math.abs(g));
      if (v.length !== (role === 'bat' ? 4 : 3) || !v.every((x) => Number.isInteger(x) && x >= 0 && x <= 15)) sp.bad.push(k + ' ' + T3[i]); if (Math.abs(g) > 0.2) sp.far.push(k + ' ' + T3[i] + ' ' + g.toFixed(2)); }); }
  eq('훈재분 18묶음(타자 · 선발 · 불펜 × 카드 6종)', tr.n, 18); eq('특훈 묶음은 고점 표(PEAK_SPEC)와 같다', sp.n, Object.keys(PS_SPEC).length);
  none('훈재분은 정수 · 총 포인트(골글 75 …) 안', tr.bad); none('훈재분 점수가 그 분위와 0.2점 안', tr.far); none('훈재분 점수는 0.1% > 1% > 10% > 30%', tr.desc);
  none('특훈은 정수 · 칸마다 15 이하', sp.bad); none('특훈 점수가 그 분위와 0.2점 안', sp.far);
  console.log('       훈재분 · 특훈 목표와 가장 큰 차이 ' + wt.toFixed(2) + ' · ' + ws.toFixed(2));
  /* 펼침 점수 나눔 — 보이는 설정 그대로 점수를 센다 */
  const bat = (o) => Object.assign({ id: 'plb', name: '연구타자', role: '타자', position: '타자', subPosition: 'SS', hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2018', power: 100, accuracy: 95, eye: 80, patience: 60 }, o);
  const pit = (o) => Object.assign({ id: 'plp', name: '연구투수', role: '투수', position: '중계', hand: '우', stars: 5, cardType: '골든글러브', team: '기아', year: '2022', change: 100, stuff: 100, control: 80 }, o);
  const ctxS = (row, team) => plabCtx(team || '', '', row.role === '타자', PLAB_SETS);
  const list = [[bat(), '골글 우타'], [bat({ hand: '좌', cardType: '시그니처' }), '시그 좌타'], [bat({ hand: '양', cardType: '라이브', year: '2026' }), '라이브 양타'], [bat({ subPosition: 'C' }), '골글 포수'],
    [bat({ cardType: '임팩트', impactType: '빅게임헌터', stars: 4 }), '임팩트 타자'], [bat({ cardType: '올스타', year: '2026' }), '올스타 타자'], [bat({ cardType: '올스타', year: '2025' }), '올스타25 타자'],
    [bat({ cardType: '국가대표', year: '2014' }), '국대 타자'], [pit({ position: '선발', hand: '좌' }), '골글 좌완 선발'], [pit({ position: '선발', cardType: '시그니처' }), '시그 우완 선발'],
    [pit(), '골글 중계'], [pit({ position: '마무리', cardType: '임팩트', stars: 4 }), '임팩트 마무리'], [pit({ cardType: '국가대표', year: '2023', hand: '좌' }), '국대 좌완 중계']];
  list.forEach(([row, n]) => {
    const q = PLAB_TOPS.map((tp) => plabParts(row, tp, ctxS(row))), s0 = PLAB_TOPS.map((tp) => plabScore(row, tp, ctxS(row)));
    eq(n + ' — 네 단계 모두 스킬 세 칸 · 점수 합 = 스킬 몫', q.every((x) => x.skills.length === 3 && Math.abs(x.skills.reduce((s, k) => s + k.pts, 0) - x.skill) < 0.02) ? 1 : 0, 1);
    eq(n + ' — 훈재분 · 특훈이 정수', q.every((x) => [...x.tr, ...x.sp].every(Number.isInteger)) ? 1 : 0, 1);
    eq(n + ' — 나눔 합 = total = 목록 점수', q.every((x, i) => Math.abs(x.base + x.train + x.spec + x.skill + x.pot + x.la - x.total) < 0.02 && x.total === s0[i].total) ? 1 : 0, 1);
    eq(n + ' — 점수는 키운 정도가 높을수록 높다', q.every((x, i) => !i || x.total < q[i - 1].total) ? 1 : 0, 1);
  });
  const g10 = plabParts(bat(), 10, ctxS(bat()));
  eq('골글 우타 10% — 표의 스킬 · 훈재분 · 특훈 그대로', g10.skills.map((k) => k.name).join() === PLAB_SETS.skills['타자|골든글러브|우'][1].join()
    && g10.tr.join() === PLAB_SETS.train['bat_골든글러브'][1].join() && g10.sp.join() === PLAB_SETS.spec['bat_골든글러브'][1].join() ? 1 : 0, 1);
  const faRow = bat({ cardType: '시그니처' }), fa10 = plabParts(faRow, 10, ctxS(faRow, '삼성'));
  eq('타팀 덱(FA)이면 FA 특훈 표를 쓴다', fa10.sp.join() === PLAB_SETS.spec['bat_fa_시그니처'][1].join() ? 1 : 0, 1);
  eq('좌완 선발 10% 는 카드 종류와 상관없이 좌승사자', ['골든글러브', '시그니처', '국가대표', '라이브'].every((ct) => PLAB_SETS.skills['선발|' + ct + '|좌'][1][0] === '좌승사자(좌투)') ? 1 : 0, 1);
  eq('불펜 1% · 10% 는 마당쇠', ['중계', '마무리'].every((cat) => Object.keys(LV).every((ct) => ['우', '좌'].every((hd) => [0, 1].every((i) => PLAB_SETS.skills[[cat, ct, hd].join('|')][i][0] === '마당쇠(불펜)')))) ? 1 : 0, 1);
  eq('0.1% 는 표를 쓰지 않는다(고점판독기 그대로)', plabSet(bat(), 0.1, PLAB_SETS) === null ? 1 : 0, 1);
  const broken = plabParts(bat(), 10, plabCtx('', '', true, { skills: { '타자|골든글러브|우': [0, ['없는스킬', '저니맨', '매의눈'], 0] }, train: {}, spec: {} }));
  eq('스킬표에 없는 이름이면 예전처럼 분포 점수로', broken.skills.length === 0 && Math.abs(broken.skill - distValueAt(PREBUILT_SKILL_DIST['타자|골든글러브|우|-'], 10)) < 0.02 ? 1 : 0, 1);
  __setScoreVer('v10');
  eq('구버전에서는 표를 쓰지 않는다', plabSet(bat(), 10, PLAB_SETS) === null ? 1 : 0, 1);
}

/* ═══ 전업 지명타자 (V.5.08.00 신규 메이저 · 2026-12-16 사용자 확정) ═══
   ① 상대 투수 약화 = 늘 ② 수비 − · 파정선 + = 지명타자 자리 ③ OVR 조건 = 카드 종류 × 전업 DH(도감 포지션 지명타자) 여부
   표 4줄 = 전업 DH 카드가 지명타자 자리 · 숨은 줄 ',계승'(다른 포지션 카드 · 지명 자리) · ',계승수비'(다른 포지션 카드 · 다른 자리) */
console.log('\n[전업 지명타자]');
__setScoreVer('v11');
{
  const S6 = (n, lv) => getSkillScore(n, lv || 6, '타자');
  [['임팩', [17.45, 21.49, 28.36, 32.86, 37.36, 44.23]], ['국대', [15.64, 18.79, 25.66, 30.16, 34.66, 41.53]], ['시그/올스타', [15.64, 18.79, 25.66, 30.16, 34.66, 41.53]], ['골글', [15.42, 18.46, 25.32, 29.82, 34.32, 41.19]]]
    .forEach(([ct, v]) => v.forEach((x, i) => eq('전업 지명타자(' + ct + ') Lv' + (i + 5), S6('전업 지명타자(' + ct + ')', i + 5), x)));
  eq('계승 · 지명 자리 시그 Lv6 = ③ 확률만 0.20 (17.45)', S6('전업 지명타자(시그/올스타,계승)'), 17.45);
  eq('계승 · 지명 자리 임팩 Lv6 (0.50) 19.47', S6('전업 지명타자(임팩,계승)'), 19.47);
  eq('계승 · 다른 자리 골글 Lv10 = ① + ③ 만 (12.5)', S6('전업 지명타자(골글,계승수비)', 10), 12.5);
  eq('지명 자리 효과(②)는 Lv6 9.00 — 계승 두 줄의 차', Math.round((S6('전업 지명타자(국대,계승)') - S6('전업 지명타자(국대,계승수비)')) * 100) / 100, 9);
  eq('띄어쓰기 없이 써도 찾는다', S6('전업지명타자(임팩)'), 21.49);
  eq('메이저 (게임 공지 신규 메이저)', ['임팩', '국대', '시그/올스타', '골글'].every((c) => MAJOR_V11['타자']['전업 지명타자(' + c + ')']) ? 1 : 0, 1);
  eq('타자 표에만', ['선발', '중계', '마무리'].some((c) => Object.keys(SKILLS_V11[c]).some((n) => skillBaseName(n) === DH_S)) ? 0 : 1, 1);
  /* 줄 고르기 — 자리 · 카드 포지션 */
  const dh = { role: '타자', subPosition: 'DH' }, fb = { role: '타자', subPosition: '1B' }, nm = '전업 지명타자(시그/올스타)';
  eq('전업 DH · 지명 자리 = 표 줄', DH_name(nm, dh, 'DH') === nm ? 1 : 0, 1);
  eq('전업 DH · 자리 모름(라인업 밖) = 표 줄', DH_name(nm, dh, undefined) === nm ? 1 : 0, 1);
  eq('계승 카드 · 지명 자리 = ,계승', DH_name(nm, fb, 'DH') === '전업 지명타자(시그/올스타,계승)' ? 1 : 0, 1);
  eq('계승 카드 · 자리 모름 = 지명 자리로 본다(,계승)', DH_name(nm, fb, null) === '전업 지명타자(시그/올스타,계승)' ? 1 : 0, 1);
  eq('계승 카드 · 다른 자리 = ,계승수비', DH_name(nm, fb, '1B') === '전업 지명타자(시그/올스타,계승수비)' ? 1 : 0, 1);
  eq('전업 DH 를 다른 자리에 넣으면 ,계승수비 (게임에선 못 섬)', DH_name(nm, dh, 'LF') === '전업 지명타자(시그/올스타,계승수비)' ? 1 : 0, 1);
  eq('숨은 줄 이름이 저장돼 있어도 같은 규칙', DH_name('전업 지명타자(임팩,계승)', dh, 'DH') === '전업 지명타자(임팩)' ? 1 : 0, 1);
  eq('다른 스킬은 그대로', DH_name('패기(임팩)', fb, '1B') === '패기(임팩)' ? 1 : 0, 1);
  eq('투수는 그대로 (dhPl)', DH_pl({ role: '투수', skill1: nm }, 'DH').skill1 === nm ? 1 : 0, 1);
  /* 점수 계산 — calcSDBonus 가 넘긴 자리(_slot)로 */
  const bt = (sub) => ({ role: '타자', subPosition: sub, cardType: '시그니처', power: 80, accuracy: 80, eye: 70, patience: 60, launchAngle: 0, hand: '우', sLvManual: true, skill1: nm, s1Lv: 6 });
  const tot = (pl, slot) => calcBat(pl, lineupLu(pl), { p: 0, a: 0, e: 0, n: 0, ptSkills: [], _slot: slot }).total;
  eq('calcBat — 계승 카드 지명 자리 − 다른 자리 = ② 9.00', Math.round((tot(bt('1B'), 'DH') - tot(bt('1B'), '1B')) * 100) / 100, 9);
  eq('calcBat — 전업 DH − 계승 카드(둘 다 지명 자리) = 18.79 − 17.45', Math.round((tot(bt('DH'), 'DH') - tot(bt('1B'), 'DH')) * 100) / 100, 1.34);
  eq('calcBat — 자리 정보가 없으면 지명 자리로 (전업 DH = 표 값)', Math.round((tot(bt('DH'), undefined) - tot(bt('DH'), 'DH')) * 100) / 100, 0);
  /* 고르는 목록 · 뽑기 풀 */
  eq('숨은 줄은 고르는 목록에 없다', PS_pick('전업 지명타자(임팩,계승)', '타자') || PS_pick('전업 지명타자(골글,계승수비)', '타자') ? 0 : 1, 1);
  eq('표 줄은 고를 수 있다', PS_pick('전업 지명타자(임팩)', '타자') ? 1 : 0, 1);
  eq('뽑기 풀 — 보통 타자에는 없다', PS_at('전업 지명타자(임팩)', '타자', false, false) ? 0 : 1, 1);
  eq('뽑기 풀 — 지명(전업 DH)에는 있다', PS_at('전업 지명타자(임팩)', '타자', false, true) ? 1 : 0, 1);
  eq('카드 종류 변형 — 임팩트는 (임팩)', PS_var('전업 지명타자(임팩)', { cat: '타자', cardType: '임팩트', hand: '우' }) && !PS_var('전업 지명타자(골글)', { cat: '타자', cardType: '임팩트', hand: '우' }) ? 1 : 0, 1);
  eq('카드 종류 변형 — 라이브 · 올스타는 (시그/올스타)', DH_pick('라이브') === '전업 지명타자(시그/올스타)' && DH_pick('올스타') === '전업 지명타자(시그/올스타)' ? 1 : 0, 1);
  eq('분포 키 — 지명', skillDistKey('타자', '시그니처', '우', false, true) === '타자|시그니처|우|지명' ? 1 : 0, 1);
  eq('분포 키 — 포수가 먼저', skillDistKey('타자', '시그니처', '우', true, true) === '타자|시그니처|우|포수' ? 1 : 0, 1);
  eq('분포 키 — 투수는 지명 없음', skillDistKey('선발', '시그니처', '우', false, true) === '선발|시그니처|우|-' ? 1 : 0, 1);
  eq('구운 표에 지명 키가 없으면 보통 키로', DH_have({ '타자|시그니처|우|-': [1] }, '타자|시그니처|우|지명') === '타자|시그니처|우|-' ? 1 : 0, 1);
  eq('구운 표에 지명 키가 있으면 그대로', DH_have({ '타자|시그니처|우|지명': [1] }, '타자|시그니처|우|지명') === '타자|시그니처|우|지명' ? 1 : 0, 1);
}

/* ═══ 세트덱 205 · 골든글러브 각성 10 ~ 12 (V.5.08.00 · 2026-12-16) ═══ */
console.log('\n[세트덱 205 · 골글 12각]');
__setScoreVer('v11');
{
  const b = (ct, yr, extra) => Object.assign({ role: '타자', cardType: ct, year: yr, stars: 5, team: '기아', subPosition: '1B', power: 80, accuracy: 80, eye: 70, patience: 60 }, extra || {});
  const sd = (v) => ({ teamName: '기아', s205: v });
  /* 205 구간만 떼어 보기 — 셋포 205 와 204 의 차 (200 ~ 204 사이 구간은 없다) */
  const d = (pl, v) => SD7_sdb(pl, '1B', sd(v), 205, 3).p - SD7_sdb(pl, '1B', sd(v), 204, 3).p;
  eq('최신 연도 2026', SD7_Y, 2026);
  eq('205 좌 — 2021 시그 +1', d(b('시그니처', '2021'), 'L'), 1);
  eq('205 좌 — 2020 골글 +1 (7년의 첫해)', d(b('골든글러브', '2020'), 'L'), 1);
  eq('205 좌 — 2019 시그 0', d(b('시그니처', '2019'), 'L'), 0);
  eq('205 좌 — 라이브 2026 +1', d(b('라이브', '2026'), 'L'), 1);
  eq('205 좌 — 임팩트는 어느 연도든 +1', d(b('임팩트', ''), 'L'), 1);
  eq('205 우 2017 ~ 2019 — 2017 +1', d(b('시그니처', '2017'), 'R:2017'), 1);
  eq('205 우 2017 ~ 2019 — 2019 +1', d(b('시그니처', '2019'), 'R:2017'), 1);
  eq('205 우 2017 ~ 2019 — 2020 0', d(b('시그니처', '2020'), 'R:2017'), 0);
  eq('205 우 2017 ~ 2019 — 2016 0', d(b('시그니처', '2016'), 'R:2017'), 0);
  eq('205 우 — 임팩트는 어느 연도든 +1', d(b('임팩트', ''), 'R:2017'), 1);
  eq('205 우 — 범위를 안 고르면 0', d(b('시그니처', '2018'), 'R:'), 0);
  eq('205 를 안 고르면 0', d(b('시그니처', '2021'), ''), 0);
  eq('205 좌 — 모든 능력치(인내도) +1', SD7_sdb(b('시그니처', '2021'), '1B', sd('L'), 205, 3).n - SD7_sdb(b('시그니처', '2021'), '1B', sd('L'), 204, 3).n, 1);
  const tp = (ct, yr) => Object.assign({ role: '투수', position: '선발', subPosition: 'SP1', cardType: ct, year: yr, stars: 5, team: '기아' });
  eq('205 좌 — 투수 변화 +1', SD7_sdb(tp('시그니처', '2023'), 'SP1', sd('L'), 205).c - SD7_sdb(tp('시그니처', '2023'), 'SP1', sd('L'), 204).c, 1);
  eq('3년 후보 — 가장 많이 걸리는 범위가 먼저', SD7_starts(['2017', '2018', '2018', '2024'])[0], '2017');
  eq('3년 후보 — 셋까지', SD7_starts(['2001', '2005', '2010', '2015', '2020']).length, 3);
  eq('3년 후보 — 최신 연도를 넘는 범위는 없음', SD7_starts(['2026']).every((y) => +y + 2 <= 2026) ? 1 : 0, 1);
  eq('⚡ 실제 덱 셋포 상한 205', SD7_LABMAX, 205);
  /* 골글 각성 10 ~ 12 */
  eq('골글은 12각성까지 고른다', GG_opts('골든글러브').length === 18 && GG_opts('골든글러브')[17] === '12각성' ? 1 : 0, 1);
  eq('다른 카드는 9각성까지', ['시그니처', '임팩트', '국가대표', '올스타'].every((c) => GG_opts(c).length === 15 && GG_opts(c)[14] === '9각성') ? 1 : 0, 1);
  eq('골글 선구 10각 = 9각 + 1', getEnhVal('골든글러브', '선구', '10각성', 5) - getEnhVal('골든글러브', '선구', '9각성', 5), 1);
  eq('골글 파워 12각 = 9각 + 1', getEnhVal('골든글러브', '파워', '12각성', 5) - getEnhVal('골든글러브', '파워', '9각성', 5), 1);
  eq('골글 정확 · 인내 12각 = 9각 + 1', ['정확', '인내'].every((st) => getEnhVal('골든글러브', st, '12각성', 5) - getEnhVal('골든글러브', st, '9각성', 5) === 1) ? 1 : 0, 1);
  eq('9각성 값은 그대로 (파워 31)', getEnhVal('골든글러브', '파워', '9각성', 5), 31);
  eq('표에 셋씩만 붙었다', ['파워', '정확', '선구', '인내', '변화', '구위', '제구', '구속'].every((st) => getEnhVal('골든글러브', st, '12각성', 5) === getEnhVal('골든글러브', st, '9각성', 5) + GG_EXT[st][2]) ? 1 : 0, 1);
  /* 10 ~ 12각 — 12-22 in100 시즌 246 게임 상세 창으로 확인(10각 타자 120 · 투수 52장, 11각 55 · 16, 12각 11 · 3). 처음엔 추정(2026-12-16 사용자: 기존 규칙으로 추론 — 패치 뒤 확인값으로) — 10 선구 · 제구 · 구속, 11 정확 · 변화, 12 파워 · 인내 · 구위
     투수 10각 제구 · 구속은 12-16 사용자 게임 확인 */
  eq('확인 — 투수 10각 구속 +1 · 제구 +1', ['구속', '제구'].every((st) => getEnhVal('골든글러브', st, '10각성', 5) - getEnhVal('골든글러브', st, '9각성', 5) === 1) ? 1 : 0, 1);
  eq('투수 12각 = 9각 + 1 (변화 · 구위 · 제구 · 구속)', ['변화', '구위', '제구', '구속'].every((st) => getEnhVal('골든글러브', st, '12각성', 5) - getEnhVal('골든글러브', st, '9각성', 5) === 1) ? 1 : 0, 1);
  eq('확인 — 11각 정확 +1 · 파워 그대로', (getEnhVal('골든글러브', '정확', '11각성', 5) - getEnhVal('골든글러브', '정확', '9각성', 5)) * 10 + (getEnhVal('골든글러브', '파워', '11각성', 5) - getEnhVal('골든글러브', '파워', '9각성', 5)), 10);
  eq('확인 — 투수 10각 제구 +1 · 11각 변화 +1 · 12각 구위 +1', [['제구', '10각성'], ['변화', '11각성'], ['구위', '12각성']].every(([st, lv]) => getEnhVal('골든글러브', st, lv, 5) - getEnhVal('골든글러브', st, '9각성', 5) === 1) ? 1 : 0, 1);
  eq('확인 — 투수 10각 구위 그대로', getEnhVal('골든글러브', '구위', '10각성', 5) - getEnhVal('골든글러브', '구위', '9각성', 5), 0);
  /* 골글 특훈 4레벨 — 셋포 7 · 특훈 4회(국대와 같은 모형이라 분포 · 0.1% 배분이 국대와 같다) */
  eq('골글 특훈 4회 0.1% 배분 = 국대 4회 (타자 7/5/1/0)', PS_SPEC['bat_골든글러브'].join() === '7,5,1,0' && PS_SPEC['bat_골든글러브'].join() === PS_SPEC['bat_국가대표'].join() ? 1 : 0, 1);
  eq('골글 특훈 4회 0.1% 배분 = 국대 (선발 · 불펜)', ['pit', 'rp'].every((r) => PS_SPEC[r + '_골든글러브'].join() === PS_SPEC[r + '_국가대표'].join()) ? 1 : 0, 1);
  eq('골글 특훈 분포 가운데 = 국대 (표본 차 0.15 안)', ['bat', 'pit', 'rp'].every((r) => Math.abs(PREBUILT_DIST['spec_' + r + '_골든글러브'][500] - PREBUILT_DIST['spec_' + r + '_국가대표'][500]) <= 0.15) ? 1 : 0, 1);
  eq('골글 특훈 기본값(4회 × 파워) 아래는 분포에 없다', PREBUILT_DIST['spec_bat_골든글러브'][0] >= 4 ? 1 : 0, 1);
  /* 12각 스킬 +2 — 고른 칸, 자동 · 직접 지정 레벨 모두(12-16 사용자 제보로 바꿈) */
  const g = (extra) => Object.assign({ role: '타자', cardType: '골든글러브', enhance: '12각성', awkSlot: 2 }, extra || {});
  eq('12각 고른 칸 +2', GG_awk(g(), 2), 2);
  eq('다른 칸은 0', GG_awk(g(), 1), 0);
  eq('11각이면 0', GG_awk(g({ enhance: '11각성' }), 2), 0);
  eq('골글이 아니면 0', GG_awk(g({ cardType: '시그니처' }), 2), 0);
  eq('자동 레벨 — 골글 6 + 2 = 8', effSkillLv('정밀타격', 0, false, '골든글러브', 2, '타자', [], GG_awk(g(), 2)), 8);
  eq('자동 레벨 — 다른 칸은 6', effSkillLv('정밀타격', 0, false, '골든글러브', 1, '타자', [], GG_awk(g(), 1)), 6);
  eq('수동 레벨에도 +2 (각성 전 6 → 8)', effSkillLv('정밀타격', 6, true, '골든글러브', 2, '타자', [], GG_awk(g(), 2)), 8);
  eq('수동 — 다른 칸은 그대로', effSkillLv('정밀타격', 6, true, '골든글러브', 1, '타자', [], GG_awk(g(), 1)), 6);
  eq('수동 — 상한 10 은 넘지 않음', effSkillLv('정밀타격', 10, true, '골든글러브', 2, '타자', [], GG_awk(g(), 2)), 10);
  eq('수동인데 레벨이 비면 스킬 없음(+2 도 없음)', effSkillLv('정밀타격', 0, true, '골든글러브', 2, '타자', [], GG_awk(g(), 2)), 0);
  eq('레벨 상한은 그대로 (국대 전용 6)', effSkillLv('황금세대', 0, false, '골든글러브', 2, '타자', [], 2), 6);
  const gb = g({ subPosition: '1B', power: 80, accuracy: 80, eye: 70, patience: 60, launchAngle: 0, hand: '우', sLvManual: false, skill2: '정밀타격' });
  const t2 = (pl) => calcBat(pl, lineupLu(pl), { p: 0, a: 0, e: 0, n: 0, ptSkills: [] }).total;
  eq('calcBat — 12각 +2 칸이면 정밀타격 Lv8 − Lv6 만큼 오른다', Math.round((t2(gb) - t2(Object.assign({}, gb, { awkSlot: 0 }))) * 100) / 100,
    Math.round((getSkillScore('정밀타격', 8, '타자') - getSkillScore('정밀타격', 6, '타자')) * 100) / 100);
  const gbm = Object.assign({}, gb, { sLvManual: true, s2Lv: 6 });   /* 예전 선수 · 시트로 넣은 선수 = 직접 지정 */
  eq('calcBat — 직접 지정 레벨이어도 12각 +2 칸이면 오른다', Math.round((t2(gbm) - t2(Object.assign({}, gbm, { awkSlot: 0 }))) * 100) / 100,
    Math.round((getSkillScore('정밀타격', 8, '타자') - getSkillScore('정밀타격', 6, '타자')) * 100) / 100);
}

console.log(`\n결과: ${pass} 통과 / ${fail} 실패\n`);
process.exit(fail ? 1 : 0);

