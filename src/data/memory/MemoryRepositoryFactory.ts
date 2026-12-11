import type { Problem } from '../../domain/problem/problem.ts'
import type { ProblemSet } from '../../domain/problemSet/problemSet.ts'
import type { ProblemRepository, ProblemSetRepository, SettingsRepository } from '../../domain/ports.ts'
import type { ScheduleType } from '../../domain/review/schedule.ts'
import type { RepositoryFactory } from '../RepositoryFactory.ts'
import MemoryProblemRepository from './MemoryProblemRepository.ts'
import MemoryProblemSetRepository from './MemoryProblemSetRepository.ts'
import MemorySettingsRepository from './MemorySettingsRepository.ts'

// 테스트에서 쓰는 저장소 묶음입니다. Firestore의 users/{uid} 경로처럼 사용자마다 데이터를 따로 두고,
// 문제집은 problemSets 컬렉션처럼 모든 사용자가 함께 씁니다.
class MemoryRepositoryFactory implements RepositoryFactory {
  private readonly problemsByUser = new Map<string, Map<string, Problem>>()
  private readonly settings = new Map<string, ScheduleType>()
  private readonly problemSets = new Map<string, ProblemSet>()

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

  createProblemSetRepository(uid: string): ProblemSetRepository {
    return new MemoryProblemSetRepository(this.problemSets, uid)
  }
}

export default MemoryRepositoryFactory
