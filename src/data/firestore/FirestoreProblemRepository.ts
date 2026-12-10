import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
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
import {
  makeProblemKey,
  type Problem,
  type ProblemChanges,
  type ProblemInput,
  type Review,
} from '../../domain/problem/problem.ts'
import type { ReviewChanges } from '../../domain/problem/problemRules.ts'
import type { ProblemRepository } from '../../domain/ports.ts'

// 연결이 끊겼을 때 캐시에 남은 값이나 빈 목록을 사실처럼 보여 주지 않도록 서버에서만 읽습니다.
class FirestoreProblemRepository implements ProblemRepository {
  private readonly problems: CollectionReference

  constructor(uid: string) {
    this.problems = collection(FirebaseClient.getInstance().db, 'users', uid, 'problems')
  }

  async create(input: ProblemInput): Promise<'created' | 'duplicate'> {
    const ref = doc(this.problems, makeProblemKey(input.platform, input.number))
    const snapshot = await getDocFromServer(ref)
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
    const snapshot = await getDocsFromServer(query(this.problems, orderBy('createdAt', 'desc')))
    // 서버 시각이 아직 정해지지 않은 문서도 읽을 수 있도록 예상 시각을 받습니다.
    return snapshot.docs.map((document) => toProblem(document.id, document.data({ serverTimestamps: 'estimate' })))
  }

  async findDue(before: Date): Promise<Problem[]> {
    const snapshot = await getDocsFromServer(
      query(this.problems, where('nextReviewAt', '<', Timestamp.fromDate(before)), orderBy('nextReviewAt')),
    )
    return snapshot.docs.map((document) => toProblem(document.id, document.data({ serverTimestamps: 'estimate' })))
  }

  async findByKey(key: string): Promise<Problem | null> {
    const snapshot = await getDocFromServer(doc(this.problems, key))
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
      nextReviewAt: toTimestamp(changes.nextReviewAt),
      reviews: changes.reviews.map(toReviewData),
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

  // Rules가 등록일을 요청 시각과 같게 요구하므로 등록일은 다시 만든 시각이 됩니다.
  async restore(problem: Problem): Promise<void> {
    await setDoc(doc(this.problems, problem.key), {
      platform: problem.platform,
      number: problem.number,
      title: problem.title,
      tags: problem.tags,
      memo: problem.memo,
      state: problem.state,
      step: problem.step,
      nextReviewAt: toTimestamp(problem.nextReviewAt),
      reviews: problem.reviews.map(toReviewData),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
}

function toTimestamp(date: Date | null): Timestamp | null {
  return date ? Timestamp.fromDate(date) : null
}

// 배열 안에는 serverTimestamp()를 쓸 수 없어 기기 시각을 그대로 저장합니다.
function toReviewData(review: Review): DocumentData {
  return {
    result: review.result,
    minutes: review.minutes,
    reviewedAt: Timestamp.fromDate(review.reviewedAt),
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
