import { problemLabel, type Problem, type ProblemChanges } from '../../domain/problem/problem.ts'
import type { ProblemRepository } from '../../domain/ports.ts'
import type { Command } from './Command.ts'

class EditProblemCommand implements Command {
  readonly label: string
  readonly problemKey: string
  private readonly problems: ProblemRepository
  private readonly before: ProblemChanges
  private readonly after: ProblemChanges

  constructor(problems: ProblemRepository, problem: Problem, after: ProblemChanges) {
    this.problems = problems
    this.problemKey = problem.key
    this.label = `${problemLabel(problem)} 수정`
    this.before = { title: problem.title, tags: problem.tags, memo: problem.memo }
    this.after = after
  }

  execute(): Promise<void> {
    return this.problems.update(this.problemKey, this.after)
  }

  async undo(): Promise<string> {
    await this.problems.update(this.problemKey, this.before)
    return ''
  }
}

export default EditProblemCommand
