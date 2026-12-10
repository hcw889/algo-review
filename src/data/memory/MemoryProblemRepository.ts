import { makeProblemKey, type Problem, type ProblemChanges, type ProblemInput } from '../../domain/problem/problem.ts'
import type { ReviewChanges } from '../../domain/problem/problemRules.ts'
import type { ProblemRepository } from '../../domain/ports.ts'

// Firebase 없이 테스트할 때 쓰는 저장소입니다. Firestore 저장소와 같은 순서와 규칙으로 돌려줍니다.
class MemoryProblemRepository implements ProblemRepository {
  private readonly problems: Map<string, Problem>

  constructor(problems: Map<string, Problem>) {
    this.problems = problems
  }

  async create(input: ProblemInput): Promise<'created' | 'duplicate'> {
    const key = makeProblemKey(input.platform, input.number)
    if (this.problems.has(key)) {
      return 'duplicate'
    }
    const now = new Date()
    this.problems.set(key, {
      key,
      platform: input.platform,
      number: input.number,
      title: input.title,
      tags: [...input.tags],
      memo: input.memo,
      state: 'unsolved',
      step: 0,
      nextReviewAt: null,
      reviews: [],
      createdAt: now,
      updatedAt: now,
    })
    return 'created'
  }

  // 등록 시각이 같으면 나중에 넣은 문제가 먼저 오도록 뒤집은 뒤 정렬합니다.
  async findAll(): Promise<Problem[]> {
    const items = [...this.problems.values()].reverse()
    items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    return items.map(copyProblem)
  }

  async findDue(before: Date): Promise<Problem[]> {
    const items = [...this.problems.values()].filter(
      (problem) => problem.nextReviewAt !== null && problem.nextReviewAt < before,
    )
    items.sort((a, b) => dueTime(a) - dueTime(b))
    return items.map(copyProblem)
  }

  async findByKey(key: string): Promise<Problem | null> {
    const problem = this.problems.get(key)
    return problem ? copyProblem(problem) : null
  }

  async update(key: string, changes: ProblemChanges): Promise<void> {
    const problem = this.findExisting(key)
    this.problems.set(key, { ...problem, ...changes, tags: [...changes.tags], updatedAt: new Date() })
  }

  async saveReview(key: string, changes: ReviewChanges): Promise<void> {
    const problem = this.findExisting(key)
    this.problems.set(key, { ...problem, ...changes, reviews: [...changes.reviews], updatedAt: new Date() })
  }

  async markMastered(key: string): Promise<void> {
    const problem = this.findExisting(key)
    this.problems.set(key, { ...problem, state: 'mastered', nextReviewAt: null, updatedAt: new Date() })
  }

  async remove(key: string): Promise<void> {
    this.problems.delete(key)
  }

  async restore(problem: Problem): Promise<void> {
    const now = new Date()
    this.problems.set(problem.key, { ...copyProblem(problem), createdAt: now, updatedAt: now })
  }

  // Firestore의 updateDoc처럼 없는 문제를 고치려 하면 오류를 냅니다.
  private findExisting(key: string): Problem {
    const problem = this.problems.get(key)
    if (!problem) {
      throw new Error(`문제를 찾을 수 없습니다. (${key})`)
    }
    return problem
  }
}

function dueTime(problem: Problem): number {
  return problem.nextReviewAt ? problem.nextReviewAt.getTime() : 0
}

// 돌려준 객체를 밖에서 고쳐도 저장된 값이 바뀌지 않도록 복사본을 돌려줍니다.
function copyProblem(problem: Problem): Problem {
  return { ...problem, tags: [...problem.tags], reviews: [...problem.reviews] }
}

export default MemoryProblemRepository
