import type { Command } from './Command.ts'

// 실행한 명령을 차례로 쌓아 두고 마지막 명령부터 되돌립니다. 이력은 새로고침하면 사라집니다.
class CommandHistory {
  private done: Command[] = []
  private listener: (() => void) | null = null

  // 이력이 바뀔 때 화면이 다시 그려지도록 부를 함수를 정합니다.
  setListener(listener: (() => void) | null): void {
    this.listener = listener
  }

  // 실행에 성공한 명령만 이력에 남깁니다.
  async run(command: Command): Promise<void> {
    await command.execute()
    this.done.push(command)
    this.notify()
  }

  last(): Command | null {
    return this.done.length > 0 ? this.done[this.done.length - 1] : null
  }

  // 되돌리지 못하면 이유를 돌려주고, 그 명령은 이력에 그대로 둡니다.
  async undoLast(): Promise<string> {
    const command = this.last()
    if (command === null) {
      return '되돌릴 작업이 없습니다.'
    }
    const message = await command.undo()
    if (message !== '') {
      return message
    }
    this.done = this.done.filter((item) => item !== command)
    this.notify()
    return ''
  }

  // 숙달처럼 되돌릴 수 없는 일이 생긴 문제는 그 전 작업도 되돌리지 않도록 이력에서 뺍니다.
  forget(problemKey: string): void {
    this.done = this.done.filter((command) => command.problemKey !== problemKey)
    this.notify()
  }

  private notify(): void {
    if (this.listener !== null) {
      this.listener()
    }
  }
}

export default CommandHistory
