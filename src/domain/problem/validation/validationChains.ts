import type { ProblemRepository } from '../../ports.ts'
import DuplicateHandler from './DuplicateHandler.ts'
import LengthHandler from './LengthHandler.ts'
import NumberFormatHandler from './NumberFormatHandler.ts'
import RequiredFieldHandler from './RequiredFieldHandler.ts'
import type ValidationHandler from './ValidationHandler.ts'

// 등록: 필수값 → 번호 형식 → 길이 → 중복. 중복 단계는 번호로 문서 ID를 만들므로 번호 형식을 통과한 뒤에 둡니다.
export function createRegisterChain(problems: ProblemRepository): ValidationHandler {
  const first = new RequiredFieldHandler()
  first.setNext(new NumberFormatHandler()).setNext(new LengthHandler()).setNext(new DuplicateHandler(problems))
  return first
}

// 수정: 플랫폼과 번호는 바꿀 수 없으므로 필수값 → 길이만 검사합니다.
export function createEditChain(): ValidationHandler {
  const first = new RequiredFieldHandler()
  first.setNext(new LengthHandler())
  return first
}
