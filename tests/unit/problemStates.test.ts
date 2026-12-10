import { describe, expect, it } from 'vitest'
import type { Problem, ProblemStateName, Review, ReviewResult } from '../../src/domain/problem/problem.ts'
import { applyReview } from '../../src/domain/problem/problemRules.ts'
import MasteredState from '../../src/domain/problem/states/MasteredState.ts'
import type { ProblemState } from '../../src/domain/problem/states/ProblemState.ts'
import ReviewingState from '../../src/domain/problem/states/ReviewingState.ts'
import SolvedState from '../../src/domain/problem/states/SolvedState.ts'
import UnsolvedState from '../../src/domain/problem/states/UnsolvedState.ts'
import { stateOf } from '../../src/domain/problem/states/problemStates.ts'
import FixedIntervalStrategy from '../../src/domain/review/schedule/FixedIntervalStrategy.ts'
import ResultBasedStrategy from '../../src/domain/review/schedule/ResultBasedStrategy.ts'

const fixed = new FixedIntervalStrategy()
const resultBased = new ResultBasedStrategy()
const reviewedAt = new Date(2026, 11, 10, 9, 0)

function makeReviews(results: ReviewResult[]): Review[] {
  return results.map((result) => ({ result, minutes: 10, reviewedAt }))
}

function makeProblem(state: ProblemStateName, results: ReviewResult[]): Problem {
  return {
    key: 'boj-1000',
    platform: 'boj',
    number: '1000',
    title: 'A+B',
    tags: [],
    memo: '',
    state,
    step: 1,
    nextReviewAt: null,
    reviews: makeReviews(results),
    createdAt: reviewedAt,
    updatedAt: reviewedAt,
  }
}

function allStates(): ProblemState[] {
  return [new UnsolvedState(), new SolvedState(), new ReviewingState(), new MasteredState()]
}

describe('stateOf', () => {
  it('저장된 상태 이름에 맞는 상태 객체를 주고, 같은 상태는 같은 객체를 함께 쓴다', () => {
    expect(stateOf(makeProblem('unsolved', []))).toBeInstanceOf(UnsolvedState)
    expect(stateOf(makeProblem('solved', ['self']))).toBeInstanceOf(SolvedState)
    expect(stateOf(makeProblem('reviewing', ['self', 'self']))).toBeInstanceOf(ReviewingState)
    expect(stateOf(makeProblem('mastered', ['self', 'self']))).toBeInstanceOf(MasteredState)
    expect(stateOf(makeProblem('reviewing', []))).toBe(stateOf(makeProblem('reviewing', ['hint'])))
  })
})

describe('상태마다 허용하는 일', () => {
  it('숙달 상태만 기록과 메모 외 수정을 막는다', () => {
    expect(allStates().map((state) => state.canRecordReview())).toEqual([true, true, true, false])
    expect(allStates().map((state) => state.canEditDetails())).toEqual([true, true, true, false])
  })

  it('숙달로 바꿀 수 있는 상태는 복습 중뿐이고, 최근 두 기록이 혼자 해결이어야 한다', () => {
    const twoSelf = makeReviews(['self', 'self'])
    expect(allStates().map((state) => state.canMarkMastered(twoSelf))).toEqual([false, false, true, false])
    expect(new ReviewingState().canMarkMastered(makeReviews(['self', 'hint']))).toBe(false)
  })
})

describe('기록한 뒤의 다음 상태', () => {
  it('미해결은 실패하면 그대로이고, 실패가 아니면 해결이 되며 간격은 첫 단계다', () => {
    const unsolved = new UnsolvedState()
    expect(unsolved.afterReview('fail')).toEqual({ state: 'unsolved', step: 0 })
    expect(unsolved.afterReview('solution')).toEqual({ state: 'solved', step: 0 })
  })

  it('해결과 복습 중은 복습 중이 되고, 간격 단계는 복습 방식으로 정한다', () => {
    expect(new SolvedState().afterReview('fail', 0, fixed)).toEqual({ state: 'reviewing', step: 1 })
    expect(new ReviewingState().afterReview('fail', 2, resultBased)).toEqual({ state: 'reviewing', step: 0 })
    expect(new ReviewingState().afterReview('hint', 2, resultBased)).toEqual({ state: 'reviewing', step: 2 })
  })

  it('숙달 상태는 기록을 받지 않는다', () => {
    const mastered = makeProblem('mastered', ['self', 'self'])
    const [review] = makeReviews(['self'])
    expect(() => applyReview(mastered, review, fixed)).toThrow('숙달된 문제는 더 복습하지 않습니다.')
  })
})
