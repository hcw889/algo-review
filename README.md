# 알고리즘 문제 복습 관리 서비스

푼 알고리즘 문제를 기록하면 풀이 결과에 따라 다음 복습일을 계산해 오늘 복습할 문제를 보여 주는 웹 서비스입니다. 초급프로젝트(2026-2학기) Term Project입니다.

- 배포 주소: <http://s.jedutools.io:23137/>
- 채점용 테스트 계정: LMS 제출란에 적습니다([로그인 방법](#로그인-방법)).

## 서비스 소개

- 사용자: 코딩 테스트나 프로그래밍 대회를 준비하며 백준, 프로그래머스, Codeforces 문제를 푸는 대학생(예: 알고리즘 동아리 부원)
- 해결할 문제: 한 번 푼 문제를 다시 보지 않아 같은 유형을 또 못 풀고, 다시 볼 문제와 날짜를 직접 정리하기는 번거롭습니다.
- 핵심 흐름: 회원가입·로그인 → 문제 등록 → 풀이·복습 결과 기록 → 다음 복습일 자동 계산 → 오늘의 복습 → 통계

| 기능 | 내용 |
|---|---|
| 문제 관리 | 플랫폼, 번호, 제목, 태그, 메모로 등록하고 조회, 수정, 삭제합니다. 같은 문제(플랫폼과 번호가 같은 문제)는 한 번만 등록할 수 있고, 번호는 플랫폼별 형식(백준·프로그래머스는 숫자, Codeforces는 `1234A` 형식)을 검사합니다 |
| 풀이·복습 기록 | 결과(혼자 해결, 힌트를 봄, 해설을 봄, 실패)와 걸린 시간을 기록합니다 |
| 다음 복습일 | 설정에서 고른 방식으로 계산합니다. 고정 간격은 결과와 상관없이 1, 3, 7, 14, 30일 간격이고, 풀이 결과 기반은 혼자 해결하면 간격을 늘리고, 힌트를 봤으면 같은 간격으로, 해설을 봤거나 실패하면 1일 간격으로 되돌립니다 |
| 상태와 숙달 잠금 | 상태는 미해결 → 해결 → 복습 중 → 숙달 순서로만 바뀝니다(실행 취소는 기록 전 상태로 되돌림). 최근 두 기록이 모두 혼자 해결이면 숙달로 표시할 수 있고, 숙달된 문제는 메모만 고칠 수 있습니다(Security Rules에서도 막음) |
| 오늘의 복습 | 다음 복습일이 오늘이거나 지난 문제를 밀린 것부터 보여 주고, 목록에서 바로 기록합니다 |
| 실행 취소 | 마지막 기록, 수정, 삭제를 되돌립니다. 숙달 표시는 되돌리지 않고, 이력은 새로고침하면 사라집니다 |
| 연속 학습일, 알림, 통계 | 기록한 날이 며칠 이어졌는지, 오늘 남은 복습 수, 숙달로 표시할 수 있게 된 문제를 알려 주고, 상태별·태그별 수를 보여 줍니다 |
| 문제집 | 내 문제를 묶어 문제집을 만듭니다. 공개로 설정하면 로그인한 다른 사용자가 읽을 수 있고, 수정과 삭제는 만든 사람만 할 수 있습니다 |
| 접근 권한 | 문제와 설정은 본인만 읽고 씁니다. 비로그인 사용자와 다른 사용자의 요청은 Security Rules가 거절합니다 |
| 예외 안내 | 잘못된 입력, 로그인 실패, 로딩, 빈 목록, 저장 실패, 연결 끊김을 화면에 안내하고, 실패한 작업을 성공처럼 보여 주지 않습니다 |

## 로그인 방법

- 이메일과 비밀번호로 로그인합니다(Firebase Authentication의 이메일/비밀번호 방식).
- 채점용 테스트 계정 2개의 이메일과 비밀번호는 LMS 제출란에 적습니다. 비밀번호는 저장소에 넣지 않습니다.

| 계정 | 용도 |
|---|---|
| 계정 A | 시연 데이터가 들어 있는 계정. 대부분의 기능 확인에 씁니다 |
| 계정 B | 다른 사용자. 계정 A의 데이터에 접근할 수 없는지 확인할 때 씁니다 |

- 새 계정이 필요하면 로그인 화면의 "회원가입"에서 이메일과 6자 이상의 비밀번호로 가입합니다. 가입하면 바로 로그인됩니다.
- 로그아웃은 화면 오른쪽 위의 "로그아웃" 버튼입니다.

## 기능 확인 순서

배포 주소에서 아래 순서로 확인할 수 있습니다. 실제로 확인한 결과는 [docs/verification.md](docs/verification.md)에 있습니다.

1. 로그인하지 않은 상태에서 `/problems`나 `/stats` 주소를 열면 로그인 화면으로 갑니다. 틀린 비밀번호로 로그인하면 "이메일 또는 비밀번호가 올바르지 않습니다."가 나옵니다.
2. 계정 A로 로그인하면 오늘의 복습이 나옵니다. 다음 복습일이 오늘이거나 지난 문제가 밀린 것부터 보입니다.
3. 오늘의 복습에서 한 문제의 "기록하기"를 눌러 결과와 걸린 시간을 기록합니다. 다음 복습일이 안내되고 그 문제가 목록에서 빠지며, 위쪽에 알림과 "실행 취소"가 나옵니다. "실행 취소"를 누르면 기록이 되돌려져 목록에 다시 나옵니다.
4. 문제 등록에서 이미 있는 문제(백준 1260)를 넣으면 중복 안내가, 백준 번호에 `abc`를 넣으면 형식 안내가 나옵니다. 새 문제(예: 백준 1000, A+B)를 등록하면 문제 목록 맨 위에 나옵니다.
5. 새 문제의 상세 화면에서 "혼자 해결"을 기록하면 상태가 미해결에서 해결로 바뀌고 다음 복습일이 정해집니다. 설정에서 복습 방식을 바꾸면 다음 기록부터 다른 간격으로 계산합니다.
6. 백준 2606(바이러스)은 최근 두 기록이 혼자 해결이라 "숙달로 표시"를 누를 수 있습니다. 확인 상자를 거쳐 숙달이 되면 기록 폼이 사라지고, 수정 화면에서는 제목과 태그가 잠겨 메모만 고칠 수 있습니다(이미 숙달된 백준 1260도 같습니다).
7. 새 문제를 수정하고 삭제합니다(삭제는 확인 상자를 거칩니다). 삭제한 뒤 "실행 취소"를 누르면 기록과 함께 돌아옵니다.
8. 통계에서 연속 학습일, 상태별 수, 태그별 수를 봅니다.
9. 문제집에서 공개 문제집 "그래프 기초"와 비공개 문제집 "다시 풀 문제"를 열어 보고, 새 문제집을 만들어 수정하고 삭제합니다.
10. 새로고침하거나 로그아웃한 뒤 다시 로그인해도 데이터가 그대로입니다.
11. 계정 B로 로그인하면 계정 A의 문제가 보이지 않습니다(`/problems/boj-2606`을 열면 "문제를 찾을 수 없습니다."). 문제집 목록의 "다른 사용자의 공개 문제집"에는 "그래프 기초"만 읽기 전용으로 나옵니다. 계정 A의 비공개 문제집 주소 `/sets/rtzdqzAk8gMUBiaJB0hj`를 열면 "문제집을 불러오지 못했습니다. 권한이 없어 요청이 거절되었습니다."가 나옵니다.
12. (선택) 브라우저 개발자 도구의 Network 탭에서 Offline으로 바꾸면 위쪽에 연결 끊김 안내가 나오고, 저장하면 "서버에 연결할 수 없습니다"라는 실패 안내가 나오며 데이터는 바뀌지 않습니다.

## 시연 데이터

2026-12-12에 계정 A에 넣은 데이터입니다. 채점하면서 바꿔도 됩니다. 다음 복습일이 지난 문제는 오늘의 복습에 "N일 지남"으로 나옵니다.

| 문제 | 상태 | 다음 복습일 | 태그 | 비고 |
|---|---|---|---|---|
| 백준 1260 DFS와 BFS | 숙달 | 없음 | 그래프, 탐색 | 수정 화면에서 메모만 고칠 수 있음 |
| 백준 2606 바이러스 | 복습 중 | 2026-12-15 | 그래프 | 최근 두 기록이 혼자 해결이라 숙달로 표시할 수 있음 |
| 프로그래머스 42576 완주하지 못한 선수 | 복습 중 | 2026-12-11 | 해시 | |
| 백준 1463 1로 만들기 | 해결 | 2026-12-13 | DP | 메모 있음 |
| 백준 11053 가장 긴 증가하는 부분 수열 | 해결 | 2026-12-13 | DP | |
| 백준 2178 미로 탐색 | 해결 | 2026-12-13 | 그래프, 탐색 | 메모 있음 |
| Codeforces 71A Way Too Long Words | 해결 | 2026-12-13 | 문자열, 구현 | |
| Codeforces 4A Watermelon | 미해결 | 없음 | 수학 | 기록 없음 |
| 프로그래머스 42586 기능개발 | 미해결 | 없음 | 스택, 큐 | 기록 없음 |

- 문제집: "그래프 기초"(공개, 백준 2178·2606·1260), "다시 풀 문제"(비공개, 프로그래머스 42576)
- 설정: 풀이 결과 기반
- 계정 B에는 문제와 문제집이 없고, 계정 A의 공개 문제집 "그래프 기초"를 읽을 수 있습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [docs/architecture.md](docs/architecture.md) | 서비스 구성도, 코드 층 구조, 화면 흐름 |
| [docs/data-and-rules.md](docs/data-and-rules.md) | Firestore 데이터 구조, 접근 권한 표, Security Rules |
| [docs/patterns.md](docs/patterns.md) | 디자인 패턴 9종의 적용 기록 |
| [docs/verification.md](docs/verification.md) | 검증 6종의 수행 기록 |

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

JCloud VM의 Nginx가 빌드 결과(`dist/`)를 정적 파일로 내려 줍니다. 서버 코드는 없고, 로그인과 데이터 요청은 브라우저가 Firebase로 직접 보냅니다([docs/architecture.md](docs/architecture.md)).

- 배포 주소: <http://s.jedutools.io:23137/> (2026-12-12 배포)
- JCloud VM에는 전용 공인 IP가 없습니다. 공용 주소 `s.jedutools.io`의 포트가 VM의 내부 포트로 연결됩니다(포트 포워딩). 연결된 포트는 JCloud 인스턴스 세부 정보의 "접속 주소"에서 확인합니다. 이 서비스는 VM의 80번 포트(Nginx)가 공인 포트 23137로 연결되어 있어서 주소에 `:23137`이 붙습니다.
- SSH도 같은 방식으로 연결됩니다. 아래 명령의 `<SSH 공인 포트>`에는 "접속 주소"에서 SSH 내부 포트에 연결된 공인 포트를, `<서버 주소>`에는 `s.jedutools.io`를 넣습니다.

### 처음 한 번: 서버 준비

Ubuntu VM의 SSH 터미널에서 실행합니다. 서버에는 Node.js가 필요 없습니다.

```bash
sudo apt update
sudo apt install -y nginx curl nano ufw
sudo systemctl enable --now nginx
sudo mkdir -p /var/www/algo-review
sudo chown -R $USER:$USER /var/www/algo-review
```

PC에서 Nginx 설정 파일 [deploy/nginx-algo-review.conf](deploy/nginx-algo-review.conf)를 서버의 홈 폴더로 올립니다. `<SSH 공인 포트>`, `<키 파일>`, `<사용자>`, `<서버 주소>`는 각자의 값으로 바꿉니다. scp는 Git Bash와 PowerShell에서 모두 실행됩니다.

```bash
scp -P <SSH 공인 포트> -i "<키 파일>" deploy/nginx-algo-review.conf "<사용자>@<서버 주소>:~/"
```

서버에서 이 설정을 기본 사이트 대신 켭니다. 이 설정은 `/assets/` 밖의 주소에서 파일이 없으면 `index.html`을 돌려주므로, `/problems/boj-1000` 같은 주소에서 새로고침해도 화면이 나옵니다.

```bash
sudo cp ~/nginx-algo-review.conf /etc/nginx/sites-available/algo-review
sudo ln -s /etc/nginx/sites-available/algo-review /etc/nginx/sites-enabled/algo-review
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

방화벽(UFW)은 SSH가 쓰는 포트를 먼저 허용한 뒤 켭니다. 순서가 바뀌면 SSH 접속이 끊길 수 있습니다. JCloud VM의 sshd는 22번이 아닌 포트에서 접속을 받을 수 있으므로, 첫 줄로 sshd가 듣는 포트를 확인해 둘째 줄의 `<SSH 내부 포트>`에 넣습니다. JCloud 보안 그룹의 수신 규칙에서도 이 포트와 80번이 허용되어 있어야 합니다.

```bash
sudo ss -tlnp | grep sshd
sudo ufw allow <SSH 내부 포트>/tcp
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

### 배포할 때마다: 빌드와 올리기

PC에서 빌드한 뒤 `dist` 안의 파일을 `/var/www/algo-review/` 바로 아래로 올립니다(`dist` 폴더째가 아니라 `dist/.`).

```bash
npm run build
scp -P <SSH 공인 포트> -i "<키 파일>" -r dist/. "<사용자>@<서버 주소>:/var/www/algo-review/"
```

`~/.ssh/config`에 서버를 `Host`로 등록해 두었다면 `scp -r dist/. <Host 이름>:/var/www/algo-review/`처럼 줄여 쓸 수 있습니다. scp는 이전 빌드의 `assets` 파일을 지우지 않습니다. 새 `index.html`은 새 파일만 가리키므로 동작에는 문제가 없습니다.

올린 뒤 Git Bash에서 응답을 확인합니다(PowerShell에서는 `curl` 대신 `curl.exe`). 확인한 결과는 [docs/verification.md](docs/verification.md)에 있습니다.

```bash
curl -I http://s.jedutools.io:23137/                        # 200, Cache-Control: no-cache
curl -I http://s.jedutools.io:23137/problems/boj-1000       # 200 (index.html)
curl -I http://s.jedutools.io:23137/assets/no-such-file.js  # 404
```
