상태: 진행

# NAT-298 · 네이티브 앱 서비스 도메인을 www.moyeo.app 으로 전환

## 목표

- iOS·Android 배포 앱의 WebView가 `https://www.moyeo.app` 을 띄운다
- `https://www.moyeo.app/i/*` 초대 링크가 설치된 앱으로 열린다
- 앞으로 OTA가 iOS·Android 양쪽에 같은 채널로 전달된다

## 비목표

- 웹 화면 변경 (OG·카카오 공유는 Vercel·카카오 콘솔 설정으로 해결됨, 2026-12-11)
- 기존 `moyeo-web.vercel.app` 링크 제거 — 이미 공유된 링크가 앱으로 열리도록 유지

## 원인 (실측 2026-12-11)

| 항목           | 내용                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS OTA 미수신 | 스토어 iOS 1.0.1은 `testflight` 프로필(= `preview` 상속) 빌드 → 채널 `preview`, 런타임 `1.0.1`. 11/09 핫픽스는 `production`·`1.0.0` 이라 도달 불가 |
| Android        | `production` 빌드, 런타임 1.0.0, fingerprint 일치 → 11/09 핫픽스 수신 가능                                                                         |
| 앱 링크        | `associatedDomains`·`intentFilters`·`+native-intent` 에 www 도메인 없음. 네이티브 설정이라 새 빌드 필요                                            |
| 서버 파일      | `www.moyeo.app/.well-known/{apple-app-site-association,assetlinks.json}` 200, appID·패키지 일치                                                    |

## 순서

- [x] A. iOS 1.0.1 대상 OTA: `4e80604` 워크트리 + WebView 폴백 주소만 변경, `preview` 브랜치·iOS 전용·`--environment production` 으로 게시 (fingerprint 차이는 dotenv 설정 로더 3파일뿐, 네이티브 동일). 게시 완료 2026-12-11, group `be955542`
- [x] B-1. `app.json` associatedDomains·intentFilters 에 `www.moyeo.app` 추가
- [x] B-2. `+native-intent.tsx` APP_LINK_HOSTS 에 `www.moyeo.app` 추가
- [x] B-3. `eas.json` `testflight` 가 `production` 을 상속 (채널 production, EAS production env)
- [x] B-4. `version` 1.0.2 (iOS 스토어 1.0.1 보다 높아야 함, Android 도 통일)
- [x] B-5. `expo-location` 모듈 + 위치 권한 설정만 선탑재 (기능 JS는 1.0.2 이후 새 브릿지 위에서 재구현 → OTA). 권한 문구는 `feat/#260` 원문 그대로. 카메라 권한은 넣지 않음 — 프로필 사진은 앨범 선택만 (2026-12-11 결정)
- [x] B-6. 브릿지 단계 2는 1.0.2에 싣지 않는다 — JS 변경이라 1.0.2 런타임 OTA로 배포 (`REF-299-bridge`, 2026-12-11 결정)
- [ ] B-7. `eas build --profile production` 양 플랫폼 → 스토어 제출

## 배포 전략 (2026-12-11 결정)

1.0.2는 **네이티브 모듈·설정만 담아 작게 먼저** 낸다. 이후 로드맵(브릿지 → stackflow → 상단 바·pull-to-refresh → 피그마 플로우·위치 찾기)은 웹 배포와 1.0.2 런타임 OTA로 순차 출시한다. 빌드가 필요한 건 네이티브 모듈·설정 변경뿐이다.

## 리스크

- 런타임이 `1.0.2` 로 바뀌므로 새 빌드는 기존 OTA를 받지 않는다 — 새 빌드는 이 변경을 이미 내장
- `testflight` 빌드가 이제 production 채널을 본다. production 채널에 올린 OTA는 TestFlight 사용자도 받는다
- 위치 권한 문구만 있고 1.0.2 자체는 권한을 요청하지 않는다. 보통 반려 사유는 아니지만 심사 메모에 "다음 업데이트에서 출발지 선택에 사용"을 적어 둔다
- 1.0.2 이후 OTA가 네이티브 모듈을 새로 요구하면 fingerprint가 바뀌어 기존 바이너리에 못 간다. OTA 전에 `eas fingerprint:compare`로 확인

## 검증

- OTA 후 iOS 1.0.1 앱 콜드 스타트 2회 → 공유 링크가 `www.moyeo.app/i/...` 인지
- 새 빌드: 카카오톡에서 `https://www.moyeo.app/i/<코드>` 탭 → 앱으로 열려 초대 화면 진입
