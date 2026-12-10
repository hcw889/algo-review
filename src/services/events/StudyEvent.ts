import type { Problem, Review } from '../../domain/problem/problem.ts'

// 학습 중에 일어난 일입니다. problems에는 일이 끝난 뒤의 전체 문제 목록이 들어 있어 구독자가 따로 읽지 않습니다.
export type StudyEvent =
  | { type: 'reviewRecorded'; problem: Problem; review: Review; problems: Problem[] }
  | { type: 'problemMastered'; problem: Problem; problems: Problem[] }

export interface StudyObserver {
  update(event: StudyEvent): void
}

// 구독자가 만든 알림 문장을 화면에 넘기는 함수입니다.
export type ShowNotice = (message: string) => void
