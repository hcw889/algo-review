import type { ProblemInput } from '../problem.ts'
import ValidationHandler from './ValidationHandler.ts'

// 제목 길이, 태그 개수, 메모 길이는 firestore.rules와 같은 값입니다.
const MAX_TITLE_LENGTH = 100
const MAX_TAG_COUNT = 10
const MAX_TAG_LENGTH = 20
const MAX_MEMO_LENGTH = 2000

class LengthHandler extends ValidationHandler {
  protected async check(input: ProblemInput): Promise<string> {
    if (input.title.length > MAX_TITLE_LENGTH) {
      return `제목은 ${MAX_TITLE_LENGTH}자 이하로 입력해 주세요.`
    }
    if (input.tags.length > MAX_TAG_COUNT) {
      return `태그는 ${MAX_TAG_COUNT}개까지 입력할 수 있습니다.`
    }
    if (input.tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
      return `태그는 하나에 ${MAX_TAG_LENGTH}자 이하로 입력해 주세요.`
    }
    if (input.memo.length > MAX_MEMO_LENGTH) {
      return `메모는 ${MAX_MEMO_LENGTH}자 이하로 입력해 주세요.`
    }
    return ''
  }
}

export default LengthHandler
