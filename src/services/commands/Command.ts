// 실행 취소할 수 있는 작업 하나입니다. 실행할 때와 되돌릴 때 쓸 값을 만들 때 함께 받아 둡니다.
export interface Command {
  // 실행 취소 안내에 보여 줄 작업 이름입니다. 예: "백준 1000 복습 기록"
  readonly label: string
  readonly problemKey: string
  execute(): Promise<void>
  // 되돌리면 빈 문자열을, 되돌릴 수 없으면 그 이유를 돌려줍니다.
  undo(): Promise<string>
}
