# 알고리즘 문제 복습 관리 서비스

푼 알고리즘 문제를 기록하면 풀이 결과에 따라 다음 복습일을 계산해 오늘 복습할 문제를 보여 주는 웹 서비스입니다. 초급프로젝트(2026-2학기) Term Project입니다.

> 작성 중인 문서입니다. 배포 주소, 기능 확인 순서, 시연 데이터, 로그인 방법은 해당 기능을 만든 뒤 채웁니다.

## 기술 구성

- React 19, TypeScript 7, Vite 8
- Firebase Authentication(이메일/비밀번호), Cloud Firestore
- 린트: oxlint

## 필요한 환경

- Node.js 24 (`.nvmrc`). nvm을 쓰면 프로젝트 폴더에서 `nvm use`로 맞출 수 있습니다.
- npm

## 설치와 설정

```bash
npm ci
cp .env.example .env.local
```

`.env.local`에 Firebase 콘솔의 웹 앱 설정값 4개를 넣습니다. 이 파일은 저장소에 올리지 않습니다.

| `.env.local` 항목 | Firebase 웹 앱 설정의 값 |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

## 명령

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 실행 (http://localhost:5173) |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | 린트 |
| `npm run build` | Firebase 설정값을 확인한 뒤 `dist/`에 빌드. 값이 비었거나 `YOUR_`로 시작하는 예시값이면 멈춤 |
| `npm run preview` | 빌드 결과 미리 보기 |

- 하위 경로에 배포할 때만 `VITE_BASE_PATH=/경로/ npm run build`처럼 기본 경로를 지정합니다. 지정하지 않으면 `/`입니다.
- 테스트 명령은 단위 테스트를 추가할 때 적습니다.

## 배포

JCloud 서버의 Nginx로 배포합니다. 절차와 주소는 배포 단계에서 적습니다.
