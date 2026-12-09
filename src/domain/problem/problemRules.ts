import { nextReviewDate, nextStep, type ScheduleType } from '../review/schedule.ts'
import type { Problem, ProblemState, Review } from './problem.ts'

export interface ReviewChanges {
  state: ProblemState
  step: number
  nextReviewAt: Date
  reviews: Review[]
}

export function canRecordReview(problem: Problem): boolean {
  return problem.state !== 'mastered'
}

// 숙달된 문제는 메모만 고칠 수 있습니다.
export function canEditDetails(problem: Problem): boolean {
  return problem.state !== 'mastered'
}

// 복습 중이고 최근 두 기록이 모두 혼자 해결일 때만 숙달로 표시할 수 있습니다.
export function canMarkMastered(problem: Problem): boolean {
  const reviews = problem.reviews
  return (
    problem.state === 'reviewing' &&
    reviews.length >= 2 &&
    reviews[reviews.length - 1].result === 'self' &&
    reviews[reviews.length - 2].result === 'self'
  )
}

// 상태는 미해결 → 해결 → 복습 중 순서로만 바뀌고, 첫 풀이는 결과와 상관없이 1일 뒤에 다시 봅니다.
export function applyReview(problem: Problem, review: Review, scheduleType: ScheduleType): ReviewChanges {
  let state = problem.state
  let step = 0
  if (problem.state === 'unsolved') {
    if (review.result !== 'fail') {
      state = 'solved'
    }
  } else {
    if (problem.state === 'solved') {
      state = 'reviewing'
    }
    step = nextStep(scheduleType, problem.step, review.result)
  }

  return {
    state,
    step,
    nextReviewAt: nextReviewDate(review.reviewedAt, step),
    reviews: [...problem.reviews, review],
  }
}
