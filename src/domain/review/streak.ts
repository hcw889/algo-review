import type { Problem } from '../problem/problem.ts'

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

function previousDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1)
}

// 복습을 하나라도 기록한 날을 학습한 날로 봅니다. 결과가 실패여도 학습한 날입니다.
function studyDays(problems: Problem[]): Set<string> {
  const days = new Set<string>()
  for (const problem of problems) {
    for (const review of problem.reviews) {
      days.add(dayKey(review.reviewedAt))
    }
  }
  return days
}

// 오늘까지 며칠 연속으로 학습했는지 셉니다. 오늘 아직 기록이 없으면 끊긴 것으로 보지 않고 어제부터 셉니다.
export function calculateStreak(problems: Problem[], now: Date): number {
  const days = studyDays(problems)
  let day = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!days.has(dayKey(day))) {
    day = previousDay(day)
  }
  let streak = 0
  while (days.has(dayKey(day))) {
    streak += 1
    day = previousDay(day)
  }
  return streak
}

export function reviewCountOn(problems: Problem[], date: Date): number {
  const key = dayKey(date)
  let count = 0
  for (const problem of problems) {
    for (const review of problem.reviews) {
      if (dayKey(review.reviewedAt) === key) {
        count += 1
      }
    }
  }
  return count
}
