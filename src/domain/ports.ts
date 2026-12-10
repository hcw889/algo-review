import type { Problem, ProblemChanges, ProblemInput } from './problem/problem.ts'
import type { ReviewChanges } from './problem/problemRules.ts'
import type { ScheduleType } from './review/schedule.ts'

// 한 사용자의 문제를 다루는 저장소의 모양입니다. Firestore 저장소와 메모리 저장소가 같은 모양을 따릅니다.
export interface ProblemRepository {
  // 같은 문제가 이미 있으면 저장하지 않고 'duplicate'를 돌려줍니다.
  create(input: ProblemInput): Promise<'created' | 'duplicate'>
  // 최근에 등록한 문제부터 돌려줍니다.
  findAll(): Promise<Problem[]>
  // 다음 복습일이 before보다 앞인 문제를 다음 복습일 순으로 돌려줍니다.
  findDue(before: Date): Promise<Problem[]>
  findByKey(key: string): Promise<Problem | null>
  update(key: string, changes: ProblemChanges): Promise<void>
  saveReview(key: string, changes: ReviewChanges): Promise<void>
  markMastered(key: string): Promise<void>
  remove(key: string): Promise<void>
  // 실행 취소로 지운 문제를 다시 만듭니다. 등록일은 다시 만든 시각이 됩니다.
  restore(problem: Problem): Promise<void>
}

// 한 사용자의 설정을 다루는 저장소의 모양입니다.
export interface SettingsRepository {
  // 저장한 적이 없으면 고정 간격을 돌려줍니다.
  getScheduleType(): Promise<ScheduleType>
  saveScheduleType(scheduleType: ScheduleType): Promise<void>
}
