import { Link } from 'react-router'
import { PLATFORM_LABELS, STATE_LABELS, type Problem } from '../../domain/problem/problem.ts'

interface ProblemListProps {
  problems: Problem[]
}

function ProblemList({ problems }: ProblemListProps) {
  return (
    <ul className="problem-list">
      {problems.map((problem) => (
        <li key={problem.key} className="problem-item">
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
            <span>
              다음 복습: {problem.nextReviewAt ? problem.nextReviewAt.toLocaleDateString('ko-KR') : '없음'}
            </span>
            {problem.tags.length > 0 && (
              <span className="tags">{problem.tags.map((tag) => `#${tag}`).join(' ')}</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

export default ProblemList
