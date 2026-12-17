# 살림체크 | 하루 3번, 5개씩 15개만 엄선하는 생활 특가

`@salimcheck_kr` 전용 정적 웹페이지입니다. GitHub Pages로 배포됩니다.

- 주소: https://homeandlight.github.io/salimcheck/
- 구성: `index.html` (화면) + `deals.json` (특가 데이터)
- 외부 의존성 0 (폰트·프레임워크·CDN 없음), 모바일 우선(max-width 540px)

## 포지셔닝

> 20분마다 알람 울리는 잡탕 핫딜방 ❌ · 5년 차 쿠팡 셀러가 가격 검증 끝난 진짜 생활 특가만 하루 3번, 5개씩 딱 15개만

발행 규칙: **하루 3번(09:00 · 13:00 · 21:00), 한 번에 5개씩 → 하루 총 15개.** 히어로의 `올리는 시간` 배지가 이 규칙을 보여줍니다.

히어로·목록 헤더·선별 기준·푸터가 이 메시지로 통일되어 있습니다. 문구를 바꿀 때는 `index.html`의
`.hero`, `.criteria`, `.list-sub`, `.copy-line`을 함께 손봅니다.

## 특가 갱신하는 법

`deals.json`만 덮어쓰면 페이지에 바로 반영됩니다. (`index.html`은 건드리지 않아도 됩니다.)

```json
{
  "date": "2026-12-17",
  "updated_at": "2026-12-17T18:08:00+09:00",
  "notice": "링크만 뿌리는 방이 아닙니다. 하루 3번(09·13·21시), 한 번에 5개씩 검증한 특가만 올립니다.",
  "items": [
    {
      "status": "live",
      "mall": "coupang",
      "isRocket": true,
      "category": "생활·세제",
      "title": "상품명",
      "point": "핵심 포인트 한 줄 (없으면 생략)",
      "original_price": 8500,
      "price": 5990,
      "discount": "30%↓",
      "unit_price": "개당 59원",
      "badge": "가성비 특가 · 무배",
      "image": "https://... (선택. 없으면 비우기)",
      "url": "https://link.coupang.com/...",
      "cta_label": "특가 보러가기 (선택)"
    }
  ]
}
```

- **`date`·`updated_at`은 "가격을 마지막으로 확인한 시각"입니다.** 히어로 하단의
  `가격 확인 2026.12.16 (수) 18:08 · 하루 3번, 5개씩` 문구가 이 값으로 그려지므로,
  가격을 실제로 확인했을 때만 갱신합니다. (확인하지 않고 날짜만 올리면 화면이 거짓말을 하게 됩니다.)
- 카드에는 `평균가(original_price, 취소선) → 특가(price) [할인율 discount]` + `개당 단가(unit_price)` +
  `badge` + `category` 칩이 표시됩니다. `point`가 없으면 제목 아래 한 줄이 빠집니다.
- `category`: `생활·세제` / `식품·음료` / `육아·리빙` / `패션·잡화` 중 하나. 목록에 존재하는
  카테고리만 필터 칩으로 자동 생성되고, 칩의 개수는 자동 계산됩니다.
- `mall`: `coupang` (배지 `쿠팡 로켓특가`, `isRocket: false`면 `쿠팡`) / `toss`·`tossshop` (배지 `토스쇼핑`).
- `price`·`original_price`는 숫자(원), `discount`는 `"30%↓"` 같은 문자열, `unit_price`·`badge`는 문자열.
- `url`은 `http://` 또는 `https://` 제휴 링크만 허용. `status`가 `coming_soon`이거나 `url`이 없으면 그 항목은 빠집니다.
- `items`는 개수 제한 없이 표시됩니다(현재 10개).

## 화면 기능

- **카톡 입장 버튼**: 히어로 카드 바로 아래와 푸터 두 곳에 노란 카톡 오픈채팅 버튼(`#FEE500`). 문구는 `5년 차 셀러 베스트 핫딜 · 실시간 참여하기`, 누르면 새 탭으로 오픈채팅방이 열립니다.
- **카테고리 필터**: 상단에 붙어 따라오는(sticky) 칩. 선택 시 카드가 다시 그려지며 순차 등장 모션.
- **링크 복사**: 카드마다 링크 아이콘 버튼. 누르면 `상품명 + 가격 + 제휴 링크 + 대가성 문구`가
  한 덩어리로 복사되고 하단 토스트가 뜹니다. (`navigator.clipboard` 실패 시 `execCommand` fallback)
- **모션**: 카드 순차 등장, 버튼 press 피드백, 칩 전환. `prefers-reduced-motion: reduce`에서는 모두 끕니다.

## 카톡방 링크·협업 이메일 넣는 자리

`index.html` 하단 스크립트의 `CONFIG`만 채우면 버튼이 자동으로 나타납니다. 비어 있으면 아무것도 렌더링되지 않습니다.

```js
var CONFIG = {
  kakaoOpenChat: '',   // 예: 'https://open.kakao.com/o/xxxxxxx'  → 노란 카톡방 버튼(상단·하단 두 곳)
  contactEmail: ''     // 예: 'hello@example.com'                  → 메일 문의 버튼
};
```

가짜 링크(`#`)나 임의 이메일은 넣지 않습니다.

## ⚠️ 고정 규칙

- 페이지 최상단 대가성 문구(**이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.**)는
  삭제·축소·이동하지 않습니다. 푸터 공지에도 같은 문구가 한 번 더 들어갑니다.
  - 나중에 토스쇼핑 등 다른 제휴 상품을 섞으면, 그 링크가 있는 화면에는 해당 제휴 사실도 함께 표기해야 합니다.
- 저장소 이름·URL·파일명에 특정 상표명을 넣지 않습니다. (`salimcheck` 고정)
- 특정 상품의 실제 가격을 확인하지 않은 채 `price`를 추정해 넣지 않습니다.

## 파일

| 파일 | 용도 |
| --- | --- |
| `index.html` | 페이지 본체 (스타일·스크립트 포함) |
| `deals.json` | 특가 데이터 |
| `favicon.svg` / `favicon-32.png` / `apple-touch-icon.png` | 아이콘 |
| `og-image.png` / `logo.png` | 공유 미리보기·로고 이미지 |
| `og-card.html` | OG 이미지 원본 소스 (1200×630). 카피를 바꾸면 이 파일을 고쳐 `og-image.png`를 다시 캡처합니다. |
| `.nojekyll` | GitHub Pages Jekyll 처리 생략 |
