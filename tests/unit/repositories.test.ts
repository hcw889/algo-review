import { beforeEach, describe, expect, it } from 'vitest'
import type { ProblemInput } from '../../src/domain/problem/problem.ts'
import { applyReview } from '../../src/domain/problem/problemRules.ts'
import { startOfTomorrow } from '../../src/domain/review/schedule.ts'
import { strategyFor } from '../../src/domain/review/schedule/scheduleStrategies.ts'
import type { RepositoryFactory } from '../../src/data/RepositoryFactory.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'

const input: ProblemInput = { platform: 'boj', number: '1000', title: 'A+B', tags: ['구현'], memo: '' }

let factory: RepositoryFactory

beforeEach(() => {
  factory = new MemoryRepositoryFactory()
})

describe('메모리 문제 저장소', () => {
  it('등록하면 미해결로 저장하고, 같은 문제는 다시 등록하지 않는다', async () => {
    const problems = factory.createProblemRepository('userA')
    expect(await problems.create(input)).toBe('created')
    expect(await problems.create({ ...input, title: '다른 제목' })).toBe('duplicate')

    const saved = await problems.findByKey('boj-1000')
    expect(saved?.title).toBe('A+B')
    expect(saved?.state).toBe('unsolved')
    expect(saved?.nextReviewAt).toBeNull()
    expect(await problems.findByKey('boj-9999')).toBeNull()
  })

  it('목록은 최근에 등록한 문제부터 준다', async () => {
    const problems = factory.createProblemRepository('userA')
    await problems.create(input)
    await problems.create({ ...input, number: '2557', title: 'Hello World' })

    const keys = (await problems.findAll()).map((problem) => problem.key)
    expect(keys).toEqual(['boj-2557', 'boj-1000'])
  })

  it('수정과 삭제가 반영된다', async () => {
    const problems = factory.createProblemRepository('userA')
    await problems.create(input)
    await problems.update('boj-1000', { title: 'A+B (수정)', tags: [], memo: '메모' })
    expect((await problems.findByKey('boj-1000'))?.title).toBe('A+B (수정)')

    await problems.remove('boj-1000')
    expect(await problems.findAll()).toEqual([])
  })

  it('돌려준 객체를 고쳐도 저장된 값은 바뀌지 않는다', async () => {
    const problems = factory.createProblemRepository('userA')
    await problems.create(input)
    const found = await problems.findByKey('boj-1000')
    found?.tags.push('바뀐 태그')

    expect((await problems.findByKey('boj-1000'))?.tags).toEqual(['구현'])
  })

  it('오늘의 복습은 다음 복습일이 기준보다 앞인 문제만 오래된 순으로 준다', async () => {
    const problems = factory.createProblemRepository('userA')
    await problems.create(input)
    await problems.create({ ...input, number: '2557' })
    await problems.create({ ...input, platform: 'programmers', number: '42576' })
    await problems.saveReview('boj-2557', { state: 'solved', step: 0, nextReviewAt: new Date(2026, 11, 10), reviews: [] })
    await problems.saveReview('programmers-42576', {
      state: 'unsolved',
      step: 0,
      nextReviewAt: new Date(2026, 11, 8),
      reviews: [],
    })

    const due = await problems.findDue(new Date(2026, 11, 11))
    expect(due.map((problem) => problem.key)).toEqual(['programmers-42576', 'boj-2557'])
  })

  it('지운 문제를 restore로 다시 만들면 상태와 기록은 그대로이고 등록일은 다시 만든 시각이다', async () => {
    const problems = factory.createProblemRepository('userA')
    await problems.create(input)
    const reviewedAt = new Date(2026, 11, 9, 20, 0)
    await problems.saveReview('boj-1000', {
      state: 'solved',
      step: 0,
      nextReviewAt: new Date(2026, 11, 10),
      reviews: [{ result: 'self', minutes: 10, reviewedAt }],
    })
    const before = await problems.findByKey('boj-1000')
    if (before === null) {
      throw new Error('등록한 문제를 찾지 못했습니다.')
    }
    await problems.remove('boj-1000')

    const restoredAt = new Date()
    await problems.restore(before)
    const restored = await problems.findByKey('boj-1000')
    expect([restored?.state, restored?.nextReviewAt, restored?.reviews]).toEqual([
      'solved',
      new Date(2026, 11, 10),
      before.reviews,
    ])
    expect(restored?.createdAt.getTime()).toBeGreaterThanOrEqual(restoredAt.getTime())
  })
})

describe('메모리 설정 저장소', () => {
  it('저장한 적이 없으면 고정 간격을, 저장하면 그 값을 준다', async () => {
    expect(await factory.createSettingsRepository('userA').getScheduleType()).toBe('fixed')
    await factory.createSettingsRepository('userA').saveScheduleType('result')
    expect(await factory.createSettingsRepository('userA').getScheduleType()).toBe('result')
  })
})

describe('MemoryRepositoryFactory', () => {
  it('같은 사용자의 저장소끼리는 데이터를 함께 쓰고, 다른 사용자와는 섞이지 않는다', async () => {
    await factory.createProblemRepository('userA').create(input)
    await factory.createSettingsRepository('userA').saveScheduleType('result')

    expect(await factory.createProblemRepository('userA').findByKey('boj-1000')).not.toBeNull()
    expect(await factory.createProblemRepository('userB').findAll()).toEqual([])
    expect(await factory.createSettingsRepository('userB').getScheduleType()).toBe('fixed')
  })
})

describe('Firebase 없이 흐름 확인', () => {
  it('등록 → 첫 풀이 기록 → 다음 날 오늘의 복습 → 숙달 표시', async () => {
    const problems = factory.createProblemRepository('userA')
    const settings = factory.createSettingsRepository('userA')
    await problems.create(input)
    const registered = await problems.findByKey('boj-1000')
    if (registered === null) {
      throw new Error('등록한 문제를 찾지 못했습니다.')
    }

    const reviewedAt = new Date(2026, 11, 9, 20, 0)
    const schedule = strategyFor(await settings.getScheduleType())
    const changes = applyReview(registered, { result: 'self', minutes: 10, reviewedAt }, schedule)
    await problems.saveReview('boj-1000', changes)

    // 기록한 날에는 오늘의 복습에 없고, 다음 날에는 나온다.
    expect(await problems.findDue(startOfTomorrow(reviewedAt))).toEqual([])
    const nextDay = new Date(2026, 11, 10, 9, 0)
    const due = await problems.findDue(startOfTomorrow(nextDay))
    expect(due.map((problem) => problem.key)).toEqual(['boj-1000'])
    expect(due[0].state).toBe('solved')

    await problems.markMastered('boj-1000')
    expect((await problems.findByKey('boj-1000'))?.state).toBe('mastered')
    expect(await problems.findDue(startOfTomorrow(nextDay))).toEqual([])
  })
})
