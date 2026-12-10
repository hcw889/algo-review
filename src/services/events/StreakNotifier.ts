import { calculateStreak, reviewCountOn } from '../../domain/review/streak.ts'
import type { ShowNotice, StudyEvent, StudyObserver } from './StudyEvent.ts'

// 같은 날 기록할 때마다 알리지 않도록 그날 첫 기록일 때만 연속 학습일을 알립니다.
class StreakNotifier implements StudyObserver {
  private readonly show: ShowNotice

  constructor(show: ShowNotice) {
    this.show = show
  }

  update(event: StudyEvent): void {
    if (event.type !== 'reviewRecorded') {
      return
    }
    const reviewedAt = event.review.reviewedAt
    if (reviewCountOn(event.problems, reviewedAt) !== 1) {
      return
    }
    const streak = calculateStreak(event.problems, reviewedAt)
    this.show(`오늘 첫 복습을 기록했습니다. 연속 학습 ${streak}일째입니다.`)
  }
}

export default StreakNotifier
