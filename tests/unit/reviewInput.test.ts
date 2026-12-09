import { describe, expect, it } from 'vitest'
import { parseMinutes } from '../../src/domain/review/reviewInput.ts'

describe('parseMinutes', () => {
  it('빈 칸은 0분으로 본다', () => {
    expect(parseMinutes('')).toBe(0)
    expect(parseMinutes('   ')).toBe(0)
  })

  it('0부터 600 사이의 정수를 받는다', () => {
    expect(parseMinutes(' 30 ')).toBe(30)
    expect(parseMinutes('0')).toBe(0)
    expect(parseMinutes('600')).toBe(600)
  })

  it('범위를 벗어나거나 정수가 아니면 null을 준다', () => {
    expect(parseMinutes('601')).toBeNull()
    expect(parseMinutes('-1')).toBeNull()
    expect(parseMinutes('1.5')).toBeNull()
    expect(parseMinutes('abc')).toBeNull()
  })
})
