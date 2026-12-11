import {
  makeProblemKey,
  type Platform,
  type Problem,
  type ProblemChanges,
  type ProblemInput,
  type Review,
  type ReviewResult,
} from '../domain/problem/problem.ts'
import { normalizeNumber, parseTags } from '../domain/problem/problemInput.ts'
import { countByState, countByTag, type StateCounts, type TagCount } from '../domain/problem/problemStats.ts'
import {
  applyReview,
  canEditDetails,
  canMarkMastered,
  canRecordReview,
  canUndoDelete,
} from '../domain/problem/problemRules.ts'
import { duplicateMessage } from '../domain/problem/validation/DuplicateHandler.ts'
import type ValidationHandler from '../domain/problem/validation/ValidationHandler.ts'
import { createEditChain, createRegisterChain } from '../domain/problem/validation/validationChains.ts'
import {
  isOwnedBy,
  validateProblemSetInput,
  type ProblemSet,
  type ProblemSetInput,
} from '../domain/problemSet/problemSet.ts'
import { parseMinutes } from '../domain/review/reviewInput.ts'
import { startOfTomorrow, type ScheduleType } from '../domain/review/schedule.ts'
import { strategyFor } from '../domain/review/schedule/scheduleStrategies.ts'
import { calculateStreak } from '../domain/review/streak.ts'
import type { ProblemRepository, ProblemSetRepository, SettingsRepository } from '../domain/ports.ts'
import type { RepositoryFactory } from '../data/RepositoryFactory.ts'
import type CommandHistory from './commands/CommandHistory.ts'
import DeleteProblemCommand from './commands/DeleteProblemCommand.ts'
import EditProblemCommand from './commands/EditProblemCommand.ts'
import RecordReviewCommand from './commands/RecordReviewCommand.ts'
import type EventBus from './events/EventBus.ts'
import MasteryNotifier from './events/MasteryNotifier.ts'
import StreakNotifier from './events/StreakNotifier.ts'
import type { ShowNotice, StudyObserver } from './events/StudyEvent.ts'
import TodayProgressNotifier from './events/TodayProgressNotifier.ts'

// 화면에서 입력한 그대로의 값입니다. 다듬고 검사하는 일은 StudyFacade가 합니다.
export interface ProblemFormValues {
  platform: Platform
  number: string
  title: string
  tagsText: string
  memo: string
}

export interface ProblemEditValues {
  title: string
  tagsText: string
  memo: string
}

// 저장하지 않았으면 안내 문장을, 저장했으면 바뀐 문제를 돌려줍니다.
export type SaveResult = { saved: false; message: string } | { saved: true; problem: Problem }

// 되돌렸으면 되돌린 작업의 이름을, 되돌리지 못했으면 이유를 돌려줍니다.
export type UndoResult = { undone: false; message: string } | { undone: true; label: string }

export interface StudyStats {
  total: number
  states: StateCounts
  tags: TagCount[]
  streak: number
}

export interface ProblemSetLists {
  mine: ProblemSet[]
  shared: ProblemSet[]
}

// 화면이 부르는 하나뿐인 창구입니다. 입력 검사, 상태 규칙, 복습일 계산, 저장소, 작업 이력, 알림을 뒤에 숨깁니다.
class StudyFacade {
  private readonly uid: string
  private readonly problems: ProblemRepository
  private readonly settings: SettingsRepository
  private readonly problemSets: ProblemSetRepository
  private readonly registerChecks: ValidationHandler
  private readonly editChecks: ValidationHandler
  private readonly history: CommandHistory
  private readonly events: EventBus

  constructor(factory: RepositoryFactory, uid: string, history: CommandHistory, events: EventBus) {
    this.uid = uid
    this.problems = factory.createProblemRepository(uid)
    this.settings = factory.createSettingsRepository(uid)
    this.problemSets = factory.createProblemSetRepository(uid)
    this.registerChecks = createRegisterChain(this.problems)
    this.editChecks = createEditChain()
    this.history = history
    this.events = events
  }

  getTodayProblems(now: Date): Promise<Problem[]> {
    return this.problems.findDue(startOfTomorrow(now))
  }

  getProblems(): Promise<Problem[]> {
    return this.problems.findAll()
  }

  getProblem(key: string): Promise<Problem | null> {
    return this.problems.findByKey(key)
  }

  // 입력이 잘못되었거나 이미 있는 문제면 안내 문장을, 등록하면 빈 문자열을 돌려줍니다.
  async registerProblem(values: ProblemFormValues): Promise<string> {
    const input: ProblemInput = {
      platform: values.platform,
      number: normalizeNumber(values.platform, values.number),
      title: values.title.trim(),
      tags: parseTags(values.tagsText),
      memo: values.memo.trim(),
    }
    const message = await this.registerChecks.handle(input)
    if (message !== '') {
      return message
    }
    const result = await this.problems.create(input)
    // 검사한 뒤 저장하기 전에 다른 창에서 같은 문제를 등록한 경우입니다.
    if (result === 'duplicate') {
      return duplicateMessage(makeProblemKey(input.platform, input.number))
    }
    return ''
  }

  // 입력이 잘못되었으면 안내 문장을, 저장하면 빈 문자열을 돌려줍니다.
  async editProblem(problem: Problem, values: ProblemEditValues): Promise<string> {
    // 숙달된 문제는 제목과 태그를 그대로 두고 메모만 바꿉니다.
    const locked = !canEditDetails(problem)
    const changes: ProblemChanges = {
      title: locked ? problem.title : values.title.trim(),
      tags: locked ? problem.tags : parseTags(values.tagsText),
      memo: values.memo.trim(),
    }
    const message = await this.editChecks.handle({ platform: problem.platform, number: problem.number, ...changes })
    if (message !== '') {
      return message
    }
    await this.history.run(new EditProblemCommand(this.problems, problem, changes))
    return ''
  }

  async deleteProblem(problem: Problem): Promise<void> {
    if (canUndoDelete(problem)) {
      await this.history.run(new DeleteProblemCommand(this.problems, problem))
      return
    }
    await this.problems.remove(problem.key)
    this.history.forget(problem.key)
  }

  async recordReview(problem: Problem, result: ReviewResult | '', minutesText: string): Promise<SaveResult> {
    if (!canRecordReview(problem)) {
      return { saved: false, message: '숙달된 문제는 더 복습하지 않습니다.' }
    }
    if (result === '') {
      return { saved: false, message: '풀이 결과를 골라 주세요.' }
    }
    const minutes = parseMinutes(minutesText)
    if (minutes === null) {
      return { saved: false, message: '걸린 시간은 0부터 600 사이의 정수(분)로 입력해 주세요.' }
    }
    // 설정을 바꾼 직후에도 맞게 계산하도록 기록할 때마다 복습 방식을 읽어 그 방식의 객체를 넘깁니다.
    const schedule = strategyFor(await this.settings.getScheduleType())
    const review: Review = { result, minutes, reviewedAt: new Date() }
    const changes = applyReview(problem, review, schedule)
    await this.history.run(new RecordReviewCommand(this.problems, problem, changes))
    const updated: Problem = { ...problem, ...changes }
    await this.publishReviewRecorded(updated, review)
    return { saved: true, problem: updated }
  }

  // 숙달 표시는 되돌리지 않으므로, 이 문제의 이전 작업도 되돌릴 수 없게 이력에서 뺍니다.
  async markMastered(problem: Problem): Promise<SaveResult> {
    if (!canMarkMastered(problem)) {
      return { saved: false, message: "최근 두 기록이 모두 '혼자 해결'일 때만 숙달로 표시할 수 있습니다." }
    }
    await this.problems.markMastered(problem.key)
    this.history.forget(problem.key)
    const mastered: Problem = { ...problem, state: 'mastered', nextReviewAt: null }
    await this.publishProblemMastered(mastered)
    return { saved: true, problem: mastered }
  }

  async getStats(now: Date): Promise<StudyStats> {
    const problems = await this.problems.findAll()
    return {
      total: problems.length,
      states: countByState(problems),
      tags: countByTag(problems),
      streak: calculateStreak(problems, now),
    }
  }

  // 화면이 알림 문장을 받을 함수를 주면 알림 구독자들을 붙이고, 구독을 끊는 함수를 돌려줍니다.
  watchNotices(show: ShowNotice): () => void {
    const observers: StudyObserver[] = [
      new StreakNotifier(show),
      new TodayProgressNotifier(show),
      new MasteryNotifier(show),
    ]
    for (const observer of observers) {
      this.events.subscribe(observer)
    }
    return () => {
      for (const observer of observers) {
        this.events.unsubscribe(observer)
      }
    }
  }

  // 되돌릴 작업이 없으면 빈 문자열을 돌려줍니다.
  lastActionLabel(): string {
    const command = this.history.last()
    return command === null ? '' : command.label
  }

  async undoLast(): Promise<UndoResult> {
    const label = this.lastActionLabel()
    const message = await this.history.undoLast()
    if (message !== '') {
      return { undone: false, message }
    }
    return { undone: true, label }
  }

  setHistoryListener(listener: (() => void) | null): void {
    this.history.setListener(listener)
  }

  getScheduleType(): Promise<ScheduleType> {
    return this.settings.getScheduleType()
  }

  saveScheduleType(scheduleType: ScheduleType): Promise<void> {
    return this.settings.saveScheduleType(scheduleType)
  }

  // 내 문제집과, 다른 사용자가 공개한 문제집을 나눠서 돌려줍니다.
  async getProblemSets(): Promise<ProblemSetLists> {
    const [mine, publicSets] = await Promise.all([this.problemSets.findMine(), this.problemSets.findPublic()])
    return { mine, shared: publicSets.filter((problemSet) => !isOwnedBy(problemSet, this.uid)) }
  }

  getProblemSet(id: string): Promise<ProblemSet | null> {
    return this.problemSets.findById(id)
  }

  // 입력이 잘못되었으면 안내 문장을, 저장하면 빈 문자열을 돌려줍니다.
  async createProblemSet(values: ProblemSetInput): Promise<string> {
    const input: ProblemSetInput = { ...values, title: values.title.trim() }
    const message = validateProblemSetInput(input)
    if (message !== '') {
      return message
    }
    await this.problemSets.create(input)
    return ''
  }

  // 화면에서 버튼을 숨기는 것과 따로 Facade도 다른 사용자의 문제집은 고치지 않습니다. 서버에서는 Rules가 거절합니다.
  async editProblemSet(problemSet: ProblemSet, values: ProblemSetInput): Promise<string> {
    if (!isOwnedBy(problemSet, this.uid)) {
      return '다른 사용자의 문제집은 고칠 수 없습니다.'
    }
    const input: ProblemSetInput = { ...values, title: values.title.trim() }
    const message = validateProblemSetInput(input)
    if (message !== '') {
      return message
    }
    await this.problemSets.update(problemSet.id, input)
    return ''
  }

  // 문제집 삭제는 실행 취소 대상이 아닙니다.
  async deleteProblemSet(problemSet: ProblemSet): Promise<string> {
    if (!isOwnedBy(problemSet, this.uid)) {
      return '다른 사용자의 문제집은 지울 수 없습니다.'
    }
    await this.problemSets.remove(problemSet.id)
    return ''
  }

  // 알림은 저장이 끝난 뒤의 일입니다. 목록을 읽지 못하거나 구독자에서 오류가 나도 저장은 성공으로 둡니다.
  private async publishReviewRecorded(problem: Problem, review: Review): Promise<void> {
    try {
      const problems = await this.problems.findAll()
      this.events.publish({ type: 'reviewRecorded', problem, review, problems })
    } catch {
      // 알림만 빠지고 저장 결과는 그대로 화면에 돌려줍니다.
    }
  }

  private async publishProblemMastered(problem: Problem): Promise<void> {
    try {
      const problems = await this.problems.findAll()
      this.events.publish({ type: 'problemMastered', problem, problems })
    } catch {
      // 알림만 빠지고 저장 결과는 그대로 화면에 돌려줍니다.
    }
  }
}

export default StudyFacade
