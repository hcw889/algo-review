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
  type CollectionReference,
  type DocumentData,
} from 'firebase/firestore'
import FirebaseClient from '../firebase/FirebaseClient.ts'
import { makeProblemKey, type Problem, type ProblemChanges, type ProblemInput } from '../../domain/problem/problem.ts'
import type { ReviewChanges } from '../../domain/problem/problemRules.ts'
import type { ProblemRepository } from '../../domain/ports.ts'

class FirestoreProblemRepository implements ProblemRepository {
  private readonly problems: CollectionReference

  constructor(uid: string) {
    this.problems = collection(FirebaseClient.getInstance().db, 'users', uid, 'problems')
  }

  async create(input: ProblemInput): Promise<'created' | 'duplicate'> {
    const ref = doc(this.problems, makeProblemKey(input.platform, input.number))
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

  async findAll(): Promise<Problem[]> {
    const snapshot = await getDocs(query(this.problems, orderBy('createdAt', 'desc')))
    // 서버 시각이 아직 정해지지 않은 문서도 읽을 수 있도록 예상 시각을 받습니다.
    return snapshot.docs.map((document) => toProblem(document.id, document.data({ serverTimestamps: 'estimate' })))
  }

  async findDue(before: Date): Promise<Problem[]> {
    const snapshot = await getDocs(
      query(this.problems, where('nextReviewAt', '<', Timestamp.fromDate(before)), orderBy('nextReviewAt')),
    )
    return snapshot.docs.map((document) => toProblem(document.id, document.data({ serverTimestamps: 'estimate' })))
  }

  async findByKey(key: string): Promise<Problem | null> {
    const snapshot = await getDoc(doc(this.problems, key))
    if (!snapshot.exists()) {
      return null
    }
    return toProblem(snapshot.id, snapshot.data({ serverTimestamps: 'estimate' }))
  }

  async update(key: string, changes: ProblemChanges): Promise<void> {
    await updateDoc(doc(this.problems, key), {
      title: changes.title,
      tags: changes.tags,
      memo: changes.memo,
      updatedAt: serverTimestamp(),
    })
  }

  async saveReview(key: string, changes: ReviewChanges): Promise<void> {
    await updateDoc(doc(this.problems, key), {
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
  async markMastered(key: string): Promise<void> {
    await updateDoc(doc(this.problems, key), {
      state: 'mastered',
      nextReviewAt: null,
      updatedAt: serverTimestamp(),
    })
  }

  // 복습 기록은 문서 안의 배열이라 문서와 함께 지워집니다.
  async remove(key: string): Promise<void> {
    await deleteDoc(doc(this.problems, key))
  }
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

export default FirestoreProblemRepository
