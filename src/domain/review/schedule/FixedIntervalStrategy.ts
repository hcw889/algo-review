import { LAST_STEP } from '../schedule.ts'
import type { ReviewScheduleStrategy } from './ReviewScheduleStrategy.ts'

// 결과와 상관없이 다음 간격으로 갑니다.
class FixedIntervalStrategy implements ReviewScheduleStrategy {
  nextStep(step: number): number {
    return Math.min(step + 1, LAST_STEP)
  }
}

export default FixedIntervalStrategy
