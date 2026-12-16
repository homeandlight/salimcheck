# 살림체크 | 오늘의 특가 · 꿀템

`@salimcheck_kr` 전용 **오늘의 특가 5선** 정적 웹페이지입니다. GitHub Pages로 배포됩니다.

- 주소: https://homeandlight.github.io/salimcheck/
- 구성: `index.html` (화면) + `deals.json` (매일 바뀌는 특가 5개 데이터)

## 매일 특가 갱신하는 법

`deals.json`만 덮어쓰면 페이지에 바로 반영됩니다. (`index.html`은 건드리지 않아도 됩니다.)

```json
{
  "date": "2026-12-16",
  "updated_at": "2026-12-16T08:00:00+09:00",
  "notice": "오늘의 특가는 쿠팡 로켓특가 4선. 매일 아침 새로 갱신됩니다.",
  "items": [
    {
      "status": "live",
      "mall": "coupang",
      "isRocket": true,
      "title": "상품명",
      "point": "핵심 포인트 한 줄",
      "original_price": 18930,
      "price": 5990,
      "discount": "68%↓",
      "unit_price": "개당 59원",
      "badge": "역대급 특가 · 무배",
      "image": "https://... (선택. 없으면 비우기)",
      "url": "https://link.coupang.com/...",
      "cta_label": "특가 보러가기 (선택)"
    }
  ]
}
```

- 카드에는 `평균가(original_price, 취소선) → 특가(price) [할인율 discount]` + `개당 단가(unit_price)` 배지 + `badge` 칩으로 표시됩니다.
- `items`는 최대 5개까지 표시됩니다. `status`가 `coming_soon`이거나 `url`이 없으면 빈 자리는 표시하지 않고, 살아 있는 특가가 하나도 없을 때만 `준비 중` 5칸이 나옵니다.
- `mall` 값: `coupang` (배지 `쿠팡 로켓특가` — `isRocket: true`가 아니면 `쿠팡`) / `toss` 또는 `tossshop` (배지 `토스쇼핑`).
- `price`·`original_price`는 숫자(원), `discount`는 `"68%↓"` 같은 문자열(숫자만 넣으면 `%↓`가 붙습니다), `unit_price`·`badge`는 문자열.
- `url`은 `http://` 또는 `https://` 제휴 링크만 허용됩니다.
- `date`는 `YYYY-MM-DD` (Asia/Seoul 기준).

## ⚠️ 고정 규칙

- 페이지 최상단의 대가성 문구(**쿠팡 파트너스 및 토스쇼핑 쉐어링크 제휴 활동의 일환으로, 구매 시 일정액의 수수료를 제공받습니다.**)는 삭제·축소하지 않습니다.
- 저장소 이름·URL·파일명에 특정 상표명을 넣지 않습니다. (`salimcheck` 고정)

## 파일

| 파일 | 용도 |
| --- | --- |
| `index.html` | 페이지 본체 (스타일·스크립트 포함, 외부 의존성 0) |
| `deals.json` | 오늘의 특가 5선 데이터 |
| `favicon.svg` / `favicon-32.png` / `apple-touch-icon.png` | 아이콘 |
| `og-image.png` / `logo.png` | 공유 미리보기·로고 이미지 |
| `.nojekyll` | GitHub Pages Jekyll 처리 생략 |
