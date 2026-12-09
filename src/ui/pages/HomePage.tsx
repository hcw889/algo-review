import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Problem } from '../../domain/problem/problem.ts'
import { startOfTomorrow } from '../../domain/review/schedule.ts'
import { repositoryFactory } from '../../app/repositories.ts'
import { getErrorMessage } from '../../data/firebase/errorMessage.ts'
import { useCurrentUser } from '../../app/authContext.ts'
import DueProblemItem from '../components/DueProblemItem.tsx'

function HomePage() {
  const user = useCurrentUser()
  // 화면을 연 시각을 기준으로 오늘을 정하고, 다시 그려도 바뀌지 않게 둡니다.
  const [now] = useState(() => new Date())
  const [problems, setProblems] = useState<Problem[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user) {
      return
    }
    // 화면을 떠난 뒤에 도착한 결과는 반영하지 않습니다.
    let ignore = false
    repositoryFactory
      .createProblemRepository(user.uid)
      .findDue(startOfTomorrow(now))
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
  }, [user, now])

  function handleRecorded(updated: Problem) {
    const next = updated.nextReviewAt ? updated.nextReviewAt.toLocaleDateString('ko-KR') : '없음'
    setMessage(`'${updated.title}' 기록을 저장했습니다. 다음 복습: ${next}`)
    // 기록하면 다음 복습일이 내일 이후로 바뀌므로 오늘 목록에서 뺍니다.
    setProblems((current) => current.filter((item) => item.key !== updated.key))
  }

  return (
    <section>
      <h2>오늘의 복습</h2>
      {message !== '' && (
        <p className="success page-message" role="status">
          {message}
        </p>
      )}
      {loading && <p className="status">오늘 복습할 문제를 불러오고 있습니다...</p>}
      {errorMessage !== '' && (
        <p className="error" role="alert">
          오늘의 복습을 불러오지 못했습니다. {errorMessage}
        </p>
      )}
      {!loading && errorMessage === '' && problems.length === 0 && (
        <p className="empty">
          오늘 복습할 문제가 없습니다. 새로 푼 문제는 <Link to="/problems/new">문제 등록</Link>에서 추가할 수
          있습니다.
        </p>
      )}
      {problems.length > 0 && (
        <>
          <p className="count">복습할 문제 {problems.length}개</p>
          <ul className="problem-list">
            {problems.map((problem) => (
              <DueProblemItem key={problem.key} problem={problem} now={now} onRecorded={handleRecorded} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default HomePage
