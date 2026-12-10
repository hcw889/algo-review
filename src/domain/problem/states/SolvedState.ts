import type { ReviewResult } from '../problem.ts'
import type { ReviewScheduleStrategy } from '../../review/schedule/ReviewScheduleStrategy.ts'
import type { ProblemState, ReviewTransition } from './ProblemState.ts'

// 처음 풀어 본 문제입니다. 다음 기록부터는 결과와 상관없이 복습 중이 됩니다.
class SolvedState implements ProblemState {
  canRecordReview(): boolean {
    return true
  }

  canEditDetails(): boolean {
    return true
  }

  canMarkMastered(): boolean {
    return false
  }

  canUndoDelete(): boolean {
    return true
  }

  afterReview(result: ReviewResult, step: number, schedule: ReviewScheduleStrategy): ReviewTransition {
    return { state: 'reviewing', step: schedule.nextStep(step, result) }
  }
}

export default SolvedState
