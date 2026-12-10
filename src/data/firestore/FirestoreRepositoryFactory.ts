import type { ProblemRepository, SettingsRepository } from '../../domain/ports.ts'
import type { RepositoryFactory } from '../RepositoryFactory.ts'
import OnlineOnlyProblemRepository from '../decorators/OnlineOnlyProblemRepository.ts'
import OnlineOnlySettingsRepository from '../decorators/OnlineOnlySettingsRepository.ts'
import FirestoreProblemRepository from './FirestoreProblemRepository.ts'
import FirestoreSettingsRepository from './FirestoreSettingsRepository.ts'

function isBrowserOnline(): boolean {
  return navigator.onLine
}

// 실제 서비스에서 쓰는 저장소 묶음입니다. 데이터는 Firestore의 users/{uid} 아래에 저장됩니다.
// 쓰기 전에 인터넷 연결을 확인하도록 Firestore 저장소를 감싸서 줍니다.
class FirestoreRepositoryFactory implements RepositoryFactory {
  createProblemRepository(uid: string): ProblemRepository {
    return new OnlineOnlyProblemRepository(new FirestoreProblemRepository(uid), isBrowserOnline)
  }

  createSettingsRepository(uid: string): SettingsRepository {
    return new OnlineOnlySettingsRepository(new FirestoreSettingsRepository(uid), isBrowserOnline)
  }
}

export default FirestoreRepositoryFactory
