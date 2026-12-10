import type { ScheduleType } from '../schedule.ts'
import FixedIntervalStrategy from './FixedIntervalStrategy.ts'
import ResultBasedStrategy from './ResultBasedStrategy.ts'
import type { ReviewScheduleStrategy } from './ReviewScheduleStrategy.ts'

// 방식 객체는 문제나 사용자마다 다른 값을 갖지 않으므로 방식마다 하나만 만들어 함께 씁니다.
const STRATEGIES = {
  fixed: new FixedIntervalStrategy(),
  result: new ResultBasedStrategy(),
}

// 설정에 저장된 방식 이름으로 간격 계산 객체를 고릅니다.
export function strategyFor(scheduleType: ScheduleType): ReviewScheduleStrategy {
  return STRATEGIES[scheduleType]
}
