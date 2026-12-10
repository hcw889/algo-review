import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Problem } from '../../src/domain/problem/problem.ts'
import { nextReviewDate } from '../../src/domain/review/schedule.ts'
import MemoryProblemRepository from '../../src/data/memory/MemoryProblemRepository.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'
import CommandHistory from '../../src/services/commands/CommandHistory.ts'
import EventBus from '../../src/services/events/EventBus.ts'
import StudyFacade, { type ProblemFormValues } from '../../src/services/StudyFacade.ts'

const values: ProblemFormValues = { platform: 'boj', number: '1000', title: 'A+B', tagsText: '구현', memo: '' }

let factory: MemoryRepositoryFactory
let facade: StudyFacade

beforeEach(() => {
  factory = new MemoryRepositoryFactory()
  facade = new StudyFacade(factory, 'userA', new CommandHistory(), new EventBus())
})

async function getSaved(key: string): Promise<Problem> {
  const problem = await facade.getProblem(key)
  if (problem === null) {
    throw new Error(`${key}를 찾지 못했습니다.`)
  }
  return problem
}

async function recordSelf(key: string): Promise<void> {
  await facade.recordReview(await getSaved(key), 'self', '')
}

describe('StudyFacade 등록과 수정', () => {
  it('입력을 다듬어 등록하고, 잘못된 입력과 중복은 안내 문장을 돌려준다', async () => {
    expect(await facade.registerProblem({ ...values, number: ' ' })).toBe('문제 번호를 입력해 주세요.')
    const watermelon: ProblemFormValues = {
      platform: 'codeforces',
      number: ' 4a ',
      title: ' Watermelon ',
      tagsText: 'dp, 수학, dp',
      memo: '',
    }
    expect(await facade.registerProblem(watermelon)).toBe('')
    expect(await facade.registerProblem({ ...values, platform: 'codeforces', number: '4A' })).toBe(
      '이미 등록된 문제입니다. (codeforces-4A)',
    )

    const saved = await getSaved('codeforces-4A')
    expect(saved.title).toBe('Watermelon')
    expect(saved.tags).toEqual(['dp', '수학'])
    expect(await facade.getProblems()).toHaveLength(1)
  })

  it('검사를 통과한 뒤 저장하기 전에 같은 문제가 생겨도 중복으로 안내한다', async () => {
    await facade.registerProblem(values)
    // 다른 창에서 막 등록한 것처럼 중복 검사 단계에서만 문제가 없다고 보이게 합니다.
    const findByKey = vi.spyOn(MemoryProblemRepository.prototype, 'findByKey').mockResolvedValueOnce(null)
    expect(await facade.registerProblem(values)).toBe('이미 등록된 문제입니다. (boj-1000)')
    expect(findByKey).toHaveBeenCalledTimes(1)
    findByKey.mockRestore()
  })

  it('숙달되지 않은 문제는 제목, 태그, 메모를 고치고, 잘못된 입력은 저장하지 않는다', async () => {
    await facade.registerProblem(values)
    const problem = await getSaved('boj-1000')
    expect(await facade.editProblem(problem, { title: ' ', tagsText: '', memo: '' })).toBe('제목을 입력해 주세요.')
    expect((await getSaved('boj-1000')).title).toBe('A+B')

    expect(await facade.editProblem(problem, { title: 'A+B (수정)', tagsText: '수학', memo: '메모' })).toBe('')
    const saved = await getSaved('boj-1000')
    expect([saved.title, saved.tags, saved.memo]).toEqual(['A+B (수정)', ['수학'], '메모'])
  })

  it('숙달된 문제는 제목과 태그를 그대로 두고 메모만 바꾼다', async () => {
    await facade.registerProblem(values)
    await recordSelf('boj-1000')
    await recordSelf('boj-1000')
    await facade.markMastered(await getSaved('boj-1000'))

    const mastered = await getSaved('boj-1000')
    expect(await facade.editProblem(mastered, { title: '바꾼 제목', tagsText: '바꾼 태그', memo: '숙달 후 메모' })).toBe('')
    const saved = await getSaved('boj-1000')
    expect([saved.title, saved.tags, saved.memo]).toEqual(['A+B', ['구현'], '숙달 후 메모'])
  })
})

describe('StudyFacade 복습 기록과 숙달', () => {
  it('결과를 고르지 않았거나 걸린 시간이 잘못되면 저장하지 않는다', async () => {
    await facade.registerProblem(values)
    const problem = await getSaved('boj-1000')
    expect(await facade.recordReview(problem, '', '10')).toEqual({ saved: false, message: '풀이 결과를 골라 주세요.' })
    expect(await facade.recordReview(problem, 'self', '1.5')).toEqual({
      saved: false,
      message: '걸린 시간은 0부터 600 사이의 정수(분)로 입력해 주세요.',
    })
    expect((await getSaved('boj-1000')).reviews).toEqual([])
  })

  it('첫 풀이를 저장하고, 화면에 돌려준 문제가 저장된 문제와 같다', async () => {
    await facade.registerProblem(values)
    const outcome = await facade.recordReview(await getSaved('boj-1000'), 'self', '10')
    if (!outcome.saved) {
      throw new Error(outcome.message)
    }

    const saved = await getSaved('boj-1000')
    expect(saved.state).toBe('solved')
    expect(saved.nextReviewAt).toEqual(nextReviewDate(saved.reviews[0].reviewedAt, 0))
    expect(outcome.problem.state).toBe(saved.state)
    expect(outcome.problem.nextReviewAt).toEqual(saved.nextReviewAt)
    expect(outcome.problem.reviews).toEqual(saved.reviews)
  })

  it('기록할 때마다 저장된 복습 방식을 읽어 다음 간격을 정한다', async () => {
    await facade.registerProblem(values)
    await recordSelf('boj-1000')
    // 고정 간격이면 해설을 봐도 다음 간격으로 갑니다.
    await facade.recordReview(await getSaved('boj-1000'), 'solution', '')
    expect((await getSaved('boj-1000')).step).toBe(1)

    await facade.saveScheduleType('result')
    // 풀이 결과 기반이면 해설을 본 경우 처음 간격으로 돌아갑니다.
    await facade.recordReview(await getSaved('boj-1000'), 'solution', '')
    expect((await getSaved('boj-1000')).step).toBe(0)
  })

  it('숙달 조건을 채운 문제만 숙달로 바꾸고, 숙달된 문제는 더 기록하지 않는다', async () => {
    await facade.registerProblem(values)
    await recordSelf('boj-1000')
    expect((await facade.markMastered(await getSaved('boj-1000'))).saved).toBe(false)

    await recordSelf('boj-1000')
    expect((await facade.markMastered(await getSaved('boj-1000'))).saved).toBe(true)
    const mastered = await getSaved('boj-1000')
    expect(mastered.state).toBe('mastered')
    expect(mastered.nextReviewAt).toBeNull()

    expect((await facade.recordReview(mastered, 'self', '')).saved).toBe(false)
    expect((await getSaved('boj-1000')).reviews).toHaveLength(2)
  })
})

describe('StudyFacade 오늘의 복습, 삭제, 설정', () => {
  it('기록한 날에는 오늘의 복습에 없고 다음 날에 나오며, 지우면 빠진다', async () => {
    await facade.registerProblem(values)
    await recordSelf('boj-1000')
    const reviewedAt = (await getSaved('boj-1000')).reviews[0].reviewedAt
    expect(await facade.getTodayProblems(reviewedAt)).toEqual([])

    const nextDay = new Date(reviewedAt.getFullYear(), reviewedAt.getMonth(), reviewedAt.getDate() + 1, 9, 0)
    expect((await facade.getTodayProblems(nextDay)).map((problem) => problem.key)).toEqual(['boj-1000'])

    await facade.deleteProblem(await getSaved('boj-1000'))
    expect(await facade.getProblems()).toEqual([])
    expect(await facade.getTodayProblems(nextDay)).toEqual([])
  })

  it('복습 방식은 처음에 고정 간격이고, 저장한 값을 돌려준다', async () => {
    expect(await facade.getScheduleType()).toBe('fixed')
    await facade.saveScheduleType('result')
    expect(await facade.getScheduleType()).toBe('result')
  })

  it('다른 사용자의 Facade와 데이터가 섞이지 않는다', async () => {
    await facade.registerProblem(values)
    const other = new StudyFacade(factory, 'userB', new CommandHistory(), new EventBus())
    expect(await other.getProblems()).toEqual([])
    expect(await other.registerProblem(values)).toBe('')
  })
})
