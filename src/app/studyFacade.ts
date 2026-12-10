import CommandHistory from '../services/commands/CommandHistory.ts'
import StudyFacade from '../services/StudyFacade.ts'
import { repositoryFactory } from './repositories.ts'

// 화면마다 Facade를 새로 만들어도 실행 취소 이력은 이어지도록 사용자마다 하나를 함께 씁니다.
const histories = new Map<string, CommandHistory>()

function historyFor(uid: string): CommandHistory {
  let history = histories.get(uid)
  if (history === undefined) {
    history = new CommandHistory()
    histories.set(uid, history)
  }
  return history
}

// 화면은 이 함수로 얻은 StudyFacade만 부릅니다. 저장소 묶음은 repositories.ts에서 고른 것을 씁니다.
export function createStudyFacade(uid: string): StudyFacade {
  return new StudyFacade(repositoryFactory, uid, historyFor(uid))
}
