import StudyFacade from '../services/StudyFacade.ts'
import { repositoryFactory } from './repositories.ts'

// 화면은 이 함수로 얻은 StudyFacade만 부릅니다. 저장소 묶음은 repositories.ts에서 고른 것을 씁니다.
export function createStudyFacade(uid: string): StudyFacade {
  return new StudyFacade(repositoryFactory, uid)
}
