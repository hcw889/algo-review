import { Link, useParams } from 'react-router'
import { isOwnedBy } from '../../domain/problemSet/problemSet.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import { useProblemSet } from '../hooks/useProblemSet.ts'
import ProblemSetForm from '../components/ProblemSetForm.tsx'

function ProblemSetEditPage() {
  const user = useCurrentUser()
  const { setId } = useParams()
  const { problemSet, loading, errorMessage } = useProblemSet(setId)

  if (loading) {
    return <p className="status">문제집을 불러오고 있습니다...</p>
  }

  if (!problemSet) {
    return (
      <section>
        {errorMessage !== '' ? (
          <p className="error" role="alert">
            {errorMessage}
          </p>
        ) : (
          <p className="empty">문제집을 찾을 수 없습니다.</p>
        )}
        <Link to="/sets">문제집 목록으로</Link>
      </section>
    )
  }

  // 주소를 직접 입력해 들어와도 다른 사용자의 문제집은 수정 폼을 보여 주지 않습니다.
  if (!user || !isOwnedBy(problemSet, user.uid)) {
    return (
      <section>
        <p className="error" role="alert">
          다른 사용자의 문제집은 고칠 수 없습니다.
        </p>
        <Link to={`/sets/${problemSet.id}`}>문제집으로</Link>
      </section>
    )
  }

  return (
    <section>
      <h2>문제집 수정</h2>
      {/* 불러온 값을 처음 값으로 쓰도록 문제집을 불러온 뒤에 폼을 그립니다. */}
      <ProblemSetForm problemSet={problemSet} />
    </section>
  )
}

export default ProblemSetEditPage
