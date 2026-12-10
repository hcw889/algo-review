import { describe, expect, it } from 'vitest'
import type { Problem, ProblemStateName, Review, ReviewResult } from '../../src/domain/problem/problem.ts'
import {
  applyReview,
  canEditDetails,
  canMarkMastered,
  canRecordReview,
} from '../../src/domain/problem/problemRules.ts'
import FixedIntervalStrategy from '../../src/domain/review/schedule/FixedIntervalStrategy.ts'
import ResultBasedStrategy from '../../src/domain/review/schedule/ResultBasedStrategy.ts'

const fixed = new FixedIntervalStrategy()
const resultBased = new ResultBasedStrategy()
const reviewedAt = new Date(2026, 11, 9, 23, 50)

function review(result: ReviewResult): Review {
  return { result, minutes: 10, reviewedAt }
}

function makeProblem(state: ProblemStateName, step: number, results: ReviewResult[]): Problem {
  return {
    key: 'boj-1000',
    platform: 'boj',
    number: '1000',
    title: 'A+B',
    tags: [],
    memo: '',
    state,
    step,
    nextReviewAt: null,
    reviews: results.map(review),
    createdAt: reviewedAt,
    updatedAt: reviewedAt,
  }
}

describe('applyReview', () => {
  it('미해결 문제를 풀면 해결이 되고 1일 뒤에 다시 본다', () => {
    const changes = applyReview(makeProblem('unsolved', 0, []), review('self'), fixed)
    expect(changes.state).toBe('solved')
    expect(changes.step).toBe(0)
    expect(changes.nextReviewAt).toEqual(new Date(2026, 11, 10))
    expect(changes.reviews).toHaveLength(1)
  })

  it('미해결 문제에서 실패하면 미해결로 남고 1일 뒤에 다시 푼다', () => {
    const changes = applyReview(makeProblem('unsolved', 0, []), review('fail'), resultBased)
    expect(changes.state).toBe('unsolved')
    expect(changes.nextReviewAt).toEqual(new Date(2026, 11, 10))
  })

  it('해결한 문제를 복습하면 결과와 상관없이 복습 중이 된다', () => {
    const changes = applyReview(makeProblem('solved', 0, ['self']), review('fail'), fixed)
    expect(changes.state).toBe('reviewing')
    expect(changes.step).toBe(1)
    expect(changes.nextReviewAt).toEqual(new Date(2026, 11, 12))
  })

  it('복습 중인 문제는 복습 방식에 따라 간격 단계가 달라진다', () => {
    const problem = makeProblem('reviewing', 1, ['self', 'self'])
    expect(applyReview(problem, review('hint'), resultBased).step).toBe(1)
    expect(applyReview(problem, review('hint'), fixed).step).toBe(2)
    expect(applyReview(problem, review('fail'), resultBased).state).toBe('reviewing')
  })

  it('기존 기록 배열은 바꾸지 않고 새 배열에 기록을 더한다', () => {
    const problem = makeProblem('reviewing', 1, ['self', 'self'])
    const changes = applyReview(problem, review('hint'), resultBased)
    expect(problem.reviews).toHaveLength(2)
    expect(changes.reviews.map((item) => item.result)).toEqual(['self', 'self', 'hint'])
  })
})

describe('canMarkMastered', () => {
  it('복습 중이고 최근 두 기록이 혼자 해결이면 숙달로 표시할 수 있다', () => {
    expect(canMarkMastered(makeProblem('reviewing', 2, ['hint', 'self', 'self']))).toBe(true)
  })

  it('최근 두 기록 중 하나라도 혼자 해결이 아니면 표시할 수 없다', () => {
    expect(canMarkMastered(makeProblem('reviewing', 2, ['self', 'hint']))).toBe(false)
    expect(canMarkMastered(makeProblem('reviewing', 2, ['hint', 'self']))).toBe(false)
  })

  it('기록이 두 개보다 적거나 복습 중이 아니면 표시할 수 없다', () => {
    expect(canMarkMastered(makeProblem('reviewing', 1, ['self']))).toBe(false)
    expect(canMarkMastered(makeProblem('solved', 0, ['self', 'self']))).toBe(false)
    expect(canMarkMastered(makeProblem('mastered', 3, ['self', 'self']))).toBe(false)
  })
})

describe('숙달 잠금', () => {
  it('숙달된 문제는 복습을 기록하거나 메모 외 내용을 고칠 수 없다', () => {
    const mastered = makeProblem('mastered', 3, ['self', 'self'])
    expect(canRecordReview(mastered)).toBe(false)
    expect(canEditDetails(mastered)).toBe(false)
  })

  it('숙달되지 않은 문제는 기록과 수정을 할 수 있다', () => {
    const states: ProblemStateName[] = ['unsolved', 'solved', 'reviewing']
    for (const state of states) {
      expect(canRecordReview(makeProblem(state, 0, []))).toBe(true)
      expect(canEditDetails(makeProblem(state, 0, []))).toBe(true)
    }
  })
})
