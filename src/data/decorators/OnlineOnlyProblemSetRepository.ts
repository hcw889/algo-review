import type { ProblemSet, ProblemSetInput } from '../../domain/problemSet/problemSet.ts'
import type { ProblemSetRepository } from '../../domain/ports.ts'
import { offlineError } from './offlineError.ts'

// OnlineOnlyProblemRepository와 같은 방식으로, 연결이 끊겨 있으면 문제집 쓰기를 보내지 않고 바로 실패로 돌려줍니다.
class OnlineOnlyProblemSetRepository implements ProblemSetRepository {
  private readonly inner: ProblemSetRepository
  private readonly isOnline: () => boolean

  constructor(inner: ProblemSetRepository, isOnline: () => boolean) {
    this.inner = inner
    this.isOnline = isOnline
  }

  async create(input: ProblemSetInput): Promise<void> {
    this.checkOnline()
    return this.inner.create(input)
  }

  findMine(): Promise<ProblemSet[]> {
    return this.inner.findMine()
  }

  findPublic(): Promise<ProblemSet[]> {
    return this.inner.findPublic()
  }

  findById(id: string): Promise<ProblemSet | null> {
    return this.inner.findById(id)
  }

  async update(id: string, input: ProblemSetInput): Promise<void> {
    this.checkOnline()
    return this.inner.update(id, input)
  }

  async remove(id: string): Promise<void> {
    this.checkOnline()
    return this.inner.remove(id)
  }

  private checkOnline(): void {
    if (!this.isOnline()) {
      throw offlineError()
    }
  }
}

export default OnlineOnlyProblemSetRepository
