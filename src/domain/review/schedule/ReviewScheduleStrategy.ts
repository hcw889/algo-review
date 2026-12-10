import type { ReviewResult } from '../../problem/problem.ts'

// 복습을 기록할 때 다음 간격 단계(0~4)를 정하는 방식입니다. 설정에서 고른 방식의 객체가 쓰입니다.
export interface ReviewScheduleStrategy {
  nextStep(step: number, result: ReviewResult): number
}
