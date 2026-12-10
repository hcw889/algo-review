import type { ScheduleType } from '../../domain/review/schedule.ts'
import type { SettingsRepository } from '../../domain/ports.ts'
import { offlineError } from './offlineError.ts'

// OnlineOnlyProblemRepository와 같은 이유로, 설정 저장도 연결이 끊겨 있으면 보내지 않습니다.
class OnlineOnlySettingsRepository implements SettingsRepository {
  private readonly inner: SettingsRepository
  private readonly isOnline: () => boolean

  constructor(inner: SettingsRepository, isOnline: () => boolean) {
    this.inner = inner
    this.isOnline = isOnline
  }

  getScheduleType(): Promise<ScheduleType> {
    return this.inner.getScheduleType()
  }

  async saveScheduleType(scheduleType: ScheduleType): Promise<void> {
    if (!this.isOnline()) {
      throw offlineError()
    }
    return this.inner.saveScheduleType(scheduleType)
  }
}

export default OnlineOnlySettingsRepository
