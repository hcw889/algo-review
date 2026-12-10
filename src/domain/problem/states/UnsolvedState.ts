import type { ReviewResult } from '../problem.ts'
import type { ProblemState, ReviewTransition } from './ProblemState.ts'

// 아직 풀지 못한 문제입니다. 첫 풀이는 결과와 상관없이 1일 뒤에 다시 봅니다.
class UnsolvedState implements ProblemState {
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

  afterReview(result: ReviewResult): ReviewTransition {
    if (result === 'fail') {
      return { state: 'unsolved', step: 0 }
    }
    return { state: 'solved', step: 0 }
  }
}

export default UnsolvedState
