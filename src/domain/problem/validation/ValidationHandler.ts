import type { ProblemInput } from '../problem.ts'

// 입력 검사 단계 하나입니다. 걸리면 안내 문장을 돌려주고 멈추며, 통과하면 다음 단계에 넘깁니다.
abstract class ValidationHandler {
  private next: ValidationHandler | null = null

  // 이어 붙인 단계를 돌려주므로 a.setNext(b).setNext(c)처럼 이을 수 있습니다.
  setNext(handler: ValidationHandler): ValidationHandler {
    this.next = handler
    return handler
  }

  async handle(input: ProblemInput): Promise<string> {
    const message = await this.check(input)
    if (message !== '') {
      return message
    }
    if (this.next === null) {
      return ''
    }
    return this.next.handle(input)
  }

  // 걸리면 안내 문장을, 통과하면 빈 문자열을 돌려줍니다.
  protected abstract check(input: ProblemInput): Promise<string>
}

export default ValidationHandler
