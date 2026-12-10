import { nextReviewDate } from '../review/schedule.ts'
import type { ReviewScheduleStrategy } from '../review/schedule/ReviewScheduleStrategy.ts'
import type { Problem, ProblemStateName, Review } from './problem.ts'
import { stateOf } from './states/problemStates.ts'

export interface ReviewChanges {
  state: ProblemStateName
  step: number
  // 첫 기록을 실행 취소하면 다음 복습일이 없던 때로 돌아가므로 비어 있을 수 있습니다.
  nextReviewAt: Date | null
  reviews: Review[]
}

// 상태마다 다른 규칙은 문제의 지금 상태 객체에 맡깁니다.
export function canRecordReview(problem: Problem): boolean {
  return stateOf(problem).canRecordReview()
}

export function canEditDetails(problem: Problem): boolean {
  return stateOf(problem).canEditDetails()
}

export function canMarkMastered(problem: Problem): boolean {
  return stateOf(problem).canMarkMastered(problem.reviews)
}

export function canUndoDelete(problem: Problem): boolean {
  return stateOf(problem).canUndoDelete()
}

// 다음 상태와 간격 단계는 지금 상태가 정하고, 다음 복습일과 기록 목록은 어느 상태에서나 같은 방식으로 만듭니다.
export function applyReview(problem: Problem, review: Review, schedule: ReviewScheduleStrategy): ReviewChanges {
  const next = stateOf(problem).afterReview(review.result, problem.step, schedule)
  return {
    state: next.state,
    step: next.step,
    nextReviewAt: nextReviewDate(review.reviewedAt, next.step),
    reviews: [...problem.reviews, review],
  }
}
