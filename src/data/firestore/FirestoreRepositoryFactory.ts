import type { ProblemRepository, SettingsRepository } from '../../domain/ports.ts'
import type { RepositoryFactory } from '../RepositoryFactory.ts'
import FirestoreProblemRepository from './FirestoreProblemRepository.ts'
import FirestoreSettingsRepository from './FirestoreSettingsRepository.ts'

// 실제 서비스에서 쓰는 저장소 묶음입니다. 데이터는 Firestore의 users/{uid} 아래에 저장됩니다.
class FirestoreRepositoryFactory implements RepositoryFactory {
  createProblemRepository(uid: string): ProblemRepository {
    return new FirestoreProblemRepository(uid)
  }

  createSettingsRepository(uid: string): SettingsRepository {
    return new FirestoreSettingsRepository(uid)
  }
}

export default FirestoreRepositoryFactory
