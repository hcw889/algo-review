# 디자인 패턴 적용 기록

보고서 3장의 재료입니다. 패턴마다 해결하려던 문제, 선택 이유와 다른 방법과의 차이, 구조, 참여 요소의 역할과 관계, 핵심 코드 위치, 적용 전후, 검증 결과, 장점과 한계를 적습니다.

기능을 먼저 단순하게 만들어 동작시킨 뒤(적용 전), 패턴 하나당 브랜치와 PR 하나로 구조를 바꿨습니다(적용 후). 동작이 바뀌지 않았는지는 `npm test`의 단위 테스트와 화면 확인으로 봅니다.

## 목록

| 패턴 | 위치 | 상태 | PR |
|---|---|---|---|
| Singleton | `src/data/firebase/FirebaseClient.ts` | 적용 | #16 |
| Abstract Factory | `src/data/RepositoryFactory.ts`, `src/data/firestore/`, `src/data/memory/` | 적용 | #18 |
| Facade | `src/services/StudyFacade.ts` | 적용 | #21 |
| Chain of Responsibility | `src/domain/problem/` | 예정 | |
| State | `src/domain/problem/` | 예정 | |
| Strategy | `src/domain/review/` | 예정 | |
| Command | `src/services/` | 예정 | |
| Observer | `src/services/` | 예정 | |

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
- 한계: 저장소마다 Firestore와 메모리 두 구현을 같은 동작(정렬 순서, 없는 문제를 고칠 때의 오류 등)으로 맞춰 유지해야 합니다. 메모리 저장소는 Security Rules를 흉내 내지 않으므로 권한은 Rules 테스트로 따로 확인해야 합니다. 또 화면이 아직 저장소와 도메인 규칙(`applyReview`)을 직접 조합하고 있어서, 이 부분은 다음 패턴인 Facade로 묶습니다.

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
- 한계: 기능이 늘수록 Facade의 메서드가 많아져 클래스가 커질 수 있습니다. 화면은 버튼을 보여 줄지 정하려고 규칙 함수를 여전히 직접 읽습니다. Facade 안의 입력 검사는 아직 if문을 나열한 것이라 다음 패턴인 Chain of Responsibility로 단계를 나누고, 상태 규칙은 State 패턴으로 옮깁니다.
