import { problemLabel, type Problem } from '../../domain/problem/problem.ts'
import type { ProblemRepository } from '../../domain/ports.ts'
import type { Command } from './Command.ts'

class DeleteProblemCommand implements Command {
  readonly label: string
  readonly problemKey: string
  private readonly problems: ProblemRepository
  // 되돌릴 때 기록까지 그대로 다시 만들도록 지우기 전의 문제를 통째로 남겨 둡니다.
  private readonly problem: Problem

  constructor(problems: ProblemRepository, problem: Problem) {
    this.problems = problems
    this.problem = problem
    this.problemKey = problem.key
    this.label = `${problemLabel(problem)} 삭제`
  }

  execute(): Promise<void> {
    return this.problems.remove(this.problemKey)
  }

  // 지운 뒤 같은 문제를 다시 등록했다면 덮어쓰지 않습니다.
  async undo(): Promise<string> {
    if ((await this.problems.findByKey(this.problemKey)) !== null) {
      return '같은 문제가 다시 등록되어 있어 삭제를 되돌리지 않았습니다.'
    }
    await this.problems.restore(this.problem)
    return ''
  }
}

export default DeleteProblemCommand
