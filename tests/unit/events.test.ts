import { beforeEach, describe, expect, it } from 'vitest'
import type { Problem, Review } from '../../src/domain/problem/problem.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'
import CommandHistory from '../../src/services/commands/CommandHistory.ts'
import EventBus from '../../src/services/events/EventBus.ts'
import MasteryNotifier from '../../src/services/events/MasteryNotifier.ts'
import StreakNotifier from '../../src/services/events/StreakNotifier.ts'
import type { StudyEvent, StudyObserver } from '../../src/services/events/StudyEvent.ts'
import TodayProgressNotifier from '../../src/services/events/TodayProgressNotifier.ts'
import StudyFacade, { type ProblemFormValues } from '../../src/services/StudyFacade.ts'

const today = new Date(2026, 11, 10, 21, 0)
const yesterday = new Date(2026, 11, 9, 20, 0)

function selfReview(reviewedAt: Date): Review {
  return { result: 'self', minutes: 10, reviewedAt }
}

function makeProblem(key: string, reviews: Review[], nextReviewAt: Date | null): Problem {
  const createdAt = new Date(2026, 11, 1)
  return {
    key,
    platform: 'boj',
    number: key.replace('boj-', ''),
    title: key,
    tags: [],
    memo: '',
    state: 'reviewing',
    step: 1,
    nextReviewAt,
    reviews,
    createdAt,
    updatedAt: createdAt,
  }
}

// 문제의 마지막 기록을 방금 한 기록으로 보는 이벤트입니다.
function recordedEvent(problem: Problem, problems: Problem[]): StudyEvent {
  return { type: 'reviewRecorded', problem, review: problem.reviews[problem.reviews.length - 1], problems }
}

describe('EventBus', () => {
  it('구독한 순서대로 모두에게 알리고, 구독을 끊은 구독자에게는 알리지 않는다', () => {
    const log: string[] = []
    const first: StudyObserver = {
      update: (event) => {
        log.push(`첫째 ${event.type}`)
      },
    }
    const second: StudyObserver = {
      update: (event) => {
        log.push(`둘째 ${event.type}`)
      },
    }
    const bus = new EventBus()
    bus.subscribe(first)
    bus.subscribe(second)
    const event: StudyEvent = { type: 'problemMastered', problem: makeProblem('boj-1000', [], null), problems: [] }
    bus.publish(event)
    bus.unsubscribe(first)
    bus.publish(event)
    expect(log).toEqual(['첫째 problemMastered', '둘째 problemMastered', '둘째 problemMastered'])
  })
})

describe('알림 구독자', () => {
  it('연속 학습일은 그날 첫 기록일 때만 알린다', () => {
    const notices: string[] = []
    const notifier = new StreakNotifier((message) => notices.push(message))
    const first = makeProblem('boj-1000', [selfReview(yesterday), selfReview(today)], new Date(2026, 11, 13))
    notifier.update(recordedEvent(first, [first]))
    const second = makeProblem('boj-2557', [selfReview(today)], new Date(2026, 11, 11))
    notifier.update(recordedEvent(second, [first, second]))
    expect(notices).toEqual(['오늘 첫 복습을 기록했습니다. 연속 학습 2일째입니다.'])
  })

  it('오늘 남은 복습 수를 알리고, 다 마치면 끝났다고 알린다', () => {
    const notices: string[] = []
    const notifier = new TodayProgressNotifier((message) => notices.push(message))
    const done = makeProblem('boj-1000', [selfReview(today)], new Date(2026, 11, 13))
    const due = makeProblem('boj-2557', [selfReview(yesterday)], new Date(2026, 11, 10))
    notifier.update(recordedEvent(done, [done, due]))
    notifier.update(recordedEvent(done, [done]))
    expect(notices).toEqual(['오늘 복습할 문제가 1개 남았습니다.', '오늘 복습할 문제를 모두 마쳤습니다.'])
  })

  it('숙달할 수 있게 되면 알리고, 숙달하면 숙달한 문제 수를 알린다', () => {
    const notices: string[] = []
    const notifier = new MasteryNotifier((message) => notices.push(message))
    const ready = makeProblem('boj-1000', [selfReview(yesterday), selfReview(today)], new Date(2026, 11, 17))
    notifier.update(recordedEvent(ready, [ready]))
    const notReady = makeProblem('boj-2557', [{ result: 'hint', minutes: 10, reviewedAt: today }], new Date(2026, 11, 13))
    notifier.update(recordedEvent(notReady, [ready, notReady]))
    const mastered: Problem = { ...ready, state: 'mastered', nextReviewAt: null }
    notifier.update({ type: 'problemMastered', problem: mastered, problems: [mastered, notReady] })
    expect(notices).toEqual(['이제 숙달로 표시할 수 있습니다. (백준 1000)', '숙달한 문제가 1개가 되었습니다.'])
  })
})

const values: ProblemFormValues = { platform: 'boj', number: '1000', title: 'A+B', tagsText: '구현', memo: '' }

let facade: StudyFacade

beforeEach(() => {
  facade = new StudyFacade(new MemoryRepositoryFactory(), 'userA', new CommandHistory(), new EventBus())
})

async function getSaved(key: string): Promise<Problem> {
  const problem = await facade.getProblem(key)
  if (problem === null) {
    throw new Error(`${key}를 찾지 못했습니다.`)
  }
  return problem
}

describe('StudyFacade 알림과 통계', () => {
  it('기록하면 구독자들이 각자 알림을 보내고, 구독을 끊으면 보내지 않는다', async () => {
    await facade.registerProblem(values)
    const notices: string[] = []
    const stop = facade.watchNotices((message) => notices.push(message))
    await facade.recordReview(await getSaved('boj-1000'), 'self', '')
    expect(notices).toEqual(['오늘 첫 복습을 기록했습니다. 연속 학습 1일째입니다.', '오늘 복습할 문제를 모두 마쳤습니다.'])

    stop()
    await facade.recordReview(await getSaved('boj-1000'), 'self', '')
    expect(notices).toHaveLength(2)
  })

  it('숙달할 수 있게 되면 알리고, 숙달하면 숙달한 문제 수를 알린다', async () => {
    await facade.registerProblem(values)
    await facade.recordReview(await getSaved('boj-1000'), 'self', '')
    const notices: string[] = []
    facade.watchNotices((message) => notices.push(message))
    await facade.recordReview(await getSaved('boj-1000'), 'self', '')
    await facade.markMastered(await getSaved('boj-1000'))
    expect(notices).toEqual([
      '오늘 복습할 문제를 모두 마쳤습니다.',
      '이제 숙달로 표시할 수 있습니다. (백준 1000)',
      '숙달한 문제가 1개가 되었습니다.',
    ])
  })

  it('알림을 만들다 오류가 나도 기록은 저장된 것으로 돌려준다', async () => {
    await facade.registerProblem(values)
    facade.watchNotices(() => {
      throw new Error('알림 실패')
    })
    const outcome = await facade.recordReview(await getSaved('boj-1000'), 'self', '')
    expect(outcome.saved).toBe(true)
    expect((await getSaved('boj-1000')).reviews).toHaveLength(1)
  })

  it('통계는 전체 문제 수, 상태별, 태그별 개수와 연속 학습일을 준다', async () => {
    await facade.registerProblem(values)
    await facade.registerProblem({ ...values, number: '2557', title: 'Hello World', tagsText: '구현, 출력' })
    await facade.registerProblem({ ...values, number: '1001', title: 'A-B', tagsText: '' })
    await facade.recordReview(await getSaved('boj-1000'), 'self', '')

    const stats = await facade.getStats(new Date())
    expect(stats.total).toBe(3)
    expect(stats.states).toEqual({ unsolved: 2, solved: 1, reviewing: 0, mastered: 0 })
    expect(stats.tags).toEqual([
      { tag: '구현', count: 2 },
      { tag: '출력', count: 1 },
    ])
    expect(stats.streak).toBe(1)
  })
})
