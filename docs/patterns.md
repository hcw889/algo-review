# 디자인 패턴 적용 기록

보고서 3장의 재료입니다. 패턴마다 해결하려던 문제, 선택 이유와 다른 방법과의 차이, 구조, 참여 요소의 역할과 관계, 핵심 코드 위치, 적용 전후, 검증 결과, 장점과 한계를 적습니다.

기능을 먼저 단순하게 만들어 동작시킨 뒤(적용 전), 패턴 하나당 브랜치와 PR 하나로 구조를 바꿨습니다(적용 후). 동작이 바뀌지 않았는지는 `npm test`의 단위 테스트와 화면 확인으로 봅니다.

## 목록

| 패턴 | 위치 | 상태 | PR |
|---|---|---|---|
| Singleton | `src/data/firebase/FirebaseClient.ts` | 적용 | #16 |
| Abstract Factory | `src/data/` | 예정 | |
| Facade | `src/services/` | 예정 | |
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
