import { startOfTomorrow } from '../review/schedule.ts'
import type { Problem } from './problem.ts'

export interface StateCounts {
  unsolved: number
  solved: number
  reviewing: number
  mastered: number
}

export interface TagCount {
  tag: string
  count: number
}

export function countByState(problems: Problem[]): StateCounts {
  const counts = { unsolved: 0, solved: 0, reviewing: 0, mastered: 0 }
  for (const problem of problems) {
    counts[problem.state] += 1
  }
  return counts
}

// 많이 쓴 태그부터, 개수가 같으면 가나다순으로 돌려줍니다.
export function countByTag(problems: Problem[]): TagCount[] {
  const counts = new Map<string, number>()
  for (const problem of problems) {
    for (const tag of problem.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  const items: TagCount[] = []
  for (const [tag, count] of counts) {
    items.push({ tag, count })
  }
  items.sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'ko'))
  return items
}

// 오늘의 복습 화면과 같은 기준(내일 0시 전)으로 남은 문제 수를 셉니다.
export function countDueToday(problems: Problem[], now: Date): number {
  const before = startOfTomorrow(now)
  return problems.filter((problem) => problem.nextReviewAt !== null && problem.nextReviewAt < before).length
}
