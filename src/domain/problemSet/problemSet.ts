import { makeProblemKey, type Platform, type Problem } from '../problem/problem.ts'

// 문제집에 담은 문제입니다. 다른 사용자는 내 문제를 읽을 수 없으므로 플랫폼, 번호, 제목을 복사해 둡니다.
export interface ProblemSetItem {
  platform: Platform
  number: string
  title: string
}

export interface ProblemSet {
  id: string
  ownerId: string
  title: string
  isPublic: boolean
  items: ProblemSetItem[]
  createdAt: Date
  updatedAt: Date
}

export interface ProblemSetInput {
  title: string
  isPublic: boolean
  items: ProblemSetItem[]
}

export const MAX_SET_TITLE_LENGTH = 50
export const MAX_SET_ITEMS = 30

// 잘못된 입력이면 안내 문장을, 괜찮으면 빈 문자열을 돌려줍니다. Rules도 같은 조건을 검사합니다.
export function validateProblemSetInput(input: ProblemSetInput): string {
  if (input.title === '') {
    return '문제집 이름을 입력해 주세요.'
  }
  if (input.title.length > MAX_SET_TITLE_LENGTH) {
    return `문제집 이름은 ${MAX_SET_TITLE_LENGTH}자 이하로 입력해 주세요.`
  }
  if (input.items.length === 0) {
    return '문제집에 담을 문제를 하나 이상 골라 주세요.'
  }
  if (input.items.length > MAX_SET_ITEMS) {
    return `문제집에는 문제를 ${MAX_SET_ITEMS}개까지 담을 수 있습니다.`
  }
  return ''
}

// 문제집은 만든 사람만 고치거나 지울 수 있습니다.
export function isOwnedBy(problemSet: ProblemSet, uid: string): boolean {
  return problemSet.ownerId === uid
}

export function toSetItem(problem: Problem): ProblemSetItem {
  return { platform: problem.platform, number: problem.number, title: problem.title }
}

export function setItemKey(item: ProblemSetItem): string {
  return makeProblemKey(item.platform, item.number)
}

// 고를 수 있는 문제 목록입니다. 내 문제 뒤에, 문제집에는 있지만 내 문제 목록에서 지운 문제를 붙입니다.
export function mergeSetItems(current: ProblemSetItem[], problems: Problem[]): ProblemSetItem[] {
  const items = problems.map(toSetItem)
  const keys = items.map(setItemKey)
  const removed = current.filter((item) => !keys.includes(setItemKey(item)))
  return [...items, ...removed]
}
