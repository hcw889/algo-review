import type { RepositoryFactory } from '../data/RepositoryFactory.ts'
import FirestoreRepositoryFactory from '../data/firestore/FirestoreRepositoryFactory.ts'

// 앱이 쓸 저장소 묶음을 이곳 한 군데에서 고릅니다. 테스트에서는 MemoryRepositoryFactory를 씁니다.
export const repositoryFactory: RepositoryFactory = new FirestoreRepositoryFactory()
