import type { Problem } from '../../domain/problem/problem.ts'
import type { ProblemRepository, SettingsRepository } from '../../domain/ports.ts'
import type { ScheduleType } from '../../domain/review/schedule.ts'
import type { RepositoryFactory } from '../RepositoryFactory.ts'
import MemoryProblemRepository from './MemoryProblemRepository.ts'
import MemorySettingsRepository from './MemorySettingsRepository.ts'

// 테스트에서 쓰는 저장소 묶음입니다. Firestore의 users/{uid} 경로처럼 사용자마다 데이터를 따로 둡니다.
class MemoryRepositoryFactory implements RepositoryFactory {
  private readonly problemsByUser = new Map<string, Map<string, Problem>>()
  private readonly settings = new Map<string, ScheduleType>()

  createProblemRepository(uid: string): ProblemRepository {
    let problems = this.problemsByUser.get(uid)
    if (!problems) {
      problems = new Map<string, Problem>()
      this.problemsByUser.set(uid, problems)
    }
    return new MemoryProblemRepository(problems)
  }

  createSettingsRepository(uid: string): SettingsRepository {
    return new MemorySettingsRepository(this.settings, uid)
  }
}

export default MemoryRepositoryFactory
