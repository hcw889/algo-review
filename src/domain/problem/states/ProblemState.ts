import type { ProblemStateName, Review, ReviewResult } from '../problem.ts'
import type { ReviewScheduleStrategy } from '../../review/schedule/ReviewScheduleStrategy.ts'

// 복습을 기록한 뒤에 바뀔 상태와 간격 단계입니다.
export interface ReviewTransition {
  state: ProblemStateName
  step: number
}

// 문제 상태 하나가 허용하는 일과 기록한 뒤의 다음 상태를 정합니다. 상태마다 이 모양을 따르는 클래스가 있습니다.
export interface ProblemState {
  canRecordReview(): boolean
  // 메모 말고 제목과 태그도 고칠 수 있는지 정합니다.
  canEditDetails(): boolean
  canMarkMastered(reviews: Review[]): boolean
  // 지운 뒤 실행 취소로 다시 만들 수 있는지 정합니다.
  canUndoDelete(): boolean
  afterReview(result: ReviewResult, step: number, schedule: ReviewScheduleStrategy): ReviewTransition
}
