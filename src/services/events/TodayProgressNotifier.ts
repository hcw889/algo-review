import { countDueToday } from '../../domain/problem/problemStats.ts'
import type { ShowNotice, StudyEvent, StudyObserver } from './StudyEvent.ts'

class TodayProgressNotifier implements StudyObserver {
  private readonly show: ShowNotice

  constructor(show: ShowNotice) {
    this.show = show
  }

  update(event: StudyEvent): void {
    if (event.type !== 'reviewRecorded') {
      return
    }
    const left = countDueToday(event.problems, event.review.reviewedAt)
    if (left === 0) {
      this.show('오늘 복습할 문제를 모두 마쳤습니다.')
      return
    }
    this.show(`오늘 복습할 문제가 ${left}개 남았습니다.`)
  }
}

export default TodayProgressNotifier
