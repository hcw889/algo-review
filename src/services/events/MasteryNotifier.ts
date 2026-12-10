import { problemLabel } from '../../domain/problem/problem.ts'
import { canMarkMastered } from '../../domain/problem/problemRules.ts'
import { countByState } from '../../domain/problem/problemStats.ts'
import type { ShowNotice, StudyEvent, StudyObserver } from './StudyEvent.ts'

class MasteryNotifier implements StudyObserver {
  private readonly show: ShowNotice

  constructor(show: ShowNotice) {
    this.show = show
  }

  update(event: StudyEvent): void {
    if (event.type === 'reviewRecorded' && canMarkMastered(event.problem)) {
      this.show(`이제 숙달로 표시할 수 있습니다. (${problemLabel(event.problem)})`)
      return
    }
    if (event.type === 'problemMastered') {
      this.show(`숙달한 문제가 ${countByState(event.problems).mastered}개가 되었습니다.`)
    }
  }
}

export default MasteryNotifier
