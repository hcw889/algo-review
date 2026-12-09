import { describe, expect, it } from 'vitest'
import { makeProblemKey } from '../../src/domain/problem/problem.ts'
import { normalizeNumber, parseTags } from '../../src/domain/problem/problemInput.ts'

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
