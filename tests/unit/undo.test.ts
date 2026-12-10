import { beforeEach, describe, expect, it } from 'vitest'
import type { Problem, ProblemStateName } from '../../src/domain/problem/problem.ts'
import { canUndoDelete } from '../../src/domain/problem/problemRules.ts'
import MemoryRepositoryFactory from '../../src/data/memory/MemoryRepositoryFactory.ts'
import type { Command } from '../../src/services/commands/Command.ts'
import CommandHistory from '../../src/services/commands/CommandHistory.ts'
import EventBus from '../../src/services/events/EventBus.ts'
import StudyFacade, { type ProblemFormValues } from '../../src/services/StudyFacade.ts'

// 실행과 되돌리기를 log에 남기는 테스트용 명령입니다.
function fakeCommand(label: string, problemKey: string, log: string[], undoMessage = ''): Command {
  return {
    label,
    problemKey,
    execute: async () => {
      log.push(`실행 ${label}`)
    },
    undo: async () => {
      log.push(`취소 ${label}`)
      return undoMessage
    },
  }
}

describe('CommandHistory', () => {
  it('실행한 명령을 쌓고 마지막 명령부터 되돌린다', async () => {
    const log: string[] = []
    const history = new CommandHistory()
    await history.run(fakeCommand('A', 'boj-1000', log))
    await history.run(fakeCommand('B', 'boj-2557', log))
    expect(history.last()?.label).toBe('B')

    expect(await history.undoLast()).toBe('')
    expect(await history.undoLast()).toBe('')
    expect(log).toEqual(['실행 A', '실행 B', '취소 B', '취소 A'])
    expect(history.last()).toBeNull()
    expect(await history.undoLast()).toBe('되돌릴 작업이 없습니다.')
  })

  it('실행에 실패한 명령은 쌓지 않고, 되돌리지 못한 명령은 이유를 주고 남겨 둔다', async () => {
    const log: string[] = []
    const history = new CommandHistory()
    const failing: Command = {
      label: '실패',
      problemKey: 'boj-1000',
      execute: async () => {
        throw new Error('저장 실패')
      },
      undo: async () => '',
    }
    await expect(history.run(failing)).rejects.toThrow('저장 실패')
    expect(history.last()).toBeNull()

    await history.run(fakeCommand('A', 'boj-1000', log, '되돌릴 수 없습니다.'))
    expect(await history.undoLast()).toBe('되돌릴 수 없습니다.')
    expect(history.last()?.label).toBe('A')
  })

  it('forget은 그 문제의 명령만 빼고, 이력이 바뀔 때마다 알린다', async () => {
    const log: string[] = []
    let changes = 0
    const history = new CommandHistory()
    history.setListener(() => {
      changes += 1
    })
    await history.run(fakeCommand('A', 'boj-1000', log))
    await history.run(fakeCommand('B', 'boj-2557', log))
    await history.run(fakeCommand('C', 'boj-1000', log))
    history.forget('boj-1000')
    expect(history.last()?.label).toBe('B')

    await history.undoLast()
    expect(history.last()).toBeNull()
    expect(changes).toBe(5)
  })
})

const values: ProblemFormValues = { platform: 'boj', number: '1000', title: 'A+B', tagsText: '구현', memo: '' }

let facade: StudyFacade

beforeEach(() => {
  facade = new StudyFacade(new MemoryRepositoryFactory(), 'userA', new CommandHistory(), new EventBus())
})

async function getSaved(key: string): Promise<Problem> {
  const problem = await facade.getProblem(key)
  if (problem === null) {
    throw new Error(`${key}를 찾지 못했습니다.`)
  }
  return problem
}

async function recordSelf(key: string): Promise<void> {
  await facade.recordReview(await getSaved(key), 'self', '')
}

describe('StudyFacade 실행 취소', () => {
  it('복습 기록을 되돌리면 기록 전으로 돌아가고, 첫 기록이면 다음 복습일도 다시 비어 있다', async () => {
    await facade.registerProblem(values)
    await recordSelf('boj-1000')
    await recordSelf('boj-1000')
    expect((await getSaved('boj-1000')).state).toBe('reviewing')

    expect(await facade.undoLast()).toEqual({ undone: true, label: '백준 1000 복습 기록' })
    const afterUndo = await getSaved('boj-1000')
    expect(afterUndo.state).toBe('solved')
    expect(afterUndo.reviews).toHaveLength(1)

    await facade.undoLast()
    const original = await getSaved('boj-1000')
    expect([original.state, original.step, original.nextReviewAt, original.reviews]).toEqual(['unsolved', 0, null, []])
    expect(facade.lastActionLabel()).toBe('')
  })

  it('수정을 되돌리면 제목, 태그, 메모가 이전 값으로 돌아간다', async () => {
    await facade.registerProblem(values)
    await facade.editProblem(await getSaved('boj-1000'), { title: '바꾼 제목', tagsText: '수학', memo: '메모' })
    expect(facade.lastActionLabel()).toBe('백준 1000 수정')

    await facade.undoLast()
    const saved = await getSaved('boj-1000')
    expect([saved.title, saved.tags, saved.memo]).toEqual(['A+B', ['구현'], ''])
  })

  it('삭제를 되돌리면 기록까지 다시 만들고, 같은 문제를 다시 등록했으면 되돌리지 않는다', async () => {
    await facade.registerProblem(values)
    await recordSelf('boj-1000')
    const before = await getSaved('boj-1000')
    await facade.deleteProblem(before)
    expect(await facade.getProblem('boj-1000')).toBeNull()

    await facade.undoLast()
    const restored = await getSaved('boj-1000')
    expect([restored.state, restored.reviews]).toEqual([before.state, before.reviews])

    await facade.deleteProblem(restored)
    await facade.registerProblem({ ...values, title: '다시 등록' })
    expect(await facade.undoLast()).toEqual({
      undone: false,
      message: '같은 문제가 다시 등록되어 있어 삭제를 되돌리지 않았습니다.',
    })
    expect((await getSaved('boj-1000')).title).toBe('다시 등록')
    expect(facade.lastActionLabel()).toBe('백준 1000 삭제')
  })

  it('숙달로 바꾸면 그 문제의 이전 작업은 이력에서 빠지고, 숙달된 문제의 삭제는 되돌리지 않는다', async () => {
    await facade.registerProblem(values)
    await facade.registerProblem({ ...values, number: '2557', title: 'Hello World' })
    await recordSelf('boj-2557')
    await recordSelf('boj-1000')
    await recordSelf('boj-1000')
    await facade.markMastered(await getSaved('boj-1000'))
    // 다른 문제의 작업은 그대로 남습니다.
    expect(facade.lastActionLabel()).toBe('백준 2557 복습 기록')

    await facade.deleteProblem(await getSaved('boj-1000'))
    expect(await facade.getProblem('boj-1000')).toBeNull()
    expect(facade.lastActionLabel()).toBe('백준 2557 복습 기록')
  })

  it('삭제를 되돌릴 수 없는 상태는 숙달뿐이다', async () => {
    await facade.registerProblem(values)
    const problem = await getSaved('boj-1000')
    const states: ProblemStateName[] = ['unsolved', 'solved', 'reviewing', 'mastered']
    expect(states.map((state) => canUndoDelete({ ...problem, state }))).toEqual([true, true, true, false])
  })
})
