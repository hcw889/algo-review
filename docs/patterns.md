# 디자인 패턴 적용 기록

보고서 3장의 재료입니다. 패턴마다 해결하려던 문제, 선택 이유와 다른 방법과의 차이, 구조, 참여 요소의 역할과 관계, 핵심 코드 위치, 적용 전후, 검증 결과, 장점과 한계를 적습니다.

기능을 먼저 단순하게 만들어 동작시킨 뒤(적용 전), 패턴 하나당 브랜치와 PR 하나로 구조를 바꿨습니다(적용 후). 동작이 바뀌지 않았는지는 `npm test`의 단위 테스트와 화면 확인으로 봅니다.

## 목록

| 패턴 | 위치 | 상태 | PR |
|---|---|---|---|
| Singleton | `src/data/firebase/FirebaseClient.ts` | 적용 | #16 |
| Abstract Factory | `src/data/RepositoryFactory.ts`, `src/data/firestore/`, `src/data/memory/` | 적용 | #18 |
| Facade | `src/services/StudyFacade.ts` | 적용 | #21 |
| Chain of Responsibility | `src/domain/problem/validation/` | 적용 | #23 |
| State | `src/domain/problem/states/` | 적용 | #25 |
| Strategy | `src/domain/review/schedule/` | 적용 | #27 |
| Command | `src/services/commands/` | 적용 | #29 |
| Observer | `src/services/events/` | 적용 | #31 |
| Decorator | `src/data/decorators/` | 적용(계획표의 여유분) | #35 |

## Singleton: Firebase 연결을 하나만 만들기

### 해결하려던 문제

- Firebase 앱은 프로젝트 설정으로 한 번만 초기화해야 합니다. firebase 12.19.0에서 직접 실행해 보니, 같은 설정으로 `initializeApp`을 다시 부르면 기존 앱을 돌려주고, 다른 설정으로 부르면 `app/duplicate-app` 오류가 났습니다.
- 적용 전에는 `src/data/firebase/firebase.ts` 모듈이 import되는 순간 Firebase를 초기화하고 `auth`, `db`를 내보냈습니다. ES 모듈은 한 번만 실행되므로 실제로도 하나뿐이었지만, 다음 두 가지가 문제였습니다.
  - 이 파일을 import하는 모듈(예: 문제 저장 함수)을 불러오기만 해도 초기화가 일어났습니다.
  - "하나만 있어야 한다"는 제약이 코드에 드러나지 않았습니다.

### 선택 이유와 다른 방법과의 차이

- Singleton은 private 생성자로 `new FirebaseClient()`를 막고(TypeScript 컴파일 오류), `getInstance()`가 처음 불릴 때 한 번만 객체를 만듭니다(지연 초기화). 앱, Auth, Firestore 세 객체를 한 클래스에 묶어 "Firebase 연결"이라는 한 가지 역할로 보이게 합니다.
- 적용 전의 모듈 변수 방식은 생성 시점이 import 시점으로 고정되고, 새로 만드는 것을 막는 장치가 없습니다.
- React Context로 넘기는 방법도 있지만, 데이터 함수(`problemStore.ts`, `userSettingsStore.ts`)는 React 밖에 있어 Context를 쓸 수 없습니다.

### 구조

```mermaid
classDiagram
  class FirebaseClient {
    -FirebaseClient instance$
    +FirebaseApp app
    +Auth auth
    +Firestore db
    -FirebaseClient()
    +getInstance()$ FirebaseClient
  }
  AuthProvider ..> FirebaseClient : getInstance().auth
  LoginPage ..> FirebaseClient : getInstance().auth
  problemStore ..> FirebaseClient : getInstance().db
  userSettingsStore ..> FirebaseClient : getInstance().db
```

### 참여 요소와 역할

| 요소 | 역할 |
|---|---|
| `FirebaseClient` | Singleton 클래스. Firebase 앱(`app`), 인증(`auth`), Firestore(`db`)를 가짐 |
| `private static instance` | 만들어진 하나뿐인 객체를 보관. 처음에는 `null` |
| `private constructor()` | 밖에서 `new`로 만들지 못하게 막고, 초기화 코드를 한곳에 모음 |
| `static getInstance()` | 객체가 없으면 만들어 보관하고, 있으면 그 객체를 돌려줌 |
| 사용하는 쪽 | `AuthProvider`, `LoginPage`, `SignupPage`, `AppLayout`(인증), `problemStore`, `userSettingsStore`(Firestore)가 `FirebaseClient.getInstance()`로 얻어 씀 |

Abstract Factory를 적용한 뒤(PR #18)에는 `problemStore`, `userSettingsStore` 대신 `FirestoreProblemRepository`, `FirestoreSettingsRepository`의 생성자가 `FirebaseClient.getInstance().db`를 씁니다.

### 핵심 코드

`src/data/firebase/FirebaseClient.ts`

```ts
class FirebaseClient {
  private static instance: FirebaseClient | null = null

  readonly app: FirebaseApp
  readonly auth: Auth
  readonly db: Firestore

  private constructor() {
    this.app = initializeApp({ /* .env.local의 설정값 4개 */ })
    this.auth = getAuth(this.app)
    this.db = getFirestore(this.app)
  }

  static getInstance(): FirebaseClient {
    if (FirebaseClient.instance === null) {
      FirebaseClient.instance = new FirebaseClient()
    }
    return FirebaseClient.instance
  }
}
```

### 적용 전후

| 항목 | 적용 전 (main `4e5d2c4`) | 적용 후 (PR #16) |
|---|---|---|
| 초기화 위치 | `src/data/firebase/firebase.ts` 모듈 최상단 | `FirebaseClient`의 private 생성자 |
| 초기화 시점 | 모듈을 import할 때 | `getInstance()`를 처음 부를 때 |
| 새로 만들기 | 막는 장치 없음 | private 생성자로 막음 |
| 사용 방법 | `import { auth, db } from '.../firebase.ts'` | `FirebaseClient.getInstance().auth`, `.db` |

### 검증

- `tests/unit/FirebaseClient.test.ts`: Firebase 초기화 함수를 `vi.mock`으로 가짜로 바꾼 뒤 두 가지를 확인합니다.
  - import만으로는 초기화하지 않습니다.
  - `getInstance()`를 두 번 불러도 같은 객체이고, `initializeApp`, `getAuth`, `getFirestore`가 한 번씩만 불립니다.
- 적용 전부터 있던 단위 테스트 31개가 그대로 통과했습니다. 타입 검사, 린트, 빌드도 통과했습니다.
- 화면: 내장 브라우저에서 로그인 상태 유지, 오늘의 복습, 문제 목록, 설정 불러오기가 이전과 같이 동작했습니다(2026-12-10).

### 장점과 한계

- 장점: 초기화가 한곳에서 한 번만 일어난다는 것이 코드로 보장됩니다. import만으로 초기화되지 않아 테스트에서 모듈을 불러오기 쉽습니다.
- 한계: 어디서나 부를 수 있는 전역 객체라 사용하는 쪽이 `FirebaseClient`에 직접 묶입니다. 테스트에서 실제 Firestore 대신 다른 저장소를 쓰려면 이 클래스를 가짜로 바꿔야 합니다. 이 점은 다음 패턴인 Abstract Factory로 저장소 묶음을 바꿔 끼우게 해서 줄입니다.

## Abstract Factory: 저장소 묶음을 한 번에 바꿔 끼우기

### 해결하려던 문제

- 적용 전(main `c5090e2`)에는 화면 9개 파일이 `src/data/firestore/problemStore.ts`, `userSettingsStore.ts`의 함수(`fetchProblems(uid)`, `saveReview(uid, key, changes)` 등)를 바로 불렀고, 이 함수들은 Firestore에 묶여 있었습니다.
- 그래서 Firebase 없이 "등록 → 기록 → 오늘의 복습"처럼 저장이 들어간 흐름을 테스트할 수 없었습니다. 단위 테스트는 저장과 상관없는 계산 함수만 검사했습니다.
- 저장 방식을 바꾸려면 화면과 데이터 함수를 함께 고쳐야 했습니다.

### 선택 이유와 다른 방법과의 차이

- 이 서비스의 저장소는 문제 저장소와 설정 저장소 두 종류이고, 같은 사용자와 같은 저장 방식으로 함께 움직여야 합니다. Abstract Factory는 이 "묶음"을 만드는 팩토리 하나만 바꾸면 두 저장소가 함께 바뀝니다. 그래서 Firestore 문제 저장소와 메모리 설정 저장소가 섞여 쓰이는 일이 생기지 않습니다.
- 저장소 인터페이스만 두고 화면에서 `new FirestoreProblemRepository(uid)`를 직접 만드는 방법은, 구현 클래스 이름이 화면 곳곳에 남아 바꿀 때 모두 고쳐야 합니다.
- Factory Method는 한 종류의 객체를 만드는 메서드를 하위 클래스가 정하는 방식입니다. 여기서는 관련된 두 종류를 함께 만들어야 해서 Abstract Factory를 골랐습니다.

### 구조

```mermaid
classDiagram
  class RepositoryFactory {
    <<interface>>
    +createProblemRepository(uid) ProblemRepository
    +createSettingsRepository(uid) SettingsRepository
  }
  class ProblemRepository {
    <<interface>>
    +create(input)
    +findAll()
    +findDue(before)
    +findByKey(key)
    +update(key, changes)
    +saveReview(key, changes)
    +markMastered(key)
    +remove(key)
  }
  class SettingsRepository {
    <<interface>>
    +getScheduleType()
    +saveScheduleType(scheduleType)
  }
  RepositoryFactory <|.. FirestoreRepositoryFactory
  RepositoryFactory <|.. MemoryRepositoryFactory
  ProblemRepository <|.. FirestoreProblemRepository
  ProblemRepository <|.. MemoryProblemRepository
  SettingsRepository <|.. FirestoreSettingsRepository
  SettingsRepository <|.. MemorySettingsRepository
  FirestoreRepositoryFactory ..> FirestoreProblemRepository : creates
  FirestoreRepositoryFactory ..> FirestoreSettingsRepository : creates
  MemoryRepositoryFactory ..> MemoryProblemRepository : creates
  MemoryRepositoryFactory ..> MemorySettingsRepository : creates
  Pages ..> RepositoryFactory : repositoryFactory
```

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `RepositoryFactory` | 추상 팩토리. 한 사용자의 저장소 묶음을 만드는 메서드 두 개를 정함 | `src/data/RepositoryFactory.ts` |
| `FirestoreRepositoryFactory` | 구체 팩토리. 실제 서비스용 묶음을 만듦 | `src/data/firestore/` |
| `MemoryRepositoryFactory` | 구체 팩토리. 테스트용 묶음을 만들고, 사용자마다 데이터를 따로 둠 | `src/data/memory/` |
| `ProblemRepository`, `SettingsRepository` | 추상 제품. 화면과 도메인이 보는 저장소의 모양 | `src/domain/ports.ts` |
| `FirestoreProblemRepository`, `FirestoreSettingsRepository` | 구체 제품. Firestore의 `users/{uid}` 아래를 읽고 씀 | `src/data/firestore/` |
| `MemoryProblemRepository`, `MemorySettingsRepository` | 구체 제품. `Map`에 저장하고 Firestore 저장소와 같은 순서로 돌려줌 | `src/data/memory/` |
| `repositoryFactory` | 앱이 쓸 구체 팩토리를 한곳에서 고름 | `src/app/repositories.ts` |
| 화면(페이지, 컴포넌트, 훅) | 클라이언트. 인터페이스만 보고 저장소를 얻어 씀 | `src/ui/` |

Facade를 적용한 뒤(PR #21)에는 화면 대신 `StudyFacade`가 팩토리로 저장소 묶음을 얻고, 화면은 `createStudyFacade(uid)`로 얻은 Facade만 부릅니다.

Decorator를 적용한 뒤(PR #35)에는 `FirestoreRepositoryFactory`가 Firestore 저장소를 연결 확인 Decorator로 감싸서 돌려줍니다. 팩토리를 쓰는 쪽은 그대로입니다.

문제집 기능을 더하면서(PR #37) 추상 제품 `ProblemSetRepository`와 팩토리 메서드 `createProblemSetRepository`를 더했습니다. 팩토리 인터페이스에 메서드가 하나 늘어서, 이 인터페이스를 따르는 팩토리 세 곳을 모두 고쳐야 했습니다(Firestore용, 메모리용, Decorator 테스트 안의 팩토리). 팩토리를 쓰는 `StudyFacade`는 생성자에 한 줄을 더했고, 화면과 `createStudyFacade`는 그대로입니다. 메모리용 팩토리는 Firestore의 `problemSets` 컬렉션처럼 모든 사용자가 함께 쓰는 `Map` 하나를 문제집 저장소에 넘깁니다.

### 핵심 코드

`src/data/RepositoryFactory.ts`, `src/app/repositories.ts`

```ts
export interface RepositoryFactory {
  createProblemRepository(uid: string): ProblemRepository
  createSettingsRepository(uid: string): SettingsRepository
}

// 앱이 쓸 저장소 묶음을 이곳 한 군데에서 고릅니다.
export const repositoryFactory: RepositoryFactory = new FirestoreRepositoryFactory()
```

화면에서 쓰는 예(`src/ui/pages/ProblemListPage.tsx`)

```ts
repositoryFactory.createProblemRepository(user.uid).findAll()
```

### 적용 전후

| 항목 | 적용 전 (main `c5090e2`) | 적용 후 (PR #18) |
|---|---|---|
| 화면이 부르는 것 | `fetchProblems(uid)` 같은 Firestore 함수 | `repositoryFactory.createProblemRepository(uid).findAll()` |
| 저장 방식 바꾸기 | 화면과 데이터 함수를 함께 수정 | `src/app/repositories.ts`의 팩토리 한 줄 |
| Firebase 없는 테스트 | 저장과 상관없는 계산 함수만 | 메모리 저장소로 저장·조회가 들어간 흐름까지 |
| 데이터 파일 | `problemStore.ts`, `userSettingsStore.ts`(함수 모음) | `domain/ports.ts`, `data/RepositoryFactory.ts`, Firestore용과 메모리용 저장소·팩토리 각 3개, `app/repositories.ts` |

### 검증

- `tests/unit/repositories.test.ts`(8개): `MemoryRepositoryFactory`로 만든 저장소로 다음을 확인합니다.
  - 등록과 중복 거절, 최근 등록순 목록, 수정과 삭제, 돌려준 객체를 고쳐도 저장된 값이 그대로인지
  - 오늘의 복습 조건과 순서, 설정 기본값과 저장
  - 사용자별로 데이터가 섞이지 않는지
  - Firebase 없이 "등록 → 첫 풀이 기록 → 다음 날 오늘의 복습 → 숙달 표시" 흐름
- 적용 전부터 있던 테스트 32개가 그대로 통과했습니다. 타입 검사, 린트, 빌드도 통과했습니다. 메모리 저장소는 앱에서 쓰지 않아 번들에 들어가지 않습니다.
- 화면(2026-12-10, Firestore 팩토리)
  - 읽기: 오늘의 복습, 문제 목록, 문제 상세, 설정 불러오기
  - 쓰기: 설정 저장, 이미 있는 문제를 등록할 때의 중복 안내
  - 모두 이전과 같이 동작했습니다.

### 장점과 한계

- 장점: 화면은 인터페이스만 알고, 저장 방식은 한곳에서 바꿉니다. 메모리 저장소로 저장이 들어간 흐름도 빠르게 테스트할 수 있습니다.
- 한계: 저장소마다 Firestore와 메모리 두 구현을 같은 동작(정렬 순서, 없는 문제를 고칠 때의 오류 등)으로 맞춰 유지해야 합니다. 새 종류의 저장소를 더하려면 팩토리 인터페이스와 구체 팩토리를 모두 고쳐야 합니다(PR #37에서 문제집 저장소를 더할 때 세 곳). 메모리 저장소는 Security Rules를 흉내 내지 않으므로 권한은 Rules 테스트로 따로 확인해야 합니다. 또 화면이 아직 저장소와 도메인 규칙(`applyReview`)을 직접 조합하고 있어서, 이 부분은 다음 패턴인 Facade로 묶습니다.

## Facade: 화면이 부르는 창구를 하나로 모으기

### 해결하려던 문제

- 적용 전(main `e1ee198`)에는 화면 9개 파일이 `repositoryFactory`로 저장소를 직접 얻고, 저장 앞뒤의 일을 각자 조합했습니다.
  - 복습 기록(`ReviewForm`): 결과와 걸린 시간 검사(`parseMinutes`) → 설정 저장소에서 복습 방식 읽기 → `applyReview`로 상태와 다음 복습일 계산 → 문제 저장소에 저장 → 화면에 보여 줄 문제 합치기를 화면 코드가 차례로 불렀습니다.
  - 등록 화면과 수정 화면은 입력 다듬기(`normalizeNumber`, `parseTags`, 앞뒤 공백 제거)와 검사(`validateProblemInput`)를 각자 했고, 중복 안내 문장도 등록 화면이 만들었습니다.
  - 오늘의 복습 화면은 기준 시각(`startOfTomorrow`)을 직접 계산했습니다.
  - "숙달된 문제는 메모만 고칠 수 있다"는 규칙은 수정 화면이 입력 칸을 막는 것과 Security Rules로만 지켜졌고, 앱의 저장 코드에는 없었습니다.
- 그래서 화면이 하위 기능(검사, 상태 규칙, 날짜 계산, 저장소 두 개)과 그 순서를 모두 알아야 했습니다. 규칙이 바뀌면 여러 화면을 함께 고쳐야 했고, 이 흐름은 React 컴포넌트 안에 있어 단위 테스트로 확인할 수 없었습니다.

### 선택 이유와 다른 방법과의 차이

- Facade는 여러 하위 기능 앞에 단순한 창구 하나를 두는 패턴입니다. `StudyFacade`는 "문제 등록", "복습 기록"처럼 사용자가 하는 일 단위의 메서드를 주고, 그 안에서 검사, 규칙, 계산, 저장소를 정해진 순서로 부릅니다. 화면은 입력값을 넘기고 결과(안내 문장 또는 바뀐 문제)만 받습니다.
- 기능마다 커스텀 훅(예: `useRecordReview`)을 만드는 방법은 React 안에서만 쓸 수 있어 테스트에 화면 환경이 필요하고, 규칙이 훅마다 흩어질 수 있습니다.
- 규칙을 저장소 안에 넣는 방법은 Firestore용과 메모리용 저장소 두 곳에 같은 규칙을 넣어야 하고, 저장과 규칙의 역할이 섞입니다.
- Mediator는 서로 주고받는 여러 객체 사이를 중재하는 패턴입니다. 여기서는 화면이 아래쪽 기능을 한 방향으로 부르기만 하므로, 창구를 하나로 모으는 Facade가 맞습니다.

### 구조

```mermaid
classDiagram
  class StudyFacade {
    -ProblemRepository problems
    -SettingsRepository settings
    +getTodayProblems(now)
    +getProblems()
    +getProblem(key)
    +registerProblem(values) string
    +editProblem(problem, values) string
    +deleteProblem(key)
    +recordReview(problem, result, minutesText) SaveResult
    +markMastered(problem) SaveResult
    +getScheduleType()
    +saveScheduleType(scheduleType)
  }
  class problemInput {
    <<module>>
    +normalizeNumber()
    +parseTags()
    +validateProblemInput()
  }
  class problemRules {
    <<module>>
    +applyReview()
    +canEditDetails()
    +canRecordReview()
    +canMarkMastered()
  }
  class reviewInput {
    <<module>>
    +parseMinutes()
  }
  class schedule {
    <<module>>
    +startOfTomorrow()
  }
  Pages ..> StudyFacade : createStudyFacade(uid)
  StudyFacade ..> RepositoryFactory : 저장소 묶음 만들기
  StudyFacade --> ProblemRepository
  StudyFacade --> SettingsRepository
  StudyFacade ..> problemInput
  StudyFacade ..> problemRules
  StudyFacade ..> reviewInput
  StudyFacade ..> schedule
```

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `StudyFacade` | Facade. 사용자가 하는 일 단위의 메서드를 주고, 하위 기능을 정해진 순서로 부름 | `src/services/StudyFacade.ts` |
| `normalizeNumber`, `parseTags`, `validateProblemInput`, `parseMinutes` | 하위 기능. 입력 다듬기와 검사 | `src/domain/problem/problemInput.ts`, `src/domain/review/reviewInput.ts` |
| `applyReview`, `canEditDetails`, `canRecordReview`, `canMarkMastered` | 하위 기능. 상태 규칙과 다음 복습일 계산 | `src/domain/problem/problemRules.ts` |
| `startOfTomorrow` | 하위 기능. 오늘의 복습 기준 시각 | `src/domain/review/schedule.ts` |
| `ProblemRepository`, `SettingsRepository` | 하위 기능. Abstract Factory로 만든 저장소 묶음 | `src/domain/ports.ts`, `src/data/` |
| `createStudyFacade(uid)` | 앱에서 고른 저장소 팩토리로 Facade를 만들어 화면에 줌 | `src/app/studyFacade.ts` |
| 화면(페이지, 컴포넌트, 훅) | 클라이언트. Facade만 부르고 결과를 보여 줌 | `src/ui/` |

하위 기능은 Facade를 모르고 따로 쓸 수 있습니다. 화면은 버튼과 입력 칸을 보여 줄지 정할 때 `canEditDetails`, `canRecordReview`, `canMarkMastered`를 직접 읽지만, 저장하기 전의 확인은 Facade가 다시 합니다.

Chain of Responsibility를 적용한 뒤(PR #23)에는 Facade가 `validateProblemInput` 대신 검사 사슬을 부릅니다. 생성자에서 등록용과 수정용 사슬을 만들어 첫 단계를 가지고 있습니다.

Command를 적용한 뒤(PR #29)에는 Facade가 기록, 수정, 삭제를 명령 객체로 만들어 작업 이력(`CommandHistory`)에 넘기고, 실행 취소 메서드(`undoLast`, `lastActionLabel`)를 더해 화면에 줍니다.

Observer를 적용한 뒤(PR #31)에는 Facade가 기록과 숙달 뒤에 이벤트를 알리고(`EventBus`), 알림 구독(`watchNotices`)과 통계(`getStats`)를 화면에 줍니다.

문제집 기능을 더하면서(PR #37) 문제집 메서드 다섯 개(`getProblemSets`, `getProblemSet`, `createProblemSet`, `editProblemSet`, `deleteProblemSet`)를 더했습니다. 화면은 이번에도 Facade만 부릅니다. 다른 사용자의 문제집을 고치거나 지우는 요청은 Facade가 안내 문장으로 막고, 서버에서는 Rules가 거절합니다.

### 핵심 코드

`src/services/StudyFacade.ts`의 복습 기록

```ts
async recordReview(problem: Problem, result: ReviewResult | '', minutesText: string): Promise<SaveResult> {
  if (!canRecordReview(problem)) {
    return { saved: false, message: '숙달된 문제는 더 복습하지 않습니다.' }
  }
  if (result === '') {
    return { saved: false, message: '풀이 결과를 골라 주세요.' }
  }
  const minutes = parseMinutes(minutesText)
  if (minutes === null) {
    return { saved: false, message: '걸린 시간은 0부터 600 사이의 정수(분)로 입력해 주세요.' }
  }
  const scheduleType = await this.settings.getScheduleType()
  const changes = applyReview(problem, { result, minutes, reviewedAt: new Date() }, scheduleType)
  await this.problems.saveReview(problem.key, changes)
  return { saved: true, problem: { ...problem, ...changes } }
}
```

화면에서 쓰는 예(`src/ui/components/ReviewForm.tsx`)

```ts
const outcome = await createStudyFacade(user.uid).recordReview(problem, result, minutesText)
if (outcome.saved) {
  onSaved(outcome.problem)
} else {
  setErrorMessage(outcome.message)
}
```

### 적용 전후

적용 전 `ReviewForm`의 저장 부분(검사 부분은 생략)

```ts
const scheduleType = await repositoryFactory.createSettingsRepository(user.uid).getScheduleType()
const changes = applyReview(problem, { result, minutes, reviewedAt: new Date() }, scheduleType)
await repositoryFactory.createProblemRepository(user.uid).saveReview(problem.key, changes)
onSaved({ ...problem, ...changes })
```

| 항목 | 적용 전 (main `e1ee198`) | 적용 후 (PR #21) |
|---|---|---|
| 화면이 아는 것 | 저장소 두 개, 입력 다듬기와 검사 함수, `applyReview`, `startOfTomorrow` | `createStudyFacade(uid)`와 메서드, 결과 모양(안내 문장 또는 바뀐 문제) |
| 복습 기록 | `ReviewForm`이 검사 → 설정 읽기 → 계산 → 저장 → 합치기를 직접 부름 | `recordReview(problem, result, minutesText)` 한 번 |
| 등록과 수정의 입력 처리 | 등록 화면과 수정 화면에 따로 | `registerProblem`, `editProblem` 안 |
| 숙달된 문제의 메모만 수정 | 수정 화면의 입력 칸 막기와 Rules | 여기에 더해 Facade가 제목과 태그를 원래 값으로 저장 |
| 흐름 테스트 | 테스트가 화면과 같은 순서를 따로 조합(`repositories.test.ts`) | Facade 메서드를 그대로 부름(`StudyFacade.test.ts`) |

### 검증

- `tests/unit/StudyFacade.test.ts`(10개): `MemoryRepositoryFactory`로 만든 Facade로 다음을 확인합니다.
  - 등록: 입력 다듬기(Codeforces 번호 대문자, 제목 앞뒤 공백, 중복 태그), 잘못된 입력과 중복 안내
  - 수정: 잘못된 입력 안내, 숙달되지 않은 문제의 수정, 숙달된 문제는 메모만 바뀜
  - 복습 기록: 결과와 걸린 시간 검사, 첫 풀이 저장, 화면에 돌려준 문제와 저장된 문제가 같음, 기록할 때마다 저장된 복습 방식을 읽음
  - 숙달: 조건을 채운 문제만 바뀜, 숙달된 문제는 더 기록하지 않음
  - 오늘의 복습 기준(기록한 다음 날), 삭제, 설정 기본값과 저장, 사용자별 분리
- 적용 전부터 있던 테스트 40개가 그대로 통과했습니다(모두 50개). 타입 검사, 린트, 빌드도 통과했습니다.
- 화면 코드(`src/ui/`)에서 `repositoryFactory`, `applyReview`, 입력 다듬기와 검사 함수, `startOfTomorrow`를 부르는 곳이 없는 것을 검색으로 확인했습니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 팩토리)
  - 읽기: 오늘의 복습, 문제 목록, 문제 상세, 설정
  - 안내: 빈 입력, 중복 등록, 결과 미선택, 잘못된 걸린 시간, 빈 제목
  - 쓰기: 설정 저장, 등록, 기록 두 번(해결 → 복습 중), 수정, 숙달 표시, 숙달 후 메모만 수정(제목과 태그 칸은 막힘), 삭제
  - 모두 이전과 같이 동작했고 콘솔 오류는 없었습니다.

### 장점과 한계

- 장점: 화면 코드에는 "무엇을 할지"만 남고, 규칙과 순서는 Facade 한곳에 있습니다. 메모리 저장소로 화면이 하던 흐름을 그대로 테스트할 수 있고, 화면에만 있던 숙달 잠금을 저장 코드에서도 지킵니다.
- 한계: 기능이 늘수록 Facade의 메서드가 많아져 클래스가 커질 수 있습니다(문제집 메서드를 더한 PR #37 뒤 공개 메서드 20개). 화면은 버튼을 보여 줄지 정하려고 규칙 함수를 여전히 직접 읽습니다. Facade 안의 입력 검사는 아직 if문을 나열한 것이라 다음 패턴인 Chain of Responsibility로 단계를 나누고, 상태 규칙은 State 패턴으로 옮깁니다.

## Chain of Responsibility: 입력 검사를 단계로 나눠 잇기

### 해결하려던 문제

- 적용 전(main `70d4cef`)에는 문제 등록과 수정의 입력 검사가 `validateProblemInput` 한 함수에 if문 7개로 나열되어 있었습니다. 중복 확인은 저장소의 `create` 안에 있었습니다.
- 검사 순서는 if문의 위치로만 정해졌습니다. 검사를 더하거나 빼려면 이 함수를 고쳐야 했습니다.
- 등록과 수정이 같은 함수를 불러서, 플랫폼과 번호를 바꿀 수 없는 수정에서도 번호 형식을 다시 검사했습니다.
- 입력만 보는 검사(도메인 함수)와 저장소를 읽는 중복 확인(저장소의 `create`)이 다른 층에 있었습니다. 그래서 등록 전에 무엇을 어떤 순서로 검사하는지 한곳에서 볼 수 없었습니다.

### 선택 이유와 다른 방법과의 차이

- Chain of Responsibility는 요청을 처리할 수 있는 객체들을 사슬로 잇고, 요청을 사슬을 따라 넘기는 패턴입니다.
  - 여기서는 검사 단계 하나가 객체 하나입니다.
  - 각 단계는 입력을 보고 걸리면 안내 문장을 돌려주며 사슬을 멈추고, 통과하면 다음 단계에 넘깁니다.
- 단계가 객체라서 각자 필요한 것만 가집니다.
  - 중복 단계만 저장소를 가지고, 나머지 단계는 입력만 봅니다.
  - 검사 순서는 `setNext`로 잇는 순서입니다. 등록과 수정처럼 상황마다 다른 사슬을 만들 수 있습니다.
  - 사용하는 쪽(`StudyFacade`)은 사슬의 첫 단계만 압니다.
- 다른 방법과의 차이
  - if문 나열(적용 전): 짧지만 단계를 따로 테스트하거나 상황마다 다르게 조합할 수 없습니다.
  - 검사 함수를 배열에 넣고 반복문으로 부르기: 이 정도 크기에서는 이 방법도 충분히 단순합니다. 다만 저장소처럼 단계에 필요한 것을 함수 밖에서 넘겨야 하고, 멈출지 넘길지 정하는 반복문이 단계 밖에 있습니다. 사슬에서는 이 규칙이 `ValidationHandler`의 `handle` 한곳에 있고, 각 단계가 자기 다음 단계를 압니다. 단계마다 다른 협력 객체(저장소)를 가질 수 있고 사슬 전체를 객체 하나로 넘길 수 있어 사슬을 골랐습니다.
  - Decorator: 같은 모양의 객체를 잇는 점은 같습니다. 하지만 Decorator는 감싼 객체에 기능을 덧붙여 요청이 항상 끝까지 가고, 이 사슬은 중간 단계에서 요청을 끝냅니다.

### 구조

```mermaid
classDiagram
  class ValidationHandler {
    <<abstract>>
    -ValidationHandler next
    +setNext(handler) ValidationHandler
    +handle(input) string
    #check(input) string
  }
  class RequiredFieldHandler {
    #check(input) string
  }
  class NumberFormatHandler {
    #check(input) string
  }
  class LengthHandler {
    #check(input) string
  }
  class DuplicateHandler {
    -ProblemRepository problems
    #check(input) string
  }
  class validationChains {
    <<module>>
    +createRegisterChain(problems) ValidationHandler
    +createEditChain() ValidationHandler
  }
  ValidationHandler <|-- RequiredFieldHandler
  ValidationHandler <|-- NumberFormatHandler
  ValidationHandler <|-- LengthHandler
  ValidationHandler <|-- DuplicateHandler
  DuplicateHandler --> ProblemRepository
  validationChains ..> ValidationHandler : 단계를 만들고 이음
  StudyFacade --> ValidationHandler : registerChecks, editChecks
```

등록 사슬: `RequiredFieldHandler` → `NumberFormatHandler` → `LengthHandler` → `DuplicateHandler`
수정 사슬: `RequiredFieldHandler` → `LengthHandler`

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `ValidationHandler` | Handler. 다음 단계(`next`)를 가리키고, `handle`에서 자기 검사(`check`)를 한 뒤 통과하면 다음 단계에 넘김 | `src/domain/problem/validation/ValidationHandler.ts` |
| `RequiredFieldHandler` | ConcreteHandler. 번호와 제목이 비었는지 | `src/domain/problem/validation/` |
| `NumberFormatHandler` | ConcreteHandler. 플랫폼별 번호 형식(`firestore.rules`의 `isValidNumber`와 같은 형식) | `src/domain/problem/validation/` |
| `LengthHandler` | ConcreteHandler. 제목 길이, 태그 개수, 태그 길이, 메모 길이 | `src/domain/problem/validation/` |
| `DuplicateHandler` | ConcreteHandler. 저장소에서 같은 문제를 찾음. 저장소를 가진 유일한 단계 | `src/domain/problem/validation/` |
| `createRegisterChain`, `createEditChain` | 단계를 만들어 순서대로 잇고 첫 단계를 돌려줌 | `src/domain/problem/validation/validationChains.ts` |
| `StudyFacade` | Client. 생성자에서 두 사슬을 만들고, 등록과 수정에서 첫 단계의 `handle`만 부름 | `src/services/StudyFacade.ts` |

단계 사이에는 순서 조건이 하나 있습니다. 중복 단계는 번호로 문서 ID를 만들기 때문에 번호 형식 단계 뒤에 있어야 합니다. Firestore에서 형식이 틀린 번호로 문서 ID를 만들면(예: `boj-a/b`) 안내 문장 대신 오류가 납니다.

### 핵심 코드

`src/domain/problem/validation/ValidationHandler.ts`

```ts
abstract class ValidationHandler {
  private next: ValidationHandler | null = null

  setNext(handler: ValidationHandler): ValidationHandler {
    this.next = handler
    return handler
  }

  async handle(input: ProblemInput): Promise<string> {
    const message = await this.check(input)
    if (message !== '') {
      return message
    }
    if (this.next === null) {
      return ''
    }
    return this.next.handle(input)
  }

  protected abstract check(input: ProblemInput): Promise<string>
}
```

`src/domain/problem/validation/validationChains.ts`

```ts
export function createRegisterChain(problems: ProblemRepository): ValidationHandler {
  const first = new RequiredFieldHandler()
  first.setNext(new NumberFormatHandler()).setNext(new LengthHandler()).setNext(new DuplicateHandler(problems))
  return first
}

export function createEditChain(): ValidationHandler {
  const first = new RequiredFieldHandler()
  first.setNext(new LengthHandler())
  return first
}
```

`src/services/StudyFacade.ts`의 등록 부분

```ts
const message = await this.registerChecks.handle(input)
if (message !== '') {
  return message
}
const result = await this.problems.create(input)
```

### 적용 전후

적용 전 `src/domain/problem/problemInput.ts`의 `validateProblemInput`(뒷부분 생략)

```ts
export function validateProblemInput(input: ProblemInput): string {
  if (input.number === '') {
    return '문제 번호를 입력해 주세요.'
  }
  if (input.title === '') {
    return '제목을 입력해 주세요.'
  }
  if (!NUMBER_PATTERNS[input.platform].test(input.number)) {
    return `${PLATFORM_LABELS[input.platform]} 문제 번호 형식이 아닙니다. (예: ${NUMBER_EXAMPLES[input.platform]})`
  }
  if (input.title.length > MAX_TITLE_LENGTH) {
    return `제목은 ${MAX_TITLE_LENGTH}자 이하로 입력해 주세요.`
  }
  // 태그 개수, 태그 길이, 메모 길이 검사가 같은 모양으로 이어집니다.
  return ''
}
```

| 항목 | 적용 전 (main `70d4cef`) | 적용 후 (PR #23) |
|---|---|---|
| 검사가 있는 곳 | `validateProblemInput`의 if문 7개, 저장소 `create` 안의 중복 확인 | 검사 단계 클래스 4개(`src/domain/problem/validation/`) |
| 검사 순서 | if문의 위치 | `setNext`로 이은 순서 |
| 등록과 수정 | 같은 함수(수정에서도 번호 형식을 검사) | 등록은 네 단계, 수정은 필수값과 길이 두 단계 |
| 중복 안내 | 저장할 때 `create`가 `'duplicate'`를 돌려주면 Facade가 문장을 만듦 | 저장하기 전에 중복 단계가 안내함. `create`의 확인은 검사와 저장 사이에 다른 창에서 같은 문제를 등록한 경우를 위해 남김 |
| 검사 하나 더하기 | 함수 안에 if문 추가 | 단계 클래스를 만들고 사슬에 이음 |

### 검증

- `tests/unit/validation.test.ts`(9개)
  - 적용 전 `validateProblemInput` 테스트 5개를 같은 입력, 같은 안내 문장 그대로 등록 사슬로 옮겼고 모두 통과했습니다. 적용 전후의 검사 결과가 같다는 근거입니다.
  - 중복 단계는 이미 있는 문제만 안내합니다.
  - 앞 단계에서 걸리면 뒤 단계로 넘기지 않습니다. 저장소의 `findByKey`가 불리지 않는 것으로 확인했습니다.
  - 수정 사슬에는 중복 단계가 없어 이미 등록된 문제를 통과시키고, 필수값과 길이는 검사합니다.
  - 단계를 하나만 쓸 수 있고, 다른 순서로 이으면 먼저 이은 단계의 안내가 나옵니다.
- `tests/unit/StudyFacade.test.ts`에 검사를 통과한 뒤 저장하기 전에 같은 문제가 생긴 경우를 더했습니다(11개).
- 모두 55개가 통과했습니다. 옮긴 5개를 빼면 적용 전부터 있던 45개는 바꾸지 않았습니다. 타입 검사, 린트, 빌드도 통과했습니다.
- firebase 12.19.0에서 `doc()`에 `boj-a/b`를 넘기면 `invalid-argument` 오류가 나는 것을 Node로 확인했습니다. 중복 단계를 번호 형식 단계 뒤에 두는 근거입니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 팩토리)
  - 등록 안내: 빈 번호("문제 번호를 입력해 주세요."), `a/b`(번호 형식 안내, 오류 없음), 이미 있는 1000(중복 안내), 101자 제목(길이 안내)
  - 수정 안내: 빈 제목, 21자 태그
  - 정상 흐름: 테스트 문제 백준 1001 등록 → 수정 저장(중복 안내 없이 저장됨) → 삭제
  - 확인하는 동안 새 콘솔 오류는 없었습니다.

### 장점과 한계

- 장점
  - 단계마다 클래스가 하나라 따로 테스트할 수 있고 순서를 바꾸기 쉽습니다.
  - 등록과 수정에 맞는 사슬을 따로 만들어, 수정에서는 필요 없는 검사를 하지 않습니다.
  - 저장소가 필요한 중복 검사도 다른 단계와 같은 모양으로 이을 수 있습니다. 등록 전에 하는 검사는 `createRegisterChain` 한곳에서 볼 수 있습니다.
- 한계
  - if문 나열보다 파일과 클래스가 많습니다.
  - 저장소를 읽는 단계 때문에 모든 단계가 `async`입니다.
  - 등록할 때 같은 문서를 두 번 읽습니다(중복 단계와 `create`).
  - 단계 사이의 순서 조건(중복 단계는 번호 형식 뒤)은 코드가 막아 주지 않습니다. `validationChains.ts`의 주석으로만 남겼습니다.

## State: 문제 상태마다 다른 규칙을 상태 객체에 맡기기

### 해결하려던 문제

- 적용 전(main `d11319c`)에는 `src/domain/problem/problemRules.ts`의 함수 4개가 상태 이름을 직접 비교했습니다.
  - `canRecordReview`, `canEditDetails`: `problem.state !== 'mastered'`
  - `canMarkMastered`: `problem.state === 'reviewing'`과 최근 두 기록 조건
  - `applyReview`: 미해결인지, 해결인지에 따라 if/else로 다음 상태와 간격 단계를 정함
- 한 상태의 규칙이 여러 함수에 흩어져 있었습니다. 예를 들어 "숙달은 기록과 수정을 막는다"는 두 함수에 따로 있었습니다. 한 상태의 규칙을 바꾸려면 네 함수에서 그 상태를 비교하는 곳을 모두 찾아야 했습니다.
- `applyReview`에는 숙달 상태를 다루는 코드가 없었습니다. 숙달된 문제를 넘기면 상태는 숙달로 두고 간격만 계산했고, 이를 막는 것은 부르는 쪽(Facade)의 `canRecordReview` 확인뿐이었습니다.

### 선택 이유와 다른 방법과의 차이

- State는 객체의 상태에 따라 달라지는 행동을 상태별 클래스로 나누고, 객체는 지금 상태 객체에 일을 맡기는 패턴입니다.
  - 상태 4개마다 클래스를 하나 두었습니다. 기록 가능 여부, 수정 가능 여부, 숙달 가능 여부, 기록한 뒤의 다음 상태를 그 클래스가 정합니다.
  - 다음 상태는 지금 상태 클래스가 정합니다. 예를 들어 `SolvedState`는 기록하면 복습 중으로 갑니다. 그래서 "미해결 → 해결 → 복습 중" 순서가 상태 클래스에 나뉘어 들어 있습니다.
- 다른 방법과의 차이
  - if문(적용 전): 상태가 4개이고 규칙이 짧아 읽기는 쉽지만, 같은 상태의 규칙이 함수마다 흩어집니다.
  - 상태별 값 표(예: `{ mastered: { canEdit: false } }`): 허용 여부는 표로 충분하지만, "실패하면 그대로, 아니면 해결"처럼 상태마다 계산이 다른 전이는 표로 나타내기 어렵습니다.
  - Strategy: 클래스 구조는 비슷합니다. 하지만 Strategy는 바깥(설정)에서 고른 알고리즘을 바꿔 끼우는 것이고, State는 기록할 때마다 객체 자신의 상태가 바뀌면서 행동이 바뀌는 것입니다. 이 프로젝트에서는 복습 방식 선택이 Strategy(다음 섹션), 문제 상태가 State입니다.
- 문제는 Firestore 문서라서 상태를 문자열(`state: 'reviewing'`)로 저장합니다. 문서에 객체를 넣을 수 없으므로, 규칙 함수가 `stateOf(problem)`으로 저장된 이름에 맞는 상태 객체를 찾습니다. 상태 객체는 문제마다 다른 값을 갖지 않아 상태마다 하나만 만들어 모든 문제가 함께 씁니다.

### 구조

상태 전이(`docs/data-and-rules.md`의 문제 상태 표와 같습니다)

```mermaid
stateDiagram-v2
  state "미해결" as unsolved
  state "해결" as solved
  state "복습 중" as reviewing
  state "숙달" as mastered
  [*] --> unsolved : 등록
  unsolved --> unsolved : 실패
  unsolved --> solved : 혼자 해결, 힌트, 해설
  solved --> reviewing : 복습 기록
  reviewing --> reviewing : 복습 기록
  reviewing --> mastered : 숙달로 표시(최근 두 기록이 혼자 해결)
```

클래스

```mermaid
classDiagram
  class ProblemState {
    <<interface>>
    +canRecordReview() boolean
    +canEditDetails() boolean
    +canMarkMastered(reviews) boolean
    +afterReview(result, step, scheduleType) ReviewTransition
  }
  class problemStates {
    <<module>>
    -STATES
    +stateOf(problem) ProblemState
  }
  class problemRules {
    <<module>>
    +canRecordReview(problem)
    +canEditDetails(problem)
    +canMarkMastered(problem)
    +applyReview(problem, review, scheduleType)
  }
  class Problem {
    +state
    +step
    +reviews
  }
  ProblemState <|.. UnsolvedState
  ProblemState <|.. SolvedState
  ProblemState <|.. ReviewingState
  ProblemState <|.. MasteredState
  problemStates --> ProblemState : 상태마다 하나
  problemRules ..> problemStates : stateOf(problem)
  problemRules ..> Problem
  StudyFacade ..> problemRules
  Pages ..> problemRules : 버튼 표시
```

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `ProblemState` | State. 상태 하나가 정하는 일(기록, 수정, 숙달 가능 여부와 기록 뒤의 다음 상태)의 모양 | `src/domain/problem/states/ProblemState.ts` |
| `UnsolvedState` | ConcreteState. 실패하면 그대로, 아니면 해결. 간격은 첫 단계 | `src/domain/problem/states/` |
| `SolvedState` | ConcreteState. 기록하면 결과와 상관없이 복습 중 | `src/domain/problem/states/` |
| `ReviewingState` | ConcreteState. 기록해도 복습 중이고, 숙달로 바꿀 수 있는 유일한 상태 | `src/domain/problem/states/` |
| `MasteredState` | ConcreteState. 기록과 메모 외 수정을 막고, 기록을 넘기면 오류를 냄 | `src/domain/problem/states/` |
| `Problem`, `problemRules.ts` | Context. `Problem`은 지금 상태의 이름을 저장하고, `problemRules.ts`의 함수가 상태 객체를 찾아 일을 맡김. 화면과 Facade는 이 함수만 부름 | `src/domain/problem/problem.ts`, `src/domain/problem/problemRules.ts` |
| `stateOf` | 저장된 상태 이름으로 상태 객체를 찾음 | `src/domain/problem/states/problemStates.ts` |

Strategy를 적용한 뒤(PR #27)에는 `afterReview`와 `applyReview`가 방식 이름(`scheduleType`) 대신 방식 객체(`ReviewScheduleStrategy`)를 받고, `nextStep(scheduleType, ...)` 대신 그 객체의 `nextStep`을 부릅니다.

Command를 적용하면서(PR #29) 상태 인터페이스에 `canUndoDelete()`(지운 뒤 실행 취소로 다시 만들 수 있는지)를 더했습니다. 숙달 상태만 `false`이고, 상태 클래스 네 개에 메서드 하나씩만 더하면 됐습니다.

### 핵심 코드

`src/domain/problem/states/ReviewingState.ts`

```ts
class ReviewingState implements ProblemState {
  canRecordReview(): boolean {
    return true
  }

  canEditDetails(): boolean {
    return true
  }

  canMarkMastered(reviews: Review[]): boolean {
    return (
      reviews.length >= 2 &&
      reviews[reviews.length - 1].result === 'self' &&
      reviews[reviews.length - 2].result === 'self'
    )
  }

  afterReview(result: ReviewResult, step: number, scheduleType: ScheduleType): ReviewTransition {
    return { state: 'reviewing', step: nextStep(scheduleType, step, result) }
  }
}
```

`src/domain/problem/states/UnsolvedState.ts`의 전이

```ts
afterReview(result: ReviewResult): ReviewTransition {
  if (result === 'fail') {
    return { state: 'unsolved', step: 0 }
  }
  return { state: 'solved', step: 0 }
}
```

`src/domain/problem/problemRules.ts`(Context)

```ts
export function canMarkMastered(problem: Problem): boolean {
  return stateOf(problem).canMarkMastered(problem.reviews)
}

export function applyReview(problem: Problem, review: Review, scheduleType: ScheduleType): ReviewChanges {
  const next = stateOf(problem).afterReview(review.result, problem.step, scheduleType)
  return {
    state: next.state,
    step: next.step,
    nextReviewAt: nextReviewDate(review.reviewedAt, next.step),
    reviews: [...problem.reviews, review],
  }
}
```

### 적용 전후

적용 전 `applyReview`

```ts
export function applyReview(problem: Problem, review: Review, scheduleType: ScheduleType): ReviewChanges {
  let state = problem.state
  let step = 0
  if (problem.state === 'unsolved') {
    if (review.result !== 'fail') {
      state = 'solved'
    }
  } else {
    if (problem.state === 'solved') {
      state = 'reviewing'
    }
    step = nextStep(scheduleType, problem.step, review.result)
  }

  return {
    state,
    step,
    nextReviewAt: nextReviewDate(review.reviewedAt, step),
    reviews: [...problem.reviews, review],
  }
}
```

| 항목 | 적용 전 (main `d11319c`) | 적용 후 (PR #25) |
|---|---|---|
| 상태별 규칙의 위치 | `problemRules.ts`의 함수 4개에 if문으로 나뉨 | 상태 클래스 4개에 상태별로 모임 |
| 다음 상태를 정하는 곳 | `applyReview`의 if/else | 지금 상태 클래스의 `afterReview` |
| 한 상태의 규칙을 바꿀 때 | 네 함수에서 그 상태를 비교하는 곳을 모두 찾아 고침 | 그 상태의 클래스 하나를 고침 |
| 숙달된 문제에 기록 | `applyReview`는 막지 않음(Facade의 확인만) | `MasteredState`가 오류를 냄 |
| 화면과 Facade가 부르는 함수 | `canRecordReview`, `canEditDetails`, `canMarkMastered`, `applyReview` | 그대로(이름과 인자가 같음) |
| 상태 이름 타입 | `ProblemState` | `ProblemStateName`(`ProblemState`는 상태 객체의 인터페이스 이름으로 씀) |

### 검증

- `tests/unit/problemRules.test.ts`(적용 전부터 있던 10개): 상태 이름 타입만 `ProblemStateName`으로 바꾸고 검사 내용은 그대로 두었으며, 모두 통과했습니다. 적용 전후의 규칙이 같다는 근거입니다.
- `tests/unit/problemStates.test.ts`(6개)
  - `stateOf`가 저장된 이름에 맞는 상태 객체를 주고, 같은 상태는 같은 객체를 함께 씀
  - 숙달 상태만 기록과 메모 외 수정을 막음
  - 숙달로 바꿀 수 있는 상태는 복습 중뿐이고, 최근 두 기록이 혼자 해결이어야 함
  - 미해결은 실패하면 그대로, 아니면 해결(첫 단계)
  - 해결과 복습 중은 복습 중이 되고, 간격 단계는 복습 방식으로 정함
  - 숙달된 문제를 `applyReview`에 넘기면 오류
- 모두 61개가 통과했습니다. 기존 55개는 `problemRules.test.ts`의 타입 이름 3줄 말고는 바꾸지 않았습니다. 타입 검사, 린트, 빌드도 통과했습니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 저장소, 테스트 문제 백준 1001)
  - 등록하면 미해결이고, 실패를 기록해도 미해결로 남으며 다음 복습은 1일 뒤입니다.
  - 혼자 해결을 기록하면 해결이 되고, 기록 폼 제목이 "복습 결과 기록"으로 바뀝니다.
  - 혼자 해결을 한 번 더 기록하면 복습 중(다음 복습 12/13, 풀이 결과 기반)이 되고 "숙달로 표시" 버튼이 나옵니다.
  - 숙달로 표시하면 다음 복습이 없어지고 기록 폼 대신 안내가 나옵니다. 새로고침한 뒤에도 같습니다.
  - 수정 화면에서 제목과 태그 칸은 막히고 메모 칸만 쓸 수 있습니다.
  - 확인한 뒤 문제를 지웠고, 콘솔 오류는 없었습니다.

### 장점과 한계

- 장점
  - 한 상태의 규칙이 클래스 하나에 모였습니다. 숙달 상태가 무엇을 막는지는 `MasteredState`만 보면 됩니다.
  - 다음 상태를 지금 상태가 정하므로 전이 순서가 상태 클래스에 드러납니다.
  - 화면과 Facade는 바꾸지 않았고, 적용 전 테스트가 그대로 통과합니다.
  - 숙달된 문제에 기록하는 잘못을 부르는 쪽의 확인 없이도 도메인 코드가 막습니다.
- 한계
  - 상태가 문서에 문자열로 저장되어, Context가 상태 객체를 직접 들고 있는 교과서 구조와 다릅니다. 규칙 함수가 부를 때마다 `stateOf`로 상태 객체를 찾습니다.
  - 상태 클래스 사이에 같은 코드가 있습니다. `SolvedState`와 `ReviewingState`의 `afterReview`는 내용이 같고(둘 다 복습 중으로 가고 간격을 같은 방식으로 계산), 세 상태의 `canRecordReview`는 모두 `true`입니다.
  - 복습 중 → 숙달 전이는 상태 객체가 허용 여부만 정하고, 실제로 바꾸는 일은 Facade와 저장소의 `markMastered`가 합니다.
  - 화면의 표시 두 곳(상세 화면의 "풀이/복습 결과 기록" 제목, 숙달 안내를 복습 중에만 보여 주기)은 아직 상태 이름을 직접 비교합니다.
  - 간격 단계 계산은 아직 `nextStep`의 if문입니다. 다음 패턴인 Strategy로 옮깁니다.

## Strategy: 복습 간격 계산 방식을 바꿔 끼우기

### 해결하려던 문제

- 적용 전(main `c42fe2f`)에는 `src/domain/review/schedule.ts`의 `nextStep(scheduleType, step, result)` 한 함수가 두 방식을 모두 계산했습니다. 첫 if문에서 방식 이름이 `'fixed'`인지 보고, 아니면 결과(`self`, `hint`, 그 밖)에 따라 다시 나눴습니다.
- 방식 이름(문자열)이 `StudyFacade` → `applyReview` → 상태 클래스 → `nextStep`까지 그대로 전달되었습니다. 실제로 방식을 구분하는 곳은 `nextStep` 안의 if문이었습니다.
- 두 방식의 규칙이 한 함수에 섞여 있어 한 방식만 따로 읽거나 테스트하기 어려웠습니다. 방식을 하나 더하려면 이 if문을 고쳐야 했습니다.

### 선택 이유와 다른 방법과의 차이

- Strategy는 같은 일을 하는 여러 알고리즘을 같은 인터페이스의 클래스로 나누고, 사용하는 쪽은 인터페이스만 보고 부르게 하는 패턴입니다. 어떤 알고리즘을 쓸지는 바깥에서 골라 넘깁니다.
  - 여기서 알고리즘은 "다음 간격 단계 정하기"이고, 고정 간격과 풀이 결과 기반이 클래스 하나씩입니다.
  - `StudyFacade`가 설정에 저장된 방식 이름으로 객체를 고르고(`strategyFor`), 상태 클래스는 받은 객체의 `nextStep`만 부릅니다. 상태 클래스는 지금 어떤 방식인지 모릅니다.
- 다른 방법과의 차이
  - if문(적용 전): 방식이 두 개라 짧지만, 방식 이름을 비교하는 코드가 계산 안에 있어 방식을 더하면 계산 함수를 고쳐야 합니다.
  - 함수 두 개를 표에 넣고 이름으로 고르기(`{ fixed: fn, result: fn }`): 지금 크기에서는 이 방법도 같은 효과를 냅니다. 클래스와 인터페이스로 만들면 두 방식이 같은 모양을 따르는지 `implements`로 컴파일할 때 확인되고, 다른 패턴들과 같은 구조로 역할을 설명할 수 있어 클래스를 골랐습니다.
  - State: State 기록에 적은 대로, 복습 방식은 사용자가 설정에서 고르고 기록해도 바뀌지 않습니다. 문제 상태는 기록할 때마다 상태 객체가 스스로 다음 상태를 정합니다. 두 패턴은 함께 쓰입니다. 상태 객체(`SolvedState`, `ReviewingState`)가 다음 간격을 정할 때 방식 객체에 묻습니다.

### 구조

```mermaid
classDiagram
  class ReviewScheduleStrategy {
    <<interface>>
    +nextStep(step, result) number
  }
  class FixedIntervalStrategy {
    +nextStep(step) number
  }
  class ResultBasedStrategy {
    +nextStep(step, result) number
  }
  class scheduleStrategies {
    <<module>>
    -STRATEGIES
    +strategyFor(scheduleType) ReviewScheduleStrategy
  }
  class problemRules {
    <<module>>
    +applyReview(problem, review, schedule)
  }
  ReviewScheduleStrategy <|.. FixedIntervalStrategy
  ReviewScheduleStrategy <|.. ResultBasedStrategy
  scheduleStrategies --> ReviewScheduleStrategy : 방식마다 하나
  StudyFacade ..> scheduleStrategies : 설정값으로 고름
  StudyFacade ..> problemRules : 방식 객체를 넘김
  problemRules ..> SolvedState : afterReview
  problemRules ..> ReviewingState : afterReview
  SolvedState ..> ReviewScheduleStrategy : nextStep
  ReviewingState ..> ReviewScheduleStrategy : nextStep
```

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `ReviewScheduleStrategy` | Strategy. 다음 간격 단계를 정하는 `nextStep(step, result)`의 모양 | `src/domain/review/schedule/ReviewScheduleStrategy.ts` |
| `FixedIntervalStrategy` | ConcreteStrategy. 결과와 상관없이 다음 단계(마지막 단계에서 멈춤) | `src/domain/review/schedule/` |
| `ResultBasedStrategy` | ConcreteStrategy. 혼자 해결이면 다음 단계, 힌트면 그대로, 해설이나 실패면 첫 단계 | `src/domain/review/schedule/` |
| `SolvedState`, `ReviewingState`(`applyReview`가 방식 객체를 전달) | Context. 받은 방식 객체의 `nextStep`으로 다음 간격 단계를 정함 | `src/domain/problem/states/`, `src/domain/problem/problemRules.ts` |
| `StudyFacade` | Client. 기록할 때마다 설정을 읽어 방식 객체를 고르고 넘김 | `src/services/StudyFacade.ts` |
| `strategyFor` | 설정에 저장된 방식 이름(`fixed`, `result`)으로 방식 객체를 고름. 방식마다 객체 하나를 함께 씀 | `src/domain/review/schedule/scheduleStrategies.ts` |

### 핵심 코드

`src/domain/review/schedule/ResultBasedStrategy.ts`

```ts
class ResultBasedStrategy implements ReviewScheduleStrategy {
  nextStep(step: number, result: ReviewResult): number {
    if (result === 'self') {
      return Math.min(step + 1, LAST_STEP)
    }
    if (result === 'hint') {
      return step
    }
    return 0
  }
}
```

`src/domain/review/schedule/scheduleStrategies.ts`

```ts
const STRATEGIES = {
  fixed: new FixedIntervalStrategy(),
  result: new ResultBasedStrategy(),
}

export function strategyFor(scheduleType: ScheduleType): ReviewScheduleStrategy {
  return STRATEGIES[scheduleType]
}
```

`src/services/StudyFacade.ts`의 복습 기록(Client)과 `src/domain/problem/states/ReviewingState.ts`(Context)

```ts
const schedule = strategyFor(await this.settings.getScheduleType())
const changes = applyReview(problem, { result, minutes, reviewedAt: new Date() }, schedule)
```

```ts
afterReview(result: ReviewResult, step: number, schedule: ReviewScheduleStrategy): ReviewTransition {
  return { state: 'reviewing', step: schedule.nextStep(step, result) }
}
```

### 적용 전후

적용 전 `src/domain/review/schedule.ts`의 `nextStep`

```ts
export function nextStep(scheduleType: ScheduleType, step: number, result: ReviewResult): number {
  const lastStep = INTERVAL_DAYS.length - 1
  if (scheduleType === 'fixed') {
    return Math.min(step + 1, lastStep)
  }
  if (result === 'self') {
    return Math.min(step + 1, lastStep)
  }
  if (result === 'hint') {
    return step
  }
  return 0
}
```

| 항목 | 적용 전 (main `c42fe2f`) | 적용 후 (PR #27) |
|---|---|---|
| 두 방식의 계산 | `nextStep` 한 함수의 if문 | 방식 클래스 2개 |
| 상태 클래스와 `applyReview`가 받는 것 | 방식 이름(`'fixed'`, `'result'`) | 방식 객체(`ReviewScheduleStrategy`) |
| 방식을 고르는 곳 | `nextStep` 안의 if문 | `StudyFacade`가 `strategyFor`로 고름 |
| 방식을 하나 더할 때 | `nextStep`의 if문, 방식 이름 타입, 설정 화면 문구를 고침 | 방식 클래스 하나를 만들고 `STRATEGIES`, 방식 이름 타입, 설정 화면 문구에 더함. 상태 클래스와 `applyReview`는 그대로 |

### 검증

- `tests/unit/reviewSchedule.test.ts`(8개)
  - 적용 전 `schedule.test.ts`의 `nextStep` 테스트 5개를 같은 입력, 같은 기대값으로 방식 클래스에 옮겼고 모두 통과했습니다. 적용 전후의 계산이 같다는 근거입니다.
  - `strategyFor`가 방식 이름에 맞는 객체를 주고, 같은 방식은 같은 객체를 함께 씁니다.
  - 같은 문제에 같은 결과("해설을 봄")를 기록해도 넘긴 방식에 따라 다음 복습일이 다릅니다(고정 간격 2027-01-09, 풀이 결과 기반 2026-12-11).
  - 테스트에서 만든 새 방식 객체(`{ nextStep: () => 2 }`)를 넘기면, 상태 클래스와 `applyReview`를 고치지 않아도 그 방식으로 계산됩니다.
- `problemRules.test.ts`, `problemStates.test.ts`, `repositories.test.ts`는 방식 이름 대신 방식 객체를 넘기도록 인자만 바꿨고 기대값은 그대로입니다.
- `StudyFacade.test.ts`의 "기록할 때마다 저장된 복습 방식을 읽어 다음 간격을 정한다"는 바꾸지 않았고 통과했습니다. 설정을 바꾸면 Facade가 다른 방식 객체를 고른다는 확인입니다.
- 모두 64개가 통과했습니다. 타입 검사, 린트, 빌드도 통과했습니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 저장소, 테스트 문제 백준 1001)
  - 혼자 해결을 두 번 기록해 복습 중(다음 복습 12/13)으로 만들었습니다.
  - 설정을 고정 간격으로 저장하고 "해설을 봄"을 기록하니 다음 단계로 가서 다음 복습이 12/17이 되었습니다.
  - 설정을 풀이 결과 기반으로 저장하고 같은 "해설을 봄"을 기록하니 첫 단계로 돌아가 다음 복습이 12/11이 되었습니다.
  - 테스트 문제는 지웠고, 설정은 원래 값(풀이 결과 기반)으로 두었습니다. 확인하는 동안 새 콘솔 오류는 없었습니다.

### 장점과 한계

- 장점
  - 두 방식의 규칙이 클래스 하나씩에 나뉘어, 한 방식만 읽고 테스트할 수 있습니다.
  - 상태 클래스와 `applyReview`는 방식 이름을 모르고 인터페이스만 봅니다. 새 방식을 더해도 이 코드는 고치지 않습니다(테스트의 새 방식 객체로 확인).
  - 설정에서 방식을 바꾸면 다음 기록부터 다른 방식 객체가 끼워집니다.
- 한계
  - 방식이 두 개이고 계산이 짧아서, if문보다 클래스와 파일이 많습니다.
  - 방식 이름 타입(`ScheduleType`)과 설정 화면의 이름, 설명(`SCHEDULE_TYPE_LABELS`, `SCHEDULE_TYPE_DESCRIPTIONS`)은 방식 클래스 밖에 있습니다. 방식을 더하면 이곳도 함께 고쳐야 합니다.
  - 두 방식은 같은 간격 표(1, 3, 7, 14, 30일)를 씁니다. 방식마다 다른 간격 표가 필요해지면 날짜 계산(`nextReviewDate`)도 방식 객체로 옮겨야 합니다.

## Command: 기록, 수정, 삭제를 되돌릴 수 있게 하기

### 해결하려던 문제

- 적용 전(main `1534c2a`)에는 `StudyFacade`가 저장소 메서드(`saveReview`, `update`, `remove`)를 바로 불렀습니다. 저장한 뒤에는 무엇을 바꿨는지 남지 않아, 잘못 누른 기록이나 삭제를 되돌릴 방법이 없었습니다.
- 되돌리려면 작업마다 "되돌릴 때 필요한 이전 값"을 보관하고, 여러 작업의 순서를 기억해야 합니다. 이를 Facade의 메서드마다 따로 만들면 같은 일을 작업 수만큼 반복하게 됩니다.

### 선택 이유와 다른 방법과의 차이

- Command는 요청 하나를 객체로 만들어, 실행에 필요한 것과 되돌리는 방법을 그 객체에 담는 패턴입니다. 요청이 객체이므로 쌓아 두었다가 나중에 되돌릴 수 있습니다.
  - 기록, 수정, 삭제가 각각 명령 클래스입니다. 만들 때 이전 값(기록 전 상태와 기록 목록, 수정 전 제목·태그·메모, 지우기 전 문제 전체)을 받아 둡니다.
  - `CommandHistory`는 명령이 무슨 일을 하는지 모르고 `execute`와 `undo`만 부릅니다. 성공한 명령을 쌓아 두었다가 마지막 것부터 되돌립니다.
- 다른 방법과의 차이
  - Facade 메서드마다 되돌리기 메서드를 따로 만들기: 이전 값 보관과 되돌리기가 Facade에 흩어지고, 작업 순서를 기억할 곳이 따로 필요합니다.
  - 문서 전체를 저장해 두었다가 덮어쓰기(Memento): 기록과 수정은 이렇게 되돌릴 수 있지만, 삭제는 "다시 만들기"라서 작업 종류마다 되돌리는 방법이 다릅니다. 그 차이를 담을 곳이 결국 작업마다 필요합니다. 여기서는 각 명령이 되돌릴 때 필요한 값만 받아 두어 Memento의 역할을 일부 함께 합니다.

### 구조

```mermaid
classDiagram
  class Command {
    <<interface>>
    +label
    +problemKey
    +execute()
    +undo() string
  }
  class RecordReviewCommand {
    -before
    -after
  }
  class EditProblemCommand {
    -before
    -after
  }
  class DeleteProblemCommand {
    -problem
  }
  class CommandHistory {
    -done
    +run(command)
    +last() Command
    +undoLast() string
    +forget(problemKey)
    +setListener(listener)
  }
  class ProblemRepository {
    <<interface>>
    +saveReview(key, changes)
    +update(key, changes)
    +remove(key)
    +restore(problem)
  }
  Command <|.. RecordReviewCommand
  Command <|.. EditProblemCommand
  Command <|.. DeleteProblemCommand
  CommandHistory o-- Command : 쌓아 둠
  RecordReviewCommand --> ProblemRepository
  EditProblemCommand --> ProblemRepository
  DeleteProblemCommand --> ProblemRepository
  StudyFacade ..> RecordReviewCommand : 만듦
  StudyFacade ..> EditProblemCommand : 만듦
  StudyFacade ..> DeleteProblemCommand : 만듦
  StudyFacade --> CommandHistory : run, undoLast
  UndoBar ..> StudyFacade : undoLast
```

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `Command` | Command. 작업 이름(`label`), 대상 문제(`problemKey`), `execute`, `undo`의 모양 | `src/services/commands/Command.ts` |
| `RecordReviewCommand`, `EditProblemCommand`, `DeleteProblemCommand` | ConcreteCommand. 만들 때 이전 값과 바꿀 값을 받아 두고, 저장소에 실행과 되돌리기를 시킴 | `src/services/commands/` |
| `ProblemRepository` | Receiver. 실제로 Firestore(테스트에서는 메모리)에 씀. 삭제를 되돌리려고 `restore`를 더함 | `src/domain/ports.ts`, `src/data/` |
| `CommandHistory` | Invoker. 명령을 실행하고 성공한 것만 쌓아 두었다가 마지막 것부터 되돌림. 숙달된 문제의 명령은 뺌 | `src/services/commands/CommandHistory.ts` |
| `StudyFacade` | Client. 기록, 수정, 삭제 요청을 받으면 명령을 만들어 이력에 넘기고, 실행 취소 요청을 이력에 전달 | `src/services/StudyFacade.ts` |
| `createStudyFacade` | 사용자마다 이력을 하나 만들어, 화면마다 새로 만드는 Facade가 함께 쓰게 함 | `src/app/studyFacade.ts` |
| `UndoBar` | 마지막 작업 이름과 "실행 취소" 버튼을 보여 줌. 되돌린 뒤에는 화면 부분을 새로 그려 데이터를 다시 읽게 함 | `src/ui/components/UndoBar.tsx`, `AppLayout.tsx` |

- 되돌릴 수 없는 작업은 섹션 4에서 정한 대로 둡니다.
  - 숙달 표시: 이력에 넣지 않습니다. 숙달된 문서는 Rules가 메모 말고는 바꾸지 못하게 하므로, 숙달로 바꿀 때 그 문제의 이전 명령도 이력에서 뺍니다(`forget`).
  - 숙달된 문제의 삭제: Rules가 숙달 상태로 문서를 새로 만드는 것을 거절하므로 이력에 넣지 않습니다. 되돌릴 수 있는지는 상태 객체가 답합니다(`canUndoDelete`).

### 핵심 코드

`src/services/commands/RecordReviewCommand.ts`

```ts
constructor(problems: ProblemRepository, problem: Problem, after: ReviewChanges) {
  this.problems = problems
  this.problemKey = problem.key
  this.label = `${problemLabel(problem)} 복습 기록`
  this.before = {
    state: problem.state,
    step: problem.step,
    nextReviewAt: problem.nextReviewAt,
    reviews: problem.reviews,
  }
  this.after = after
}

execute(): Promise<void> {
  return this.problems.saveReview(this.problemKey, this.after)
}

async undo(): Promise<string> {
  await this.problems.saveReview(this.problemKey, this.before)
  return ''
}
```

`src/services/commands/CommandHistory.ts`

```ts
async run(command: Command): Promise<void> {
  await command.execute()
  this.done.push(command)
  this.notify()
}

async undoLast(): Promise<string> {
  const command = this.last()
  if (command === null) {
    return '되돌릴 작업이 없습니다.'
  }
  const message = await command.undo()
  if (message !== '') {
    return message
  }
  this.done = this.done.filter((item) => item !== command)
  this.notify()
  return ''
}
```

### 적용 전후

적용 전 `StudyFacade`

```ts
await this.problems.saveReview(problem.key, changes)

deleteProblem(key: string): Promise<void> {
  return this.problems.remove(key)
}
```

적용 후 `StudyFacade`

```ts
await this.history.run(new RecordReviewCommand(this.problems, problem, changes))

async deleteProblem(problem: Problem): Promise<void> {
  if (canUndoDelete(problem)) {
    await this.history.run(new DeleteProblemCommand(this.problems, problem))
    return
  }
  await this.problems.remove(problem.key)
  this.history.forget(problem.key)
}
```

| 항목 | 적용 전 (main `1534c2a`) | 적용 후 (PR #29) |
|---|---|---|
| 기록, 수정, 삭제 | Facade가 저장소를 바로 부름 | Facade가 명령 객체를 만들고 이력이 실행 |
| 되돌리기 | 없음 | 마지막 작업부터 차례로 |
| 이전 값 보관 | 없음 | 명령이 만들 때 받아 둠 |
| 되돌릴 수 없는 작업 | 해당 없음 | 숙달 표시(그 문제의 명령을 이력에서 뺌), 숙달된 문제의 삭제(이력에 넣지 않음) |
| 저장소 | `restore` 없음, 기록 저장 때 다음 복습일은 항상 날짜 | `restore` 추가, 첫 기록을 되돌리면 다음 복습일을 비움 |

### 검증

- `tests/unit/undo.test.ts`(8개)
  - `CommandHistory`: 마지막 명령부터 되돌림, 실행에 실패한 명령은 쌓지 않음, 되돌리지 못하면 이유를 주고 이력에 남김, `forget`은 그 문제의 명령만 뺌, 이력이 바뀔 때마다 알림
  - Facade와 메모리 저장소: 기록을 두 번 되돌리면 등록 직후로 돌아감(다음 복습일 비움, 기록 목록 비움), 수정 되돌리기, 삭제 되돌리기(기록까지 다시 만듦)와 같은 문제를 다시 등록했을 때의 거절, 숙달 뒤 그 문제의 명령만 빠짐, 숙달된 문제의 삭제는 이력에 없음, 삭제를 되돌릴 수 없는 상태는 숙달뿐
- `tests/unit/repositories.test.ts`에 `restore` 테스트 1개를 더했습니다.
- 모두 73개가 통과했습니다. 기존 64개는 `StudyFacade.test.ts`의 생성자 인자와 `deleteProblem` 인자 세 줄만 바꿨습니다. 타입 검사, 린트, 빌드도 통과했습니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 저장소, 테스트 문제 백준 1001)
  - 첫 기록 뒤 실행 취소: 미해결, 다음 복습 없음, 기록 0회로 돌아갔습니다. Rules가 다음 복습일이 비어 있고 기록 목록이 빈 수정을 허용하는 것도 확인했습니다.
  - 수정 뒤 실행 취소: 제목과 메모가 원래대로 돌아갔습니다.
  - 기록 뒤 삭제하고 목록에서 실행 취소: 기록(걸린 시간 12분)까지 다시 생겼고, 등록일이 되돌린 시각이라 목록 맨 위에 나왔습니다. 위쪽 줄은 그 전 작업(복습 기록)을 보여 주었습니다.
  - 새로고침: 데이터는 그대로였고 실행 취소 줄은 사라졌습니다(이력은 메모리에만 있음).
  - 복습 기록 뒤 숙달 표시: 실행 취소 줄이 사라졌습니다. 숙달된 문제를 지울 때는 "되돌릴 수 없습니다" 확인 문구가 나왔고, 지운 뒤 실행 취소 줄이 나오지 않았습니다.
  - 확인하는 동안 새 콘솔 오류는 없었습니다.

### 장점과 한계

- 장점
  - 작업마다 "어떻게 실행하고 어떻게 되돌리는지"가 명령 클래스 하나에 모입니다. 작업을 더할 때는 명령 클래스를 하나 만들면 되고, `CommandHistory`와 실행 취소 버튼은 그대로 씁니다.
  - 실패한 작업은 이력에 들어가지 않고, 되돌리지 못하면 이유를 보여 주고 이력에 남깁니다.
- 한계
  - 이력이 브라우저 메모리에만 있어, 새로고침하거나 다른 기기에서는 되돌릴 수 없습니다.
  - 명령은 만들 때의 값으로 되돌립니다. 그 사이 다른 창이나 기기에서 같은 문제를 바꾸면 그 변경을 덮어쓸 수 있습니다.
  - 삭제를 되돌리면 등록일이 되돌린 시각으로 바뀝니다(Rules의 `createdAt == request.time`).
  - 되돌린 작업을 다시 실행하는 기능(redo)은 없습니다.
  - 이력의 변화를 받는 함수는 하나만 둘 수 있어, 지금은 실행 취소 줄만 이력을 지켜봅니다.

## Observer: 기록과 숙달 뒤에 여러 기능이 각자 반응하기

### 해결하려던 문제

- 적용 전(main `5e5d172`)에는 복습을 기록한 뒤에 하는 일이 저장과 화면의 저장 안내뿐이었고, 연속 학습일과 통계가 없었습니다.
- 기록이나 숙달 뒤에 할 일은 여러 가지입니다. 연속 학습일 알림, 오늘 남은 복습 수 알림, 숙달 가능 안내가 그 예입니다. 이것을 `StudyFacade.recordReview` 안에 차례로 넣으면 문제가 생깁니다.
  - 알림을 하나 더하거나 뺄 때마다 기록 메서드를 고쳐야 합니다.
  - 저장과 화면 안내가 한 메서드에 섞입니다.
  - 알림 하나가 실패하면 저장까지 실패한 것처럼 보일 수 있습니다.

### 선택 이유와 다른 방법과의 차이

- Observer는 한 객체(Subject)에서 생긴 일을 여러 객체(Observer)가 구독해, 일이 생기면 구독자 모두가 알림을 받는 패턴입니다. 알리는 쪽은 구독자가 누구인지 모릅니다.
  - `StudyFacade`는 기록과 숙달이 끝나면 `EventBus`에 이벤트(`reviewRecorded`, `problemMastered`)를 넘기기만 합니다.
  - 구독자 3개(연속 학습일, 오늘 남은 복습, 숙달)가 같은 이벤트를 받아 자기 일만 합니다. 알림을 하나 더하려면 구독자 클래스를 하나 만들어 구독시키면 되고, 기록 메서드는 고치지 않습니다.
- 다른 방법과의 차이
  - Facade 메서드 안에서 알림 함수를 직접 부르기: 알림이 적을 때는 단순하지만, 알림을 더하거나 뺄 때마다 Facade를 고쳐야 합니다.
  - 실행 취소에서 쓴 `CommandHistory.setListener`: 화면 하나에 알리는 함수 하나뿐입니다. 구독자가 여럿이고 붙였다 뗐다 해야 하는 학습 이벤트에는 맞지 않아 `EventBus`를 따로 두었습니다.
  - Mediator: 여러 객체가 서로 주고받는 것을 가운데서 중재합니다. 여기서는 기록에서 구독자 쪽으로 한 방향으로만 알리므로 Observer가 맞습니다.

### 구조

```mermaid
classDiagram
  class StudyObserver {
    <<interface>>
    +update(event)
  }
  class EventBus {
    -observers
    +subscribe(observer)
    +unsubscribe(observer)
    +publish(event)
  }
  class StreakNotifier {
    +update(event)
  }
  class TodayProgressNotifier {
    +update(event)
  }
  class MasteryNotifier {
    +update(event)
  }
  StudyObserver <|.. StreakNotifier
  StudyObserver <|.. TodayProgressNotifier
  StudyObserver <|.. MasteryNotifier
  EventBus o-- StudyObserver : 구독자
  StudyFacade --> EventBus : publish
  StudyFacade ..> StreakNotifier : watchNotices에서 만듦
  StudyFacade ..> TodayProgressNotifier : watchNotices에서 만듦
  StudyFacade ..> MasteryNotifier : watchNotices에서 만듦
  NoticeBar ..> StudyFacade : watchNotices(show)
```

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `EventBus` | Subject. 구독자를 모아 두고 `publish`로 구독한 순서대로 모두에게 알림 | `src/services/events/EventBus.ts` |
| `StudyObserver` | Observer. `update(event)`의 모양 | `src/services/events/StudyEvent.ts` |
| `StudyEvent` | 알리는 내용. 기록 또는 숙달 이벤트와, 일이 끝난 뒤의 전체 문제 목록 | `src/services/events/StudyEvent.ts` |
| `StreakNotifier` | ConcreteObserver. 그날 첫 기록이면 연속 학습일을 알림 | `src/services/events/` |
| `TodayProgressNotifier` | ConcreteObserver. 오늘 남은 복습 수를 알리고, 다 마치면 끝났다고 알림 | `src/services/events/` |
| `MasteryNotifier` | ConcreteObserver. 숙달로 표시할 수 있게 되면 알리고, 숙달하면 숙달한 문제 수를 알림 | `src/services/events/` |
| `StudyFacade` | 이벤트를 만들어 알리는 쪽. `watchNotices`로 구독자를 붙이고, 떼는 함수를 돌려줌. 알림에서 난 오류가 저장 결과에 영향을 주지 않게 감쌈 | `src/services/StudyFacade.ts` |
| `createStudyFacade` | 사용자마다 `EventBus`를 하나 두어 화면마다 새로 만드는 Facade가 함께 씀 | `src/app/studyFacade.ts` |
| `NoticeBar` | 구독자가 보낸 알림 문장을 화면 위쪽에 보여 줌(최근 3개, 같은 문장은 하나) | `src/ui/components/NoticeBar.tsx` |
| `calculateStreak`, `countByState`, `countByTag`, `countDueToday` | 구독자와 통계 화면(`/stats`)이 함께 쓰는 계산 함수 | `src/domain/review/streak.ts`, `src/domain/problem/problemStats.ts` |

### 핵심 코드

`src/services/events/EventBus.ts`

```ts
publish(event: StudyEvent): void {
  for (const observer of this.observers) {
    observer.update(event)
  }
}
```

`src/services/events/StreakNotifier.ts`

```ts
update(event: StudyEvent): void {
  if (event.type !== 'reviewRecorded') {
    return
  }
  const reviewedAt = event.review.reviewedAt
  if (reviewCountOn(event.problems, reviewedAt) !== 1) {
    return
  }
  const streak = calculateStreak(event.problems, reviewedAt)
  this.show(`오늘 첫 복습을 기록했습니다. 연속 학습 ${streak}일째입니다.`)
}
```

`src/services/StudyFacade.ts`

```ts
await this.history.run(new RecordReviewCommand(this.problems, problem, changes))
const updated: Problem = { ...problem, ...changes }
await this.publishReviewRecorded(updated, review)
return { saved: true, problem: updated }
```

```ts
private async publishReviewRecorded(problem: Problem, review: Review): Promise<void> {
  try {
    const problems = await this.problems.findAll()
    this.events.publish({ type: 'reviewRecorded', problem, review, problems })
  } catch {
    // 알림만 빠지고 저장 결과는 그대로 화면에 돌려줍니다.
  }
}
```

### 적용 전후

| 항목 | 적용 전 (main `5e5d172`) | 적용 후 (PR #31) |
|---|---|---|
| 기록 뒤에 하는 일 | 저장 | 저장한 뒤 이벤트를 알리고, 구독자 3개가 각자 알림을 만듦 |
| 알림을 하나 더할 때 | 해당 없음 | 구독자 클래스를 하나 만들어 `watchNotices`에 더함. `recordReview`는 그대로 |
| 알림에서 오류가 날 때 | 해당 없음 | 알림만 빠지고 저장은 성공으로 돌려줌 |
| 연속 학습일, 통계 | 없음 | 통계 화면(`/stats`)과 계산 함수 |

### 검증

- 새 테스트 17개
  - `tests/unit/streak.test.ts`(6개): 기록이 없으면 0일, 오늘부터 이어진 날만 셈, 오늘 기록이 없으면 어제부터 셈, 하루 여러 번과 여러 문제의 기록 합치기, 달이 바뀔 때, 그날 기록 수
  - `tests/unit/problemStats.test.ts`(3개): 상태별 개수, 태그별 개수와 정렬(많은 순, 같으면 가나다순), 오늘 남은 복습 수
  - `tests/unit/events.test.ts`(8개)
    - `EventBus`: 구독한 순서대로 알리고, 구독을 끊으면 알리지 않음
    - 구독자 3개: 첫 기록에만 연속 학습일, 남은 수와 완료, 숙달 가능과 숙달한 문제 수
    - Facade: 기록하면 구독자들이 각자 알리고 구독을 끊으면 멈춤, 숙달 흐름의 알림 순서, 알림에서 오류가 나도 기록은 저장됨, 통계 값
- 모두 90개가 통과했습니다. 기존 테스트는 Facade 생성자에 `EventBus`를 넘기도록 세 줄만 바꿨습니다. 타입 검사, 린트, 빌드도 통과했습니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 저장소)
  - 통계: 전체 4개, 미해결 2, 복습 중 1, 숙달 1, #구현 2, #해시 1이 문제 목록과 같았습니다. 연속 학습 2일은 기록 날짜(12/9, 12/10)와 맞았습니다.
  - 테스트 문제 백준 1001을 첫 기록하자 "오늘 복습할 문제가 1개 남았습니다."가 나왔습니다. 남은 1개는 기한이 12/8인 문제입니다.
  - 두 번째 기록에서는 오늘의 복습 구독자와 숙달 구독자가 각자 알림을 보냈습니다. 숙달로 바꾸자 "숙달한 문제가 2개가 되었습니다."가 나왔습니다.
  - 같은 문장이 두 줄로 쌓여 보여서, 확인 중에 같은 문장은 하나만 두도록 고쳤습니다.
  - 실행 취소하자 지난 알림이 비워졌습니다. 통계는 테스트 문제를 더하고 지울 때마다 맞게 바뀌었습니다.
  - "오늘 첫 복습" 알림은 그날 이미 기록이 있어 화면에서는 보지 못했고, 단위 테스트로 확인했습니다.

### 장점과 한계

- 장점
  - 알리는 쪽(Facade)은 구독자를 모릅니다. 알림을 더하거나 빼도 `recordReview`를 고치지 않습니다.
  - 구독자마다 따로 테스트할 수 있고, 알림에서 오류가 나도 저장 결과는 그대로입니다.
- 한계
  - 이벤트를 알릴 때마다 전체 문제 목록을 한 번 더 읽습니다(Firestore 읽기 1회 추가).
  - 구독자는 차례로 바로 실행됩니다. 오래 걸리는 구독자가 생기면 기록도 늦게 끝납니다. 지금 구독자는 계산만 합니다.
  - 연속 학습일은 기록 날짜로 계산합니다. 그래서 기록을 되돌리거나 문제를 지우면 그날 학습한 것도 함께 사라집니다.
  - 실행 취소는 이벤트를 알리지 않습니다. 되돌린 뒤에는 알림 줄을 비우는 것으로만 화면을 맞춥니다.

## Decorator: 연결이 끊겼을 때 저장을 바로 실패로 알리기

계획표에서 여유분으로 두었던 패턴입니다. 예외 처리를 마무리하면서 문제가 생겨 적용했습니다.

### 해결하려던 문제

- 적용 전(main `73e33d1`)에는 인터넷 연결이 끊긴 상태에서 저장하면 문제가 두 가지 있었습니다. Firestore SDK(firebase 12.19.0)의 설명에 적힌 동작입니다.
  - 쓰기 요청이 서버의 답을 받을 때까지 끝나지 않습니다(`will not resolve for a potentially-long time`). 그동안 화면은 "저장하는 중..."에 멈추고 아무 안내도 없었습니다.
  - 그 값은 먼저 기기의 캐시에 들어가, 기본 읽기(`getDoc`, `getDocs`)가 저장된 것처럼 돌려줄 수 있습니다(latency compensation). 기본 읽기는 연결이 끊기면 캐시나 빈 결과를 돌려줄 수도 있습니다. 실패한 작업이나 빈 목록이 사실처럼 보일 수 있다는 뜻입니다.
- 저장소 메서드마다 연결 확인을 넣으면 Firestore용 저장소 두 개의 쓰기 메서드 여덟 곳에 같은 코드가 들어가고, 저장 코드와 연결 정책이 섞입니다.

### 선택 이유와 다른 방법과의 차이

- Decorator는 객체를 같은 인터페이스의 다른 객체로 감싸, 원래 객체를 고치지 않고 기능을 덧붙이는 패턴입니다.
  - `OnlineOnlyProblemRepository`와 `OnlineOnlySettingsRepository`는 저장소 인터페이스를 그대로 따르면서 감싼 저장소를 가집니다.
  - 쓰기 메서드는 연결을 확인한 뒤 감싼 저장소에 넘기고, 끊겨 있으면 보내지 않고 바로 실패시킵니다. 읽기 메서드는 그대로 넘깁니다.
  - Facade와 명령 객체는 감싸졌는지 모릅니다. 팩토리만 감싼 저장소를 돌려주도록 바뀌었습니다.
- 다른 방법과의 차이
  - Firestore 저장소 안에 직접 넣기: 파일 수는 적지만 저장 코드와 연결 정책이 섞이고, 메모리 저장소로 같은 정책을 테스트하기 어렵습니다. Decorator는 메모리 저장소도 감쌀 수 있어 Firebase 없이 테스트했습니다.
  - Facade에서 확인하기: Facade는 화면이 부르는 흐름을 맡고, 연결처럼 저장 방식에 따른 사정은 데이터 층의 일이라 맞지 않습니다.
  - Proxy: 구조는 같지만, Proxy는 원래 객체에 다가가는 것 자체를 대신 다룰 때(접근 제어, 늦은 생성) 씁니다. 여기서는 저장 기능에 연결 확인을 덧붙이는 것이라 Decorator로 보았습니다.
- 읽기는 Decorator가 아니라 Firestore 저장소에서 서버 전용 읽기(`getDocFromServer`, `getDocsFromServer`)로 바꿨습니다. 연결이 끊기면 캐시 대신 오류를 내므로 화면이 "불러오지 못했습니다"로 안내합니다.

### 구조

```mermaid
classDiagram
  class ProblemRepository {
    <<interface>>
    +create(input)
    +findAll()
    +update(key, changes)
    +saveReview(key, changes)
    +remove(key)
  }
  class FirestoreProblemRepository
  class MemoryProblemRepository
  class OnlineOnlyProblemRepository {
    -inner
    -isOnline
    +create(input)
    +findAll()
    +update(key, changes)
    -checkOnline()
  }
  ProblemRepository <|.. FirestoreProblemRepository
  ProblemRepository <|.. MemoryProblemRepository
  ProblemRepository <|.. OnlineOnlyProblemRepository
  OnlineOnlyProblemRepository o-- ProblemRepository : 감싼 저장소
  FirestoreRepositoryFactory ..> OnlineOnlyProblemRepository : 감싸서 돌려줌
  StudyFacade --> ProblemRepository
```

설정 저장소도 같은 구조입니다(`OnlineOnlySettingsRepository`가 `SettingsRepository`를 감쌈).

### 참여 요소와 역할

| 요소 | 패턴에서의 역할 | 위치 |
|---|---|---|
| `ProblemRepository`, `SettingsRepository` | Component. 저장소의 모양 | `src/domain/ports.ts` |
| `FirestoreProblemRepository`, `FirestoreSettingsRepository` | ConcreteComponent. 실제로 Firestore에 읽고 씀 | `src/data/firestore/` |
| `OnlineOnlyProblemRepository`, `OnlineOnlySettingsRepository` | Decorator. 감싼 저장소와 연결 확인 함수를 가지고, 쓰기 전에 연결을 확인함 | `src/data/decorators/` |
| `offlineError` | 끊긴 연결의 오류. Firestore와 같은 코드(`unavailable`)라 화면은 같은 안내 문장을 보여 줌 | `src/data/decorators/offlineError.ts` |
| `FirestoreRepositoryFactory` | Firestore 저장소를 Decorator로 감싸서 돌려줌. 연결 확인은 `navigator.onLine` | `src/data/firestore/FirestoreRepositoryFactory.ts` |
| `ConnectionBanner` | 브라우저의 `online`, `offline` 이벤트를 받아 연결이 끊겼다는 안내 줄을 보여 줌 | `src/ui/components/ConnectionBanner.tsx` |

문제집 기능을 더하면서(PR #37) 문제집 저장소도 같은 방식으로 `OnlineOnlyProblemSetRepository`로 감쌌습니다. 연결이 끊긴 동안 문제집 만들기, 수정, 삭제는 바로 실패로 안내되고, 읽기는 감싼 저장소에 그대로 넘깁니다.

### 핵심 코드

`src/data/decorators/OnlineOnlyProblemRepository.ts`

```ts
async saveReview(key: string, changes: ReviewChanges): Promise<void> {
  this.checkOnline()
  return this.inner.saveReview(key, changes)
}

findAll(): Promise<Problem[]> {
  return this.inner.findAll()
}

private checkOnline(): void {
  if (!this.isOnline()) {
    throw offlineError()
  }
}
```

`src/data/firestore/FirestoreRepositoryFactory.ts`

```ts
createProblemRepository(uid: string): ProblemRepository {
  return new OnlineOnlyProblemRepository(new FirestoreProblemRepository(uid), isBrowserOnline)
}
```

### 적용 전후

| 항목 | 적용 전 (main `73e33d1`) | 적용 후 (PR #35) |
|---|---|---|
| 연결이 끊긴 뒤 저장 | 요청이 끝나지 않아 "저장하는 중..."에 멈춤 | 보내지 않고 바로 "…하지 못했습니다. 서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요." |
| 연결이 끊긴 뒤 화면 열기 | 캐시의 값이나 빈 목록을 보여 줄 수 있음 | "…을 불러오지 못했습니다. 서버에 연결할 수 없습니다. …" |
| 연결 상태 안내 | 없음 | 화면 위쪽 안내 줄 |
| 저장소를 쓰는 코드 | 해당 없음 | 바뀌지 않음(팩토리만 감싸서 돌려줌) |

### 검증

- `tests/unit/decorators.test.ts`(5개): 메모리 저장소를 감싸 검사했습니다.
  - 연결이 끊기면 쓰기 6가지(등록, 수정, 기록, 숙달, 삭제, 다시 만들기)가 `unavailable` 오류로 실패하고 감싼 저장소의 데이터는 그대로입니다.
  - 읽기는 연결 상태와 상관없이 넘기고, 다시 연결되면 쓰기도 넘깁니다.
  - 실패한 쓰기의 안내 문장은 "서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요."입니다.
  - 설정 저장도 같습니다.
  - Facade를 거친 기록과 등록이 실패하고, 실행 취소 이력에도 남지 않습니다.
- 모두 95개가 통과했고, Rules 테스트 14개, 타입 검사, 린트, 빌드도 통과했습니다.
- 화면(2026-12-10, 내장 브라우저, Firestore 저장소)
  - 페이지 안에서 `navigator.onLine`을 `false`로 바꾸고 `offline` 이벤트를 보내자 안내 줄이 나왔습니다.
  - 그 상태에서 기록, 삭제, 수정, 설정 저장, 등록이 모두 "…하지 못했습니다. 서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요."로 안내되었습니다. 버튼은 멈추지 않았고, 화면도 성공한 것처럼 넘어가지 않았습니다.
  - `online` 이벤트를 보내자 안내 줄이 사라졌습니다.
  - Firestore의 `disableNetwork`로 앱의 연결을 끊고 문제 목록, 오늘의 복습, 통계를 열자 각각 "…을 불러오지 못했습니다. 서버에 연결할 수 없습니다. …"로 안내되었고 빈 목록은 나오지 않았습니다.
  - 새로고침한 뒤 데이터가 그대로인 것을 확인했습니다(문제 4개, 기록 수와 메모, 설정 값).

### 장점과 한계

- 장점
  - 저장 코드와 Facade를 고치지 않고 연결 확인을 덧붙였습니다. 메모리 저장소를 감싸 Firebase 없이 테스트했습니다.
  - 연결이 끊긴 동안의 저장이 실패로 안내되고, 성공한 것처럼 보이지 않습니다.
- 한계
  - 연결 확인은 브라우저의 `navigator.onLine`을 믿습니다. 와이파이에는 붙어 있지만 인터넷이 안 되는 경우에는 `true`로 나와, 그때의 저장은 예전처럼 서버의 답을 기다립니다. 성공으로 보이지는 않지만 안내는 없습니다.
  - 감싸는 메서드마다 넘기는 코드가 반복됩니다(저장소 메서드 9개 중 쓰기 6개).
  - 서버 전용 읽기는 캐시를 쓰지 않아, 연결이 느리면 화면을 여는 데 더 오래 걸릴 수 있습니다.
