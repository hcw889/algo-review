import type { ScheduleType } from '../../domain/review/schedule.ts'
import type { SettingsRepository } from '../../domain/ports.ts'

class MemorySettingsRepository implements SettingsRepository {
  private readonly settings: Map<string, ScheduleType>
  private readonly uid: string

  constructor(settings: Map<string, ScheduleType>, uid: string) {
    this.settings = settings
    this.uid = uid
  }

  // Firestore 저장소처럼 저장한 적이 없으면 고정 간격으로 봅니다.
  async getScheduleType(): Promise<ScheduleType> {
    return this.settings.get(this.uid) ?? 'fixed'
  }

  async saveScheduleType(scheduleType: ScheduleType): Promise<void> {
    this.settings.set(this.uid, scheduleType)
  }
}

export default MemorySettingsRepository
