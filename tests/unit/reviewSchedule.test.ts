import { describe, expect, it } from 'vitest'
import type { Problem, Review } from '../../src/domain/problem/problem.ts'
import { applyReview } from '../../src/domain/problem/problemRules.ts'
import FixedIntervalStrategy from '../../src/domain/review/schedule/FixedIntervalStrategy.ts'
import ResultBasedStrategy from '../../src/domain/review/schedule/ResultBasedStrategy.ts'
import type { ReviewScheduleStrategy } from '../../src/domain/review/schedule/ReviewScheduleStrategy.ts'
import { strategyFor } from '../../src/domain/review/schedule/scheduleStrategies.ts'

const fixed: ReviewScheduleStrategy = new FixedIntervalStrategy()
const resultBased: ReviewScheduleStrategy = new ResultBasedStrategy()

const reviewedAt = new Date(2026, 11, 10, 9, 0)
const solution: Review = { result: 'solution', minutes: 10, reviewedAt }
const reviewing: Problem = {
  key: 'boj-1000',
  platform: 'boj',
  number: '1000',
  title: 'A+B',
  tags: [],
  memo: '',
  state: 'reviewing',
  step: 3,
  nextReviewAt: null,
  reviews: [{ result: 'self', minutes: 10, reviewedAt }],
  createdAt: reviewedAt,
  updatedAt: reviewedAt,
}

// 적용 전 nextStep 테스트와 같은 입력에 같은 단계가 나오는지 봅니다.
describe('고정 간격', () => {
  it('결과와 상관없이 다음 단계로 간다', () => {
    expect(fixed.nextStep(0, 'self')).toBe(1)
    expect(fixed.nextStep(1, 'fail')).toBe(2)
    expect(fixed.nextStep(2, 'solution')).toBe(3)
  })

  it('마지막 단계에서 멈춘다', () => {
    expect(fixed.nextStep(4, 'self')).toBe(4)
  })
})

describe('풀이 결과 기반', () => {
  it('혼자 해결하면 다음 단계로 가고 마지막 단계에서 멈춘다', () => {
    expect(resultBased.nextStep(1, 'self')).toBe(2)
    expect(resultBased.nextStep(4, 'self')).toBe(4)
  })

  it('힌트를 봤으면 같은 단계에 머문다', () => {
    expect(resultBased.nextStep(2, 'hint')).toBe(2)
  })

  it('해설을 봤거나 실패하면 첫 단계로 돌아간다', () => {
    expect(resultBased.nextStep(3, 'solution')).toBe(0)
    expect(resultBased.nextStep(3, 'fail')).toBe(0)
  })
})

describe('복습 방식 고르기와 바꿔 끼우기', () => {
  it('설정에 저장된 방식 이름으로 방식 객체를 고르고, 같은 방식은 같은 객체를 함께 쓴다', () => {
    expect(strategyFor('fixed')).toBeInstanceOf(FixedIntervalStrategy)
    expect(strategyFor('result')).toBeInstanceOf(ResultBasedStrategy)
    expect(strategyFor('fixed')).toBe(strategyFor('fixed'))
  })

  it('같은 문제에 같은 결과를 기록해도 넘긴 방식에 따라 다음 복습일이 달라진다', () => {
    expect(applyReview(reviewing, solution, fixed).nextReviewAt).toEqual(new Date(2027, 0, 9))
    expect(applyReview(reviewing, solution, resultBased).nextReviewAt).toEqual(new Date(2026, 11, 11))
  })

  it('상태 객체는 인터페이스만 보므로 새로 만든 방식 객체도 바꾸지 않고 끼울 수 있다', () => {
    const alwaysSeventhDay: ReviewScheduleStrategy = { nextStep: () => 2 }
    const changes = applyReview(reviewing, solution, alwaysSeventhDay)
    expect(changes.step).toBe(2)
    expect(changes.nextReviewAt).toEqual(new Date(2026, 11, 17))
  })
})
