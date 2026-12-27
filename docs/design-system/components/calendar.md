# Calendar

> Source: Figma `calender`, `date-item` / `shared/ui/calendar/`
> `react-day-picker` 기반, 한국어 로케일(`date-fns/locale` `ko`).
> 여러 날짜를 탭·드래그로 고르는 화면은 `DraggableCalendar`를 쓴다.

## 폭

- 캘린더는 **부모 폭을 채운다**(`w-full`). 셀은 7등분되고 비율(45.71:44)을 유지한다.
- 폭은 부모가 정한다. 360 화면에서 좌우 여백 20px을 빼면 320px이다.
- 내용 폭만큼 줄어드는 부모(`inline-flex`, Storybook `centered` 등)에 그대로 넣으면 찌그러진다. 폭이 있는 래퍼로 감싼다.

## 레이아웃 (Figma `calender`)

- 헤더: `‹  2026년 6월  ›` 캡션(`text-bold-16 neutral-950`) + 좌우 chevron(`neutral-300`),
  우측에 **`기간` 토글 스위치** (기간 선택 모드 on/off).
- 요일 행: 일~토, `text-bold-14 neutral-500`.
- 날짜 그리드: 7열 균등 분할. 이전/다음 달 날짜(outside)는 흐리게 표시.

## Date Item 상태 (Figma `date-item`)

| 상태           | 표현                                                 |
| -------------- | ---------------------------------------------------- |
| 기본           | `neutral` 텍스트                                     |
| outside(타 월) | 흐린 회색                                            |
| 오늘/강조      | 빨강 텍스트                                          |
| 선택(single)   | `primary`/`accessible` 채운 원형 배경 + 흰 텍스트    |
| range-middle   | `bg-accessible-50` (옅은 빨강 배경 띠)               |
| range 양 끝    | 셀 모서리 `rounded-l-lg` / `rounded-r-lg` 로 캡 처리 |

> range 관련 modifier: `range_start` / `range_end` / `range_middle` (`calendar/type.ts`).

## 컴포넌트 구조

- `calendar.tsx` — DayPicker 래퍼, `classNames`/`components`/`formatters` 커스터마이즈.
- `calendar-button.tsx` — `CalendarDayButton`, 개별 날짜 셀 버튼.
- `type.ts` — `DayButton` / `CalendarDayButtonProps` 타입.
- chevron 아이콘은 `lucide-react` (`ChevronLeft/Right/Down`).

## 진행 상태 / TODO

- ✅ 월 네비게이션, 한국어 캡션·요일, 셀 레이아웃, range 시각 표현(`accessible-50` 띠).
- ✅ 드래그로 여러 날짜 선택 (`draggable-calendar.tsx`). 셀 밖으로 나가면 화면에 보이는 가장 가까운 날짜에 붙인다.
- ⬜ `기간` 토글과 single/range 모드 전환 연결.

> 상세 기획/이슈: `docs/features/CRT-02/F01/`.
