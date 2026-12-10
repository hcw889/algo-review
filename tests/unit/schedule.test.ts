import { describe, expect, it } from 'vitest'
import { INTERVAL_DAYS, nextReviewDate, overdueDays, startOfTomorrow } from '../../src/domain/review/schedule.ts'

describe('nextReviewDate', () => {
  it('간격은 1, 3, 7, 14, 30일이다', () => {
    expect(INTERVAL_DAYS).toEqual([1, 3, 7, 14, 30])
  })

  it('기록한 날 0시를 기준으로 단계의 간격만큼 뒤 날짜를 준다', () => {
    const reviewedAt = new Date(2026, 11, 9, 23, 50)
    expect(nextReviewDate(reviewedAt, 0)).toEqual(new Date(2026, 11, 10))
    expect(nextReviewDate(reviewedAt, 1)).toEqual(new Date(2026, 11, 12))
    expect(nextReviewDate(reviewedAt, 4)).toEqual(new Date(2027, 0, 8))
  })
})

describe('startOfTomorrow', () => {
  it('다음 날 0시를 준다', () => {
    expect(startOfTomorrow(new Date(2026, 11, 10, 0, 20))).toEqual(new Date(2026, 11, 11))
    expect(startOfTomorrow(new Date(2026, 11, 31, 23, 59))).toEqual(new Date(2027, 0, 1))
  })
})

describe('overdueDays', () => {
  it('오늘이면 0을, 지났으면 지난 날수를 준다', () => {
    const now = new Date(2026, 11, 10, 9, 0)
    expect(overdueDays(new Date(2026, 11, 10), now)).toBe(0)
    expect(overdueDays(new Date(2026, 11, 8), now)).toBe(2)
    expect(overdueDays(new Date(2026, 10, 30), now)).toBe(10)
  })
})
