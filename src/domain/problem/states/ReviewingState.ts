import type { Review, ReviewResult } from '../problem.ts'
import type { ReviewScheduleStrategy } from '../../review/schedule/ReviewScheduleStrategy.ts'
import type { ProblemState, ReviewTransition } from './ProblemState.ts'

// 복습하고 있는 문제입니다. 숙달로 바꿀 수 있는 상태는 이 상태뿐입니다.
class ReviewingState implements ProblemState {
  canRecordReview(): boolean {
    return true
  }

  canEditDetails(): boolean {
    return true
  }

  // 최근 두 기록이 모두 혼자 해결일 때만 숙달로 표시할 수 있습니다.
  canMarkMastered(reviews: Review[]): boolean {
    return (
      reviews.length >= 2 &&
      reviews[reviews.length - 1].result === 'self' &&
      reviews[reviews.length - 2].result === 'self'
    )
  }

  canUndoDelete(): boolean {
    return true
  }

  afterReview(result: ReviewResult, step: number, schedule: ReviewScheduleStrategy): ReviewTransition {
    return { state: 'reviewing', step: schedule.nextStep(step, result) }
  }
}

export default ReviewingState
