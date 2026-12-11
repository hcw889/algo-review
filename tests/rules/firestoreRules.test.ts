import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'

let testEnv: RulesTestEnvironment

// 규칙은 에뮬레이터가 firebase.json에 적힌 firestore.rules를 읽어 둔 것을 씁니다.
beforeAll(async () => {
  testEnv = await initializeTestEnvironment({ projectId: 'demo-algo-review' })
})

beforeEach(async () => {
  await testEnv.clearFirestore()
})

afterAll(async () => {
  await testEnv.cleanup()
})

// rules-unit-testing이 돌려주는 Firestore는 예전 방식(compat) 타입이라 모듈 방식 함수에 넘길 수 있게 바꿉니다.
function dbOf(context: RulesTestContext): Firestore {
  return context.firestore() as unknown as Firestore
}

function userA(): Firestore {
  return dbOf(testEnv.authenticatedContext('userA'))
}

function userB(): Firestore {
  return dbOf(testEnv.authenticatedContext('userB'))
}

function guest(): Firestore {
  return dbOf(testEnv.unauthenticatedContext())
}

const pastTime = Timestamp.fromDate(new Date(2026, 11, 1))
const problemPath = 'users/userA/problems/boj-1000'

function review(result: string, minutes = 10): DocumentData {
  return { result, minutes, reviewedAt: Timestamp.fromDate(new Date(2026, 11, 9)) }
}

// 앱이 등록할 때 보내는 것과 같은 필드 11개입니다. 등록일과 수정일은 요청 시각이어야 합니다.
function newProblem(changes: DocumentData = {}): DocumentData {
  return {
    platform: 'boj',
    number: '1000',
    title: 'A+B',
    tags: ['구현'],
    memo: '',
    state: 'unsolved',
    step: 0,
    nextReviewAt: null,
    reviews: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...changes,
  }
}

// 이미 저장되어 있던 문제입니다. 등록일과 수정일은 지난 시각입니다.
function savedProblem(changes: DocumentData = {}): DocumentData {
  return newProblem({ createdAt: pastTime, updatedAt: pastTime, ...changes })
}

// 숙달된 문제처럼 화면으로 바로 만들 수 없는 상태는 규칙을 끄고 미리 넣어 둡니다.
async function seed(path: string, data: DocumentData): Promise<void> {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(dbOf(context), path), data)
  })
}

describe('사용자 설정 문서 users/{uid}', () => {
  it('본인은 복습 방식을 저장하고 읽고 바꿀 수 있다', async () => {
    const settings = doc(userA(), 'users/userA')
    await assertSucceeds(setDoc(settings, { scheduleType: 'fixed', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
    await assertSucceeds(getDoc(settings))
    await assertSucceeds(updateDoc(settings, { scheduleType: 'result', updatedAt: serverTimestamp() }))
  })

  it('비로그인과 다른 사용자는 남의 설정을 읽지도 쓰지도 못한다', async () => {
    await seed('users/userA', { scheduleType: 'fixed', createdAt: pastTime, updatedAt: pastTime })
    await assertFails(getDoc(doc(guest(), 'users/userA')))
    await assertFails(getDoc(doc(userB(), 'users/userA')))
    await assertFails(updateDoc(doc(guest(), 'users/userA'), { scheduleType: 'result', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(userB(), 'users/userA'), { scheduleType: 'result', updatedAt: serverTimestamp() }))
  })

  it('정해진 복습 방식과 필드만 저장할 수 있다', async () => {
    const settings = doc(userA(), 'users/userA')
    await assertFails(setDoc(settings, { scheduleType: 'weekly', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
    await assertFails(
      setDoc(settings, { scheduleType: 'fixed', nickname: 'A', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
    )
  })
})

describe('문제 문서 접근 권한', () => {
  it('본인은 문제를 등록, 조회, 수정, 삭제할 수 있다', async () => {
    const problem = doc(userA(), problemPath)
    await assertSucceeds(setDoc(problem, newProblem()))
    await assertSucceeds(getDoc(problem))
    await assertSucceeds(updateDoc(problem, { title: 'A+B (수정)', tags: [], memo: '메모', updatedAt: serverTimestamp() }))
    await assertSucceeds(deleteDoc(problem))
  })

  it('비로그인은 문제를 읽지도, 등록하지도, 지우지도 못한다', async () => {
    await seed(problemPath, savedProblem())
    await assertFails(getDoc(doc(guest(), problemPath)))
    await assertFails(setDoc(doc(guest(), 'users/userA/problems/boj-2557'), newProblem({ number: '2557' })))
    await assertFails(deleteDoc(doc(guest(), problemPath)))
  })

  it('다른 사용자(계정 B)는 계정 A의 문제를 읽거나 바꾸거나 지울 수 없다', async () => {
    await seed(problemPath, savedProblem())
    await assertFails(getDoc(doc(userB(), problemPath)))
    await assertFails(updateDoc(doc(userB(), problemPath), { title: 'B가 바꾼 제목', updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(doc(userB(), problemPath)))
    await assertFails(setDoc(doc(userB(), 'users/userA/problems/boj-2557'), newProblem({ number: '2557' })))
    // 계정 B도 자기 문제는 등록할 수 있습니다.
    await assertSucceeds(setDoc(doc(userB(), 'users/userB/problems/boj-1000'), newProblem()))
  })
})

describe('문제 문서 서비스 규칙', () => {
  it('문서 ID는 플랫폼-번호와 같아야 하고, 번호는 플랫폼 형식을 따라야 한다', async () => {
    await assertFails(setDoc(doc(userA(), 'users/userA/problems/boj-9999'), newProblem()))
    await assertFails(setDoc(doc(userA(), 'users/userA/problems/boj-abc'), newProblem({ number: 'abc' })))
    await assertSucceeds(
      setDoc(doc(userA(), 'users/userA/problems/codeforces-1234A'), newProblem({ platform: 'codeforces', number: '1234A' })),
    )
  })

  it('필드가 빠지거나 더 있거나 길이를 넘으면 등록하지 못한다', async () => {
    const problem = doc(userA(), problemPath)
    const withoutMemo = newProblem()
    delete withoutMemo.memo
    await assertFails(setDoc(problem, withoutMemo))
    await assertFails(setDoc(problem, newProblem({ difficulty: 3 })))
    await assertFails(setDoc(problem, newProblem({ title: 'a'.repeat(101) })))
    await assertFails(setDoc(problem, newProblem({ tags: 'a,b,c,d,e,f,g,h,i,j,k'.split(',') })))
    await assertFails(setDoc(problem, newProblem({ memo: 'a'.repeat(2001) })))
  })

  it('숙달 상태로 새로 만들 수 없고, 등록일은 요청 시각이어야 한다', async () => {
    const problem = doc(userA(), problemPath)
    await assertFails(setDoc(problem, newProblem({ state: 'mastered' })))
    await assertFails(setDoc(problem, newProblem({ createdAt: pastTime })))
  })

  it('등록일, 플랫폼, 번호는 바꿀 수 없어 이미 있는 문제를 새로 등록하듯 덮어쓸 수 없다', async () => {
    await seed(problemPath, savedProblem({ memo: '원래 메모' }))
    const problem = doc(userA(), problemPath)
    await assertFails(updateDoc(problem, { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problem, { number: '1001', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(problem, newProblem()))
  })

  it('복습 기록은 마지막 기록의 결과와 걸린 시간을 검사한다', async () => {
    await seed(problemPath, savedProblem())
    const problem = doc(userA(), problemPath)
    const solved = { state: 'solved', step: 0, nextReviewAt: Timestamp.fromDate(new Date(2026, 11, 10)) }
    await assertFails(updateDoc(problem, { ...solved, reviews: [review('self', 601)], updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problem, { ...solved, reviews: [review('great')], updatedAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(problem, { ...solved, reviews: [review('self')], updatedAt: serverTimestamp() }))
  })

  it('숙달은 복습 중이고 최근 두 기록이 혼자 해결일 때만 바꿀 수 있다', async () => {
    const nextReviewAt = Timestamp.fromDate(new Date(2026, 11, 13))
    await seed('users/userA/problems/boj-1000', savedProblem({ state: 'reviewing', step: 1, nextReviewAt, reviews: [review('self'), review('self')] }))
    await seed('users/userA/problems/boj-1001', savedProblem({ number: '1001', state: 'reviewing', step: 1, nextReviewAt, reviews: [review('self'), review('hint')] }))
    await seed('users/userA/problems/boj-1002', savedProblem({ number: '1002', state: 'solved', step: 0, nextReviewAt, reviews: [review('self'), review('self')] }))
    const mastered = { state: 'mastered', nextReviewAt: null, updatedAt: serverTimestamp() }
    await assertSucceeds(updateDoc(doc(userA(), 'users/userA/problems/boj-1000'), mastered))
    await assertFails(updateDoc(doc(userA(), 'users/userA/problems/boj-1001'), mastered))
    await assertFails(updateDoc(doc(userA(), 'users/userA/problems/boj-1002'), mastered))
  })

  it('숙달된 문제는 메모만 고칠 수 있다', async () => {
    await seed(problemPath, savedProblem({ state: 'mastered', step: 2, reviews: [review('self'), review('self')] }))
    const problem = doc(userA(), problemPath)
    await assertSucceeds(updateDoc(problem, { memo: '숙달 후 메모', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problem, { title: '바꾼 제목', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problem, { reviews: [review('self'), review('self'), review('hint')], updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problem, { state: 'reviewing', updatedAt: serverTimestamp() }))
  })

  it('실행 취소에 쓰는 쓰기(첫 기록 되돌리기, 지운 문제 다시 만들기)는 허용한다', async () => {
    const solved = { state: 'solved', step: 0, nextReviewAt: Timestamp.fromDate(new Date(2026, 11, 10)), reviews: [review('self')] }
    await seed(problemPath, savedProblem(solved))
    const problem = doc(userA(), problemPath)
    await assertSucceeds(updateDoc(problem, { state: 'unsolved', step: 0, nextReviewAt: null, reviews: [], updatedAt: serverTimestamp() }))

    await assertSucceeds(deleteDoc(problem))
    await assertSucceeds(setDoc(problem, newProblem(solved)))
  })
})

const setPath = 'problemSets/set1'
const dfs = { platform: 'boj', number: '1260', title: 'DFS와 BFS' }

// 앱이 문제집을 만들 때 보내는 것과 같은 필드 6개입니다. 계정 A가 만든 공개 문제집입니다.
function newSet(changes: DocumentData = {}): DocumentData {
  return {
    ownerId: 'userA',
    title: '그래프 기초',
    isPublic: true,
    items: [dfs],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...changes,
  }
}

function savedSet(changes: DocumentData = {}): DocumentData {
  return newSet({ createdAt: pastTime, updatedAt: pastTime, ...changes })
}

describe('문제집 문서 접근 권한', () => {
  it('만든 사람은 문제집을 만들고, 읽고, 고치고, 지울 수 있다', async () => {
    const problemSet = doc(userA(), setPath)
    await assertSucceeds(setDoc(problemSet, newSet()))
    await assertSucceeds(getDoc(problemSet))
    const virus = { platform: 'boj', number: '2606', title: '바이러스' }
    await assertSucceeds(
      updateDoc(problemSet, { title: '그래프 심화', isPublic: false, items: [dfs, virus], updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(deleteDoc(problemSet))
  })

  it('공개 문제집은 로그인한 다른 사용자(계정 B)가 읽을 수 있지만 고치거나 지울 수 없다', async () => {
    await seed(setPath, savedSet())
    await assertSucceeds(getDoc(doc(userB(), setPath)))
    await assertFails(updateDoc(doc(userB(), setPath), { title: 'B가 바꾼 이름', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(userB(), setPath), { isPublic: false, updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(doc(userB(), setPath)))
    await assertFails(setDoc(doc(userB(), setPath), newSet({ ownerId: 'userB' })))
  })

  it('비공개 문제집은 만든 사람만 읽을 수 있다', async () => {
    await seed(setPath, savedSet({ isPublic: false }))
    await assertSucceeds(getDoc(doc(userA(), setPath)))
    await assertFails(getDoc(doc(userB(), setPath)))
  })

  it('비로그인은 공개 문제집도 읽지 못하고 만들지도 못한다', async () => {
    await seed(setPath, savedSet())
    await assertFails(getDoc(doc(guest(), setPath)))
    await assertFails(getDocs(query(collection(guest(), 'problemSets'), where('isPublic', '==', true))))
    await assertFails(setDoc(doc(guest(), 'problemSets/set2'), newSet()))
  })

  it('목록 쿼리는 공개된 것만 또는 내 것만 고르는 조건이 있을 때만 허용된다', async () => {
    await seed('problemSets/public', savedSet())
    await seed('problemSets/private', savedSet({ isPublic: false }))
    await assertSucceeds(getDocs(query(collection(userB(), 'problemSets'), where('isPublic', '==', true))))
    await assertSucceeds(getDocs(query(collection(userA(), 'problemSets'), where('ownerId', '==', 'userA'))))
    // 계정 A의 비공개 문제집이 섞일 수 있는 쿼리는 거절됩니다.
    await assertFails(getDocs(query(collection(userB(), 'problemSets'), where('ownerId', '==', 'userA'))))
    await assertFails(getDocs(collection(userB(), 'problemSets')))
  })

  it('없는 문제집을 읽으면 로그인한 사용자는 빈 결과를 받고, 비로그인은 거절된다', async () => {
    await assertSucceeds(getDoc(doc(userB(), 'problemSets/missing')))
    await assertFails(getDoc(doc(guest(), 'problemSets/missing')))
  })
})

describe('문제집 문서 서비스 규칙', () => {
  it('다른 사람을 만든 사람으로 적어서 만들 수 없다', async () => {
    await assertFails(setDoc(doc(userB(), 'problemSets/set2'), newSet()))
    await assertSucceeds(setDoc(doc(userB(), 'problemSets/set2'), newSet({ ownerId: 'userB' })))
  })

  it('이름, 담은 문제 수, 공개 여부, 필드, 만든 시각이 맞지 않으면 만들 수 없다', async () => {
    const problemSet = doc(userA(), setPath)
    const tooMany: DocumentData[] = []
    for (let number = 1000; number <= 1030; number += 1) {
      tooMany.push({ platform: 'boj', number: String(number), title: '문제' })
    }
    await assertFails(setDoc(problemSet, newSet({ title: '' })))
    await assertFails(setDoc(problemSet, newSet({ title: 'a'.repeat(51) })))
    await assertFails(setDoc(problemSet, newSet({ items: [] })))
    await assertFails(setDoc(problemSet, newSet({ items: tooMany })))
    await assertFails(setDoc(problemSet, newSet({ isPublic: 'yes' })))
    await assertFails(setDoc(problemSet, newSet({ likes: 0 })))
    await assertFails(setDoc(problemSet, newSet({ createdAt: pastTime })))
    await assertSucceeds(setDoc(problemSet, newSet({ title: 'a'.repeat(50), items: tooMany.slice(0, 30) })))
  })

  it('만든 사람과 만든 시각은 바꿀 수 없고, 고칠 때마다 수정 시각을 요청 시각으로 적어야 한다', async () => {
    await seed(setPath, savedSet())
    const problemSet = doc(userA(), setPath)
    await assertFails(updateDoc(problemSet, { ownerId: 'userB', updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problemSet, { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
    await assertFails(updateDoc(problemSet, { title: '이름만 바꿈' }))
    await assertSucceeds(updateDoc(problemSet, { title: '이름만 바꿈', updatedAt: serverTimestamp() }))
  })
})
