import type { ReviewResult } from '../problem.ts'
import { nextStep, type ScheduleType } from '../../review/schedule.ts'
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

  afterReview(result: ReviewResult, step: number, scheduleType: ScheduleType): ReviewTransition {
    return { state: 'reviewing', step: nextStep(scheduleType, step, result) }
  }
}

export default SolvedState
