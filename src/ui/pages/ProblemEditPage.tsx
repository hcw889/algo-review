import { Link, useParams } from 'react-router'
import { useProblem } from '../hooks/useProblem.ts'
import ProblemEditForm from '../components/ProblemEditForm.tsx'

function ProblemEditPage() {
  const { problemKey } = useParams()
  const { problem, loading, errorMessage } = useProblem(problemKey)

  if (loading) {
    return <p className="status">문제를 불러오고 있습니다...</p>
  }

  if (!problem) {
    return (
      <section>
        {errorMessage !== '' ? (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        ) : (
          <p className="empty">문제를 찾을 수 없습니다.</p>
        )}
        <Link to="/problems">문제 목록으로</Link>
      </section>
    )
  }

  return (
    <section>
      <h2>문제 수정</h2>
      {/* 불러온 값을 처음 값으로 쓰도록 문제를 불러온 뒤에 폼을 그립니다. */}
      <ProblemEditForm problem={problem} />
    </section>
  )
}

export default ProblemEditPage
