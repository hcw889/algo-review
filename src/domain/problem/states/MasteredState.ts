import type { ProblemState, ReviewTransition } from './ProblemState.ts'

// 숙달된 문제는 더 복습하지 않고 메모만 고칠 수 있습니다.
class MasteredState implements ProblemState {
  canRecordReview(): boolean {
    return false
  }

  canEditDetails(): boolean {
    return false
  }

  canMarkMastered(): boolean {
    return false
  }

  afterReview(): ReviewTransition {
    throw new Error('숙달된 문제는 더 복습하지 않습니다.')
  }
}

export default MasteredState
