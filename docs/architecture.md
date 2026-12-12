# 서비스 구성과 화면 흐름

보고서 2장(화면·데이터 설계)의 재료입니다. 서비스 구성도, 코드의 층 구조, 로그인 상태에 따른 화면 구분, 화면 흐름, 대표 처리 흐름을 정리합니다. 데이터 구조와 접근 권한 표는 [data-and-rules.md](data-and-rules.md), 패턴마다의 구조는 [patterns.md](patterns.md)에 있습니다.

## 서비스 구성도

```mermaid
flowchart LR
  subgraph PC["개발 PC"]
    CODE["소스 코드"]
    DIST["dist/ 빌드 결과"]
  end
  subgraph GITHUB["GitHub"]
    REPO["저장소, Issue, PR"]
    CI["GitHub Actions<br/>타입 검사, 린트, 단위 테스트,<br/>Rules 테스트, 빌드"]
  end
  subgraph JCLOUD["JCloud VM"]
    NGINX["Nginx<br/>/var/www/algo-review"]
  end
  subgraph FIREBASE["Firebase 프로젝트"]
    AUTH["Authentication<br/>이메일/비밀번호"]
    RULES{{"Security Rules"}}
    DB[("Cloud Firestore")]
  end
  BROWSER["사용자 브라우저<br/>React 앱"]

  CODE -->|"git push"| REPO
  REPO --> CI
  CODE -->|"npm run build"| DIST
  DIST -->|"scp"| NGINX
  BROWSER -->|"HTML, JS, CSS 요청"| NGINX
  BROWSER -->|"로그인, 회원가입"| AUTH
  BROWSER -->|"읽기, 쓰기 (Firebase SDK)"| RULES
  RULES -->|"허용된 요청만"| DB
```

- 직접 만든 서버 코드는 없습니다. Nginx는 빌드한 정적 파일만 내려 주고, 로그인과 데이터 읽기·쓰기는 브라우저의 React 앱이 Firebase SDK로 Firebase에 직접 요청합니다.
- 그래서 누가 무엇을 읽고 쓸 수 있는지는 Firestore Security Rules가 Firebase 서버에서 검사합니다. 화면에서 버튼을 숨기는 것은 안내일 뿐이고, 허용되지 않은 요청은 화면을 거치지 않고 보내도 Rules가 거절합니다([verification.md](verification.md)의 3, 4).
- Firebase 웹 설정값 4개는 빌드할 때 `.env.local`(PC) 또는 저장소 Secrets(Actions)에서 읽어 JS 파일에 들어갑니다. 이 값은 프로젝트를 가리키는 값이고 데이터 보호는 Rules가 맡습니다([Firebase 문서: API 키](https://firebase.google.com/docs/projects/api-keys)).
- Rules는 Firebase 콘솔의 규칙 탭에 게시합니다. CI의 Rules 테스트는 실제 프로젝트가 아니라 에뮬레이터(`demo-algo-review`)에서 돌립니다.
- Nginx는 `/assets/` 밖의 주소에서 요청한 파일이 없으면 `index.html`을 돌려주도록 설정합니다(`try_files $uri $uri/ /index.html`). 그래서 `/problems/boj-1000` 같은 주소에서 새로고침해도 React Router가 맞는 화면을 그립니다.

## 코드 층 구조

화살표는 "왼쪽이 오른쪽을 import해서 쓴다"는 뜻입니다. 실선은 주된 흐름이고, 점선은 그 밖의 의존입니다.

```mermaid
flowchart TD
  MAIN["main.tsx<br/>BrowserRouter, AuthProvider"]
  ROUTES["app/App.tsx<br/>주소와 로그인 분기"]
  UI["ui/<br/>pages, components, hooks"]
  WIRING["app/studyFacade.ts<br/>app/repositories.ts"]
  SERVICES["services/<br/>StudyFacade, commands, events"]
  DOMAIN["domain/<br/>처리 규칙, ports.ts"]
  DATA["data/<br/>저장소 구현, Firebase 연결"]

  MAIN --> ROUTES
  ROUTES --> UI
  UI -->|"createStudyFacade(uid)"| WIRING
  WIRING --> SERVICES
  WIRING -->|"FirestoreRepositoryFactory"| DATA
  SERVICES --> DOMAIN
  DATA -.->|"ports.ts 구현"| DOMAIN
  SERVICES -.->|"RepositoryFactory 타입"| DATA
  UI -.->|"표시용 규칙, 타입"| DOMAIN
  UI -.->|"로그인, 오류 문장"| DATA
```

| 폴더 | 하는 일 | 주요 파일 |
|---|---|---|
| `src/app/` | 주소별 화면과 로그인 여부에 따른 분기, 로그인 상태 공유, 앱이 쓸 저장소 묶음과 `StudyFacade` 연결 | `App.tsx`, `AuthProvider.tsx`, `authContext.ts`, `repositories.ts`, `studyFacade.ts` |
| `src/ui/` | 화면 컴포넌트. 입력을 받아 `StudyFacade`를 부르고, 결과와 안내 문장을 보여 줌 | `pages/` 13개, `components/` 13개, `hooks/` 2개 |
| `src/services/` | 화면이 부르는 창구, 실행 취소용 명령, 학습 이벤트와 알림 구독자 | `StudyFacade.ts`, `commands/`, `events/` |
| `src/domain/` | 처리 규칙. React와 Firebase를 import하지 않음 | `problem/`(상태, 입력 검사 사슬, 통계), `review/`(복습 방식, 다음 복습일, 연속 학습일), `problemSet/`, `ports.ts`(저장소 인터페이스) |
| `src/data/` | 저장소 구현과 Firebase 연결 | `RepositoryFactory.ts`, `firestore/`, `memory/`(테스트용), `decorators/`(연결 확인), `firebase/`(`FirebaseClient`, 오류 문장) |

- `domain/`은 다른 폴더와 React, Firebase를 import하지 않습니다. 그래서 단위 테스트가 `data/memory/` 저장소를 끼워 Firebase 없이 규칙과 처리 흐름을 검사합니다.
- 화면은 데이터를 읽고 쓸 때 `createStudyFacade(uid)`로 얻은 `StudyFacade`만 부르고, 저장소와 Firestore 함수를 직접 부르지 않습니다.
- 앱이 쓸 저장소 묶음은 `app/repositories.ts` 한 곳에서 고릅니다. 실서비스는 `FirestoreRepositoryFactory`, 테스트는 `MemoryRepositoryFactory`입니다.
- 지금 코드에서 위 방향을 벗어나는 곳은 다음과 같습니다.
  - 로그인, 회원가입, 로그아웃은 `LoginPage`, `SignupPage`, `AppLayout`이 Firebase Authentication 함수를 직접 부릅니다(`FirebaseClient.getInstance().auth`). `StudyFacade`는 문제, 설정, 문제집의 처리를 묶는 창구라 인증은 넣지 않았습니다.
  - Firebase 오류를 한국어 안내 문장으로 바꾸는 `getErrorMessage`가 `data/firebase/`에 있어 화면 파일 18개가 직접 가져다 씁니다.
  - 버튼을 보여 줄지 정하는 규칙 함수(`canEditDetails` 등)와 타입은 화면이 `domain/`에서 직접 읽습니다([patterns.md](patterns.md)의 Facade 한계).
  - `RepositoryFactory` 인터페이스가 `data/`에 있어 `StudyFacade`가 이 타입을 `data/`에서 가져옵니다.

## 폴더 구조

```text
algo-review/
├─ .github/
│  ├─ workflows/ci.yml           main push와 PR마다 타입 검사 → 린트 → 단위 테스트 → Rules 테스트 → 빌드
│  ├─ ISSUE_TEMPLATE/            기능, 오류 Issue 양식
│  └─ pull_request_template.md   변경 이유, 변경 내용, 확인 결과
├─ docs/                         architecture.md, data-and-rules.md, patterns.md, verification.md
├─ scripts/check-env.mjs         빌드 전에 Firebase 설정값 4개 확인
├─ src/
│  ├─ main.tsx
│  ├─ app/
│  ├─ ui/                        pages/, components/, hooks/
│  ├─ services/                  StudyFacade.ts, commands/, events/
│  ├─ domain/                    problem/(states/, validation/), review/(schedule/), problemSet/, ports.ts
│  └─ data/                      RepositoryFactory.ts, firebase/, firestore/, memory/, decorators/
├─ tests/
│  ├─ unit/                      단위 테스트(Vitest, 메모리 저장소)
│  └─ rules/                     Rules 테스트(Firestore 에뮬레이터)
├─ firebase.json, firestore.rules
└─ package.json, vite.config.ts, tsconfig*.json, .env.example, .nvmrc, .oxlintrc.json
```

폴더 이름은 패턴 이름이 아니라 기능 이름으로 지었습니다(예: `review/schedule/`). 패턴과 위치의 대응은 [patterns.md](patterns.md)의 목록에 있습니다.

## 로그인 상태에 따른 구분

- `AuthProvider`가 Firebase Authentication의 `onAuthStateChanged`로 로그인 상태를 받아 Context로 화면에 나눠 줍니다. 상태를 받기 전에는 "로그인 상태를 확인하고 있습니다..."만 보여 줍니다.
- `App.tsx`가 로그인 여부로 주소를 나눕니다.
  - 로그인하지 않았으면 `/login`과 `/signup`만 보이고, 다른 주소는 `/login`으로 보냅니다.
  - 로그인했으면 `/login`과 `/signup`은 `/`로 보내고, 나머지 화면은 `AppLayout` 안에 보입니다.
  - 정해지지 않은 주소는 `/`로 보냅니다. 로그인하지 않았으면 다시 `/login`으로 갑니다.
- `AppLayout`은 로그인한 화면의 공통 부분입니다. 머리말(이메일, 로그아웃 버튼), 메뉴 6개, 연결 끊김 안내 줄, 실행 취소 줄, 알림 줄이 있습니다.
- 로그아웃하면 Authentication의 로그인 상태가 바뀌어 `/login`으로 돌아갑니다. 실행 취소 이력과 알림은 브라우저 메모리에만 있어 새로고침하면 사라집니다.

## 화면 목록

| 주소 | 화면 | 하는 일 | 로그인 |
|---|---|---|---|
| `/login` | 로그인 | 이메일과 비밀번호로 로그인 | 하지 않은 상태 |
| `/signup` | 회원가입 | 이메일, 비밀번호, 비밀번호 확인으로 가입 | 하지 않은 상태 |
| `/` | 오늘의 복습 | 다음 복습일이 오늘이거나 지난 문제를 밀린 것부터 보여 줌. 목록에서 바로 기록 | 필요 |
| `/problems` | 문제 목록 | 등록한 문제 전체(최근 등록순)와 상태, 다음 복습일, 태그 | 필요 |
| `/problems/new` | 문제 등록 | 플랫폼, 번호, 제목, 태그, 메모 입력 | 필요 |
| `/problems/:problemKey` | 문제 상세 | 문제 정보, 풀이·복습 기록 폼과 기록 목록, 숙달 표시, 수정, 삭제 | 필요 |
| `/problems/:problemKey/edit` | 문제 수정 | 제목, 태그, 메모 수정. 숙달된 문제는 메모만 | 필요 |
| `/sets` | 문제집 목록 | 내 문제집과 다른 사용자의 공개 문제집 | 필요 |
| `/sets/new` | 문제집 만들기 | 이름, 공개 여부, 담을 문제 선택 | 필요 |
| `/sets/:setId` | 문제집 상세 | 담은 문제. 만든 사람에게만 수정, 삭제 버튼 | 필요 |
| `/sets/:setId/edit` | 문제집 수정 | 만든 사람만 수정. 다른 사람이면 안내 문장 | 필요 |
| `/stats` | 통계 | 연속 학습일, 전체 문제 수, 상태별, 태그별 | 필요 |
| `/settings` | 설정 | 복습 방식(고정 간격, 풀이 결과 기반) 선택 | 필요 |

## 화면 흐름

```mermaid
flowchart TD
  ENTRY(["접속"])
  CHECK{"로그인 상태"}
  LOGIN["로그인<br/>/login"]
  SIGNUP["회원가입<br/>/signup"]

  subgraph MENU["메뉴 (로그인한 화면 공통)"]
    HOME["오늘의 복습<br/>/"]
    LIST["문제 목록<br/>/problems"]
    NEWPROBLEM["문제 등록<br/>/problems/new"]
    SETS["문제집<br/>/sets"]
    STATS["통계<br/>/stats"]
    SETTINGS["설정<br/>/settings"]
  end

  DETAIL["문제 상세<br/>/problems/:problemKey"]
  EDIT["문제 수정<br/>/problems/:problemKey/edit"]
  SETNEW["문제집 만들기<br/>/sets/new"]
  SETDETAIL["문제집 상세<br/>/sets/:setId"]
  SETEDIT["문제집 수정<br/>/sets/:setId/edit"]

  ENTRY --> CHECK
  CHECK -->|"로그인 안 함"| LOGIN
  CHECK -->|"로그인함"| HOME
  LOGIN -->|"회원가입 링크"| SIGNUP
  SIGNUP -->|"로그인 링크"| LOGIN
  LOGIN -->|"로그인 성공"| HOME
  SIGNUP -->|"가입 성공"| HOME
  HOME -->|"문제 제목"| DETAIL
  LIST -->|"문제 제목"| DETAIL
  NEWPROBLEM -->|"등록 성공"| LIST
  DETAIL -->|"수정"| EDIT
  EDIT -->|"저장 성공, 취소"| DETAIL
  DETAIL -->|"삭제 성공"| LIST
  SETS -->|"새 문제집 만들기"| SETNEW
  SETNEW -->|"저장 성공, 취소"| SETS
  SETS -->|"문제집 이름"| SETDETAIL
  SETDETAIL -->|"수정 (만든 사람)"| SETEDIT
  SETEDIT -->|"저장 성공, 취소"| SETDETAIL
  SETDETAIL -->|"삭제 성공"| SETS
  SETDETAIL -->|"담은 문제 (내 문제집)"| DETAIL
  MENU -->|"로그아웃"| LOGIN
```

- 저장, 삭제가 실패하면 화면을 옮기지 않고 그 자리에서 안내 문장을 보여 줍니다. 성공한 뒤에만 다음 화면으로 갑니다([verification.md](verification.md)의 5).
- 오늘의 복습과 문제 상세에서 기록하면 같은 기록 폼(`ReviewForm`)을 씁니다. 오늘의 복습에서 기록한 문제는 다음 복습일이 내일 이후가 되어 목록에서 빠집니다.

## 대표 처리 흐름: 복습 결과 기록

화면에서 복습 결과를 기록할 때 여러 패턴이 차례로 협력합니다.

```mermaid
sequenceDiagram
  actor U as 사용자
  participant F as ReviewForm
  participant S as StudyFacade
  participant P as 상태 객체, 복습 방식 객체
  participant H as CommandHistory
  participant R as 문제 저장소
  participant E as EventBus
  participant N as 알림 줄

  U->>F: 결과와 걸린 시간을 넣고 기록
  F->>S: recordReview(problem, result, minutesText)
  Note over S: 숙달된 문제인지, 결과를 골랐는지,<br/>걸린 시간이 0~600분인지 검사
  S->>S: 설정의 복습 방식으로 방식 객체 고르기(strategyFor)
  S->>P: applyReview(problem, review, 방식 객체)
  P-->>S: 다음 상태, 간격 단계, 다음 복습일, 기록 목록
  S->>H: run(RecordReviewCommand)
  H->>R: execute → saveReview(problemKey, 바뀐 값)
  Note over R: 연결을 확인한 뒤 Firestore에 저장<br/>서버에서 Rules가 다시 검사
  R-->>H: 저장 완료(이력에 쌓고 실행 취소 줄 갱신)
  S->>R: findAll()
  S->>E: publish(reviewRecorded, 전체 문제 목록)
  E->>N: 구독자 3개가 알림 문장 전달
  S-->>F: 저장 성공과 바뀐 문제
  F-->>U: 저장 안내와 다음 복습일
```

| 단계 | 패턴 | 위치 |
|---|---|---|
| 화면은 `StudyFacade`의 메서드 하나만 부름 | Facade | `src/services/StudyFacade.ts` |
| 설정에 따라 간격 계산 방식 객체를 고름 | Strategy | `src/domain/review/schedule/` |
| 지금 상태 객체가 다음 상태와 간격 단계를 정함 | State | `src/domain/problem/states/` |
| 기록을 명령 객체로 실행하고 이력에 쌓아 실행 취소에 씀 | Command | `src/services/commands/` |
| 저장소는 팩토리가 만든 묶음에서 옴 | Abstract Factory | `src/data/RepositoryFactory.ts`, `src/data/firestore/` |
| 저장 전에 연결을 확인하는 저장소가 Firestore 저장소를 감쌈 | Decorator | `src/data/decorators/` |
| Firestore 연결은 하나만 만들어 씀 | Singleton | `src/data/firebase/FirebaseClient.ts` |
| 기록이 끝났음을 알리면 구독자들이 각자 알림을 만듦 | Observer | `src/services/events/` |

- 문제 등록과 수정의 입력 검사는 Chain of Responsibility(`src/domain/problem/validation/`)로 필수값 → 번호 형식 → 길이 → 중복 순서로 확인합니다.
- 저장에 실패하면 `run`이 오류를 던져 이력에 남지 않고, 화면은 `getErrorMessage`로 바꾼 안내 문장을 보여 줍니다. 알림을 만들다 실패해도 저장 결과는 그대로 둡니다.
