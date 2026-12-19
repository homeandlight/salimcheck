/* 사이트 설정 — 14일 수요 검증용 */
window.SAJU_CONFIG = {
  version: '1.0.0',
  // 익명 클릭 카운터 (abacus.jasoncameron.dev, CORS 허용 · 개인정보 미포함)
  counterBase: 'https://abacus.jasoncameron.dev',
  ns: 'saju-mvp-2026',
  keys: { preview: 'preview', buyClick: 'buy_click' },
  // 2026-12-19 구축·테스트·리뉴얼 검수 중 누적된 카운터 기준값 (검증 기간 순증 = 전체 - 기준값)
  baseline: { preview: 10, buy_click: 6 },
  // 선택: 정식 오픈 후 결제 링크(토스페이먼츠 등)를 붙이면 여기에 URL을 넣는다.
  checkoutUrl: '',
  supportEmail: ''
};
