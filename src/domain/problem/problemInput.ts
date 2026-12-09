import type { Platform } from './problem.ts'

export function normalizeNumber(platform: Platform, value: string): string {
  const trimmed = value.trim()
  return platform === 'codeforces' ? trimmed.toUpperCase() : trimmed
}

// "dp, 그래프, dp"처럼 쉼표로 구분한 글을 빈 값과 중복 없이 나눕니다.
export function parseTags(text: string): string[] {
  const tags: string[] = []
  for (const part of text.split(',')) {
    const tag = part.trim()
    if (tag !== '' && !tags.includes(tag)) {
      tags.push(tag)
    }
  }
  return tags
}
