import { NUMBER_EXAMPLES, PLATFORM_LABELS, type ProblemInput } from '../problem.ts'
import ValidationHandler from './ValidationHandler.ts'

// firestore.rules의 isValidNumber와 같은 형식입니다.
const NUMBER_PATTERNS = {
  boj: /^[1-9][0-9]{0,5}$/,
  programmers: /^[1-9][0-9]{0,5}$/,
  codeforces: /^[1-9][0-9]{0,4}[A-Z][1-9]?$/,
}

class NumberFormatHandler extends ValidationHandler {
  protected async check(input: ProblemInput): Promise<string> {
    if (NUMBER_PATTERNS[input.platform].test(input.number)) {
      return ''
    }
    return `${PLATFORM_LABELS[input.platform]} 문제 번호 형식이 아닙니다. (예: ${NUMBER_EXAMPLES[input.platform]})`
  }
}

export default NumberFormatHandler
