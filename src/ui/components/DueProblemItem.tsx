import { useState } from 'react'
import { Link } from 'react-router'
import { PLATFORM_LABELS, STATE_LABELS, type Problem } from '../../domain/problem/problem.ts'
import { overdueDays } from '../../domain/review/schedule.ts'
import ReviewForm from './ReviewForm.tsx'

interface DueProblemItemProps {
  problem: Problem
  now: Date
  onRecorded: (problem: Problem) => void
}

function DueProblemItem({ problem, now, onRecorded }: DueProblemItemProps) {
  const [open, setOpen] = useState(false)
  const days = problem.nextReviewAt ? overdueDays(problem.nextReviewAt, now) : 0

  return (
    <li className="problem-item">
      <div className="problem-heading">
        <span className="problem-number">
          {PLATFORM_LABELS[problem.platform]} {problem.number}
        </span>
        <Link to={`/problems/${problem.key}`} className="problem-title">
          {problem.title}
        </Link>
      </div>
      <div className="problem-meta">
        <span className={`state state-${problem.state}`}>{STATE_LABELS[problem.state]}</span>
        <span className={days > 0 ? 'overdue' : undefined}>{days > 0 ? `${days}일 지남` : '오늘'}</span>
        <span>기록 {problem.reviews.length}회</span>
        <button type="button" className="secondary small" onClick={() => setOpen(!open)}>
          {open ? '닫기' : '기록하기'}
        </button>
      </div>
      {open && <ReviewForm problem={problem} onSaved={onRecorded} />}
    </li>
  )
}

export default DueProblemItem
