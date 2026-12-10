import type { ReviewResult } from '../../problem/problem.ts'
import { LAST_STEP } from '../schedule.ts'
import type { ReviewScheduleStrategy } from './ReviewScheduleStrategy.ts'

// 혼자 해결하면 간격을 늘리고, 힌트를 봤으면 같은 간격에 머물고, 해설을 봤거나 실패하면 첫 간격으로 돌아갑니다.
class ResultBasedStrategy implements ReviewScheduleStrategy {
  nextStep(step: number, result: ReviewResult): number {
    if (result === 'self') {
      return Math.min(step + 1, LAST_STEP)
    }
    if (result === 'hint') {
      return step
    }
    return 0
  }
}

export default ResultBasedStrategy
