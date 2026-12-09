# 데이터 구조와 접근 권한

Cloud Firestore에 저장하는 데이터의 경로와 필드, 문제 상태, 접근 권한, Security Rules의 핵심을 정리합니다. 규칙 전체는 [`firestore.rules`](../firestore.rules)에 있습니다.

## 경로

```text
users/{uid}                                  사용자 설정
users/{uid}/problems/{platform}-{number}     문제와 풀이·복습 기록 (예: boj-1000, codeforces-1234A)
```

다른 경로(문제집 `problemSets` 등)는 아직 규칙이 없어 모든 읽기와 쓰기가 거절됩니다.

## 사용자 문서 `users/{uid}`

| 필드 | 타입 | 내용 |
|---|---|---|
| `scheduleType` | string | 복습 방식. `fixed`(고정 간격) 또는 `result`(풀이 결과 기반) |
| `createdAt` | timestamp | 만든 시각(서버 시각) |
| `updatedAt` | timestamp | 마지막으로 바꾼 시각(서버 시각) |

복습 방식을 처음 저장할 때 만듭니다. 문서가 없으면 고정 간격으로 봅니다.

## 문제 문서 `users/{uid}/problems/{problemKey}`

| 필드 | 타입 | 내용 |
|---|---|---|
| `platform` | string | `boj`(백준), `programmers`(프로그래머스), `codeforces` 중 하나 |
| `number` | string | 문제 번호. 백준과 프로그래머스는 숫자 1~6자리, Codeforces는 `1234A`, `1234B1` 형식 |
| `title` | string | 제목, 1~100자 |
| `tags` | array | 태그 문자열, 10개 이하 |
| `memo` | string | 메모, 2000자 이하 |
| `state` | string | `unsolved`(미해결), `solved`(해결), `reviewing`(복습 중), `mastered`(숙달) |
| `step` | number | 다음 복습일을 정할 때 쓴 간격의 단계. 0~4가 각각 1, 3, 7, 14, 30일 |
| `nextReviewAt` | timestamp 또는 null | 다음 복습일. 풀이를 아직 기록하지 않았거나 숙달된 문제는 null |
| `reviews` | array | 풀이·복습 기록(아래 표), 300개 이하 |
| `createdAt` | timestamp | 등록한 시각(서버 시각) |
| `updatedAt` | timestamp | 마지막으로 바꾼 시각(서버 시각) |

- 문서 ID(`problemKey`)는 `platform`과 `number`를 `-`로 이은 값입니다. 같은 문제는 같은 문서가 되므로 한 번만 등록할 수 있습니다.
- 등록한 뒤에는 `platform`, `number`, `createdAt`을 바꿀 수 없습니다.
- 복습 횟수는 따로 저장하지 않고 `reviews`의 개수로 셉니다.

`reviews`의 원소(map)

| 필드 | 타입 | 내용 |
|---|---|---|
| `result` | string | `self`(혼자 해결), `hint`(힌트를 봄), `solution`(해설을 봄), `fail`(실패) |
| `minutes` | number | 걸린 시간(분), 0~600 |
| `reviewedAt` | timestamp | 기록한 시각. 배열 안에서는 `serverTimestamp()`를 쓸 수 없어 기기 시각을 씁니다 |

## 문제 상태

| 상태 | 바뀌는 때 | 할 수 있는 일 |
|---|---|---|
| 미해결 `unsolved` | 문제를 등록했을 때 | 풀이 기록, 수정, 삭제 |
| 해결 `solved` | 미해결에서 실패가 아닌 결과를 기록했을 때 | 복습 기록, 수정, 삭제 |
| 복습 중 `reviewing` | 해결에서 복습을 기록했을 때(결과와 상관없음) | 복습 기록, 숙달로 표시, 수정, 삭제 |
| 숙달 `mastered` | 복습 중이고 최근 두 기록이 모두 혼자 해결일 때 "숙달로 표시"를 누르고 확인했을 때 | 메모 수정, 삭제 |

- 상태는 미해결 → 해결 → 복습 중 → 숙달 순서로만 바뀝니다. 미해결에서 실패를 기록하면 상태는 그대로입니다.
- 숙달된 문제는 메모 말고는 바꿀 수 없고, 다음 복습일이 없어 오늘의 복습에 나오지 않습니다.

## 다음 복습일

간격은 1, 3, 7, 14, 30일이고 `step`이 그 위치(0~4)입니다. 다음 복습일은 기록한 날로부터 `[1, 3, 7, 14, 30][step]`일 뒤입니다.

| 경우 | 바뀐 뒤의 `step` |
|---|---|
| 미해결에서 풀이를 기록함 | 0 (1일 뒤) |
| 고정 간격(`fixed`)으로 복습을 기록함 | 결과와 상관없이 `step + 1`, 최대 4 |
| 풀이 결과 기반(`result`), 혼자 해결 | `step + 1`, 최대 4 |
| 풀이 결과 기반(`result`), 힌트 | `step` 그대로 |
| 풀이 결과 기반(`result`), 해설 또는 실패 | 0 |

### 오늘의 복습 조회

`nextReviewAt < 내일 0시` 조건과 `nextReviewAt` 오름차순 정렬로 조회해 오래 밀린 문제부터 보여 줍니다. 한 필드에 대한 조건과 정렬이라 Firestore가 자동으로 만드는 단일 필드 색인으로 동작했습니다(복합 색인을 따로 만들지 않음). 다음 복습일이 null인 문제(숙달된 문제, 풀이를 아직 기록하지 않은 문제)는 이 조회에 나오지 않는 것을 화면에서 확인했습니다(2026-12-10).

## 접근 권한

| 대상과 동작 | 비로그인 | 본인 | 다른 로그인 사용자 |
|---|---|---|---|
| `users/{uid}` 읽기 | 거절 | 허용 | 거절 |
| `users/{uid}` 생성, 수정 | 거절 | 허용 (필드 검사) | 거절 |
| `users/{uid}` 삭제 | 거절 | 거절 | 거절 |
| 문제 읽기 (목록 포함) | 거절 | 허용 | 거절 |
| 문제 생성 | 거절 | 허용 (필드 검사, 문서 ID 검사, 숙달 상태는 거절) | 거절 |
| 문제 수정 | 거절 | 허용 (필드 검사, 숙달 규칙) | 거절 |
| 문제 삭제 | 거절 | 허용 (숙달된 문제 포함) | 거절 |
| 그 밖의 경로 | 거절 | 거절 | 거절 |

## Rules 핵심

- `isOwner(uid)`: 로그인했고 경로의 `uid`가 자기 uid인지 확인합니다. 모든 허용 조건에 들어갑니다.
- 필드 검사: `keys().hasAll()`로 필요한 필드가 모두 있는지, `keys().hasOnly()`로 다른 필드가 없는지 확인하고, 필드마다 타입, 길이, 허용 값을 검사합니다.
- 시각: 생성할 때는 `createdAt == request.time`, 쓸 때마다 `updatedAt == request.time`이어야 합니다. 앱은 두 필드에 `serverTimestamp()`를 넣습니다.
- 수정 제한: `request.resource.data.diff(resource.data).affectedKeys()`로 바뀐 필드를 구해 `platform`, `number`, `createdAt`은 바꾸지 못하게 합니다. 이미 있는 문제를 새로 등록하듯 덮어쓰면 `createdAt`이 바뀌므로 거절됩니다.
- 숙달 규칙(`isAllowedStateChange`): 숙달된 문제는 `memo`와 `updatedAt`만 바꿀 수 있습니다. 숙달로 바꾸는 수정은 복습 중이던 문제이고, 최근 두 기록이 모두 `self`이고, `nextReviewAt`이 null일 때만 허용합니다.
- `reviews` 배열: Rules에는 반복문이 없어 원소를 하나씩 검사할 수 없으므로 개수(300개 이하)와 마지막 원소의 형식만 검사합니다.

## 설계에서 정한 것

### 복습 기록을 문제 문서 안의 배열로 둠

하위 컬렉션(`problems/{problemKey}/reviews/{reviewId}`)과 비교해 배열을 골랐습니다.

- 문제를 지우면 기록도 함께 지워집니다. 하위 컬렉션은 부모 문서를 지워도 남아서 따로 지워야 합니다([Firestore 문서: 데이터 삭제](https://firebase.google.com/docs/firestore/manage-data/delete-data)).
- 복습을 기록하면 기록 추가, 상태, `step`, 다음 복습일이 함께 바뀌는데, 한 문서라 한 번의 쓰기로 저장됩니다. 실행 취소는 문서를 이전 내용으로 되돌리면 됩니다.
- 연속 학습일 계산에 필요한 기록 날짜가 문제 문서 안에 있어 문제 목록만 읽으면 됩니다.

한계도 있습니다.

- 문서 하나는 최대 1MiB입니다([Firestore 문서: 사용량 및 한도](https://firebase.google.com/docs/firestore/quotas)). 기록 하나가 수십 바이트라 넘을 일은 없다고 보고, Rules에서 300개로 제한했습니다.
- 배열 안에는 `serverTimestamp()`를 쓸 수 없어 `reviewedAt`은 기기 시각입니다. firebase 12.19.0에서 배열 안에 `serverTimestamp()`를 넣고 `setDoc`을 호출하면 "serverTimestamp() is not currently supported inside arrays" 오류가 나는 것을 확인했습니다.
- Rules로 원소를 하나씩 검사할 수 없습니다.

### 상태 순서는 앱에서, 숙달 규칙은 Rules에서도 검사함

상태 순서는 앱 코드에서 검사합니다. 실행 취소는 문서를 이전 상태로 되돌리는데, Rules가 순서까지 강제하면 이 되돌리기가 거절되기 때문입니다. 숙달에 관한 규칙만 Rules에서도 검사합니다.

- 숙달된 문제는 메모 말고는 바꿀 수 없습니다. 그래서 숙달로 바꾸는 작업은 실행 취소할 수 없고, 확인 창을 거칩니다.
- 숙달 상태로는 문서를 새로 만들 수 없습니다. 그래서 숙달된 문제를 지우면 되돌릴 수 없고, 이것도 확인 창을 거칩니다.
- 삭제를 실행 취소하면 문서를 다시 만들기 때문에 `createdAt`이 되돌린 시각으로 바뀝니다.

## Rules 반영과 확인

Firebase 콘솔의 Firestore Database > 규칙 탭에 `firestore.rules` 내용을 붙여 넣고 게시합니다. 게시한 뒤 규칙 편집기의 규칙 플레이그라운드(Rules Playground)로 비로그인, 본인, 다른 사용자의 요청을 시뮬레이션해 확인합니다. 에뮬레이터를 쓰는 자동 테스트는 따로 추가합니다.

### 1차 확인 (2026-12-07)

준비 상태

- 2026-12-07 16:52에 게시한 규칙입니다. 콘솔 편집기의 내용과 저장소의 `firestore.rules`가 같은 것을 SHA-256 해시로 확인했습니다.
- 데이터베이스에는 문서가 없습니다. 시뮬레이션은 실제 데이터를 바꾸지 않습니다.
- 인증 제공업체는 플레이그라운드 기본값(google.com) 그대로 두었습니다. 규칙은 uid만 봅니다.

| 번호 | 수행 동작 (유형, 위치, 인증) | 예상 결과 | 실제 결과 |
|---|---|---|---|
| 1 | get `users/userA/problems/boj-1000`, 비로그인 | 거부 | 거부 ("시뮬레이션된 읽기가 거부되었습니다.") |
| 2 | get `users/userA/problems/boj-1000`, uid `userA` | 허용 | 허용 ("시뮬레이션된 읽기가 허용되었습니다.") |
| 3 | get `users/userA/problems/boj-1000`, uid `userB` | 거부 | 거부 |
| 4 | get `problemSets/set1`, uid `userA` | 거부 | 거부 |
| 5 | delete `users/userA/problems/boj-1000`, uid `userB` | 거부 | 거부 ("시뮬레이션된 쓰기가 거부되었습니다.") |
| 6 | delete `users/userA/problems/boj-1000`, uid `userA` | 허용 | 허용 ("시뮬레이션된 쓰기가 허용되었습니다.") |
| 7 | get `users/userA`, uid `userA` | 허용 | 허용 |
| 8 | create `users/userA/problems/boj-1000`, uid `userA`, 데이터 `{ title: "A+B" }`(필드 부족) | 거부 | 거부 |

확인하지 못한 것

- 본인의 생성과 수정이 허용되는지: 플레이그라운드의 timestamp 필드에는 날짜와 시간만 넣을 수 있어 `createdAt == request.time`을 만족하는 요청을 만들 수 없습니다. 형식이 맞는 문서도 거부되므로, 8번의 거부가 필드 검사 때문인지 `createdAt` 조건 때문인지 구분되지 않습니다. 플레이그라운드는 어느 줄에서 거부됐는지 표시하지 않았습니다.
- 문서 ID 검사와 숙달 규칙: 같은 이유와, 수정 시뮬레이션에 필요한 기존 문서가 없어 확인하지 못했습니다.
- 위 항목은 문제 등록·수정 화면을 만든 뒤 실제 요청으로 확인하고, 에뮬레이터 테스트를 추가할 때 자동화합니다.

### 앱 화면에서 확인 (2026-12-07)

- 생성: 본인 계정으로 로그인해 문제 등록 화면에서 `boj-1000`과 `codeforces-1234A`를 등록했고, 두 문서가 저장되어 목록과 새로고침 뒤에도 나왔습니다. 앱이 보내는 생성 요청(필드 11개, `createdAt`과 `updatedAt`은 `serverTimestamp()`)이 생성 규칙을 통과한다는 뜻입니다.
- 수정: `boj-1000`의 제목, 태그, 메모를 바꿔 저장했고 상세 화면과 새로고침 뒤에 반영되어 있었습니다. 앱이 보내는 수정 요청(`title`, `tags`, `memo`, `updatedAt`만 바꿈)이 수정 규칙을 통과한다는 뜻입니다.
- 삭제: 본인의 `codeforces-1234A`를 지웠고, 목록과 새로고침 뒤에 없었으며 그 주소는 "문제를 찾을 수 없습니다."로 나왔습니다.
- 설정(2026-12-09): 복습 방식을 처음 저장했을 때 `users/{uid}` 문서가 만들어졌고, 다시 저장했을 때 값이 바뀌었습니다. 사용자 문서의 생성·수정 규칙을 통과한다는 뜻입니다.
- 복습 기록(2026-12-09): 풀이·복습 결과 5개를 기록했고 상태, `step`, `nextReviewAt`, `reviews`가 저장되었습니다. 수정 규칙과 `reviews` 마지막 원소 검사를 통과한다는 뜻입니다.
- 숙달(2026-12-09): 최근 두 기록이 혼자 해결인 복습 중 문제를 숙달로 바꿨고, 숙달된 뒤 메모만 바꾼 저장도 통과했습니다.
- 숙달된 문제의 메모 외 수정, 조건을 갖추지 못한 숙달 전환, 문서 ID 검사가 Rules에서 거절되는지는 화면이 그런 요청을 보내지 않아 아직 확인하지 못했습니다.
