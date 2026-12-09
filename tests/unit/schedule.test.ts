import { describe, expect, it } from 'vitest'
import {
  INTERVAL_DAYS,
  nextReviewDate,
  nextStep,
  overdueDays,
  startOfTomorrow,
} from '../../src/domain/review/schedule.ts'

describe('nextStep', () => {
  it('고정 간격은 결과와 상관없이 다음 단계로 간다', () => {
    expect(nextStep('fixed', 0, 'self')).toBe(1)
    expect(nextStep('fixed', 1, 'fail')).toBe(2)
    expect(nextStep('fixed', 2, 'solution')).toBe(3)
  })

  it('고정 간격은 마지막 단계에서 멈춘다', () => {
    expect(nextStep('fixed', 4, 'self')).toBe(4)
  })

  it('풀이 결과 기반은 혼자 해결하면 다음 단계로 가고 마지막 단계에서 멈춘다', () => {
    expect(nextStep('result', 1, 'self')).toBe(2)
    expect(nextStep('result', 4, 'self')).toBe(4)
  })

  it('풀이 결과 기반은 힌트를 봤으면 같은 단계에 머문다', () => {
    expect(nextStep('result', 2, 'hint')).toBe(2)
  })

  it('풀이 결과 기반은 해설을 봤거나 실패하면 첫 단계로 돌아간다', () => {
    expect(nextStep('result', 3, 'solution')).toBe(0)
    expect(nextStep('result', 3, 'fail')).toBe(0)
  })
})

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
