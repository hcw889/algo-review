import { beforeEach, describe, expect, it } from 'vitest'
import type { ProblemInput } from '../../src/domain/problem/problem.ts'
import type { ProblemSetInput } from '../../src/domain/problemSet/problemSet.ts'
import type { ProblemRepository, ProblemSetRepository, SettingsRepository } from '../../src/domain/ports.ts'
import { getErrorMessage } from '../../src/data/firebase/errorMessage.ts'
import OnlineOnlyProblemRepository from '../../src/data/decorators/OnlineOnlyProblemRepository.ts'
import OnlineOnlyProblemSetRepository from '../../src/data/decorators/OnlineOnlyProblemSetRepository.ts'
import OnlineOnlySettingsRepository from '../../src/data/decorators/OnlineOnlySettingsRepository.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'
import type { RepositoryFactory } from '../../src/data/RepositoryFactory.ts'
import CommandHistory from '../../src/services/commands/CommandHistory.ts'
import EventBus from '../../src/services/events/EventBus.ts'
import StudyFacade from '../../src/services/StudyFacade.ts'

const input: ProblemInput = { platform: 'boj', number: '1000', title: 'A+B', tags: ['구현'], memo: '' }
const offline = { code: 'unavailable' }

// 테스트마다 연결 상태를 바꿔 가며 쓰려고 변수 하나를 Decorator가 읽게 합니다.
let online = true
const isOnline = () => online

let memory: MemoryRepositoryFactory

beforeEach(() => {
  online = true
  memory = new MemoryRepositoryFactory()
})

// 메모리 저장소를 연결 확인 Decorator로 감싸 주는 테스트용 팩토리입니다.
class OnlineOnlyMemoryFactory implements RepositoryFactory {
  createProblemRepository(uid: string): ProblemRepository {
    return new OnlineOnlyProblemRepository(memory.createProblemRepository(uid), isOnline)
  }

  createSettingsRepository(uid: string): SettingsRepository {
    return new OnlineOnlySettingsRepository(memory.createSettingsRepository(uid), isOnline)
  }

  createProblemSetRepository(uid: string): ProblemSetRepository {
    return new OnlineOnlyProblemSetRepository(memory.createProblemSetRepository(uid), isOnline)
  }
}

describe('OnlineOnlyProblemRepository', () => {
  it('연결이 끊기면 쓰기를 감싼 저장소에 넘기지 않고 unavailable 오류로 실패한다', async () => {
    const problems = new OnlineOnlyProblemRepository(memory.createProblemRepository('userA'), isOnline)
    await problems.create(input)
    const saved = await problems.findByKey('boj-1000')
    if (saved === null) {
      throw new Error('등록한 문제를 찾지 못했습니다.')
    }

    online = false
    await expect(problems.create({ ...input, number: '1001' })).rejects.toMatchObject(offline)
    await expect(problems.update('boj-1000', { title: '바꾼 제목', tags: [], memo: '' })).rejects.toMatchObject(offline)
    await expect(
      problems.saveReview('boj-1000', { state: 'solved', step: 0, nextReviewAt: new Date(2026, 11, 11), reviews: [] }),
    ).rejects.toMatchObject(offline)
    await expect(problems.markMastered('boj-1000')).rejects.toMatchObject(offline)
    await expect(problems.remove('boj-1000')).rejects.toMatchObject(offline)
    await expect(problems.restore(saved)).rejects.toMatchObject(offline)

    // 감싼 저장소의 데이터는 그대로입니다.
    const inner = memory.createProblemRepository('userA')
    expect((await inner.findByKey('boj-1000'))?.title).toBe('A+B')
    expect(await inner.findByKey('boj-1001')).toBeNull()
  })

  it('읽기는 연결 상태와 상관없이 감싼 저장소에 넘기고, 연결되면 쓰기도 넘긴다', async () => {
    const problems = new OnlineOnlyProblemRepository(memory.createProblemRepository('userA'), isOnline)
    await problems.create(input)

    online = false
    expect((await problems.findAll()).map((problem) => problem.key)).toEqual(['boj-1000'])
    expect(await problems.findByKey('boj-1000')).not.toBeNull()
    expect(await problems.findDue(new Date(2026, 11, 11))).toEqual([])

    online = true
    await problems.update('boj-1000', { title: '바꾼 제목', tags: [], memo: '' })
    expect((await problems.findByKey('boj-1000'))?.title).toBe('바꾼 제목')
  })

  it('끊긴 연결로 실패한 쓰기는 화면에 인터넷 연결을 확인하라고 안내한다', async () => {
    const problems = new OnlineOnlyProblemRepository(memory.createProblemRepository('userA'), isOnline)
    online = false
    const error = await problems.create(input).catch((reason: unknown) => reason)
    expect(getErrorMessage(error)).toBe('서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.')
  })
})

describe('OnlineOnlySettingsRepository', () => {
  it('연결이 끊기면 설정 저장만 막고 읽기는 넘긴다', async () => {
    const settings = new OnlineOnlySettingsRepository(memory.createSettingsRepository('userA'), isOnline)
    online = false
    await expect(settings.saveScheduleType('result')).rejects.toMatchObject(offline)
    expect(await settings.getScheduleType()).toBe('fixed')

    online = true
    await settings.saveScheduleType('result')
    expect(await settings.getScheduleType()).toBe('result')
  })
})

describe('OnlineOnlyProblemSetRepository', () => {
  it('연결이 끊기면 문제집 쓰기만 막고 읽기는 넘긴다', async () => {
    const setInput: ProblemSetInput = {
      title: '그래프 기초',
      isPublic: true,
      items: [{ platform: 'boj', number: '1260', title: 'DFS와 BFS' }],
    }
    const sets = new OnlineOnlyProblemSetRepository(memory.createProblemSetRepository('userA'), isOnline)
    await sets.create(setInput)
    const [saved] = await sets.findMine()

    online = false
    await expect(sets.create({ ...setInput, title: '새 문제집' })).rejects.toMatchObject(offline)
    await expect(sets.update(saved.id, { ...setInput, title: '바꾼 이름' })).rejects.toMatchObject(offline)
    await expect(sets.remove(saved.id)).rejects.toMatchObject(offline)

    // 읽기는 그대로 되고, 데이터는 바뀌지 않았습니다.
    expect((await sets.findMine()).map((problemSet) => problemSet.title)).toEqual(['그래프 기초'])
    expect(await sets.findPublic()).toHaveLength(1)
    expect((await sets.findById(saved.id))?.title).toBe('그래프 기초')
  })
})

describe('Decorator로 감싼 저장소와 StudyFacade', () => {
  it('연결이 끊긴 동안의 기록과 등록은 실패하고, 실행 취소 이력에도 남지 않는다', async () => {
    const facade = new StudyFacade(new OnlineOnlyMemoryFactory(), 'userA', new CommandHistory(), new EventBus())
    await facade.registerProblem({ platform: 'boj', number: '1000', title: 'A+B', tagsText: '', memo: '' })
    const problem = await facade.getProblem('boj-1000')
    if (problem === null) {
      throw new Error('등록한 문제를 찾지 못했습니다.')
    }

    online = false
    await expect(facade.recordReview(problem, 'self', '')).rejects.toMatchObject(offline)
    await expect(
      facade.registerProblem({ platform: 'boj', number: '2557', title: 'Hello World', tagsText: '', memo: '' }),
    ).rejects.toMatchObject(offline)
    expect(facade.lastActionLabel()).toBe('')

    // 연결이 끊긴 동안에도 읽기는 되며, 데이터는 바뀌지 않았습니다.
    const saved = await facade.getProblems()
    expect(saved.map((item) => [item.key, item.reviews.length])).toEqual([['boj-1000', 0]])
  })
})
