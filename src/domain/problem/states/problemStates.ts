import type { Problem } from '../problem.ts'
import MasteredState from './MasteredState.ts'
import type { ProblemState } from './ProblemState.ts'
import ReviewingState from './ReviewingState.ts'
import SolvedState from './SolvedState.ts'
import UnsolvedState from './UnsolvedState.ts'

// 상태 객체는 문제마다 다른 값을 갖지 않으므로 상태마다 하나만 만들어 함께 씁니다.
const STATES = {
  unsolved: new UnsolvedState(),
  solved: new SolvedState(),
  reviewing: new ReviewingState(),
  mastered: new MasteredState(),
}

// 문제에는 상태 이름이 저장되어 있으므로 그 이름으로 상태 객체를 찾습니다.
export function stateOf(problem: Problem): ProblemState {
  return STATES[problem.state]
}
