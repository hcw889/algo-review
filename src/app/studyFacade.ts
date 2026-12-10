import CommandHistory from '../services/commands/CommandHistory.ts'
import EventBus from '../services/events/EventBus.ts'
import StudyFacade from '../services/StudyFacade.ts'
import { repositoryFactory } from './repositories.ts'

interface UserSession {
  history: CommandHistory
  events: EventBus
}

// 화면마다 Facade를 새로 만들어도 실행 취소 이력과 알림 구독이 이어지도록 사용자마다 하나씩 함께 씁니다.
const sessions = new Map<string, UserSession>()

function sessionFor(uid: string): UserSession {
  let session = sessions.get(uid)
  if (session === undefined) {
    session = { history: new CommandHistory(), events: new EventBus() }
    sessions.set(uid, session)
  }
  return session
}

// 화면은 이 함수로 얻은 StudyFacade만 부릅니다. 저장소 묶음은 repositories.ts에서 고른 것을 씁니다.
export function createStudyFacade(uid: string): StudyFacade {
  const session = sessionFor(uid)
  return new StudyFacade(repositoryFactory, uid, session.history, session.events)
}
