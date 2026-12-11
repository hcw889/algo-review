import { Link } from 'react-router'
import type { ProblemSet } from '../../domain/problemSet/problemSet.ts'
import VisibilityBadge from './VisibilityBadge.tsx'

interface ProblemSetListProps {
  problemSets: ProblemSet[]
}

function ProblemSetList({ problemSets }: ProblemSetListProps) {
  return (
    <ul className="problem-list">
      {problemSets.map((problemSet) => (
        <li key={problemSet.id} className="problem-item">
          <Link to={`/sets/${problemSet.id}`} className="problem-title">
            {problemSet.title}
          </Link>
          <div className="problem-meta">
            <VisibilityBadge isPublic={problemSet.isPublic} />
            <span>문제 {problemSet.items.length}개</span>
            <span>마지막 수정: {problemSet.updatedAt.toLocaleDateString('ko-KR')}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default ProblemSetList
