import { NUMBER_EXAMPLES, PLATFORM_LABELS, type Platform, type ProblemInput } from './problem.ts'

const MAX_TITLE_LENGTH = 100
const MAX_TAG_COUNT = 10
const MAX_TAG_LENGTH = 20
const MAX_MEMO_LENGTH = 2000

// firestore.rules의 isValidNumber와 같은 형식입니다.
const NUMBER_PATTERNS = {
  boj: /^[1-9][0-9]{0,5}$/,
  programmers: /^[1-9][0-9]{0,5}$/,
  codeforces: /^[1-9][0-9]{0,4}[A-Z][1-9]?$/,
}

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

export function validateProblemInput(input: ProblemInput): string {
  if (input.number === '') {
    return '문제 번호를 입력해 주세요.'
  }
  if (input.title === '') {
    return '제목을 입력해 주세요.'
  }
  if (!NUMBER_PATTERNS[input.platform].test(input.number)) {
    return `${PLATFORM_LABELS[input.platform]} 문제 번호 형식이 아닙니다. (예: ${NUMBER_EXAMPLES[input.platform]})`
  }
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
