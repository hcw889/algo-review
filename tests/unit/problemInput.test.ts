import { describe, expect, it } from 'vitest'
import { makeProblemKey, type ProblemInput } from '../../src/domain/problem/problem.ts'
import { normalizeNumber, parseTags, validateProblemInput } from '../../src/domain/problem/problemInput.ts'

const valid: ProblemInput = {
  platform: 'boj',
  number: '1000',
  title: 'A+B',
  tags: ['구현'],
  memo: '',
}

describe('normalizeNumber', () => {
  it('앞뒤 공백을 지운다', () => {
    expect(normalizeNumber('boj', ' 1000 ')).toBe('1000')
  })

  it('Codeforces 번호만 대문자로 바꾼다', () => {
    expect(normalizeNumber('codeforces', '1234a')).toBe('1234A')
    expect(normalizeNumber('programmers', 'abc')).toBe('abc')
  })
})

describe('parseTags', () => {
  it('쉼표로 나누고 빈 값과 중복을 뺀다', () => {
    expect(parseTags('dp, 그래프, , dp')).toEqual(['dp', '그래프'])
    expect(parseTags('')).toEqual([])
  })
})

describe('makeProblemKey', () => {
  it('플랫폼과 번호를 -로 이어 문서 ID를 만든다', () => {
    expect(makeProblemKey('codeforces', '1234A')).toBe('codeforces-1234A')
  })
})

describe('validateProblemInput', () => {
  it('올바른 입력이면 빈 문자열을 준다', () => {
    expect(validateProblemInput(valid)).toBe('')
    expect(validateProblemInput({ ...valid, platform: 'programmers', number: '42576' })).toBe('')
    expect(validateProblemInput({ ...valid, platform: 'codeforces', number: '1234B1' })).toBe('')
  })

  it('번호와 제목은 꼭 입력해야 한다', () => {
    expect(validateProblemInput({ ...valid, number: '' })).toBe('문제 번호를 입력해 주세요.')
    expect(validateProblemInput({ ...valid, title: '' })).toBe('제목을 입력해 주세요.')
  })

  it('백준과 프로그래머스는 0으로 시작하지 않는 6자리 이하 숫자만 받는다', () => {
    expect(validateProblemInput({ ...valid, number: 'abc' })).toBe('백준 문제 번호 형식이 아닙니다. (예: 1000)')
    expect(validateProblemInput({ ...valid, number: '01000' })).not.toBe('')
    expect(validateProblemInput({ ...valid, number: '1234567' })).not.toBe('')
  })

  it('Codeforces는 대회 번호 뒤에 대문자 문제 번호가 있어야 한다', () => {
    expect(validateProblemInput({ ...valid, platform: 'codeforces', number: '1234' })).toBe(
      'Codeforces 문제 번호 형식이 아닙니다. (예: 1234A)',
    )
    expect(validateProblemInput({ ...valid, platform: 'codeforces', number: '1234a' })).not.toBe('')
  })

  it('제목, 태그, 메모의 길이와 개수를 검사한다', () => {
    const tenTags = 'a,b,c,d,e,f,g,h,i,j'.split(',')
    expect(validateProblemInput({ ...valid, title: 'a'.repeat(100) })).toBe('')
    expect(validateProblemInput({ ...valid, title: 'a'.repeat(101) })).toBe('제목은 100자 이하로 입력해 주세요.')
    expect(validateProblemInput({ ...valid, tags: tenTags })).toBe('')
    expect(validateProblemInput({ ...valid, tags: [...tenTags, 'k'] })).toBe('태그는 10개까지 입력할 수 있습니다.')
    expect(validateProblemInput({ ...valid, tags: ['a'.repeat(21)] })).toBe('태그는 하나에 20자 이하로 입력해 주세요.')
    expect(validateProblemInput({ ...valid, memo: 'a'.repeat(2001) })).toBe('메모는 2000자 이하로 입력해 주세요.')
  })
})
