import type { ProblemSet, ProblemSetInput } from '../../domain/problemSet/problemSet.ts'
import type { ProblemSetRepository } from '../../domain/ports.ts'

// Firebase 없이 테스트할 때 쓰는 문제집 저장소입니다. Firestore의 problemSets처럼 모든 사용자가 Map 하나를 함께 씁니다.
// Security Rules는 흉내 내지 않으므로 다른 사용자의 쓰기를 막는 것은 Facade 테스트와 Rules 테스트로 확인합니다.
class MemoryProblemSetRepository implements ProblemSetRepository {
  private readonly sets: Map<string, ProblemSet>
  private readonly uid: string

  constructor(sets: Map<string, ProblemSet>, uid: string) {
    this.sets = sets
    this.uid = uid
  }

  async create(input: ProblemSetInput): Promise<void> {
    const now = new Date()
    const id = crypto.randomUUID()
    this.sets.set(id, { id, ownerId: this.uid, ...copyInput(input), createdAt: now, updatedAt: now })
  }

  async findMine(): Promise<ProblemSet[]> {
    return sortByUpdated([...this.sets.values()].filter((problemSet) => problemSet.ownerId === this.uid))
  }

  async findPublic(): Promise<ProblemSet[]> {
    return sortByUpdated([...this.sets.values()].filter((problemSet) => problemSet.isPublic))
  }

  async findById(id: string): Promise<ProblemSet | null> {
    const problemSet = this.sets.get(id)
    return problemSet ? copySet(problemSet) : null
  }

  // Firestore의 updateDoc처럼 없는 문제집을 고치려 하면 오류를 냅니다.
  async update(id: string, input: ProblemSetInput): Promise<void> {
    const problemSet = this.sets.get(id)
    if (!problemSet) {
      throw new Error(`문제집을 찾을 수 없습니다. (${id})`)
    }
    this.sets.set(id, { ...problemSet, ...copyInput(input), updatedAt: new Date() })
  }

  async remove(id: string): Promise<void> {
    this.sets.delete(id)
  }
}

// 고친 시각이 같으면 나중에 넣은 문제집이 먼저 오도록 뒤집은 뒤 정렬합니다.
function sortByUpdated(sets: ProblemSet[]): ProblemSet[] {
  const sorted = [...sets].reverse()
  sorted.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  return sorted.map(copySet)
}

function copyInput(input: ProblemSetInput): ProblemSetInput {
  return { title: input.title, isPublic: input.isPublic, items: input.items.map((item) => ({ ...item })) }
}

// 돌려준 객체를 밖에서 고쳐도 저장된 값이 바뀌지 않도록 복사본을 돌려줍니다.
function copySet(problemSet: ProblemSet): ProblemSet {
  return { ...problemSet, items: problemSet.items.map((item) => ({ ...item })) }
}

export default MemoryProblemSetRepository
