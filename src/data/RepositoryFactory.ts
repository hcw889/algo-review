import type { ProblemRepository, ProblemSetRepository, SettingsRepository } from '../domain/ports.ts'

// 한 사용자의 저장소 묶음(문제, 설정, 문제집)을 함께 만듭니다. Firestore용과 메모리용 팩토리가 이 모양을 따릅니다.
export interface RepositoryFactory {
  createProblemRepository(uid: string): ProblemRepository
  createSettingsRepository(uid: string): SettingsRepository
  createProblemSetRepository(uid: string): ProblemSetRepository
}
