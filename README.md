# 알고리즘 문제 복습 관리 서비스

푼 알고리즘 문제를 기록하면 풀이 결과에 따라 다음 복습일을 계산해 오늘 복습할 문제를 보여 주는 웹 서비스입니다. 초급프로젝트(2026-2학기) Term Project입니다.

> 작성 중인 문서입니다. 배포 주소, 기능 확인 순서, 시연 데이터, 로그인 방법은 해당 기능을 만든 뒤 채웁니다.

## 기술 구성

- React 19, TypeScript 7, Vite 8
- 화면 이동: React Router 7
- Firebase Authentication(이메일/비밀번호), Cloud Firestore
- 린트: oxlint
- 테스트: Vitest, Firebase 에뮬레이터와 `@firebase/rules-unit-testing`(Rules 테스트)

## 필요한 환경

- Node.js 24 (`.nvmrc`). nvm을 쓰면 프로젝트 폴더에서 `nvm use`로 맞출 수 있습니다.
- npm
- Java 21 이상: Rules 테스트(`npm run test:rules`)에만 필요합니다. Firebase CLI(`firebase-tools`)는 개발 의존성으로 함께 설치되므로 따로 설치하지 않습니다.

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

## Firebase 콘솔 설정

새 Firebase 프로젝트로 재현할 때는 콘솔에서 아래처럼 설정합니다.

1. 프로젝트를 만들고 웹 앱을 등록합니다. 웹 앱 설정값 4개를 `.env.local`에 넣습니다.
2. Authentication > 로그인 방법에서 이메일/비밀번호를 사용 설정합니다.
3. Firestore Database를 Standard 버전, 프로덕션 모드로 만듭니다. 이 프로젝트는 위치를 `asia-northeast3`(서울)로 정했습니다. 위치는 만든 뒤 바꿀 수 없습니다.
4. Firestore Database > 규칙 탭에 저장소의 `firestore.rules` 내용을 붙여 넣고 게시합니다. 규칙 파일을 바꾸면 같은 방법으로 다시 게시합니다.

데이터 구조, 접근 권한, Rules의 핵심은 [docs/data-and-rules.md](docs/data-and-rules.md)에 정리했습니다. `firebase.json`은 Firebase CLI가 규칙 파일 위치와 에뮬레이터 포트(8080)를 읽는 설정이며, Rules 테스트가 씁니다.

## 명령

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 실행 (http://localhost:5173) |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | 린트 |
| `npm test` | 단위 테스트(Vitest). `tests/unit/`의 테스트가 Firebase 없이 도메인 규칙, 패턴 객체, `StudyFacade` 흐름을 검사(메모리 저장소 사용) |
| `npm run test:rules` | Rules 테스트. Firestore 에뮬레이터를 띄워 `tests/rules/`의 테스트로 `firestore.rules`의 허용과 거절을 검사한 뒤 에뮬레이터를 끔. 데모 프로젝트 ID(`demo-algo-review`)를 써서 실제 Firebase 프로젝트에는 접속하지 않음. 처음 실행할 때 에뮬레이터 파일(약 130MB)을 내려받음 |
| `npm run build` | Firebase 설정값을 확인한 뒤 `dist/`에 빌드. 값이 비었거나 `YOUR_`로 시작하는 예시값이면 멈춤 |
| `npm run preview` | 빌드 결과 미리 보기 |

- 하위 경로에 배포할 때만 `VITE_BASE_PATH=/경로/ npm run build`처럼 기본 경로를 지정합니다. 지정하지 않으면 `/`입니다.

## CI

GitHub Actions(`.github/workflows/ci.yml`)가 main에 push할 때와 Pull Request마다 타입 검사, 린트, 단위 테스트, Rules 테스트(Java 21 설치 후 에뮬레이터 실행), 빌드를 차례로 실행합니다. 빌드에 필요한 Firebase 설정값은 저장소의 Settings > Secrets and variables > Actions에 아래 이름으로 넣습니다. 값은 `.env.local`과 같습니다.

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`

## 배포

JCloud 서버의 Nginx로 배포합니다. 절차와 주소는 배포 단계에서 적습니다.
