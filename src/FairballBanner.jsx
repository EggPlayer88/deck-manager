import React from 'react';
import './FairballBanner.css';

/* 페어볼(fairball-seven.vercel.app) 홍보 띠 — 라인업 화면, kbo-sim 배너 자리 (2026-12-16 사용자).
   한 줄짜리 얇은 띠: 왼쪽 흙(파울 지역) · 흰 파울 라인 · 오른쪽 잔디(페어 지역)에 공 — 페어볼 사이트 그림과 같은 색.
   띠 전체가 링크(새 탭), × 는 따로. */
export const FAIRBALL_URL = 'https://fairball-seven.vercel.app/';

export default function FairballBanner({ href = FAIRBALL_URL, onDismiss }) {
  return <aside className="fb-promo" aria-label="페어볼 안내">
    <span className="fb-promo__bg" aria-hidden="true" />
    <a className="fb-promo__link" href={href} target="_blank" rel="noopener noreferrer" aria-label="페어볼 — 시세보다 저렴한 계정, 구단별 꿀매물 보기 (새 탭)">
      <span className="fb-promo__head">
        <span className="fb-promo__brand">
          <svg className="fb-promo__mark" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#fff" /><path d="M4.6 2.6q2.4 5.4 0 10.8M11.4 2.6q-2.4 5.4 0 10.8" stroke="#cf2f27" strokeWidth="1.2" fill="none" strokeDasharray="1.3 1.1" /></svg>
          페어볼
        </span>
        <span className="fb-promo__tag">광고 · 19+</span>
      </span>
      <span className="fb-promo__title"><span className="fb-promo__long">시세보다 저렴한 컴프야 계정, 구단별로 모았어요</span><span className="fb-promo__short">시세보다 저렴한 계정 · 구단별 꿀매물</span><span className="fb-promo__mid">저렴한 계정 · 구단별 꿀매물</span><span className="fb-promo__tiny">구단별 꿀매물</span></span>
      <span className="fb-promo__sub">덱 매니저 TOTAL 기준</span>
      <span className="fb-promo__ball" aria-hidden="true" />
      <span className="fb-promo__cta"><span className="fb-promo__ctaLong">꿀매물 보기</span><span className="fb-promo__ctaShort">보기</span> <span aria-hidden="true">↗</span></span>
    </a>
    {onDismiss && <button type="button" className="fb-promo__close" onClick={onDismiss} aria-label="이 배너 닫기">×</button>}
  </aside>;
}
