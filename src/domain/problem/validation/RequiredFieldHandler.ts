import type { ProblemInput } from '../problem.ts'
import ValidationHandler from './ValidationHandler.ts'

class RequiredFieldHandler extends ValidationHandler {
  protected async check(input: ProblemInput): Promise<string> {
    if (input.number === '') {
      return '문제 번호를 입력해 주세요.'
    }
    if (input.title === '') {
      return '제목을 입력해 주세요.'
    }
    return ''
  }
}

export default RequiredFieldHandler
