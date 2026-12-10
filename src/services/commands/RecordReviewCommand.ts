import { problemLabel, type Problem } from '../../domain/problem/problem.ts'
import type { ReviewChanges } from '../../domain/problem/problemRules.ts'
import type { ProblemRepository } from '../../domain/ports.ts'
import type { Command } from './Command.ts'

class RecordReviewCommand implements Command {
  readonly label: string
  readonly problemKey: string
  private readonly problems: ProblemRepository
  private readonly before: ReviewChanges
  private readonly after: ReviewChanges

  constructor(problems: ProblemRepository, problem: Problem, after: ReviewChanges) {
    this.problems = problems
    this.problemKey = problem.key
    this.label = `${problemLabel(problem)} 복습 기록`
    // 되돌릴 때 쓰도록 기록하기 전의 상태, 간격, 다음 복습일, 기록 목록을 남겨 둡니다.
    this.before = {
      state: problem.state,
      step: problem.step,
      nextReviewAt: problem.nextReviewAt,
      reviews: problem.reviews,
    }
    this.after = after
  }

  execute(): Promise<void> {
    return this.problems.saveReview(this.problemKey, this.after)
  }

  async undo(): Promise<string> {
    await this.problems.saveReview(this.problemKey, this.before)
    return ''
  }
}

export default RecordReviewCommand
