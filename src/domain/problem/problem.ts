export type Platform = 'boj' | 'programmers' | 'codeforces'
export type ProblemStateName = 'unsolved' | 'solved' | 'reviewing' | 'mastered'
export type ReviewResult = 'self' | 'hint' | 'solution' | 'fail'

export interface Review {
  result: ReviewResult
  minutes: number
  reviewedAt: Date
}

export interface Problem {
  key: string
  platform: Platform
  number: string
  title: string
  tags: string[]
  memo: string
  state: ProblemStateName
  step: number
  nextReviewAt: Date | null
  reviews: Review[]
  createdAt: Date
  updatedAt: Date
}

export interface ProblemInput {
  platform: Platform
  number: string
  title: string
  tags: string[]
  memo: string
}

// 플랫폼과 번호는 문서 ID라서 등록한 뒤에는 바꿀 수 없습니다.
export interface ProblemChanges {
  title: string
  tags: string[]
  memo: string
}

export const PLATFORMS: Platform[] = ['boj', 'programmers', 'codeforces']

export const PLATFORM_LABELS = {
  boj: '백준',
  programmers: '프로그래머스',
  codeforces: 'Codeforces',
}

export const NUMBER_EXAMPLES = {
  boj: '1000',
  programmers: '42576',
  codeforces: '1234A',
}

export const REVIEW_RESULTS: ReviewResult[] = ['self', 'hint', 'solution', 'fail']

export const RESULT_LABELS = {
  self: '혼자 해결',
  hint: '힌트를 봄',
  solution: '해설을 봄',
  fail: '실패',
}

export const PROBLEM_STATES: ProblemStateName[] = ['unsolved', 'solved', 'reviewing', 'mastered']

export const STATE_LABELS = {
  unsolved: '미해결',
  solved: '해결',
  reviewing: '복습 중',
  mastered: '숙달',
}

// 같은 문제가 같은 문서가 되도록 플랫폼과 번호로 문서 ID를 만듭니다.
export function makeProblemKey(platform: Platform, number: string): string {
  return `${platform}-${number}`
}

// 안내 문장에 쓰는 문제 이름입니다. 예: "백준 1000"
export function problemLabel(problem: Problem): string {
  return `${PLATFORM_LABELS[problem.platform]} ${problem.number}`
}
