import { makeProblemKey, type ProblemInput } from '../problem.ts'
import type { ProblemRepository } from '../../ports.ts'
import ValidationHandler from './ValidationHandler.ts'

export function duplicateMessage(key: string): string {
  return `이미 등록된 문제입니다. (${key})`
}

// 검사 단계 중 이 단계만 저장소를 읽습니다.
class DuplicateHandler extends ValidationHandler {
  private readonly problems: ProblemRepository

  constructor(problems: ProblemRepository) {
    super()
    this.problems = problems
  }

  protected async check(input: ProblemInput): Promise<string> {
    const key = makeProblemKey(input.platform, input.number)
    const existing = await this.problems.findByKey(key)
    return existing === null ? '' : duplicateMessage(key)
  }
}

export default DuplicateHandler
