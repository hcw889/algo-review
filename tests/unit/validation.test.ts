import { describe, expect, it, vi } from 'vitest'
import type { ProblemInput } from '../../src/domain/problem/problem.ts'
import type { ProblemRepository } from '../../src/domain/ports.ts'
import LengthHandler from '../../src/domain/problem/validation/LengthHandler.ts'
import NumberFormatHandler from '../../src/domain/problem/validation/NumberFormatHandler.ts'
import { createEditChain, createRegisterChain } from '../../src/domain/problem/validation/validationChains.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'

const valid: ProblemInput = {
  platform: 'boj',
  number: '1000',
  title: 'A+B',
  tags: ['구현'],
  memo: '',
}

function createRepository(): ProblemRepository {
  return new MemoryRepositoryFactory().createProblemRepository('userA')
}

// 적용 전 validateProblemInput 테스트와 같은 입력에 같은 안내 문장이 나오는지 봅니다.
describe('등록 검사 사슬', () => {
  const chain = createRegisterChain(createRepository())

  it('올바른 입력이면 빈 문자열을 준다', async () => {
    expect(await chain.handle(valid)).toBe('')
    expect(await chain.handle({ ...valid, platform: 'programmers', number: '42576' })).toBe('')
    expect(await chain.handle({ ...valid, platform: 'codeforces', number: '1234B1' })).toBe('')
  })

  it('번호와 제목은 꼭 입력해야 한다', async () => {
    expect(await chain.handle({ ...valid, number: '' })).toBe('문제 번호를 입력해 주세요.')
    expect(await chain.handle({ ...valid, title: '' })).toBe('제목을 입력해 주세요.')
  })

  it('백준과 프로그래머스는 0으로 시작하지 않는 6자리 이하 숫자만 받는다', async () => {
    expect(await chain.handle({ ...valid, number: 'abc' })).toBe('백준 문제 번호 형식이 아닙니다. (예: 1000)')
    expect(await chain.handle({ ...valid, number: '01000' })).not.toBe('')
    expect(await chain.handle({ ...valid, number: '1234567' })).not.toBe('')
  })

  it('Codeforces는 대회 번호 뒤에 대문자 문제 번호가 있어야 한다', async () => {
    expect(await chain.handle({ ...valid, platform: 'codeforces', number: '1234' })).toBe(
      'Codeforces 문제 번호 형식이 아닙니다. (예: 1234A)',
    )
    expect(await chain.handle({ ...valid, platform: 'codeforces', number: '1234a' })).not.toBe('')
  })

  it('제목, 태그, 메모의 길이와 개수를 검사한다', async () => {
    const tenTags = 'a,b,c,d,e,f,g,h,i,j'.split(',')
    expect(await chain.handle({ ...valid, title: 'a'.repeat(100) })).toBe('')
    expect(await chain.handle({ ...valid, title: 'a'.repeat(101) })).toBe('제목은 100자 이하로 입력해 주세요.')
    expect(await chain.handle({ ...valid, tags: tenTags })).toBe('')
    expect(await chain.handle({ ...valid, tags: [...tenTags, 'k'] })).toBe('태그는 10개까지 입력할 수 있습니다.')
    expect(await chain.handle({ ...valid, tags: ['a'.repeat(21)] })).toBe('태그는 하나에 20자 이하로 입력해 주세요.')
    expect(await chain.handle({ ...valid, memo: 'a'.repeat(2001) })).toBe('메모는 2000자 이하로 입력해 주세요.')
  })

  it('이미 등록된 문제면 마지막 단계에서 안내한다', async () => {
    const problems = createRepository()
    await problems.create(valid)
    const registerChain = createRegisterChain(problems)
    expect(await registerChain.handle(valid)).toBe('이미 등록된 문제입니다. (boj-1000)')
    expect(await registerChain.handle({ ...valid, number: '1001' })).toBe('')
  })

  it('앞 단계에서 걸리면 뒤 단계로 넘기지 않아 저장소를 읽지 않는다', async () => {
    const problems = createRepository()
    await problems.create(valid)
    const findByKey = vi.spyOn(problems, 'findByKey')
    const registerChain = createRegisterChain(problems)

    // 이미 등록된 문제라도 앞 단계에서 걸리면 그 단계의 안내가 나옵니다.
    expect(await registerChain.handle({ ...valid, title: '' })).toBe('제목을 입력해 주세요.')
    expect(await registerChain.handle({ ...valid, memo: 'a'.repeat(2001) })).toBe('메모는 2000자 이하로 입력해 주세요.')
    expect(findByKey).not.toHaveBeenCalled()

    expect(await registerChain.handle(valid)).toBe('이미 등록된 문제입니다. (boj-1000)')
    expect(findByKey).toHaveBeenCalledTimes(1)
  })
})

describe('수정 검사 사슬', () => {
  it('이미 등록된 문제를 고치므로 중복 단계 없이 필수값과 길이만 검사한다', async () => {
    const problems = createRepository()
    await problems.create(valid)
    expect(await createRegisterChain(problems).handle(valid)).toBe('이미 등록된 문제입니다. (boj-1000)')

    const chain = createEditChain()
    expect(await chain.handle(valid)).toBe('')
    expect(await chain.handle({ ...valid, title: '' })).toBe('제목을 입력해 주세요.')
    expect(await chain.handle({ ...valid, tags: ['a'.repeat(21)] })).toBe('태그는 하나에 20자 이하로 입력해 주세요.')
  })
})

describe('검사 단계', () => {
  it('단계를 하나만 쓰거나 다른 순서로 이을 수 있다', async () => {
    const input: ProblemInput = { ...valid, number: 'abc', title: 'a'.repeat(101) }
    expect(await new NumberFormatHandler().handle(input)).toBe('백준 문제 번호 형식이 아닙니다. (예: 1000)')
    expect(await new LengthHandler().handle(input)).toBe('제목은 100자 이하로 입력해 주세요.')

    // 두 단계에 모두 걸리는 입력은 먼저 이은 단계의 안내가 나옵니다.
    const lengthFirst = new LengthHandler()
    lengthFirst.setNext(new NumberFormatHandler())
    expect(await lengthFirst.handle(input)).toBe('제목은 100자 이하로 입력해 주세요.')
    expect(await createRegisterChain(createRepository()).handle(input)).toBe(
      '백준 문제 번호 형식이 아닙니다. (예: 1000)',
    )
  })
})
