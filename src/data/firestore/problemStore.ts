import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from 'firebase/firestore'
import { db } from '../firebase/firebase.ts'
import { makeProblemKey, type Problem, type ProblemInput } from '../../domain/problem/problem.ts'

function problemsCollection(uid: string) {
  return collection(db, 'users', uid, 'problems')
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
