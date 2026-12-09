import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore'
import FirebaseClient from '../firebase/FirebaseClient.ts'
import { makeProblemKey, type Problem, type ProblemChanges, type ProblemInput } from '../../domain/problem/problem.ts'
import type { ReviewChanges } from '../../domain/problem/problemRules.ts'

function problemsCollection(uid: string) {
  return collection(FirebaseClient.getInstance().db, 'users', uid, 'problems')
}

// 같은 문제가 이미 있으면 저장하지 않고 'duplicate'를 돌려줍니다.
export async function createProblem(uid: string, input: ProblemInput): Promise<'created' | 'duplicate'> {
  const ref = doc(problemsCollection(uid), makeProblemKey(input.platform, input.number))
  const snapshot = await getDoc(ref)
  if (snapshot.exists()) {
    return 'duplicate'
  }

  await setDoc(ref, {
    platform: input.platform,
    number: input.number,
    title: input.title,
    tags: input.tags,
    memo: input.memo,
    state: 'unsolved',
    step: 0,
    nextReviewAt: null,
    reviews: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return 'created'
}

export async function fetchProblems(uid: string): Promise<Problem[]> {
  const snapshot = await getDocs(query(problemsCollection(uid), orderBy('createdAt', 'desc')))
  // 서버 시각이 아직 정해지지 않은 문서도 읽을 수 있도록 예상 시각을 받습니다.
  return snapshot.docs.map((document) => toProblem(document.id, document.data({ serverTimestamps: 'estimate' })))
}

// 다음 복습일이 before보다 앞인 문제를 다음 복습일 순으로 가져옵니다.
export async function fetchDueProblems(uid: string, before: Date): Promise<Problem[]> {
  const snapshot = await getDocs(
    query(problemsCollection(uid), where('nextReviewAt', '<', Timestamp.fromDate(before)), orderBy('nextReviewAt')),
  )
  return snapshot.docs.map((document) => toProblem(document.id, document.data({ serverTimestamps: 'estimate' })))
}

// 문서가 없으면 null을 돌려줍니다.
export async function fetchProblem(uid: string, key: string): Promise<Problem | null> {
  const snapshot = await getDoc(doc(problemsCollection(uid), key))
  if (!snapshot.exists()) {
    return null
  }
  return toProblem(snapshot.id, snapshot.data({ serverTimestamps: 'estimate' }))
}

export async function updateProblem(uid: string, key: string, changes: ProblemChanges): Promise<void> {
  await updateDoc(doc(problemsCollection(uid), key), {
    title: changes.title,
    tags: changes.tags,
    memo: changes.memo,
    updatedAt: serverTimestamp(),
  })
}

export async function saveReview(uid: string, key: string, changes: ReviewChanges): Promise<void> {
  await updateDoc(doc(problemsCollection(uid), key), {
    state: changes.state,
    step: changes.step,
    nextReviewAt: Timestamp.fromDate(changes.nextReviewAt),
    // 배열 안에는 serverTimestamp()를 쓸 수 없어 기기 시각을 그대로 저장합니다.
    reviews: changes.reviews.map((review) => ({
      result: review.result,
      minutes: review.minutes,
      reviewedAt: Timestamp.fromDate(review.reviewedAt),
    })),
    updatedAt: serverTimestamp(),
  })
}

// 숙달된 문제는 더 복습하지 않으므로 다음 복습일을 비웁니다.
export async function markMastered(uid: string, key: string): Promise<void> {
  await updateDoc(doc(problemsCollection(uid), key), {
    state: 'mastered',
    nextReviewAt: null,
    updatedAt: serverTimestamp(),
  })
}

// 복습 기록은 문서 안의 배열이라 문서와 함께 지워집니다.
export async function deleteProblem(uid: string, key: string): Promise<void> {
  await deleteDoc(doc(problemsCollection(uid), key))
}

function toProblem(key: string, data: DocumentData): Problem {
  return {
    key,
    platform: data.platform,
    number: data.number,
    title: data.title,
    tags: data.tags,
    memo: data.memo,
    state: data.state,
    step: data.step,
    nextReviewAt: data.nextReviewAt ? data.nextReviewAt.toDate() : null,
    reviews: data.reviews.map((review: DocumentData) => ({
      result: review.result,
      minutes: review.minutes,
      reviewedAt: review.reviewedAt.toDate(),
    })),
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate(),
  }
}
