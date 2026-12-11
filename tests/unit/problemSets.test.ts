import { beforeEach, describe, expect, it } from 'vitest'
import type { Problem } from '../../src/domain/problem/problem.ts'
import {
  mergeSetItems,
  validateProblemSetInput,
  type ProblemSet,
  type ProblemSetInput,
  type ProblemSetItem,
} from '../../src/domain/problemSet/problemSet.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'
import CommandHistory from '../../src/services/commands/CommandHistory.ts'
import EventBus from '../../src/services/events/EventBus.ts'
import StudyFacade from '../../src/services/StudyFacade.ts'

const dfs: ProblemSetItem = { platform: 'boj', number: '1260', title: 'DFS와 BFS' }
const virus: ProblemSetItem = { platform: 'boj', number: '2606', title: '바이러스' }
const input: ProblemSetInput = { title: '그래프 기초', isPublic: true, items: [dfs, virus] }

function problemOf(number: string, title: string): Problem {
  const now = new Date(2026, 11, 10)
  return {
    key: `boj-${number}`,
    platform: 'boj',
    number,
    title,
    tags: [],
    memo: '',
    state: 'unsolved',
    step: 0,
    nextReviewAt: null,
    reviews: [],
    createdAt: now,
    updatedAt: now,
  }
}

describe('문제집 입력 검사', () => {
  it('이름이 비었거나 50자를 넘으면 안내한다', () => {
    expect(validateProblemSetInput(input)).toBe('')
    expect(validateProblemSetInput({ ...input, title: '' })).toBe('문제집 이름을 입력해 주세요.')
    expect(validateProblemSetInput({ ...input, title: 'a'.repeat(50) })).toBe('')
    expect(validateProblemSetInput({ ...input, title: 'a'.repeat(51) })).toBe('문제집 이름은 50자 이하로 입력해 주세요.')
  })

  it('담은 문제가 없거나 30개를 넘으면 안내한다', () => {
    const many: ProblemSetItem[] = []
    for (let number = 1000; number <= 1030; number += 1) {
      many.push({ platform: 'boj', number: String(number), title: '문제' })
    }
    expect(validateProblemSetInput({ ...input, items: [] })).toBe('문제집에 담을 문제를 하나 이상 골라 주세요.')
    expect(validateProblemSetInput({ ...input, items: many.slice(0, 30) })).toBe('')
    expect(validateProblemSetInput({ ...input, items: many })).toBe('문제집에는 문제를 30개까지 담을 수 있습니다.')
  })
})

describe('문제집에 담을 수 있는 문제 목록', () => {
  it('내 문제 뒤에 문제집에만 남은 문제를 붙이고, 같은 문제는 내 문제의 지금 제목을 쓴다', () => {
    const problems = [problemOf('2606', '바이러스 (수정)'), problemOf('1000', 'A+B')]
    expect(mergeSetItems([dfs, virus], problems)).toEqual([
      { platform: 'boj', number: '2606', title: '바이러스 (수정)' },
      { platform: 'boj', number: '1000', title: 'A+B' },
      dfs,
    ])
    expect(mergeSetItems([], problems)).toHaveLength(2)
  })
})

describe('메모리 문제집 저장소', () => {
  it('내 문제집과 공개 문제집을 나중에 만든 것부터 돌려주고, 복사본을 준다', async () => {
    const factory = new MemoryRepositoryFactory()
    const setsOfA = factory.createProblemSetRepository('userA')
    const setsOfB = factory.createProblemSetRepository('userB')
    await setsOfA.create(input)
    await setsOfA.create({ ...input, title: '비공개 연습', isPublic: false })
    await setsOfB.create({ ...input, title: 'B의 문제집' })

    expect((await setsOfA.findMine()).map((problemSet) => problemSet.title)).toEqual(['비공개 연습', '그래프 기초'])
    expect((await setsOfA.findPublic()).map((problemSet) => problemSet.title)).toEqual(['B의 문제집', '그래프 기초'])

    const [latest] = await setsOfB.findMine()
    expect(latest.ownerId).toBe('userB')
    latest.items[0].title = '밖에서 바꾼 제목'
    expect((await setsOfB.findById(latest.id))?.items[0].title).toBe('DFS와 BFS')
  })
})

describe('StudyFacade 문제집', () => {
  let factory: MemoryRepositoryFactory
  let facadeA: StudyFacade
  let facadeB: StudyFacade

  beforeEach(() => {
    factory = new MemoryRepositoryFactory()
    facadeA = new StudyFacade(factory, 'userA', new CommandHistory(), new EventBus())
    facadeB = new StudyFacade(factory, 'userB', new CommandHistory(), new EventBus())
  })

  async function mySet(facade: StudyFacade, title: string): Promise<ProblemSet> {
    const found = (await facade.getProblemSets()).mine.find((problemSet) => problemSet.title === title)
    if (!found) {
      throw new Error(`${title} 문제집을 찾지 못했습니다.`)
    }
    return found
  }

  it('이름 앞뒤 공백을 지우고 검사한 뒤 만든다', async () => {
    expect(await facadeA.createProblemSet({ ...input, title: '   ' })).toBe('문제집 이름을 입력해 주세요.')
    expect(await facadeA.createProblemSet({ ...input, items: [] })).toBe('문제집에 담을 문제를 하나 이상 골라 주세요.')
    expect(await facadeA.createProblemSet({ ...input, title: ' 그래프 기초 ' })).toBe('')

    const lists = await facadeA.getProblemSets()
    expect(lists.mine.map((problemSet) => [problemSet.title, problemSet.ownerId, problemSet.items.length])).toEqual([
      ['그래프 기초', 'userA', 2],
    ])
    // 내 공개 문제집은 '다른 사용자의 공개 문제집'에 다시 넣지 않습니다.
    expect(lists.shared).toEqual([])
  })

  it('다른 사용자에게는 공개 문제집만 보이고, 비공개로 바꾸면 보이지 않는다', async () => {
    await facadeA.createProblemSet(input)
    await facadeA.createProblemSet({ ...input, title: '비공개 연습', isPublic: false })
    const forB = await facadeB.getProblemSets()
    expect(forB.mine).toEqual([])
    expect(forB.shared.map((problemSet) => problemSet.title)).toEqual(['그래프 기초'])

    const graph = await mySet(facadeA, '그래프 기초')
    expect(await facadeA.editProblemSet(graph, { title: '그래프 기초', isPublic: false, items: [dfs] })).toBe('')
    expect((await facadeB.getProblemSets()).shared).toEqual([])
    expect((await facadeA.getProblemSet(graph.id))?.items).toEqual([dfs])
  })

  it('다른 사용자의 문제집은 Facade에서 고치거나 지우지 않고, 만든 사람은 지울 수 있다', async () => {
    await facadeA.createProblemSet(input)
    const [shared] = (await facadeB.getProblemSets()).shared
    expect(await facadeB.editProblemSet(shared, { ...input, title: 'B가 바꾼 이름' })).toBe(
      '다른 사용자의 문제집은 고칠 수 없습니다.',
    )
    expect(await facadeB.deleteProblemSet(shared)).toBe('다른 사용자의 문제집은 지울 수 없습니다.')
    expect((await facadeA.getProblemSet(shared.id))?.title).toBe('그래프 기초')

    expect(await facadeA.deleteProblemSet(shared)).toBe('')
    expect(await facadeA.getProblemSet(shared.id)).toBeNull()
    expect((await facadeB.getProblemSets()).shared).toEqual([])
  })
})
