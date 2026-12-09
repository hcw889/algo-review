import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Problem } from '../../domain/problem/problem.ts'
import { repositoryFactory } from '../../app/repositories.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import ProblemList from '../components/ProblemList.tsx'

function ProblemListPage() {
  const user = useCurrentUser()
  const [problems, setProblems] = useState<Problem[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    repositoryFactory
      .createProblemRepository(user.uid)
      .findAll()
      .then((result) => {
        if (!ignore) {
          setProblems(result)
        }
      })
      .catch((error) => {
        if (!ignore) {
          setErrorMessage(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false)
        }
      })
    return () => {
      ignore = true
    }
  }, [user])

  return (
    <section>
      <h2>문제 목록</h2>
      {loading && <p className="status">문제 목록을 불러오고 있습니다...</p>}
      {errorMessage !== '' && (
        <p className="error" role="alert">
          문제 목록을 불러오지 못했습니다. {errorMessage}
        </p>
      )}
      {!loading && errorMessage === '' && problems.length === 0 && (
        <p className="empty">
          등록한 문제가 없습니다. <Link to="/problems/new">문제 등록</Link>에서 푼 문제를 추가해 보세요.
        </p>
      )}
      {problems.length > 0 && <ProblemList problems={problems} />}
    </section>
  )
}

export default ProblemListPage
