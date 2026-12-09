import type { ReviewResult } from '../problem/problem.ts'

export type ScheduleType = 'fixed' | 'result'

export const INTERVAL_DAYS = [1, 3, 7, 14, 30]

export const SCHEDULE_TYPES: ScheduleType[] = ['fixed', 'result']

export const SCHEDULE_TYPE_LABELS = {
  fixed: '고정 간격',
  result: '풀이 결과 기반',
}

export const SCHEDULE_TYPE_DESCRIPTIONS = {
  fixed: '결과와 상관없이 1, 3, 7, 14, 30일 간격으로 복습합니다.',
  result: '혼자 해결하면 간격을 늘리고, 힌트를 봤으면 같은 간격으로, 해설을 봤거나 실패하면 1일 간격으로 되돌립니다.',
}

// 복습을 기록할 때 다음 간격 단계(0~4)를 정합니다.
export function nextStep(scheduleType: ScheduleType, step: number, result: ReviewResult): number {
  const lastStep = INTERVAL_DAYS.length - 1
  if (scheduleType === 'fixed') {
    return Math.min(step + 1, lastStep)
  }
  if (result === 'self') {
    return Math.min(step + 1, lastStep)
  }
  if (result === 'hint') {
    return step
  }
  return 0
}

// 다음 복습일이 이 시각보다 앞이면 오늘 복습할 문제입니다.
export function startOfTomorrow(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
}

// 다음 복습일이 오늘보다 며칠 지났는지 구합니다. 오늘이면 0입니다.
export function overdueDays(nextReviewAt: Date, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const due = new Date(nextReviewAt.getFullYear(), nextReviewAt.getMonth(), nextReviewAt.getDate())
  return Math.round((today.getTime() - due.getTime()) / (24 * 60 * 60 * 1000))
}

// 기록한 날의 0시를 기준으로 간격만큼 뒤의 날짜를 구합니다.
export function nextReviewDate(reviewedAt: Date, step: number): Date {
  const date = new Date(reviewedAt.getFullYear(), reviewedAt.getMonth(), reviewedAt.getDate())
  date.setDate(date.getDate() + INTERVAL_DAYS[step])
  return date
}
