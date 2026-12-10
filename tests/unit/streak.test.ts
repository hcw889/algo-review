import { describe, expect, it } from 'vitest'
import type { Problem } from '../../src/domain/problem/problem.ts'
import { calculateStreak, reviewCountOn } from '../../src/domain/review/streak.ts'

function reviewedOn(key: string, dates: Date[]): Problem {
  const createdAt = new Date(2026, 10, 1)
  return {
    key,
    platform: 'boj',
    number: key.replace('boj-', ''),
    title: key,
    tags: [],
    memo: '',
    state: 'reviewing',
    step: 1,
    nextReviewAt: null,
    reviews: dates.map((reviewedAt) => ({ result: 'self', minutes: 10, reviewedAt })),
    createdAt,
    updatedAt: createdAt,
  }
}

const now = new Date(2026, 11, 10, 21, 0)

describe('calculateStreak', () => {
  it('기록이 없으면 0일이다', () => {
    expect(calculateStreak([], now)).toBe(0)
    expect(calculateStreak([reviewedOn('boj-1000', [])], now)).toBe(0)
  })

  it('오늘부터 거꾸로 이어진 날만 센다', () => {
    const dates = [new Date(2026, 11, 10, 9), new Date(2026, 11, 9, 23), new Date(2026, 11, 8, 1), new Date(2026, 11, 6)]
    expect(calculateStreak([reviewedOn('boj-1000', dates)], now)).toBe(3)
  })

  it('오늘 기록이 없으면 어제부터 세고, 어제도 없으면 0일이다', () => {
    expect(calculateStreak([reviewedOn('boj-1000', [new Date(2026, 11, 9), new Date(2026, 11, 8)])], now)).toBe(2)
    expect(calculateStreak([reviewedOn('boj-1000', [new Date(2026, 11, 8)])], now)).toBe(0)
  })

  it('하루에 여러 번 기록해도 하루로 세고, 여러 문제의 기록을 합쳐 센다', () => {
    const problems = [
      reviewedOn('boj-1000', [new Date(2026, 11, 10, 9), new Date(2026, 11, 10, 20)]),
      reviewedOn('boj-2557', [new Date(2026, 11, 9, 12)]),
    ]
    expect(calculateStreak(problems, now)).toBe(2)
  })

  it('달이 바뀌어도 이어서 센다', () => {
    const dates = [new Date(2026, 11, 1, 8), new Date(2026, 10, 30, 22), new Date(2026, 10, 29, 7)]
    expect(calculateStreak([reviewedOn('boj-1000', dates)], new Date(2026, 11, 1, 10))).toBe(3)
  })
})

describe('reviewCountOn', () => {
  it('여러 문제에서 그날 기록한 수를 센다', () => {
    const problems = [
      reviewedOn('boj-1000', [new Date(2026, 11, 10, 9), new Date(2026, 11, 9, 9)]),
      reviewedOn('boj-2557', [new Date(2026, 11, 10, 23, 59)]),
    ]
    expect(reviewCountOn(problems, now)).toBe(2)
    expect(reviewCountOn(problems, new Date(2026, 11, 8))).toBe(0)
  })
})
