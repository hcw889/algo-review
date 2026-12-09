const MAX_MINUTES = 600

// 빈 칸은 0분으로 보고, 0~600 사이의 정수가 아니면 null을 돌려줍니다.
export function parseMinutes(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') {
    return 0
  }
  const minutes = Number(trimmed)
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > MAX_MINUTES) {
    return null
  }
  return minutes
}
