import type { Problem, ProblemChanges, ProblemInput } from '../../domain/problem/problem.ts'
import type { ReviewChanges } from '../../domain/problem/problemRules.ts'
import type { ProblemRepository } from '../../domain/ports.ts'
import { offlineError } from './offlineError.ts'

// Firestore는 연결이 끊기면 쓰기를 오래 기다리게 두어 화면이 '저장하는 중'에 멈춥니다.
// 그래서 감싼 저장소에 쓰기를 넘기기 전에 연결을 확인하고, 끊겨 있으면 보내지 않고 바로 실패로 돌려줍니다.
class OnlineOnlyProblemRepository implements ProblemRepository {
  private readonly inner: ProblemRepository
  private readonly isOnline: () => boolean

  constructor(inner: ProblemRepository, isOnline: () => boolean) {
    this.inner = inner
    this.isOnline = isOnline
  }

  async create(input: ProblemInput): Promise<'created' | 'duplicate'> {
    this.checkOnline()
    return this.inner.create(input)
  }

  findAll(): Promise<Problem[]> {
    return this.inner.findAll()
  }

  findDue(before: Date): Promise<Problem[]> {
    return this.inner.findDue(before)
  }

  findByKey(key: string): Promise<Problem | null> {
    return this.inner.findByKey(key)
  }

  async update(key: string, changes: ProblemChanges): Promise<void> {
    this.checkOnline()
    return this.inner.update(key, changes)
  }

  async saveReview(key: string, changes: ReviewChanges): Promise<void> {
    this.checkOnline()
    return this.inner.saveReview(key, changes)
  }

  async markMastered(key: string): Promise<void> {
    this.checkOnline()
    return this.inner.markMastered(key)
  }

  async remove(key: string): Promise<void> {
    this.checkOnline()
    return this.inner.remove(key)
  }

  async restore(problem: Problem): Promise<void> {
    this.checkOnline()
    return this.inner.restore(problem)
  }

  private checkOnline(): void {
    if (!this.isOnline()) {
      throw offlineError()
    }
  }
}

export default OnlineOnlyProblemRepository
