import { describe, expect, it } from 'vitest'
import type { Problem, ProblemStateName } from '../../src/domain/problem/problem.ts'
import { countByState, countByTag, countDueToday } from '../../src/domain/problem/problemStats.ts'

function makeProblem(key: string, state: ProblemStateName, tags: string[], nextReviewAt: Date | null): Problem {
  const createdAt = new Date(2026, 11, 1)
  return {
    key,
    platform: 'boj',
    number: key.replace('boj-', ''),
    title: key,
    tags,
    memo: '',
    state,
    step: 0,
    nextReviewAt,
    reviews: [],
    createdAt,
    updatedAt: createdAt,
  }
}

describe('countByState', () => {
  it('상태마다 문제 수를 센다', () => {
    const problems = [
      makeProblem('boj-1000', 'mastered', [], null),
      makeProblem('boj-1001', 'reviewing', [], null),
      makeProblem('boj-1002', 'reviewing', [], null),
      makeProblem('boj-1003', 'unsolved', [], null),
    ]
    expect(countByState(problems)).toEqual({ unsolved: 1, solved: 0, reviewing: 2, mastered: 1 })
    expect(countByState([])).toEqual({ unsolved: 0, solved: 0, reviewing: 0, mastered: 0 })
  })
})

describe('countByTag', () => {
  it('많이 쓴 태그부터, 개수가 같으면 가나다순으로 준다', () => {
    const problems = [
      makeProblem('boj-1000', 'unsolved', ['dp', '그래프'], null),
      makeProblem('boj-1001', 'unsolved', ['dp', '구현'], null),
      makeProblem('boj-1002', 'unsolved', ['dp', '그래프', '구현'], null),
      makeProblem('boj-1003', 'unsolved', [], null),
    ]
    expect(countByTag(problems)).toEqual([
      { tag: 'dp', count: 3 },
      { tag: '구현', count: 2 },
      { tag: '그래프', count: 2 },
    ])
  })
})

describe('countDueToday', () => {
  it('다음 복습일이 내일 0시보다 앞인 문제만 센다', () => {
    const problems = [
      makeProblem('boj-1000', 'solved', [], new Date(2026, 11, 10)),
      makeProblem('boj-1001', 'solved', [], new Date(2026, 11, 8)),
      makeProblem('boj-1002', 'solved', [], new Date(2026, 11, 11)),
      makeProblem('boj-1003', 'unsolved', [], null),
    ]
    expect(countDueToday(problems, new Date(2026, 11, 10, 21, 0))).toBe(2)
  })
})
